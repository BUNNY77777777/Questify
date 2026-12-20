// Topic scoping + strict relevance validation.
//
// The user's input is the single source of truth for what a quiz may contain.
// Nothing in this module ever substitutes, broadens or reinterprets the topic:
// every helper either validates against the topic or reports a mismatch.
//
// Signals, in order of trust:
//   1. Keyword/entity guard   — deterministic, always available, high precision
//   2. Embedding relevance    — semantic similarity against the topic scope
//   3. LLM topic classifier   — authoritative "does this belong to the topic?"
//
// NLI (in ./pipeline) still does the separate fact-checking job.

import {
  chatJson,
  cosineSimilarity,
  geminiEmbed,
  type JsonSchemaSpec,
} from "./providers";

export interface TopicScope {
  /** Verbatim user input — never rewritten by any model. */
  topic: string;
  domain: string;
  subtopics: string[];
  concepts: string[];
  excluded: string[];
  source: "llm" | "heuristic";
}

// ---------------------------------------------------------------------------
// Text helpers
// ---------------------------------------------------------------------------

export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const STOPWORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "into", "about", "what",
  "which", "when", "where", "who", "how", "why", "are", "was", "were", "does",
  "did", "can", "could", "should", "would", "will", "its", "their", "them",
  "than", "then", "there", "these", "those", "your", "you", "all", "any",
  "not", "but", "his", "her", "one", "two", "has", "have", "been", "more",
  "most", "such", "only", "also", "used", "using", "use",
]);

function cleanList(value: unknown, limit: number): string[] {
  if (!Array.isArray(value)) return [];
  return Array.from(
    new Set(
      value
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.trim())
        .filter(Boolean)
    )
  ).slice(0, limit);
}

/** Normalized text of everything that IS inside the scope. */
export function scopeText(scope: TopicScope): string {
  return normalizeText(
    [scope.topic, scope.domain, ...scope.subtopics, ...scope.concepts].join(" ")
  );
}

export function scopeVocabulary(scope: TopicScope): Set<string> {
  return new Set(
    scopeText(scope)
      .split(" ")
      .filter((word) => word.length > 2 && !STOPWORDS.has(word))
  );
}

// ---------------------------------------------------------------------------
// Stage 1 — identify the topic scope
// ---------------------------------------------------------------------------

const SCOPE_SCHEMA: JsonSchemaSpec = {
  name: "topic_scope",
  schema: {
    type: "object",
    properties: {
      domain: {
        type: "string",
        description: "The single subject domain the topic belongs to.",
      },
      subtopics: {
        type: "array",
        items: { type: "string" },
        description: "4-8 subtopics that sit squarely inside the topic.",
      },
      concepts: {
        type: "array",
        items: { type: "string" },
        description: "6-12 key terms/concepts used inside the topic.",
      },
      excluded: {
        type: "array",
        items: { type: "string" },
        description: "4-8 clearly unrelated subjects that must never appear.",
      },
    },
    required: ["domain", "subtopics", "concepts", "excluded"],
    additionalProperties: false,
  },
};

const SCOPE_SYSTEM =
  "You are a curriculum designer who draws tight boundaries around a quiz " +
  "topic. You reply with valid JSON only.";

export async function buildTopicScope(
  topic: string,
  difficulty: string
): Promise<TopicScope> {
  const user = [
    `QUIZ TOPIC (fixed, must not be changed or broadened): "${topic}"`,
    `Intended difficulty: ${difficulty}`,
    "",
    "Define the exact scope a quiz on this topic is allowed to cover.",
    "- domain: the single subject domain this topic belongs to.",
    "- subtopics: 4-8 subtopics that are squarely inside the topic.",
    "- concepts: 6-12 key terms or concepts that appear inside the topic.",
    "- excluded: 4-8 clearly unrelated subjects that must NEVER appear.",
    "",
    "Be narrow and specific. A broad topic is not permission to include other",
    "subjects. Anything that is not genuinely part of the topic is excluded.",
  ].join("\n");

  const result = await chatJson<{
    domain?: unknown;
    subtopics?: unknown;
    concepts?: unknown;
    excluded?: unknown;
  }>({ system: SCOPE_SYSTEM, user, temperature: 0, maxTokens: 800 }, SCOPE_SCHEMA, [
    "groq",
    "gemini",
  ]);

  const subtopics = cleanList(result?.subtopics, 8);
  if (result && typeof result.domain === "string" && result.domain.trim() && subtopics.length > 0) {
    return {
      topic,
      domain: result.domain.trim().slice(0, 120),
      subtopics,
      concepts: cleanList(result?.concepts, 12),
      excluded: cleanList(result?.excluded, 8),
      source: "llm",
    };
  }

  // Heuristic fallback: the topic text alone. This keeps the keyword guard and
  // the prompt working (narrower, never broader) when no model is reachable.
  return {
    topic,
    domain: topic,
    subtopics: [],
    concepts: [],
    excluded: [],
    source: "heuristic",
  };
}

// ---------------------------------------------------------------------------
// Stage 2a — deterministic keyword / entity guard
// ---------------------------------------------------------------------------

// Curated, high-precision terms from school subjects that are plainly unrelated
// to a technical/product topic. Used only to catch obvious subject mismatches,
// never as the sole relevance test.
const OFF_TOPIC_DOMAINS: Record<string, string[]> = {
  astronomy: [
    "solar system", "planet", "orbit", "galaxy", "telescope", "astronaut",
    "asteroid", "comet", "nebula", "light year", "big bang",
  ],
  geography: [
    "continent", "ocean", "capital of", "river", "mountain range", "desert",
    "everest", "sahara", "amazon rainforest", "hemisphere", "peninsula",
  ],
  history: [
    "world war", "cold war", "napoleon", "renaissance", "ancient egypt",
    "roman empire", "mughal", "declaration of independence", "1918", "1945",
  ],
  biology: [
    "mitochondria", "photosynthesis", "dna", "chromosome", "enzyme",
    "organelle", "blood type", "bacteria", "nucleus of a cell",
  ],
  chemistry: [
    "periodic table", "chemical symbol", "valence electron", "hydrocarbon",
    "molar mass", "covalent bond",
  ],
  artAndLiterature: [
    "mona lisa", "shakespeare", "painter", "sculpture", "novelist",
    "poem", "renaissance painting",
  ],
  sports: [
    "world cup", "olympic", "cricket", "football club", "basketball",
    "grand slam",
  ],
};

/**
 * Returns a human-readable reason when a question is obviously about a
 * different school subject than the requested topic, otherwise null.
 */
export function obviousTopicMismatch(
  question: string,
  scope: TopicScope
): string | null {
  const q = normalizeText(question);
  if (!q) return null;

  const inScope = scopeText(scope);
  const vocabulary = scopeVocabulary(scope);

  // If the question already uses the topic's own terminology, leave it to the
  // semantic + classifier stages.
  if (q.split(" ").some((token) => vocabulary.has(token))) return null;

  for (const [domain, terms] of Object.entries(OFF_TOPIC_DOMAINS)) {
    const matched = terms.find((term) => q.includes(term));
    if (!matched) continue;
    // The term (or the whole domain) is part of the requested topic → fine.
    if (inScope.includes(matched)) return null;
    if (terms.some((term) => inScope.includes(term))) return null;
    return `it is a ${domain} question, which is outside "${scope.topic}"`;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Stage 2b — embedding relevance
// ---------------------------------------------------------------------------

function envThreshold(name: string, fallback: number): number {
  const raw = Number(process.env[name]);
  return Number.isFinite(raw) && raw > 0 && raw < 1 ? raw : fallback;
}

/** Clearly unrelated → reject outright. Configurable via TOPIC_RELEVANCE_HARD. */
export const TOPIC_RELEVANCE_HARD = envThreshold("TOPIC_RELEVANCE_HARD", 0.22);
/** Borderline → reject only when no classifier verdict is available. */
export const TOPIC_RELEVANCE_SOFT = envThreshold("TOPIC_RELEVANCE_SOFT", 0.34);

/**
 * Max cosine similarity between each question and any in-scope term.
 * Returns null when embeddings are unavailable (no Gemini key / API error).
 */
export async function topicRelevanceScores(
  scope: TopicScope,
  questions: { question: string }[]
): Promise<(number | null)[] | null> {
  const terms = [scope.topic, scope.domain, ...scope.subtopics, ...scope.concepts]
    .map((term) => term.trim())
    .filter(Boolean)
    .slice(0, 24);

  if (terms.length === 0 || questions.length === 0) return null;

  const inputs = [...terms, ...questions.map((item) => item.question)];
  const vectors = await geminiEmbed(inputs);
  if (!vectors || vectors.length !== inputs.length) return null;

  const termVectors = vectors.slice(0, terms.length);

  return questions.map((_, index) => {
    const questionVector = vectors[terms.length + index];
    if (!questionVector) return null;
    return termVectors.reduce(
      (max, termVector) => Math.max(max, cosineSimilarity(questionVector, termVector)),
      0
    );
  });
}

// ---------------------------------------------------------------------------
// Stage 2c — LLM topic classification
// ---------------------------------------------------------------------------

const CLASSIFY_SCHEMA: JsonSchemaSpec = {
  name: "topic_verdicts",
  schema: {
    type: "object",
    properties: {
      items: {
        type: "array",
        items: {
          type: "object",
          properties: {
            index: { type: "integer" },
            inScope: {
              type: "boolean",
              description: "True only if the question belongs to the requested topic.",
            },
            subject: { type: "string" },
            reason: {
              type: "string",
              description: "Short reason, especially when inScope is false.",
            },
          },
          required: ["index", "inScope", "subject", "reason"],
          additionalProperties: false,
        },
      },
    },
    required: ["items"],
    additionalProperties: false,
  },
};

const CLASSIFY_SYSTEM =
  "You are a strict curriculum guard for a quiz app. You reject anything that " +
  "does not belong to the exact requested topic. You reply with valid JSON only.";

export interface TopicVerdict {
  inScope: boolean;
  subject: string;
  reason: string;
}

export async function classifyQuestionTopics(
  scope: TopicScope,
  questions: { question: string }[]
): Promise<Map<number, TopicVerdict>> {
  const verdicts = new Map<number, TopicVerdict>();
  if (questions.length === 0) return verdicts;

  const user = [
    `QUIZ TOPIC (exact): "${scope.topic}"`,
    `SUBJECT DOMAIN: ${scope.domain}`,
    scope.subtopics.length ? `IN-SCOPE SUBTOPICS: ${scope.subtopics.join("; ")}` : "",
    scope.concepts.length ? `IN-SCOPE CONCEPTS: ${scope.concepts.join("; ")}` : "",
    scope.excluded.length ? `MUST NEVER APPEAR: ${scope.excluded.join("; ")}` : "",
    "",
    "For every numbered question below, decide whether it belongs to this exact",
    "topic scope.",
    "IN SCOPE means a subject teacher of this topic would accept the question as",
    "part of a test on it. A factually correct question from another subject, or",
    "generic trivia that could be asked about anything, is OUT OF SCOPE.",
    "Do not be generous. When in doubt, mark it out of scope.",
    "",
    "QUESTIONS:",
    ...questions.map((item, index) => `${index}. ${item.question}`),
    "",
    "Return one verdict per question, using the same index.",
  ]
    .filter(Boolean)
    .join("\n");

  const result = await chatJson<{ items?: { index?: unknown; inScope?: unknown; subject?: unknown; reason?: unknown }[] }>(
    { system: CLASSIFY_SYSTEM, user, temperature: 0, maxTokens: 1500 },
    CLASSIFY_SCHEMA,
    ["groq", "gemini"]
  );

  for (const item of result?.items ?? []) {
    if (typeof item.index !== "number" || item.index < 0 || item.index >= questions.length) {
      continue;
    }
    verdicts.set(item.index, {
      inScope: item.inScope !== false,
      subject: typeof item.subject === "string" ? item.subject : "",
      reason: typeof item.reason === "string" ? item.reason : "",
    });
  }

  return verdicts;
}
