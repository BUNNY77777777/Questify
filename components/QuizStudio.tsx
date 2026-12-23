"use client";

import { useState, type ComponentType } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ResultAvatar from "@/components/ResultAvatar";
import Reveal from "@/components/Reveal";
import {
  IconBolt,
  IconCheck,
  IconChevronRight,
  IconFlame,
  IconSearch,
  IconSparkles,
  IconStar,
} from "@/components/icons";
import { toDateString } from "@/lib/xp";

export interface PlayableQuestion {
  question: string;
  options: string[];
}

export interface SourceLink {
  title: string;
  url: string;
  snippet: string;
}

export interface QuizMetaInfo {
  provider: string;
  grounded: boolean;
  steps: string[];
}

export interface GeneratedQuiz {
  id: string;
  topic: string;
  difficulty: string;
  count: number;
  questions: PlayableQuestion[];
  sources: SourceLink[];
  meta: QuizMetaInfo | null;
}

export interface ReviewEntry {
  index: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  yourAnswer: number;
  correct: boolean;
}

export interface SubmitResult {
  score: number;
  total: number;
  accuracy: number;
  xpAwarded: number;
  totalXp: number;
  level: number;
  levelProgress: { level: number; intoLevel: number; needed: number; percent: number };
  streak: number;
  longestStreak: number;
  perfect: boolean;
  tier: string;
  dialogue: string;
  dialogueLabel: string;
  sources: SourceLink[];
  review: ReviewEntry[];
}

export interface RecentQuiz {
  id: string;
  topic: string;
  difficulty: string;
  created_at: string;
}

type Phase = "idle" | "generating" | "playing" | "results";

const SUGGESTED_TOPICS = [
  "World History",
  "Human Anatomy",
  "Space Exploration",
  "Machine Learning",
  "Indian Cinema",
  "Organic Chemistry",
];

const DIFFICULTY_OPTIONS = [
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
];

const COUNT_OPTIONS = [3, 5, 8, 10];

// The seven techniques that run inside the generation pipeline, shown to the
// player while they wait so the wait feels purposeful.
const PIPELINE_STEPS = [
  "Retrieving reliable sources (RAG)",
  "Drafting questions with the LLM",
  "Comparing questions with embeddings",
  "Checking option relevance (semantic similarity)",
  "Verifying answers (natural language inference)",
  "Scoring quality (automated evaluation)",
  "Formatting to the exact schema",
];

export type IconComponent = ComponentType<{ className?: string }>;

export default function QuizStudio({
  displayName,
  avatarUrl,
  stats,
  recent,
}: {
  displayName: string;
  avatarUrl: string | null;
  stats: {
    xp: number;
    level: number;
    streak: number;
    totalQuizzes: number;
    totalCorrect: number;
    totalQuestions: number;
  };
  recent: RecentQuiz[];
}) {
  const router = useRouter();

  const [phase, setPhase] = useState<Phase>("idle");
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState("medium");
  const [count, setCount] = useState(5);
  const [error, setError] = useState<string | null>(null);

  const [quiz, setQuiz] = useState<GeneratedQuiz | null>(null);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [current, setCurrent] = useState(0);
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const accuracy =
    stats.totalQuestions > 0
      ? Math.round((stats.totalCorrect / stats.totalQuestions) * 100)
      : 0;

  async function generate(nextTopic: string) {
    const trimmed = nextTopic.trim();
    if (!trimmed) {
      setError("Enter a topic to generate a quiz.");
      return;
    }
    setError(null);
    setTopic(trimmed);
    setResult(null);
    setQuiz(null);
    setPhase("generating");
    setIsBusy(true);
    try {
      const res = await fetch("/api/quizzes/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: trimmed, count, difficulty }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error ?? "Could not generate a quiz. Please try again.");
        setPhase("idle");
        return;
      }
      const generated = data as GeneratedQuiz;
      setQuiz(generated);
      setAnswers(new Array(generated.questions.length).fill(null));
      setCurrent(0);
      setPhase("playing");
    } catch {
      setError("Network error while generating the quiz.");
      setPhase("idle");
    } finally {
      setIsBusy(false);
    }
  }

  async function replay(id: string) {
    setError(null);
    setResult(null);
    setPhase("generating");
    setIsBusy(true);
    try {
      const res = await fetch(`/api/quizzes/${id}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error ?? "Could not load that quiz.");
        setPhase("idle");
        return;
      }
      const loaded = data as GeneratedQuiz;
      setTopic(loaded.topic);
      setQuiz(loaded);
      setAnswers(new Array(loaded.questions.length).fill(null));
      setCurrent(0);
      setPhase("playing");
    } catch {
      setError("Network error while loading the quiz.");
      setPhase("idle");
    } finally {
      setIsBusy(false);
    }
  }

  async function submit() {
    if (!quiz) return;
    setIsBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/quizzes/${quiz.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answers: answers.map((answer) => (answer ?? -1)),
          localDate: toDateString(new Date()),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error ?? "Could not submit your answers.");
        return;
      }
      setResult(data as SubmitResult);
      setPhase("results");
      // Refresh the server-rendered top bar / dashboard with the new stats.
      router.refresh();
    } catch {
      setError("Network error while submitting your answers.");
    } finally {
      setIsBusy(false);
    }
  }

  function reset() {
    setPhase("idle");
    setQuiz(null);
    setResult(null);
    setAnswers([]);
    setCurrent(0);
    setError(null);
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 px-6 py-10">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[rgba(245,245,240,0.14)] pb-6">
        <div>
          <p className="furniture text-[#EA580C]">Quizzes</p>
          <h1 className="mt-2 text-4xl font-bold tracking-tight text-[#F5F5F0]">
            Quest Studio
          </h1>
          <p className="mt-2 text-sm italic text-[#A3A3A3]">
            Search any topic and QUESTIFY builds a fresh quiz for you.
          </p>
        </div>

        <div className="flex items-stretch divide-x divide-[rgba(245,245,240,0.14)] border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D]">
          <div className="px-4 py-2.5 text-center">
            <p className="furniture text-[#A3A3A3]">Level</p>
            <p className="mt-1 text-lg font-semibold tabular-nums text-[#F5F5F0]">
              Lv.{stats.level}
            </p>
          </div>
          <div className="px-4 py-2.5 text-center">
            <p className="furniture text-[#A3A3A3]">XP</p>
            <p className="mt-1 text-lg font-semibold tabular-nums text-[#EA580C]">{stats.xp}</p>
          </div>
          <div className="px-4 py-2.5 text-center">
            <p className="furniture text-[#A3A3A3]">Streak</p>
            <p className="mt-1 text-lg font-semibold tabular-nums text-[#F5F5F0]">
              {stats.streak} {stats.streak === 1 ? "Day" : "Days"}
            </p>
          </div>
        </div>
      </div>

      {error ? (
        <div className="rounded-none border border-[#EA580C] bg-[#EA580C]/10 px-4 py-3 text-sm text-[#F5F5F0]">
          {error}
        </div>
      ) : null}

      {phase === "idle" ? (
        <IdleScreen
          topic={topic}
          onTopicChange={setTopic}
          difficulty={difficulty}
          onDifficultyChange={setDifficulty}
          count={count}
          onCountChange={setCount}
          accuracy={accuracy}
          totalQuizzes={stats.totalQuizzes}
          recent={recent}
          onGenerate={() => generate(topic)}
          onReplay={replay}
        />
      ) : null}

      {phase === "generating" ? <GeneratingScreen topic={topic} /> : null}

      {phase === "playing" && quiz ? (
        <PlayingScreen
          quiz={quiz}
          answers={answers}
          current={current}
          isBusy={isBusy}
          onSelect={(optionIndex) =>
            setAnswers((prev) => {
              const next = [...prev];
              next[current] = optionIndex;
              return next;
            })
          }
          onNavigate={setCurrent}
          onSubmit={submit}
          onQuit={reset}
        />
      ) : null}

      {phase === "results" && quiz && result ? (
        <ResultsScreen
          quiz={quiz}
          result={result}
          avatarUrl={avatarUrl}
          displayName={displayName}
          onPlayAgain={reset}
          onNewTopic={() => generate(topic)}
        />
      ) : null}
    </div>
  );
}

function IdleScreen({
  topic,
  onTopicChange,
  difficulty,
  onDifficultyChange,
  count,
  onCountChange,
  accuracy,
  totalQuizzes,
  recent,
  onGenerate,
  onReplay,
}: {
  topic: string;
  onTopicChange: (value: string) => void;
  difficulty: string;
  onDifficultyChange: (value: string) => void;
  count: number;
  onCountChange: (value: number) => void;
  accuracy: number;
  totalQuizzes: number;
  recent: RecentQuiz[];
  onGenerate: () => void;
  onReplay: (id: string) => void;
}) {
  return (
    <div className="space-y-6">
      <section className="rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] p-6">
        <div className="flex items-center gap-2">
          <IconSearch className="h-4 w-4 text-[#7A7A7A]" />
          <span className="furniture text-[#F5F5F0]">
            What do you want to be quizzed on?
          </span>
        </div>

        <form
          className="mt-4 flex flex-col gap-3 sm:flex-row"
          onSubmit={(event) => {
            event.preventDefault();
            onGenerate();
          }}
        >
          <input
            type="text"
            value={topic}
            onChange={(event) => onTopicChange(event.target.value)}
            placeholder="e.g. The Solar System, World War II, React hooks…"
            className="flex-1 rounded-none border border-[rgba(245,245,240,0.14)] bg-[#050505] px-4 py-3 text-sm text-[#F5F5F0] outline-none placeholder:text-[#7A7A7A] focus:border-[#EA580C]"
          />
          <button
            type="submit"
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-none bg-[#EA580C] px-5 py-2.5 furniture font-bold text-[#050505] transition-colors hover:bg-[#F97316]"
          >
            <IconSparkles className="h-4 w-4" /> Generate Quiz
          </button>
        </form>

        <div className="mt-4 flex flex-wrap gap-2">
          {SUGGESTED_TOPICS.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => onTopicChange(suggestion)}
              className="cursor-pointer rounded-none border border-[rgba(245,245,240,0.14)] bg-[#050505] px-3.5 py-1.5 furniture text-[#A3A3A3] transition-colors hover:border-[#EA580C] hover:text-[#F5F5F0]"
            >
              {suggestion}
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] p-6">
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <p className="furniture text-[#A3A3A3]">Difficulty</p>
            <div className="mt-3 flex gap-2">
              {DIFFICULTY_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => onDifficultyChange(option.value)}
                  className={[
                    "flex-1 cursor-pointer rounded-none border px-3 py-2 text-sm font-medium transition-colors",
                    difficulty === option.value
                      ? "border-[#EA580C] bg-[#EA580C] text-[#050505]"
                      : "border-[rgba(245,245,240,0.14)] bg-[#050505] text-[#A3A3A3] hover:border-[#EA580C] hover:text-[#F5F5F0]",
                  ].join(" ")}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="furniture text-[#A3A3A3]">Questions</p>
            <div className="mt-3 flex gap-2">
              {COUNT_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => onCountChange(option)}
                  className={[
                    "flex-1 cursor-pointer rounded-none border px-3 py-2 text-sm font-medium tabular-nums transition-colors",
                    count === option
                      ? "border-[#EA580C] bg-[#EA580C] text-[#050505]"
                      : "border-[rgba(245,245,240,0.14)] bg-[#050505] text-[#A3A3A3] hover:border-[#EA580C] hover:text-[#F5F5F0]",
                  ].join(" ")}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-3">
        <MiniStat Icon={IconStar} label="Overall Accuracy" value={`${accuracy}%`} />
        <MiniStat Icon={IconCheck} label="Quests Completed" value={`${totalQuizzes}`} />
        <MiniStat Icon={IconBolt} label="Questions Answered" value="See dashboard" />
      </div>

      {recent.length > 0 ? (
        <section className="rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] p-6">
          <h2 className="text-lg font-bold text-[#F5F5F0]">Recent Quests</h2>
          <div className="mt-4 divide-y divide-[rgba(245,245,240,0.14)] border-t border-[rgba(245,245,240,0.14)]">
            {recent.map((item, index) => (
              <Reveal key={item.id} delay={index * 0.05}>
                <button
                  type="button"
                  onClick={() => onReplay(item.id)}
                  className="group flex w-full cursor-pointer items-center gap-3 py-3 text-left transition-colors hover:bg-[#141414]"
                >
                  <span className="furniture shrink-0 tabular-nums text-[#EA580C]">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="flex-1 truncate text-sm italic font-medium text-[#F5F5F0]">
                    {item.topic}
                  </span>
                  <span className="rounded-none border border-[rgba(245,245,240,0.14)] px-2 py-0.5 furniture text-[#A3A3A3]">
                    {item.difficulty}
                  </span>
                  <IconChevronRight className="h-4 w-4 shrink-0 text-[#7A7A7A] transition-colors group-hover:text-[#EA580C]" />
                </button>
              </Reveal>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

function MiniStat({
  Icon,
  label,
  value,
}: {
  Icon: IconComponent;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] px-5 py-4">
      <Icon className="h-6 w-6 shrink-0 text-[#7A7A7A]" />
      <div>
        <p className="text-lg font-semibold tabular-nums text-[#F5F5F0]">{value}</p>
        <p className="furniture text-[#A3A3A3]">{label}</p>
      </div>
    </div>
  );
}

export function GeneratingScreen({ topic }: { topic: string }) {
  return (
    <section className="rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] p-8">
      <div className="flex items-center gap-3">
        <span className="h-5 w-5 animate-spin rounded-none border-2 border-[rgba(245,245,240,0.14)] border-t-[#EA580C]" />
        <div>
          <h2 className="text-lg font-bold text-[#F5F5F0]">
            Building your quiz on &ldquo;{topic}&rdquo;
          </h2>
          <p className="text-sm text-[#A3A3A3]">
            Running the full AI pipeline — this can take a few seconds.
          </p>
        </div>
      </div>

      <ul className="mt-6 divide-y divide-[rgba(245,245,240,0.14)] border-t border-[rgba(245,245,240,0.14)]">
        {PIPELINE_STEPS.map((step, index) => (
          <li
            key={step}
            className="flex animate-pulse items-center gap-3 py-2.5 text-sm text-[#A3A3A3]"
            style={{ animationDelay: `${index * 0.18}s` }}
          >
            <span className="h-1.5 w-1.5 shrink-0 rounded-none bg-[#EA580C]" />
            {step}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function PlayingScreen({
  quiz,
  answers,
  current,
  isBusy,
  onSelect,
  onNavigate,
  onSubmit,
  onQuit,
}: {
  quiz: GeneratedQuiz;
  answers: (number | null)[];
  current: number;
  isBusy: boolean;
  onSelect: (optionIndex: number) => void;
  onNavigate: (index: number) => void;
  onSubmit: () => void;
  onQuit: () => void;
}) {
  const question = quiz.questions[current];
  if (!question) return null;

  const isLast = current === quiz.questions.length - 1;
  const answeredCount = answers.filter((answer) => answer !== null).length;
  const allAnswered = answeredCount === quiz.questions.length;
  const progress = ((current + 1) / quiz.questions.length) * 100;

  return (
    <section className="rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-sm font-medium text-[#F5F5F0]">
          <span className="font-display">{quiz.topic}</span>
          <span className="rounded-none border border-[rgba(245,245,240,0.14)] px-2 py-0.5 furniture text-[#A3A3A3]">
            {quiz.difficulty}
          </span>
        </span>
        <span className="furniture tabular-nums text-[#A3A3A3]">
          Question {current + 1} of {quiz.questions.length}
        </span>
      </div>
      <div className="mt-3 h-0.5 w-full overflow-hidden bg-[#141414]">
        <div
          className="h-full bg-[#EA580C] transition-all"
          style={{ width: `${progress}%` }}
        />
      </div>

      <h2 className="mt-6 text-xl font-bold text-[#F5F5F0]">{question.question}</h2>

      <div className="mt-6 space-y-3">
        {question.options.map((option, index) => {
          const selected = answers[current] === index;
          return (
            <button
              key={index}
              type="button"
              onClick={() => onSelect(index)}
              className={[
                "flex w-full cursor-pointer items-center gap-3 rounded-none border px-4 py-3.5 text-left text-sm transition-colors",
                selected
                  ? "border-l-2 border-[#EA580C] bg-[#141414] text-[#F5F5F0]"
                  : "border-[rgba(245,245,240,0.14)] bg-[#050505] text-[#A3A3A3] hover:bg-[#141414] hover:text-[#F5F5F0]",
              ].join(" ")}
            >
              <span
                className={[
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-none border text-xs font-semibold tabular-nums",
                  selected
                    ? "border-[#EA580C] bg-[#EA580C] text-[#050505]"
                    : "border-[rgba(245,245,240,0.14)] text-[#7A7A7A]",
                ].join(" ")}
              >
                {String.fromCharCode(65 + index)}
              </span>
              <span>{option}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-8 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onNavigate(current - 1)}
          disabled={current === 0}
          className="cursor-pointer rounded-none border border-[rgba(245,245,240,0.14)] bg-[#050505] px-5 py-2.5 text-sm font-medium text-[#F5F5F0] transition-colors hover:border-[#EA580C] hover:bg-[#141414] hover:text-[#EA580C] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Previous
        </button>

        <span className="furniture tabular-nums text-[#A3A3A3]">
          {answeredCount}/{quiz.questions.length} answered
        </span>

        {isLast ? (
          <button
            type="button"
            onClick={onSubmit}
            disabled={!allAnswered || isBusy}
            className="cursor-pointer rounded-none bg-[#EA580C] px-5 py-2.5 furniture font-bold text-[#050505] transition-colors hover:bg-[#F97316] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isBusy ? "Submitting…" : "Finish & See Result"}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onNavigate(current + 1)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-none bg-[#EA580C] px-5 py-2.5 furniture font-bold text-[#050505] transition-colors hover:bg-[#F97316]"
          >
            Next <IconChevronRight className="h-4 w-4" />
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={onQuit}
        className="mt-6 cursor-pointer furniture text-[#A3A3A3] underline-offset-4 transition-colors hover:text-[#EA580C] hover:underline"
      >
        Quit and pick another topic
      </button>
    </section>
  );
}

export function ResultsScreen({
  quiz,
  result,
  avatarUrl,
  displayName,
  onPlayAgain,
  onNewTopic,
  primaryLabel = "New Topic",
  secondaryLabel = "Regenerate this topic",
}: {
  quiz: GeneratedQuiz;
  result: SubmitResult;
  avatarUrl: string | null;
  displayName: string;
  onPlayAgain: () => void;
  onNewTopic: () => void;
  primaryLabel?: string;
  secondaryLabel?: string;
}) {
  const accuracyPercent = Math.round(result.accuracy * 100);

  return (
    <div className="space-y-6 pb-44">
      <ResultAvatar
        avatarUrl={avatarUrl}
        name={displayName}
        dialogue={result.dialogue}
        label={result.dialogueLabel}
      />

      <section className="rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] p-8 text-center">
        <p className="furniture text-[#EA580C]">{quiz.topic}</p>
        <h2 className="mt-3 text-4xl font-bold tabular-nums text-[#EA580C]">
          {result.score} <span className="text-[#A3A3A3]">/ {result.total}</span>
        </h2>
        <p className="mt-1 text-sm text-[#A3A3A3]">{accuracyPercent}% correct</p>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <ResultStat
            Icon={IconBolt}
            value={`+${result.xpAwarded}`}
            label="XP earned"
          />
          <ResultStat Icon={IconStar} value={`Lv.${result.level}`} label="Level" />
          <ResultStat
            Icon={IconFlame}
            value={`${result.streak} ${result.streak === 1 ? "day" : "days"}`}
            label="Streak"
          />
          <ResultStat
            Icon={IconSparkles}
            value={result.perfect ? "Perfect!" : result.dialogueLabel}
            label="Run"
          />
        </div>

        <div className="mx-auto mt-6 max-w-sm">
          <div className="flex items-center justify-between furniture text-[#A3A3A3]">
            <span>Level {result.level}</span>
            <span className="tabular-nums">
              {result.levelProgress.intoLevel}/{result.levelProgress.needed} XP
            </span>
          </div>
          <div className="mt-2 h-0.5 w-full overflow-hidden bg-[#141414]">
            <div
              className="h-full bg-[#EA580C] transition-all"
              style={{ width: `${result.levelProgress.percent}%` }}
            />
          </div>
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onPlayAgain}
            className="cursor-pointer rounded-none bg-[#EA580C] px-5 py-2.5 furniture font-bold text-[#050505] transition-colors hover:bg-[#F97316]"
          >
            {primaryLabel}
          </button>
          <button
            type="button"
            onClick={onNewTopic}
            className="cursor-pointer rounded-none border border-[rgba(245,245,240,0.14)] bg-[#050505] px-5 py-2.5 furniture font-semibold text-[#F5F5F0] transition-colors hover:border-[#EA580C] hover:bg-[#141414] hover:text-[#EA580C]"
          >
            {secondaryLabel}
          </button>
        </div>
      </section>

      <section className="rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] p-6">
        <h3 className="text-lg font-bold text-[#F5F5F0]">Review</h3>
        <div className="mt-4 divide-y divide-[rgba(245,245,240,0.14)] border-t border-[rgba(245,245,240,0.14)]">
          {result.review.map((entry, entryIndex) => (
            <Reveal key={entry.index} delay={entryIndex * 0.05} className="py-4">
              <p className="text-sm font-medium text-[#F5F5F0]">
                <span className="furniture tabular-nums text-[#EA580C]">
                  {String(entry.index + 1).padStart(2, "0")}
                </span>{" "}
                {entry.question}
              </p>
              <div className="mt-3 space-y-1.5">
                {entry.options.map((option, optionIndex) => {
                  const isCorrect = entry.correctIndex === optionIndex;
                  const isYours = entry.yourAnswer === optionIndex;
                  return (
                    <div
                      key={optionIndex}
                      className={[
                        "flex items-center gap-2 rounded-none border px-3 py-2 text-sm",
                        isCorrect
                          ? "border-[#1E3A24] bg-[#1E3A24]/50 text-[#6BD68A]"
                          : isYours
                            ? "border-[#7F1D1D] bg-[#7F1D1D]/40 text-[#F87171]"
                            : "border-[rgba(245,245,240,0.14)] text-[#A3A3A3]",
                      ].join(" ")}
                    >
                      <span>{option}</span>
                      {isCorrect ? (
                        <IconCheck className="ml-auto h-4 w-4 shrink-0" />
                      ) : null}
                      {isYours && !isCorrect ? (
                        <span className="ml-auto shrink-0 furniture">Your pick</span>
                      ) : null}
                    </div>
                  );
                })}
              </div>
              {entry.explanation ? (
                <p className="mt-3 text-xs italic leading-relaxed text-[#A3A3A3]">
                  <span className="font-semibold not-italic text-[#F5F5F0]">Why: </span>
                  {entry.explanation}
                </p>
              ) : null}
            </Reveal>
          ))}
        </div>
      </section>

      {result.sources.length > 0 ? (
        <section className="rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] p-6">
          <h3 className="text-lg font-bold text-[#F5F5F0]">Sources</h3>
          <p className="mt-1 text-xs text-[#A3A3A3]">
            Questions were grounded in these references.
          </p>
          <ul className="mt-4 divide-y divide-[rgba(245,245,240,0.14)] border-t border-[rgba(245,245,240,0.14)]">
            {result.sources.map((source) => (
              <li key={source.url} className="py-2.5">
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-[#F5F5F0] underline-offset-4 transition-colors hover:text-[#EA580C] hover:underline"
                >
                  {source.title}
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="flex justify-center">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 rounded-none bg-[#EA580C] px-5 py-2.5 furniture font-bold text-[#050505] transition-colors hover:bg-[#F97316]"
        >
          Back to Dashboard <IconChevronRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}

function ResultStat({
  Icon,
  value,
  label,
}: {
  Icon: IconComponent;
  value: string;
  label: string;
}) {
  return (
    <div className="rounded-none border border-[rgba(245,245,240,0.14)] bg-[#050505] px-4 py-3">
      <Icon className="mx-auto h-5 w-5 text-[#7A7A7A]" />
      <p className="mt-2 text-sm font-bold tabular-nums text-[#F5F5F0]">{value}</p>
      <p className="furniture text-[#A3A3A3]">{label}</p>
    </div>
  );
}
