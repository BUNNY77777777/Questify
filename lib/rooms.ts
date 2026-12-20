// Shared helpers + local question bank for the multiplayer Quiz Room feature.

export type RoomStatus = "waiting" | "active" | "finished";

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
}

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 4;
export const MIN_QUESTIONS = 3;
export const MAX_QUESTIONS = 10;
export const DEFAULT_QUESTION_COUNT = 5;

// Excludes easily confused characters (0/O, 1/I) so codes are readable aloud.
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateRoomCode(length = 6): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let code = "";
  for (let i = 0; i < length; i += 1) {
    code += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return code;
}

export function normalizeRoomCode(value: string): string {
  return value.trim().toUpperCase();
}

export function clampQuestionCount(value: unknown): number {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) return DEFAULT_QUESTION_COUNT;
  return Math.min(MAX_QUESTIONS, Math.max(MIN_QUESTIONS, Math.round(parsed)));
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function jumbleOptions(question: QuizQuestion): QuizQuestion {
  const correct = question.options[question.correctIndex];
  const options = shuffle(question.options);
  return {
    question: question.question,
    options,
    correctIndex: Math.max(0, options.indexOf(correct)),
  };
}

const QUESTION_BANK: Record<string, QuizQuestion[]> = {
  "General Knowledge": [
    {
      question: "Which planet is known as the Red Planet?",
      options: ["Venus", "Mars", "Jupiter", "Mercury"],
      correctIndex: 1,
    },
    {
      question: "How many continents are there on Earth?",
      options: ["5", "6", "7", "8"],
      correctIndex: 2,
    },
    {
      question: "Which is the largest ocean on Earth?",
      options: ["Atlantic", "Indian", "Arctic", "Pacific"],
      correctIndex: 3,
    },
    {
      question: "Which gas do plants primarily absorb?",
      options: ["Oxygen", "Carbon dioxide", "Nitrogen", "Hydrogen"],
      correctIndex: 1,
    },
    {
      question: "What currency is used in Japan?",
      options: ["Won", "Yen", "Yuan", "Ringgit"],
      correctIndex: 1,
    },
    {
      question: "Who painted the Mona Lisa?",
      options: ["Van Gogh", "Picasso", "Leonardo da Vinci", "Michelangelo"],
      correctIndex: 2,
    },
  ],
  Science: [
    {
      question: "What is the chemical symbol for gold?",
      options: ["Ag", "Au", "Gd", "Go"],
      correctIndex: 1,
    },
    {
      question: "Which force keeps planets in orbit around the Sun?",
      options: ["Magnetism", "Gravity", "Friction", "Tension"],
      correctIndex: 1,
    },
    {
      question: "Which organelle is known as the powerhouse of the cell?",
      options: ["Nucleus", "Ribosome", "Mitochondria", "Chloroplast"],
      correctIndex: 2,
    },
    {
      question: "At what temperature (°C) does water boil at sea level?",
      options: ["50", "90", "100", "120"],
      correctIndex: 2,
    },
    {
      question: "Which blood type is the universal donor?",
      options: ["O negative", "AB positive", "A positive", "B negative"],
      correctIndex: 0,
    },
    {
      question: "What is the approximate speed of light in a vacuum (km/s)?",
      options: ["3,000", "30,000", "300,000", "3,000,000"],
      correctIndex: 2,
    },
  ],
  Technology: [
    {
      question: "What does CPU stand for?",
      options: [
        "Central Processing Unit",
        "Computer Personal Unit",
        "Central Program Utility",
        "Control Processing Unit",
      ],
      correctIndex: 0,
    },
    {
      question: "Which language is primarily used to style web pages?",
      options: ["HTML", "CSS", "SQL", "Python"],
      correctIndex: 1,
    },
    {
      question: "What does HTTP stand for?",
      options: [
        "HyperText Transfer Protocol",
        "High Transfer Text Protocol",
        "HyperText Transmission Process",
        "Host Transfer Type Protocol",
      ],
      correctIndex: 0,
    },
    {
      question: "Which company primarily develops the Android OS?",
      options: ["Apple", "Google", "Microsoft", "Samsung"],
      correctIndex: 1,
    },
    {
      question: "What does RAM stand for?",
      options: [
        "Read Access Memory",
        "Random Access Memory",
        "Rapid Allocation Memory",
        "Runtime Active Memory",
      ],
      correctIndex: 1,
    },
    {
      question: "Which protocol secures web traffic with encryption?",
      options: ["FTP", "HTTPS", "SMTP", "Telnet"],
      correctIndex: 1,
    },
  ],
  Mathematics: [
    {
      question: "What is the value of π rounded to two decimals?",
      options: ["3.14", "3.41", "2.72", "1.62"],
      correctIndex: 0,
    },
    {
      question: "What is 15% of 200?",
      options: ["20", "25", "30", "35"],
      correctIndex: 2,
    },
    {
      question: "Which of these numbers is prime?",
      options: ["21", "27", "29", "33"],
      correctIndex: 2,
    },
    {
      question: "What is the square root of 144?",
      options: ["11", "12", "13", "14"],
      correctIndex: 1,
    },
    {
      question: "What is 7 × 8?",
      options: ["54", "56", "58", "64"],
      correctIndex: 1,
    },
    {
      question: "The interior angles of a triangle sum to how many degrees?",
      options: ["90", "180", "270", "360"],
      correctIndex: 1,
    },
  ],
  History: [
    {
      question: "In which year did World War II end?",
      options: ["1918", "1939", "1945", "1950"],
      correctIndex: 2,
    },
    {
      question: "Who was the first President of the United States?",
      options: ["Lincoln", "Washington", "Jefferson", "Adams"],
      correctIndex: 1,
    },
    {
      question: "The Great Wall is located in which country?",
      options: ["India", "China", "Japan", "Korea"],
      correctIndex: 1,
    },
    {
      question: "Which ancient civilization built the pyramids of Giza?",
      options: ["Roman", "Greek", "Egyptian", "Persian"],
      correctIndex: 2,
    },
    {
      question: "Who primarily wrote the US Declaration of Independence?",
      options: ["Franklin", "Jefferson", "Madison", "Hamilton"],
      correctIndex: 1,
    },
    {
      question: "The Renaissance began in which country?",
      options: ["France", "Italy", "England", "Spain"],
      correctIndex: 1,
    },
  ],
  Geography: [
    {
      question: "What is the capital of France?",
      options: ["Rome", "Madrid", "Paris", "Berlin"],
      correctIndex: 2,
    },
    {
      question: "Which is the largest hot desert in the world?",
      options: ["Sahara", "Gobi", "Kalahari", "Mojave"],
      correctIndex: 0,
    },
    {
      question: "Mount Everest lies in which mountain range?",
      options: ["Andes", "Alps", "Himalayas", "Rockies"],
      correctIndex: 2,
    },
    {
      question: "Which river is generally considered the longest in the world?",
      options: ["Amazon", "Nile", "Yangtze", "Mississippi"],
      correctIndex: 1,
    },
    {
      question: "The Sahara Desert is on which continent?",
      options: ["Asia", "Africa", "Australia", "South America"],
      correctIndex: 1,
    },
    {
      question: "How many countries are there in South America?",
      options: ["10", "12", "14", "16"],
      correctIndex: 1,
    },
  ],
};

function resolveBank(topic: string): QuizQuestion[] {
  const normalized = topic.trim().toLowerCase();
  const exact = Object.keys(QUESTION_BANK).find(
    (key) => key.toLowerCase() === normalized
  );
  if (exact) return QUESTION_BANK[exact];

  const partial = Object.keys(QUESTION_BANK).find((key) => {
    const lower = key.toLowerCase();
    return lower.includes(normalized) || normalized.includes(lower);
  });
  return partial ? QUESTION_BANK[partial] : QUESTION_BANK["General Knowledge"];
}

export function buildLocalQuestions(
  topic: string,
  count: number
): QuizQuestion[] {
  const bank = resolveBank(topic);
  const picked: QuizQuestion[] = [];
  let pool = shuffle(bank);

  while (picked.length < count) {
    if (pool.length === 0) pool = shuffle(bank);
    const next = pool.shift();
    if (!next) break;
    picked.push(next);
  }

  return picked.slice(0, count).map(jumbleOptions);
}

function parseGeneratedQuestions(raw: string, count: number): QuizQuestion[] {
  const start = raw.indexOf("[");
  const end = raw.lastIndexOf("]");
  if (start === -1 || end <= start) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw.slice(start, end + 1));
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];

  return parsed
    .flatMap((item): QuizQuestion[] => {
      if (!item || typeof item !== "object") return [];
      const record = item as Record<string, unknown>;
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

      if (
        !question ||
        options.length < 2 ||
        correctIndex < 0 ||
        correctIndex >= options.length
      ) {
        return [];
      }
      return [{ question, options, correctIndex }];
    })
    .slice(0, count);
}

function buildPrompt(topic: string, count: number): string {
  return [
    `Create ${count} multiple-choice quiz questions about "${topic}".`,
    "Reply with ONLY a JSON array. Each item must be:",
    '{"question": string, "options": [4 distinct strings], "correctIndex": number (0-3)}',
    "Do not repeat questions. Keep them factual and unambiguous.",
  ].join("\n");
}

async function generateWithGroq(
  apiKey: string,
  topic: string,
  count: number
): Promise<QuizQuestion[]> {
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      temperature: 0.6,
      messages: [
        {
          role: "system",
          content: "You are a quiz generator that only outputs valid JSON.",
        },
        { role: "user", content: buildPrompt(topic, count) },
      ],
    }),
  });

  if (!res.ok) {
    throw new Error(`Groq request failed with status ${res.status}`);
  }

  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  return parseGeneratedQuestions(
    data.choices?.[0]?.message?.content ?? "",
    count
  );
}

async function generateWithGemini(
  apiKey: string,
  topic: string,
  count: number
): Promise<QuizQuestion[]> {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: buildPrompt(topic, count) }] }],
      }),
    }
  );

  if (!res.ok) {
    throw new Error(`Gemini request failed with status ${res.status}`);
  }

  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
  return parseGeneratedQuestions(text, count);
}

// Uses Groq or Gemini when a key is configured, otherwise falls back to the
// built-in topic bank so rooms work with zero external setup.
export async function generateQuestions(
  topic: string,
  count: number
): Promise<QuizQuestion[]> {
  const groqKey = process.env.GROQ_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;

  if (groqKey) {
    try {
      const generated = await generateWithGroq(groqKey, topic, count);
      if (generated.length > 0) return generated;
    } catch (err) {
      console.error("Groq question generation failed, using local bank:", err);
    }
  } else if (geminiKey) {
    try {
      const generated = await generateWithGemini(geminiKey, topic, count);
      if (generated.length > 0) return generated;
    } catch (err) {
      console.error("Gemini question generation failed, using local bank:", err);
    }
  }

  return buildLocalQuestions(topic, count);
}
