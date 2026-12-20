// Thin clients over Groq and Google Gemini with structured (JSON) output,
// batched embeddings and model fallback. Every call goes through the rotating
// key pool in ./keys so all six API keys get used.

import {
  AiHttpError,
  fetchWithTimeout,
  providerKeyCount,
  withKeyRotation,
  type Provider,
} from "./keys";

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta";

const LLM_TIMEOUT_MS = 45_000;
const EMBED_TIMEOUT_MS = 20_000;

function candidates(preferred: string | undefined, fallbacks: string[]): string[] {
  const list = [preferred?.trim(), ...fallbacks].filter(
    (model): model is string => Boolean(model)
  );
  return Array.from(new Set(list));
}

const GROQ_MODELS = candidates(process.env.GROQ_MODEL, [
  "openai/gpt-oss-120b",
  "openai/gpt-oss-20b",
]);

const GEMINI_MODELS = candidates(process.env.GEMINI_MODEL, [
  "gemini-2.5-flash",
  "gemini-2.0-flash",
  "gemini-1.5-flash",
]);

const GEMINI_EMBED_MODELS = candidates(process.env.GEMINI_EMBED_MODEL, [
  "gemini-embedding-001",
  "text-embedding-004",
]);

export interface ChatRequest {
  system: string;
  user: string;
  temperature?: number;
  maxTokens?: number;
}

export interface JsonSchemaSpec {
  name: string;
  schema: Record<string, unknown>;
}

export function hasProvider(provider: Provider): boolean {
  return providerKeyCount(provider) > 0;
}

// Try each provider in the given order, returning the first structured JSON
// response. Returns null when no provider produced a usable answer.
export async function chatJson<T>(
  req: ChatRequest,
  spec: JsonSchemaSpec,
  order: Provider[]
): Promise<T | null> {
  for (const provider of order) {
    if (!hasProvider(provider)) continue;
    try {
      return provider === "gemini"
        ? await geminiChatJson<T>(req, spec)
        : await groqChatJson<T>(req, spec);
    } catch (err) {
      console.error(`[ai] ${provider} "${spec.name}" failed:`, err);
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// JSON helpers
// ---------------------------------------------------------------------------

function stripCodeFences(text: string): string {
  const trimmed = text.trim();
  if (!trimmed.startsWith("```")) return trimmed;
  return trimmed
    .replace(/^```[a-zA-Z]*\s*/, "")
    .replace(/```\s*$/, "")
    .trim();
}

function extractJson(text: string): string {
  const cleaned = stripCodeFences(text);
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return cleaned.slice(firstBrace, lastBrace + 1);
  }
  const firstBracket = cleaned.indexOf("[");
  const lastBracket = cleaned.lastIndexOf("]");
  if (firstBracket !== -1 && lastBracket > firstBracket) {
    return cleaned.slice(firstBracket, lastBracket + 1);
  }
  return cleaned;
}

function parseJson<T>(text: string): T {
  return JSON.parse(extractJson(text)) as T;
}

async function withModelFallback<T>(
  models: string[],
  run: (model: string) => Promise<T>
): Promise<T> {
  let lastError: unknown = null;
  for (const model of models) {
    try {
      return await run(model);
    } catch (err) {
      lastError = err;
      // Only swap models when the model itself is unknown to the provider.
      if (err instanceof AiHttpError && err.status === 404) continue;
      throw err;
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new Error("No usable model available.");
}

// ---------------------------------------------------------------------------
// Groq (OpenAI-compatible chat completions)
// ---------------------------------------------------------------------------

type JsonMode = "schema" | "object" | "none";

async function groqOnce(
  model: string,
  req: ChatRequest,
  mode: JsonMode,
  schema?: JsonSchemaSpec
): Promise<string> {
  return withKeyRotation("groq", async (apiKey) => {
    const body: Record<string, unknown> = {
      model,
      temperature: req.temperature ?? 0.5,
      max_tokens: req.maxTokens ?? 2048,
      messages: [
        { role: "system", content: req.system },
        { role: "user", content: req.user },
      ],
    };

    if (mode === "schema" && schema) {
      body.response_format = {
        type: "json_schema",
        json_schema: { name: schema.name, strict: true, schema: schema.schema },
      };
    } else if (mode === "object") {
      body.response_format = { type: "json_object" };
    }

    const res = await fetchWithTimeout(
      GROQ_URL,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(body),
      },
      LLM_TIMEOUT_MS
    );
    const raw = await res.text();
    if (!res.ok) throw new AiHttpError("groq", res.status, raw);

    const data = JSON.parse(raw) as {
      choices?: { message?: { content?: string } }[];
    };
    return data.choices?.[0]?.message?.content ?? "";
  });
}

export async function groqChatJson<T>(
  req: ChatRequest,
  schema: JsonSchemaSpec
): Promise<T> {
  return withModelFallback(GROQ_MODELS, async (model) => {
    let raw: string;
    try {
      raw = await groqOnce(model, req, "schema", schema);
    } catch (err) {
      // Not every Groq model accepts json_schema — retry in loose JSON mode.
      if (err instanceof AiHttpError && (err.status === 400 || err.status === 422)) {
        raw = await groqOnce(model, req, "object");
      } else {
        throw err;
      }
    }
    return parseJson<T>(raw);
  });
}

// ---------------------------------------------------------------------------
// Gemini (generateContent)
// ---------------------------------------------------------------------------

type JsonNode = Record<string, unknown>;

const TYPE_MAP: Record<string, string> = {
  object: "OBJECT",
  array: "ARRAY",
  string: "STRING",
  integer: "INTEGER",
  number: "NUMBER",
  boolean: "BOOLEAN",
};

// Gemini accepts only a restricted OpenAPI subset, so drop unsupported keys.
function toGeminiSchema(node: unknown): JsonNode {
  if (!node || typeof node !== "object") return { type: "STRING" };
  const src = node as JsonNode;
  const out: JsonNode = {};

  const rawType = typeof src.type === "string" ? src.type.toLowerCase() : undefined;
  if (rawType && TYPE_MAP[rawType]) out.type = TYPE_MAP[rawType];
  if (typeof src.description === "string") out.description = src.description;
  if (Array.isArray(src.enum)) out.enum = src.enum.map((value) => String(value));

  if (src.items && typeof src.items === "object") {
    out.items = toGeminiSchema(src.items);
  }
  if (src.properties && typeof src.properties === "object") {
    const properties: JsonNode = {};
    for (const [key, value] of Object.entries(src.properties as JsonNode)) {
      properties[key] = toGeminiSchema(value);
    }
    out.properties = properties;
  }
  if (Array.isArray(src.required)) out.required = src.required;

  return out;
}

async function geminiOnce(
  model: string,
  req: ChatRequest,
  schema: JsonSchemaSpec | null
): Promise<string> {
  return withKeyRotation("gemini", async (apiKey) => {
    const url = `${GEMINI_BASE}/models/${model}:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;
    const generationConfig: Record<string, unknown> = {
      temperature: req.temperature ?? 0.5,
      maxOutputTokens: req.maxTokens ?? 2048,
      responseMimeType: "application/json",
    };
    if (schema) generationConfig.responseSchema = toGeminiSchema(schema.schema);

    const res = await fetchWithTimeout(
      url,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: req.system }] },
          contents: [{ role: "user", parts: [{ text: req.user }] }],
          generationConfig,
        }),
      },
      LLM_TIMEOUT_MS
    );
    const raw = await res.text();
    if (!res.ok) throw new AiHttpError("gemini", res.status, raw);

    const data = JSON.parse(raw) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    return (data.candidates?.[0]?.content?.parts ?? [])
      .map((part) => part.text ?? "")
      .join("");
  });
}

export async function geminiChatJson<T>(
  req: ChatRequest,
  schema: JsonSchemaSpec
): Promise<T> {
  return withModelFallback(GEMINI_MODELS, async (model) => {
    let raw: string;
    try {
      raw = await geminiOnce(model, req, schema);
    } catch (err) {
      // If the schema subset is rejected, retry with JSON mime type only.
      if (err instanceof AiHttpError && (err.status === 400 || err.status === 422)) {
        raw = await geminiOnce(model, req, null);
      } else {
        throw err;
      }
    }
    return parseJson<T>(raw);
  });
}

// ---------------------------------------------------------------------------
// Embeddings + similarity
// ---------------------------------------------------------------------------

export async function geminiEmbed(texts: string[]): Promise<number[][] | null> {
  if (texts.length === 0) return [];
  try {
    return await withModelFallback(GEMINI_EMBED_MODELS, async (model) =>
      withKeyRotation("gemini", async (apiKey) => {
        const url = `${GEMINI_BASE}/models/${model}:batchEmbedContents?key=${encodeURIComponent(
          apiKey
        )}`;
        const res = await fetchWithTimeout(
          url,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              requests: texts.map((text) => ({
                model: `models/${model}`,
                content: { parts: [{ text }] },
              })),
            }),
          },
          EMBED_TIMEOUT_MS
        );
        const raw = await res.text();
        if (!res.ok) throw new AiHttpError("gemini", res.status, raw);

        const data = JSON.parse(raw) as { embeddings?: { values?: number[] }[] };
        const vectors = (data.embeddings ?? []).map((item) => item.values ?? []);
        if (vectors.length !== texts.length) {
          throw new Error("Embedding response count mismatch");
        }
        return vectors;
      })
    );
  } catch (err) {
    console.error("geminiEmbed failed — similarity checks will be skipped:", err);
    return null;
  }
}

export function cosineSimilarity(a: number[], b: number[]): number {
  const length = Math.min(a.length, b.length);
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}
