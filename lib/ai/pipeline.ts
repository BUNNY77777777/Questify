// The full quiz-generation pipeline.
//
//   1. Scope      — derive a strict topic scope (domain/subtopics/excluded)
//   2. RAG        — retrieve grounding material about the topic
//   3. LLM        — draft questions as strict JSON, confined to the scope
//   4. Topic gate — remainder rejected if off-topic (keywords + embeddings + classifier)
//   5. Dedup      — exact-text dedup + embedding cosine similarity
//   6. Similarity — semantic check that options are relevant & distinct
//   7. NLI        — verify the marked answer isn't contradicted by the source
//   8. Eval       — automated quality scoring; drop weak questions
//
// The user's topic is the controlling source of truth. Off-topic candidates are
// rejected and re-drafted a limited number of times; if too few survive, the
// pipeline raises a clear error instead of filling the quiz with unrelated
// questions.

import {
  clampQuestionCount,
  DEFAULT_QUESTION_COUNT,
  MAX_QUESTIONS,
  type QuizQuestion,
} from "@/lib/rooms";
import {
  chatJson,
  cosineSimilarity,
  geminiEmbed,
  hasProvider,
  type ChatRequest,
  type JsonSchemaSpec,
} from "./providers";
import { retrieveContext, type RagSource } from "./rag";
import {
  buildTopicScope,
  classifyQuestionTopics,
  normalizeText,
  obviousTopicMismatch,
  TOPIC_RELEVANCE_HARD,
  TOPIC_RELEVANCE_SOFT,
  topicRelevanceScores,
  type TopicScope,
} from "./topic";
import type { Provider } from "./keys";

export interface PipelineQuestion extends QuizQuestion {
  explanation: string;
}

export interface QuizMeta {
  provider: string;
  grounded: boolean;
  generated: number;
  kept: number;
  duplicatesRemoved: number;
  similarityRemoved: number;
  entailmentRemoved: number;
  evalRemoved: number;
  /** Candidate questions thrown out by the strict topic gate. */
  topicRejected: number;
  /** Why the topic gate rejected candidates (capped for readability). */
  topicRejections: { question: string; reason: string }[];
  scope: {
    topic: string;
    domain: string;
    subtopics: string[];
    concepts: string[];
    excluded: string[];
    source: TopicScope["source"];
  };
  rounds: number;
  steps: string[];
  /** Set when this quiz was generated via Comeback Quest regeneration. */
  regeneratedFrom?: string;
  /** Root quiz id tying a comeback regeneration chain together. */
  comebackRootId?: string;
}

export interface QuizPipelineResult {
  questions: PipelineQuestion[];
  meta: QuizMeta;
  sources: RagSource[];
}

/** Raised when no question could be produced that stays inside the topic. */
export class TopicMismatchError extends Error {
  readonly topic: string;

  constructor(topic: string, detail: string) {
    super(
      `Could not build a quiz that stays strictly inside "${topic}" (${detail}). ` +
        "No unrelated questions were substituted."
    );
    this.name = "TopicMismatchError";
    this.topic = topic;
  }
}

export type QuizDifficulty = "easy" | "medium" | "hard";

export const DIFFICULTIES: QuizDifficulty[] = ["easy", "medium", "hard"];

export function normalizeDifficulty(value: unknown): QuizDifficulty {
  return value === "easy" || value === "hard" ? value : "medium";
}

// Quality floors for the automated evaluator.
const EVAL_FLOOR = 0.35;
const DUP_THRESHOLD = 0.9;
const OPTION_DUPLICATE_THRESHOLD = 0.97;
// How many times we may re-draft to replace rejected candidates.
const MAX_DRAFT_ROUNDS = 3;
// How many extra candidates to request per round (headroom for the topic gate).
const DRAFT_HEADROOM = 3;

interface RawQuestion {
  question?: unknown;
  options?: unknown;
  correctIndex?: unknown;
  explanation?: unknown;
}

// ---------------------------------------------------------------------------
// JSON schemas (structured outputs)
// ---------------------------------------------------------------------------

const GENERATION_SCHEMA: JsonSchemaSpec = {
  name: "quiz_questions",
  schema: {
    type: "object",
    properties: {
      questions: {
        type: "array",
        items: {
          type: "object",
          properties: {
            question: {
              type: "string",
              description: "A single, self-contained multiple-choice question.",
            },
            options: {
              type: "array",
              items: { type: "string" },
              description: "Exactly four distinct answer options.",
            },
            correctIndex: {
              type: "integer",
              description: "Index (0-3) of the correct option.",
            },
            explanation: {
              type: "string",
              description: "One or two sentences explaining why the answer is correct.",
            },
          },
          required: ["question", "options", "correctIndex", "explanation"],
          additionalProperties: false,
        },
      },
    },
    required: ["questions"],
    additionalProperties: false,
  },
};

const NLI_SCHEMA: JsonSchemaSpec = {
  name: "entailment_verdicts",
  schema: {
    type: "object",
    properties: {
      verdicts: {
        type: "array",
        items: {
          type: "object",
          properties: {
            index: { type: "integer" },
            label: {
              type: "string",
              enum: ["entail", "neutral", "contradict"],
            },
            confidence: { type: "number" },
          },
          required: ["index", "label", "confidence"],
          additionalProperties: false,
        },
      },
    },
    required: ["verdicts"],
    additionalProperties: false,
  },
};

const EVAL_SCHEMA: JsonSchemaSpec = {
  name: "question_scores",
  schema: {
    type: "object",
    properties: {
      scores: {
        type: "array",
        items: {
          type: "object",
          properties: {
            index: { type: "integer" },
            clarity: { type: "integer" },
            correctness: { type: "integer" },
            unambiguity: { type: "integer" },
            distractors: { type: "integer" },
            overall: { type: "number" },
            keep: { type: "boolean" },
          },
          required: [
            "index",
            "clarity",
            "correctness",
            "unambiguity",
            "distractors",
            "overall",
            "keep",
          ],
          additionalProperties: false,
        },
      },
    },
    required: ["scores"],
    additionalProperties: false,
  },
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function jumbleOptions(question: PipelineQuestion): PipelineQuestion {
  const correct = question.options[question.correctIndex];
  const options = shuffle(question.options);
  return {
    ...question,
    options,
    correctIndex: Math.max(0, options.indexOf(correct)),
  };
}

function normalizeRawQuestions(raw: unknown): PipelineQuestion[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item): PipelineQuestion[] => {
    if (!item || typeof item !== "object") return [];
    const record = item as RawQuestion;
    const question =
      typeof record.question === "string" ? record.question.trim() : "";
    const options = Array.isArray(record.options)
      ? record.options
          .filter((opt): opt is string => typeof opt === "string")
          .map((opt) => opt.trim())
          .filter(Boolean)
      : [];
    const correctIndex =
      typeof record.correctIndex === "number" ? record.correctIndex : -1;
    const explanation =
      typeof record.explanation === "string" ? record.explanation.trim() : "";

    const distinct = Array.from(new Set(options.map(normalizeText)));
    if (
      !question ||
      options.length < 2 ||
      options.length > 6 ||
      distinct.length !== options.length ||
      correctIndex < 0 ||
      correctIndex >= options.length
    ) {
      return [];
    }
    return [{ question, options, correctIndex, explanation }];
  });
}

/** Subtopics from the scope that no accepted question touches yet. */
function uncoveredSubtopics(
  scope: TopicScope,
  accepted: PipelineQuestion[]
): string[] {
  if (scope.subtopics.length === 0) return [];
  const covered = normalizeText(
    accepted.map((item) => `${item.question} ${item.options.join(" ")}`).join(" ")
  );
  return scope.subtopics.filter((subtopic) => {
    const tokens = normalizeText(subtopic)
      .split(" ")
      .filter((token) => token.length > 4);
    if (tokens.length === 0) return !covered.includes(normalizeText(subtopic));
    return !tokens.some((token) => covered.includes(token));
  });
}

// ---------------------------------------------------------------------------
// Stage 3 — drafting inside the scope
// ---------------------------------------------------------------------------

const GENERATION_SYSTEM =
  "You are an expert assessment author who writes accurate, unambiguous " +
  "multiple-choice questions strictly about the requested topic. You never " +
  "drift into other subjects. You always reply with valid JSON that matches " +
  "the requested schema exactly.";

function buildGenerationPrompt(
  scope: TopicScope,
  count: number,
  difficulty: QuizDifficulty,
  context: string,
  avoid: string[],
  cover: string[]
): string {
  const lines = [
    "Write a multiple-choice quiz.",
    "",
    `QUIZ TOPIC (fixed — never change, never broaden): "${scope.topic}"`,
    `SUBJECT DOMAIN: ${scope.domain}`,
  ];

  if (scope.subtopics.length) {
    lines.push(`IN-SCOPE SUBTOPICS: ${scope.subtopics.join("; ")}`);
  }
  if (scope.concepts.length) {
    lines.push(`IN-SCOPE CONCEPTS / TERMINOLOGY: ${scope.concepts.join("; ")}`);
  }
  if (scope.excluded.length) {
    lines.push(`OUT OF SCOPE — NEVER reference these: ${scope.excluded.join("; ")}`);
  }

  lines.push(
    "",
    "TASK",
    `Write exactly ${count} ${difficulty}-difficulty questions that a teacher of ` +
      `"${scope.topic}" would accept as part of a test on "${scope.topic}".`,
    "",
    "HARD RULES",
    `1. Every question must be answerable from the in-scope subtopics and concepts above.`,
    `2. Never write a general-knowledge, trivia, or other-subject question.`,
    `3. Never change, broaden or reinterpret the topic.`,
    `4. All four options must come from the same subject domain as the question; ` +
      `distractors must be plausible but clearly wrong to a subject expert.`,
    `5. Exactly one correct option. No "all of the above".`,
    `6. No duplicate or near-duplicate questions.`,
    `7. Give a one-sentence explanation of why the correct option is right.`
  );

  if (cover.length) {
    lines.push(
      "",
      `Prefer these subtopics that are not covered yet: ${cover.join("; ")}`
    );
  }
  if (avoid.length) {
    lines.push(
      "",
      "Do NOT repeat or reword any of these already-used questions:",
      ...avoid.slice(0, 20).map((question) => `- ${question}`)
    );
  }
  if (context) {
    lines.push(
      "",
      "REFERENCE MATERIAL (retrieved for this exact topic — use it to keep facts",
      "accurate, and do not introduce facts it does not support):",
      context
    );
  }

  return lines.join("\n");
}

async function draftQuestions(
  scope: TopicScope,
  count: number,
  difficulty: QuizDifficulty,
  context: string,
  avoid: string[],
  cover: string[]
): Promise<{ questions: PipelineQuestion[]; provider: Provider | null }> {
  const req: ChatRequest = {
    system: GENERATION_SYSTEM,
    user: buildGenerationPrompt(scope, count, difficulty, context, avoid, cover),
    temperature: 0.5,
    maxTokens: 3000,
  };

  for (const provider of ["groq", "gemini"] as Provider[]) {
    if (!hasProvider(provider)) continue;
    try {
      const result =
        provider === "groq"
          ? await chatJson<{ questions?: RawQuestion[] }>(req, GENERATION_SCHEMA, ["groq"])
          : await chatJson<{ questions?: RawQuestion[] }>(req, GENERATION_SCHEMA, ["gemini"]);
      const questions = normalizeRawQuestions(result?.questions);
      if (questions.length > 0) {
        return { questions, provider };
      }
    } catch (err) {
      console.error(`[ai] drafting with ${provider} failed:`, err);
    }
  }
  return { questions: [], provider: null };
}

// ---------------------------------------------------------------------------
// Stage 4 — the strict topic gate
// ---------------------------------------------------------------------------

interface TopicGateResult {
  kept: PipelineQuestion[];
  rejections: { question: string; reason: string }[];
}

async function applyTopicGate(
  questions: PipelineQuestion[],
  scope: TopicScope
): Promise<TopicGateResult> {
  if (questions.length === 0) return { kept: [], rejections: [] };

  const rejected: (string | null)[] = questions.map(() => null);

  // (a) Deterministic keyword/entity guard — always available.
  questions.forEach((item, index) => {
    const reason = obviousTopicMismatch(item.question, scope);
    if (reason) rejected[index] = reason;
  });

  // (b) Embedding relevance against the scope.
  const relevance = await topicRelevanceScores(scope, questions);
  if (relevance) {
    questions.forEach((_, index) => {
      if (rejected[index]) return;
      const score = relevance[index];
      if (score == null) return;
      if (score < TOPIC_RELEVANCE_HARD) {
        rejected[index] = `semantic relevance to "${scope.topic}" is ${score.toFixed(
          2
        )} (below the ${TOPIC_RELEVANCE_HARD} floor)`;
      }
    });
  }

  // (c) LLM topic classification — authoritative.
  const verdicts = await classifyQuestionTopics(scope, questions);
  questions.forEach((_, index) => {
    const verdict = verdicts.get(index);
    if (!verdict) return;
    if (!verdict.inScope) {
      rejected[index] =
        verdict.reason ||
        `the classifier filed it under "${verdict.subject || "another subject"}"`;
    }
  });

  // (d) Borderline embeddings only count when no classifier verdict exists.
  if (relevance) {
    questions.forEach((_, index) => {
      if (rejected[index] || verdicts.has(index)) return;
      const score = relevance[index];
      if (score != null && score < TOPIC_RELEVANCE_SOFT) {
        rejected[index] = `weak relevance to "${scope.topic}" (${score.toFixed(2)})`;
      }
    });
  }

  const kept: PipelineQuestion[] = [];
  const rejections: { question: string; reason: string }[] = [];
  questions.forEach((item, index) => {
    const reason = rejected[index];
    if (reason) rejections.push({ question: item.question, reason });
    else kept.push(item);
  });

  return { kept, rejections };
}

// ---------------------------------------------------------------------------
// The pipeline
// ---------------------------------------------------------------------------

export async function generateQuiz(
  rawTopic: string,
  rawCount?: unknown,
  rawDifficulty?: unknown,
  avoidQuestions: string[] = []
): Promise<QuizPipelineResult> {
  const topic = (rawTopic ?? "").toString().trim().slice(0, 80) || "General Knowledge";
  const target = clampQuestionCount(rawCount ?? DEFAULT_QUESTION_COUNT);
  const difficulty = normalizeDifficulty(rawDifficulty);

  const steps: string[] = [];
  let duplicatesRemoved = 0;
  let similarityRemoved = 0;
  let entailmentRemoved = 0;
  let evalRemoved = 0;
  let topicRejected = 0;
  const topicRejections: { question: string; reason: string }[] = [];

  // 1. Scope — what the quiz is allowed to contain.
  const scope = await buildTopicScope(topic, difficulty);
  steps.push(
    scope.source === "llm"
      ? `Scoped "${topic}" → ${scope.domain} (${scope.subtopics.length} subtopics)`
      : `No model available for scoping — using "${topic}" verbatim`
  );

  // 2. RAG grounding (query the topic verbatim, never a broadened version).
  const rag = await retrieveContext(topic);
  const grounded = rag.context.length > 0;
  steps.push(
    grounded
      ? `Retrieved ${rag.sources.length} grounding source(s)`
      : "No grounding material found — using model knowledge"
  );

  // 3 + 4. Draft, then reject anything outside the topic; retry with replacements.
  // `avoidQuestions` (e.g. the questions from a previous attempt at the same
  // topic) are pre-seeded as "already seen" so a regenerated quiz never repeats
  // them, even if the model forgets the instruction.
  const accepted: PipelineQuestion[] = [];
  const seenText = new Set<string>(
    avoidQuestions.map((question) => normalizeText(question))
  );
  let usedProvider: Provider | null = null;
  let draftedTotal = 0;
  let rounds = 0;

  for (let round = 0; round < MAX_DRAFT_ROUNDS; round += 1) {
    const missing = target - accepted.length;
    if (missing <= 0) break;
    rounds += 1;

    const want = Math.min(MAX_QUESTIONS, missing + DRAFT_HEADROOM);
    const draft = await draftQuestions(
      scope,
      want,
      difficulty,
      rag.context,
      [...avoidQuestions, ...accepted.map((item) => item.question)],
      uncoveredSubtopics(scope, accepted)
    );
    if (round === 0) usedProvider = draft.provider;
    if (draft.questions.length === 0) break;

    const fresh: PipelineQuestion[] = [];
    for (const item of draft.questions) {
      const key = normalizeText(item.question);
      if (seenText.has(key)) {
        duplicatesRemoved += 1;
        continue;
      }
      seenText.add(key);
      fresh.push(item);
    }
    draftedTotal += fresh.length;
    if (fresh.length === 0) break;

    const gate = await applyTopicGate(fresh, scope);
    accepted.push(...gate.kept);
    topicRejected += gate.rejections.length;
    topicRejections.push(...gate.rejections);

    if (gate.rejections.length > 0) {
      steps.push(
        `Round ${rounds}: rejected ${gate.rejections.length} off-topic question(s), kept ${gate.kept.length}`
      );
    }
  }

  if (draftedTotal > 0) {
    steps.push(`Drafted ${draftedTotal} on-scope candidate question(s)`);
  }

  if (topicRejections.length > 0) {
    steps.push(
      `Topic gate blocked ${topicRejected} question(s) that were not about "${topic}"`
    );
  }

  if (accepted.length === 0) {
    throw new TopicMismatchError(
      topic,
      usedProvider
        ? "every generated question fell outside the topic"
        : "no question generator was available"
    );
  }

  // 5. Embeddings → near-duplicate dedup (including against avoidQuestions) + option distinctness.
  let questions = accepted;
  const blocks: { base: number; optionCount: number }[] = [];
  const embedInput: string[] = [];
  for (const item of accepted) {
    const base = embedInput.length;
    embedInput.push(item.question);
    for (const option of item.options) embedInput.push(option);
    blocks.push({ base, optionCount: item.options.length });
  }

  // Stay within Gemini batchEmbedContents limits (<= 100 items per call).
  const avoidEmbedBudget = Math.max(0, 95 - embedInput.length);
  const avoidForEmbed = Array.from(
    new Set(avoidQuestions.map((q) => q.trim()).filter(Boolean))
  ).slice(0, Math.min(20, avoidEmbedBudget));
  const avoidBase = embedInput.length;
  embedInput.push(...avoidForEmbed);

  const vectors = await geminiEmbed(embedInput);
  // These stay index-aligned with the surviving `questions` array below, since
  // filtering reshuffles the original `accepted` indices.
  let survivorRelevance: (number | null)[] = [];
  let survivorDistinct: number[] = [];

  if (vectors && vectors.length === embedInput.length) {
    const avoidVectors =
      avoidForEmbed.length > 0 ? vectors.slice(avoidBase) : [];
    const keptQuestionVectors: number[][] = [];
    const survivors: PipelineQuestion[] = [];

    accepted.forEach((item, index) => {
      const block = blocks[index];
      const questionVector = vectors[block.base];
      const optionVectors = vectors.slice(
        block.base + 1,
        block.base + 1 + block.optionCount
      );

      const maxToAvoid = avoidVectors.reduce(
        (max, vec) => Math.max(max, cosineSimilarity(questionVector, vec)),
        0
      );
      if (maxToAvoid >= DUP_THRESHOLD) {
        duplicatesRemoved += 1;
        return;
      }

      const maxToKept = keptQuestionVectors.reduce(
        (max, vec) => Math.max(max, cosineSimilarity(questionVector, vec)),
        0
      );
      if (maxToKept >= DUP_THRESHOLD) {
        duplicatesRemoved += 1;
        return;
      }

      let maxPair = 0;
      for (let i = 0; i < optionVectors.length; i += 1) {
        for (let j = i + 1; j < optionVectors.length; j += 1) {
          maxPair = Math.max(maxPair, cosineSimilarity(optionVectors[i], optionVectors[j]));
        }
      }
      if (maxPair >= OPTION_DUPLICATE_THRESHOLD) {
        similarityRemoved += 1;
        return;
      }

      const correctVector = optionVectors[item.correctIndex];
      survivorRelevance.push(
        correctVector ? cosineSimilarity(questionVector, correctVector) : null
      );
      survivorDistinct.push(maxPair);

      keptQuestionVectors.push(questionVector);
      survivors.push(item);
    });

    if (duplicatesRemoved > 0 || similarityRemoved > 0) {
      steps.push(
        `Semantic filters removed ${duplicatesRemoved} duplicate(s) and ${similarityRemoved} option clash(es)`
      );
    }
    questions = survivors;
  } else {
    survivorRelevance = [];
    survivorDistinct = [];
    steps.push("Embeddings unavailable — skipped similarity checks");
  }

  // 6. NLI — verify each marked answer against the grounding source.
  const verdicts = new Map<number, "entail" | "neutral" | "contradict">();
  if (grounded && questions.length > 0 && (hasProvider("gemini") || hasProvider("groq"))) {
    const user = [
      "You are a strict natural-language-inference engine. For every numbered item,",
      "decide whether the CLAIMED ANSWER is supported by the SOURCE.",
      "",
      "SOURCE:",
      rag.context,
      "",
      "ITEMS:",
      ...questions.map(
        (item, index) =>
          `${index}. QUESTION: ${item.question} | CLAIMED ANSWER: ${
            item.options[item.correctIndex]
          }`
      ),
      "",
      'Label each: "entail" (supported), "contradict" (refuted), "neutral" (not stated).',
    ].join("\n");

    const result = await chatJson<{
      verdicts?: { index?: number; label?: string }[];
    }>({ system: "You output only valid JSON.", user, temperature: 0 }, NLI_SCHEMA, [
      "gemini",
      "groq",
    ]);

    for (const entry of result?.verdicts ?? []) {
      if (typeof entry.index !== "number") continue;
      const label =
        entry.label === "entail" || entry.label === "contradict"
          ? entry.label
          : "neutral";
      verdicts.set(entry.index, label);
    }
    steps.push("Verified answers against the source material");
  }

  // 7. Automated evaluation.
  const evals = new Map<number, { overall: number; keep: boolean }>();
  if (questions.length > 0 && (hasProvider("gemini") || hasProvider("groq"))) {
    const user = [
      "You are a rigorous quiz-quality evaluator. Score every numbered question:",
      "- clarity 0-10 (unambiguous, self-contained)",
      "- correctness 0-10 (the marked answer is definitely right)",
      "- unambiguity 0-10 (no second defensible answer)",
      "- distractors 0-10 (plausible but wrong)",
      "- overall 0-10 (overall shippable quality)",
      "- keep: true only if good enough to show to a user",
      "",
      "ITEMS:",
      ...questions.map(
        (item, index) =>
          `${index}. ${item.question} [correct: ${item.options[item.correctIndex]}]`
      ),
    ].join("\n");

    const result = await chatJson<{
      scores?: { index?: number; overall?: number; keep?: boolean }[];
    }>({ system: "You output only valid JSON.", user, temperature: 0 }, EVAL_SCHEMA, [
      "groq",
      "gemini",
    ]);

    for (const entry of result?.scores ?? []) {
      if (typeof entry.index !== "number") continue;
      evals.set(entry.index, {
        overall: typeof entry.overall === "number" ? entry.overall : 5,
        keep: entry.keep !== false,
      });
    }
    steps.push("Scored question quality");
  }

  // Rank & select — never padded with questions from another topic.
  const ranked = questions.map((item, index) => {
    const label = verdicts.get(index) ?? "neutral";
    const evaluation = evals.get(index);
    const overall = (evaluation?.overall ?? 6) / 10;
    const entailmentScore = label === "entail" ? 1 : label === "contradict" ? 0 : 0.55;
    const relevance = survivorRelevance[index];
    const relevanceScore =
      typeof relevance === "number"
        ? Math.max(0, Math.min(1, (relevance - 0.2) / 0.6))
        : 0.6;
    const distinctScore = 1 - (survivorDistinct[index] ?? 0);

    const score =
      0.5 * overall + 0.25 * entailmentScore + 0.15 * relevanceScore + 0.1 * distinctScore;

    const contradicted = label === "contradict";
    const weak = overall < EVAL_FLOOR || evaluation?.keep === false;

    return { item, score, contradicted, weak };
  });

  const kept: PipelineQuestion[] = [];
  for (const entry of [...ranked].sort((a, b) => b.score - a.score)) {
    if (entry.contradicted) {
      entailmentRemoved += 1;
      continue;
    }
    if (entry.weak && ranked.length - (entailmentRemoved + evalRemoved) > target) {
      evalRemoved += 1;
      continue;
    }
    kept.push(entry.item);
    if (kept.length >= target) break;
  }

  if (entailmentRemoved > 0 || evalRemoved > 0) {
    steps.push(
      `Quality gate removed ${entailmentRemoved} contradicted + ${evalRemoved} weak question(s)`
    );
  }

  const finalQuestions = kept.map(jumbleOptions);

  if (finalQuestions.length === 0) {
    throw new TopicMismatchError(
      topic,
      "every candidate failed factuality or quality checks"
    );
  }
  if (finalQuestions.length < target) {
    // Deliberately short rather than padded with off-topic filler.
    steps.push(
      `Returning ${finalQuestions.length} of ${target} requested question(s) rather than padding with unrelated content`
    );
  }

  return {
    questions: finalQuestions,
    sources: rag.sources,
    meta: {
      provider: usedProvider ?? "none",
      grounded,
      generated: draftedTotal,
      kept: finalQuestions.length,
      duplicatesRemoved,
      similarityRemoved,
      entailmentRemoved,
      evalRemoved,
      topicRejected,
      topicRejections: topicRejections.slice(0, 8),
      scope: {
        topic: scope.topic,
        domain: scope.domain,
        subtopics: scope.subtopics,
        concepts: scope.concepts,
        excluded: scope.excluded,
        source: scope.source,
      },
      rounds,
      steps,
    },
  };
}
