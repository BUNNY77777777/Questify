"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  GeneratingScreen,
  PlayingScreen,
  ResultsScreen,
  type GeneratedQuiz,
  type SubmitResult,
} from "@/components/QuizStudio";
import {
  IconCheck,
  IconChevronRight,
  IconFlame,
  IconRefresh,
  IconSparkles,
} from "@/components/icons";
import type { ComebackItem } from "@/lib/comeback-server";
import { toDateString } from "@/lib/xp";

type Phase = "list" | "generating" | "playing" | "results";

function mergeAvoidQuestions(existing: string[], extra: string[]): string[] {
  const seen = new Set<string>();
  const merged: string[] = [];
  for (const raw of [...extra, ...existing]) {
    const text = raw.trim();
    if (!text) continue;
    const key = text.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(text);
    if (merged.length >= 20) break;
  }
  return merged;
}

export default function ComebackQuest({
  displayName,
  avatarUrl,
  items,
  passThreshold = 0.7,
}: {
  displayName: string;
  avatarUrl: string | null;
  items: ComebackItem[];
  passThreshold?: number;
}) {
  const router = useRouter();

  const [phase, setPhase] = useState<Phase>("list");
  const [activeTopic, setActiveTopic] = useState("");
  const [activeAvoidQuestions, setActiveAvoidQuestions] = useState<string[]>([]);
  const [quiz, setQuiz] = useState<GeneratedQuiz | null>(null);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [current, setCurrent] = useState(0);
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  // Ask the pipeline for a fresh quiz on the same topic while explicitly
  // passing the previous question texts so they are never repeated.
  async function regenerate(id: string, topic: string, avoidQuestions: string[]) {
    if (isBusy) return;
    setError(null);
    setResult(null);
    setQuiz(null);
    setActiveTopic(topic);
    setActiveAvoidQuestions(avoidQuestions);
    setPhase("generating");
    setIsBusy(true);
    try {
      const res = await fetch(`/api/quizzes/${id}/regenerate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avoidQuestions }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error ?? "Could not regenerate this quiz. Please try again.");
        setPhase("list");
        return;
      }
      const generated = data as GeneratedQuiz;
      setActiveTopic(generated.topic);
      setQuiz(generated);
      setAnswers(new Array(generated.questions.length).fill(null));
      setCurrent(0);
      setPhase("playing");
    } catch {
      setError("Network error while regenerating the quiz.");
      setPhase("list");
    } finally {
      setIsBusy(false);
    }
  }

  async function submit() {
    if (!quiz || isBusy || result) return;
    setIsBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/quizzes/${quiz.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answers: answers.map((answer) => answer ?? -1),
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
      // Refresh server components so the sidebar Comeback badge updates immediately.
      router.refresh();
    } catch {
      setError("Network error while submitting your answers.");
    } finally {
      setIsBusy(false);
    }
  }

  function backToList() {
    setPhase("list");
    setQuiz(null);
    setResult(null);
    setAnswers([]);
    setCurrent(0);
    setActiveAvoidQuestions([]);
    setError(null);
    router.refresh();
  }

  const passedComeback = result ? result.accuracy >= passThreshold : false;
  const passPercent = Math.round(passThreshold * 100);

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 px-6 py-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8F2432]">
          Comeback Quest
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#F4F4F5]">
          Retake the ones you missed
        </h1>
        <p className="mt-1 text-sm text-[#A1A1AA]">
          Quizzes below {passPercent}% appear here. Regenerate one to get a fresh
          set of questions on the same topic — never the same questions twice.
        </p>
      </div>

      {error ? (
        <div className="rounded-md border border-[#8F2432] bg-[#5C111B]/25 px-4 py-3 text-sm text-[#F4F4F5]">
          {error}
        </div>
      ) : null}

      {phase === "list" ? (
        items.length > 0 ? (
          <div className="space-y-3">
            {items.map((item) => {
              const percent = Math.round((item.bestScore / item.bestTotal) * 100);
              return (
                <section
                  key={item.rootQuizId}
                  className="flex flex-wrap items-center gap-4 rounded-xl border border-[#2A2A2A] bg-[#161616] p-5"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#3A121C] bg-[#2A0A11]">
                    <IconRefresh className="h-5 w-5 text-[#C8323F]" />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h2 className="truncate text-sm font-semibold text-[#F4F4F5]">
                        {item.topic}
                      </h2>
                      <span className="rounded-full bg-[#2A2A2A] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#C7C7CC]">
                        {item.difficulty}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#A1A1AA]">
                      Best score{" "}
                      <span className="font-semibold text-[#C8323F]">
                        {item.bestScore}/{item.bestTotal}
                      </span>{" "}
                      ({percent}%) ·{" "}
                      {item.attempts === 1 ? "1 attempt" : `${item.attempts} attempts`}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() =>
                      regenerate(item.id, item.topic, item.previousQuestions)
                    }
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#5C111B] px-5 py-2.5 text-sm font-semibold text-[#F4F4F5] transition-colors hover:bg-[#7A1C28] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <IconSparkles className="h-4 w-4" /> Regenerate Quiz
                  </button>
                </section>
              );
            })}
          </div>
        ) : (
          <section className="rounded-xl border border-[#2A2A2A] bg-[#161616] p-8 text-center">
            <IconFlame className="mx-auto h-8 w-8 text-[#C8323F]" />
            <h2 className="mt-3 text-lg font-bold text-[#F4F4F5]">
              No comeback quests right now
            </h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-[#A1A1AA]">
              You&apos;ll see a quiz here whenever a run falls below {passPercent}%,
              so you can regenerate it and try again.
            </p>
            <Link
              href="/quizzes"
              className="mt-5 inline-flex items-center gap-2 rounded-md bg-[#5C111B] px-6 py-3 text-sm font-semibold text-[#F4F4F5] transition-colors hover:bg-[#7A1C28]"
            >
              Go to Quest Studio <IconChevronRight className="h-4 w-4" />
            </Link>
          </section>
        )
      ) : null}

      {phase === "generating" ? <GeneratingScreen topic={activeTopic} /> : null}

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
          onQuit={backToList}
        />
      ) : null}

      {phase === "results" && quiz && result ? (
        <div className="space-y-4">
          {passedComeback ? (
            <div className="flex items-center gap-3 rounded-lg border border-[#1E3A24] bg-[#1E3A24]/40 px-4 py-3 text-sm text-[#6BD68A]">
              <IconCheck className="h-5 w-5 shrink-0" />
              <span>
                Comeback complete! This quest has been cleared from your Comeback
                Quest list.
              </span>
            </div>
          ) : (
            <div className="rounded-lg border border-[#8F2432] bg-[#5C111B]/25 px-4 py-3 text-sm text-[#F4F4F5]">
              Score {passPercent}% or higher to clear this comeback quest. Regenerate
              again for a fresh set of questions.
            </div>
          )}

          <ResultsScreen
            quiz={quiz}
            result={result}
            avatarUrl={avatarUrl}
            displayName={displayName}
            onPlayAgain={backToList}
            primaryLabel="Back to Comeback Quest"
            onNewTopic={() =>
              regenerate(
                quiz.id,
                quiz.topic,
                mergeAvoidQuestions(
                  activeAvoidQuestions,
                  quiz.questions.map((question) => question.question)
                )
              )
            }
            secondaryLabel="Regenerate again"
          />
        </div>
      ) : null}
    </div>
  );
}
