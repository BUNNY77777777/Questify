"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  animate,
  motion,
  useReducedMotion,
} from "framer-motion";
import {
  IconCheck,
  IconChevronRight,
  IconCrown,
  IconCopy,
  IconTrophy,
  IconUsers,
} from "@/components/icons";
import {
  DUR,
  EASE_SMOOTH,
  fadeUp,
  SPRING_CRISP,
  staggerParent,
  TAP_PRESS,
} from "@/lib/motion";
import { MAX_PLAYERS, MIN_PLAYERS } from "@/lib/rooms";

interface RoomPlayer {
  displayName: string;
  avatarUrl: string | null;
  score: number;
  finished: boolean;
  isHost: boolean;
  isYou: boolean;
}

interface RoomQuestion {
  question: string;
  options: string[];
  correctIndex?: number;
}

interface RoomSnapshot {
  room: {
    code: string;
    topic: string;
    status: "waiting" | "active" | "finished";
    isHost: boolean;
    questionCount: number;
  };
  players: RoomPlayer[];
  questions: RoomQuestion[];
  mvp: { displayName: string; avatarUrl: string | null; score: number } | null;
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function AvatarBubble({
  name,
  avatarUrl,
  size = "md",
}: {
  name: string;
  avatarUrl: string | null;
  size?: "md" | "lg";
}) {
  const dimension = size === "lg" ? "h-20 w-20" : "h-12 w-12";
  return (
    <div
      className={`flex ${dimension} shrink-0 items-center justify-center overflow-hidden rounded-none border border-[rgba(245,245,240,0.14)] bg-[#050505]`}
    >
      {avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={avatarUrl}
          alt={`${name} avatar`}
          className="h-full w-full object-contain"
        />
      ) : (
        <span className="font-display text-sm font-semibold text-[#A3A3A3]">
          {getInitials(name)}
        </span>
      )}
    </div>
  );
}

export default function QuizRoom({ code }: { code: string }) {
  const [snapshot, setSnapshot] = useState<RoomSnapshot | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [current, setCurrent] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [copied, setCopied] = useState(false);

  const status = snapshot?.room.status ?? null;
  const questionCount = snapshot?.questions.length ?? 0;

  const fetchSnapshot = useCallback(async () => {
    try {
      const res = await fetch(`/api/rooms/${code}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setLoadError(data?.error ?? "Unable to load this room.");
        return;
      }
      setSnapshot(data as RoomSnapshot);
      setLoadError(null);
    } catch {
      // Keep the last good snapshot during transient network hiccups.
    }
  }, [code]);

  useEffect(() => {
    void fetchSnapshot();
  }, [fetchSnapshot]);

  // Live polling every 2s until the game is finished.
  useEffect(() => {
    if (status === "finished") return;
    const timer = setInterval(() => {
      void fetchSnapshot();
    }, 2000);
    return () => clearInterval(timer);
  }, [status, fetchSnapshot]);

  useEffect(() => {
    setAnswers((prev) =>
      prev.length === questionCount
        ? prev
        : new Array(questionCount).fill(null)
    );
    setCurrent(0);
  }, [questionCount]);

  const me = snapshot?.players.find((player) => player.isYou) ?? null;
  const meFinished = me?.finished ?? false;
  const finishedCount =
    snapshot?.players.filter((player) => player.finished).length ?? 0;
  const answeredCount = answers.filter((answer) => answer !== null).length;

  async function handleStart() {
    setIsStarting(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/rooms/${code}/start`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data?.error ?? "Failed to start the game.");
        return;
      }
      await fetchSnapshot();
    } catch {
      setActionError("Network error while starting the game.");
    } finally {
      setIsStarting(false);
    }
  }

  async function handleJoinSelf() {
    setIsJoining(true);
    setActionError(null);
    try {
      const res = await fetch("/api/rooms/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data?.error ?? "Failed to join the room.");
        return;
      }
      await fetchSnapshot();
    } catch {
      setActionError("Network error while joining the room.");
    } finally {
      setIsJoining(false);
    }
  }

  async function handleSubmit() {
    setIsSubmitting(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/rooms/${code}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answers: answers.map((answer) => (answer ?? -1)),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data?.error ?? "Failed to submit your answers.");
        return;
      }
      await fetchSnapshot();
    } catch {
      setActionError("Network error while submitting your answers.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleCopy() {
    const clipboard = navigator.clipboard;
    if (!clipboard) return;
    clipboard
      .writeText(code)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      })
      .catch(() => {
        /* Clipboard blocked — the code is still visible to type. */
      });
  }

  function selectAnswer(optionIndex: number) {
    setAnswers((prev) => {
      const next = [...prev];
      next[current] = optionIndex;
      return next;
    });
  }

  if (loadError && !snapshot) {
    return (
      <div className="rounded-none border border-[#EA580C] bg-[#0D0D0D] p-8 text-center">
        <p className="text-sm text-[#F5F5F0]">{loadError}</p>
        <Link
          href="/boss-battles"
          className="mt-5 inline-flex items-center gap-2 rounded-none bg-[#EA580C] px-5 py-2.5 furniture font-bold text-[#050505] transition-colors hover:bg-[#F97316]"
        >
          Back to Lobby <IconChevronRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  if (!snapshot) {
    return (
      <div className="rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] p-10 text-center text-sm text-[#A3A3A3]">
        Loading room…
      </div>
    );
  }

  const { room, players, questions, mvp } = snapshot;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] px-6 py-4">
        <div>
          <p className="furniture text-[#EA580C]">
            {room.status === "waiting"
              ? "Waiting Room"
              : room.status === "active"
                ? "Boss Battle"
                : "Results"}
          </p>
          <h1 className="mt-1 text-xl font-bold text-[#F5F5F0]">{room.topic}</h1>
        </div>
        <div className="flex items-center gap-3">
          <div className="rounded-none border border-[rgba(245,245,240,0.14)] bg-[#050505] px-4 py-2 text-center">
            <p className="furniture text-[#7A7A7A]">
              Room Code
            </p>
            <p className="font-display text-lg font-bold tracking-[0.3em] text-[#F5F5F0] tabular-nums">
              {room.code}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex cursor-pointer items-center gap-2 rounded-none border border-[rgba(245,245,240,0.14)] bg-[#050505] px-3.5 py-2.5 furniture text-[#F5F5F0] transition-colors hover:border-[#EA580C] hover:bg-[#141414]"
          >
            {copied ? (
              <>
                <IconCheck className="h-4 w-4 text-[#6BD68A]" /> Copied
              </>
            ) : (
              <>
                <IconCopy className="h-4 w-4" /> Copy
              </>
            )}
          </button>
        </div>
      </div>

      {actionError ? (
        <div className="rounded-none border border-[#EA580C] bg-[#EA580C]/15 px-4 py-3 text-sm text-[#F5F5F0]">
          {actionError}
        </div>
      ) : null}

      {room.status === "waiting" ? (
        <WaitingRoom
          players={players}
          isHost={room.isHost}
          isPlayer={Boolean(me)}
          isStarting={isStarting}
          isJoining={isJoining}
          onStart={handleStart}
          onJoin={handleJoinSelf}
        />
      ) : null}

      {room.status === "active" ? (
        me && !meFinished ? (
          <ActiveQuiz
            questions={questions}
            answers={answers}
            current={current}
            answeredCount={answeredCount}
            isSubmitting={isSubmitting}
            onSelect={selectAnswer}
            onNavigate={setCurrent}
            onSubmit={handleSubmit}
          />
        ) : (
          <WaitingForOthers
            finishedCount={finishedCount}
            total={players.length}
            isPlayer={Boolean(me)}
            isJoining={isJoining}
            onJoin={handleJoinSelf}
          />
        )
      ) : null}

      {room.status === "finished" ? (
        <Results
          players={players}
          questions={questions}
          mvp={mvp}
          answers={answers}
        />
      ) : null}
    </div>
  );
}

function WaitingRoom({
  players,
  isHost,
  isPlayer,
  isStarting,
  isJoining,
  onStart,
  onJoin,
}: {
  players: RoomPlayer[];
  isHost: boolean;
  isPlayer: boolean;
  isStarting: boolean;
  isJoining: boolean;
  onStart: () => void;
  onJoin: () => void;
}) {
  const emptySlots = Math.max(0, MAX_PLAYERS - players.length);
  const reduced = useReducedMotion();
  const [shownCount, setShownCount] = useState(0);
  const countRef = useRef(0);

  // Subtle count-up for the player tally — animates from the previous value
  // (or from 0 on first mount) whenever the roster size changes.
  useEffect(() => {
    const from = countRef.current;
    countRef.current = players.length;
    if (reduced) {
      setShownCount(players.length);
      return;
    }
    const controls = animate(from, players.length, {
      duration: DUR.base,
      ease: EASE_SMOOTH,
      onUpdate: (value) => setShownCount(Math.round(value)),
    });
    return () => controls.stop();
  }, [players.length, reduced]);

  return (
    <section className="rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] p-6">
      <div className="flex items-center gap-2">
        <IconUsers className="h-5 w-5 text-[#7A7A7A]" />
        <h2 className="text-lg font-bold text-[#F5F5F0] tabular-nums">
          Players ({shownCount}/{MAX_PLAYERS})
        </h2>
      </div>

      <div className="mt-5 divide-y divide-[rgba(245,245,240,0.14)] border-y border-[rgba(245,245,240,0.14)]">
        {players.map((player) => (
          <div
            key={player.displayName + player.avatarUrl}
            className="flex items-center gap-3 py-3"
          >
            <AvatarBubble name={player.displayName} avatarUrl={player.avatarUrl} />
            <p className="min-w-0 flex-1 truncate text-sm font-medium text-[#F5F5F0]">
              {player.displayName}
            </p>
            <div className="flex flex-wrap items-center justify-end gap-1.5">
              {player.isHost ? (
                <span className="rounded-none border border-[#EA580C] px-2 py-0.5 furniture text-[#EA580C]">
                  Host
                </span>
              ) : null}
              {player.isYou ? (
                <span className="rounded-none border border-[rgba(245,245,240,0.14)] px-2 py-0.5 furniture text-[#A3A3A3]">
                  You
                </span>
              ) : null}
            </div>
          </div>
        ))}

        {Array.from({ length: emptySlots }).map((_, index) => (
          <div
            key={`empty-${index}`}
            className="flex items-center gap-3 py-3"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-none border border-dashed border-[rgba(245,245,240,0.14)] font-display text-[#555555]">
              ?
            </div>
            <p className="furniture text-[#555555]">Waiting…</p>
          </div>
        ))}
      </div>

      <p className="mt-5 text-sm text-[#A3A3A3]">
        Share the room code above. The game starts once {MIN_PLAYERS}&ndash;
        {MAX_PLAYERS} players are in.
      </p>

      <div className="mt-6">
        {!isPlayer ? (
          <button
            type="button"
            onClick={onJoin}
            disabled={isJoining || players.length >= MAX_PLAYERS}
            className="w-full cursor-pointer rounded-none bg-[#EA580C] px-5 py-2.5 furniture font-bold text-[#050505] transition-colors hover:bg-[#F97316] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {isJoining ? "Joining…" : "Join this room"}
          </button>
        ) : isHost ? (
          <button
            type="button"
            onClick={onStart}
            disabled={isStarting || players.length < MIN_PLAYERS}
            className="w-full cursor-pointer rounded-none bg-[#EA580C] px-5 py-2.5 furniture font-bold text-[#050505] transition-colors hover:bg-[#F97316] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {isStarting
              ? "Starting…"
              : players.length < MIN_PLAYERS
                ? `Need ${MIN_PLAYERS - players.length} more player(s)`
                : "Start Game"}
          </button>
        ) : (
          <p className="text-sm text-[#A3A3A3]">
            Waiting for the host to start the game…
          </p>
        )}
      </div>
    </section>
  );
}

function ActiveQuiz({
  questions,
  answers,
  current,
  answeredCount,
  isSubmitting,
  onSelect,
  onNavigate,
  onSubmit,
}: {
  questions: RoomQuestion[];
  answers: (number | null)[];
  current: number;
  answeredCount: number;
  isSubmitting: boolean;
  onSelect: (optionIndex: number) => void;
  onNavigate: (index: number) => void;
  onSubmit: () => void;
}) {
  const reduced = useReducedMotion();
  const prevIndexRef = useRef(current);
  const directionRef = useRef(1);
  if (prevIndexRef.current !== current) {
    directionRef.current = current > prevIndexRef.current ? 1 : -1;
    prevIndexRef.current = current;
  }
  const direction = directionRef.current;

  const question = questions[current];
  if (!question) return null;

  // Slide direction is skipped when the user prefers reduced motion.
  const offset = reduced ? 0 : 24;
  const isLast = current === questions.length - 1;
  const allAnswered = answeredCount === questions.length;
  const progress = ((current + 1) / questions.length) * 100;

  return (
    <section className="rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] p-6">
      <div className="flex items-center justify-between furniture text-[#A3A3A3]">
        <span className="tabular-nums">
          Question {current + 1} of {questions.length}
        </span>
        <span className="tabular-nums">
          {answeredCount}/{questions.length} answered
        </span>
      </div>
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-none bg-[#141414]">
        <motion.div
          className="h-full rounded-none bg-[#EA580C]"
          style={{ transformOrigin: "left" }}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: progress / 100 }}
          transition={SPRING_CRISP}
        />
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={current}
          initial={{ opacity: 0, x: offset * direction }}
          animate={{
            opacity: 1,
            x: 0,
            transition: { duration: DUR.base, ease: EASE_SMOOTH },
          }}
          exit={{
            opacity: 0,
            x: -offset * direction,
            transition: { duration: DUR.base, ease: EASE_SMOOTH },
          }}
        >
          <h2 className="mt-6 text-xl font-bold text-[#F5F5F0]">
            {question.question}
          </h2>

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
                      ? "border-[#EA580C] bg-[#EA580C] text-[#050505]"
                      : "border-[rgba(245,245,240,0.14)] bg-[#050505] text-[#F5F5F0] hover:border-[#EA580C]",
                  ].join(" ")}
                >
                  <span
                    className={[
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-none border furniture",
                      selected
                        ? "border-[#050505] bg-[#050505] text-[#F5F5F0]"
                        : "border-[rgba(245,245,240,0.14)] text-[#A3A3A3]",
                    ].join(" ")}
                  >
                    {String.fromCharCode(65 + index)}
                  </span>
                  <span>{option}</span>
                </button>
              );
            })}
          </div>
        </motion.div>
      </AnimatePresence>

      <div className="mt-8 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onNavigate(current - 1)}
          disabled={current === 0}
          className="cursor-pointer rounded-none border border-[rgba(245,245,240,0.14)] bg-[#050505] px-5 py-2.5 furniture text-[#F5F5F0] transition-colors hover:bg-[#141414] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Previous
        </button>

        {isLast ? (
          <button
            type="button"
            onClick={onSubmit}
            disabled={!allAnswered || isSubmitting}
            className="cursor-pointer rounded-none bg-[#EA580C] px-5 py-2.5 furniture font-bold text-[#050505] transition-colors hover:bg-[#F97316] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? "Submitting…" : "Submit Answers"}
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
    </section>
  );
}

function WaitingForOthers({
  finishedCount,
  total,
  isPlayer,
  isJoining,
  onJoin,
}: {
  finishedCount: number;
  total: number;
  isPlayer: boolean;
  isJoining: boolean;
  onJoin: () => void;
}) {
  return (
    <section className="rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] p-10 text-center">
      <IconTrophy className="mx-auto h-10 w-10 text-[#7A7A7A]" />
      <h2 className="mt-4 text-xl font-bold text-[#F5F5F0]">
        {isPlayer ? "Answers submitted!" : "This match is in progress"}
      </h2>
      <p className="mt-2 text-sm text-[#A3A3A3]">
        {isPlayer
          ? `Waiting for the other players to finish… (${finishedCount}/${total} done)`
          : "You are not a participant in this room."}
      </p>
      {!isPlayer ? (
        <button
          type="button"
          onClick={onJoin}
          disabled={isJoining}
          className="mt-6 cursor-pointer rounded-none border border-[rgba(245,245,240,0.14)] bg-[#050505] px-5 py-2.5 furniture text-[#F5F5F0] transition-colors hover:bg-[#141414] disabled:opacity-60"
        >
          {isJoining ? "Joining…" : "Join this room"}
        </button>
      ) : null}
    </section>
  );
}

function Results({
  players,
  questions,
  mvp,
  answers,
}: {
  players: RoomPlayer[];
  questions: RoomQuestion[];
  mvp: RoomSnapshot["mvp"];
  answers: (number | null)[];
}) {
  const reduced = useReducedMotion();
  const ranked = [...players].sort((a, b) => b.score - a.score);
  const total = questions.length;
  // Guard against divide-by-zero when a room happens to have no questions.
  const ringRatio = mvp && total > 0 ? mvp.score / total : 0;
  const targetXp = (mvp?.score ?? 0) * 10;
  const [xp, setXp] = useState(0);

  // XP count-up, played once when the winner card appears.
  useEffect(() => {
    if (reduced) {
      setXp(targetXp);
      return;
    }
    const controls = animate(0, targetXp, {
      duration: 1.1,
      ease: EASE_SMOOTH,
      onUpdate: (value) => setXp(Math.round(value)),
    });
    return () => controls.stop();
  }, [targetXp, reduced]);

  // Restrained confetti burst, generated once per mount.
  const confetti = useMemo(
    () =>
      Array.from({ length: 22 }, (_, index) => ({
        id: index,
        dx: (Math.random() - 0.5) * 260,
        dy: 40 + Math.random() * 120,
        rotate: (Math.random() - 0.5) * 540,
        delay: Math.random() * 0.25,
        color:
          index % 3 === 0 ? "#F97316" : index % 3 === 1 ? "#F5F5F0" : "#EA580C",
        round: index % 2 === 0,
        size: 3 + Math.floor(Math.random() * 4),
      })),
    []
  );

  return (
    <div className="space-y-6">
      {mvp ? (
        <section className="relative overflow-hidden rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] p-8 text-center">
          {!reduced ? (
            <div
              className="pointer-events-none absolute inset-0 overflow-hidden"
              aria-hidden="true"
            >
              {confetti.map((particle) => (
                <motion.span
                  key={particle.id}
                  className="absolute rounded-none"
                  style={{
                    left: "50%",
                    top: 16,
                    width: particle.size,
                    height: particle.size,
                    backgroundColor: particle.color,
                  }}
                  initial={{ opacity: 0, scale: 0.4, x: 0, y: 0, rotate: 0 }}
                  animate={{
                    opacity: [0, 1, 1, 0],
                    scale: 1,
                    x: particle.dx,
                    y: particle.dy,
                    rotate: particle.rotate,
                  }}
                  transition={{
                    duration: 1.2,
                    ease: EASE_SMOOTH,
                    delay: particle.delay,
                    opacity: {
                      duration: 1.2,
                      delay: particle.delay,
                      ease: "linear",
                      times: [0, 0.2, 0.62, 1],
                    },
                  }}
                />
              ))}
            </div>
          ) : null}

          <IconCrown className="mx-auto h-12 w-12 text-[#EA580C]" />
          <p className="mt-3 furniture text-[#EA580C]">
            MVP
          </p>

          <div className="relative mx-auto mt-5 flex h-36 w-36 items-center justify-center">
            <svg
              viewBox="0 0 100 100"
              className="absolute inset-0 h-full w-full -rotate-90"
              aria-hidden="true"
            >
              <circle
                cx="50"
                cy="50"
                r="45"
                fill="none"
                stroke="#141414"
                strokeWidth="6"
              />
              <motion.circle
                cx="50"
                cy="50"
                r="45"
                fill="none"
                stroke="#EA580C"
                strokeWidth="6"
                strokeLinecap="round"
                initial={{ pathLength: reduced ? ringRatio : 0 }}
                animate={{ pathLength: ringRatio }}
                transition={{ duration: 1.1, ease: EASE_SMOOTH, delay: 0.15 }}
              />
            </svg>
            <AvatarBubble
              name={mvp.displayName}
              avatarUrl={mvp.avatarUrl}
              size="lg"
            />
          </div>

          <h2 className="mt-4 text-2xl font-bold text-[#F5F5F0]">
            {mvp.displayName}
          </h2>
          <p className="mt-1 text-sm text-[#A3A3A3]">
            <span className="font-display font-semibold tabular-nums text-[#F5F5F0]">
              {mvp.score}
            </span>{" "}
            / {total} correct
          </p>
          <p className="mt-2 text-sm font-semibold tabular-nums text-[#EA580C]">
            +{xp} XP
          </p>
        </section>
      ) : null}

      {/* Leaderboard */}
      <section className="rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] p-6">
        <h2 className="text-lg font-bold text-[#F5F5F0]">Final Leaderboard</h2>
        <motion.div
          className="mt-4 divide-y divide-[rgba(245,245,240,0.14)] border-y border-[rgba(245,245,240,0.14)]"
          variants={staggerParent(0.05)}
          initial="hidden"
          animate="show"
        >
          {ranked.map((player, index) => (
            <motion.div
              key={player.displayName + index}
              variants={fadeUp(0.05 * index)}
              className={[
                "flex items-center gap-3 px-1 py-3",
                player.isYou ? "bg-[#141414]" : "",
              ].join(" ")}
            >
              <span className="w-5 furniture tabular-nums text-[#EA580C]">
                {index + 1}
              </span>
              <AvatarBubble
                name={player.displayName}
                avatarUrl={player.avatarUrl}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-[#F5F5F0]">
                  {player.displayName}
                  {index === 0 ? (
                    <span className="script-mark ml-2">MVP</span>
                  ) : null}
                  {player.isYou ? (
                    <span className="ml-2 furniture text-[#7A7A7A]">(you)</span>
                  ) : null}
                </p>
              </div>
              <span className="text-sm font-semibold tabular-nums text-[#EA580C]">
                {player.score} / {total}
              </span>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* Answer review */}
      <section className="rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] p-6">
        <h2 className="text-lg font-bold text-[#F5F5F0]">Answer Review</h2>
        <div className="mt-4 space-y-4">
          {questions.map((question, qIndex) => {
            const yourAnswer = answers[qIndex] ?? null;
            return (
              <div
                key={qIndex}
                className="rounded-none border border-[rgba(245,245,240,0.14)] bg-[#050505] p-4"
              >
                <p className="text-sm font-medium text-[#F5F5F0]">
                  {qIndex + 1}. {question.question}
                </p>
                <div className="mt-3 space-y-1.5">
                  {question.options.map((option, oIndex) => {
                    const isCorrect = question.correctIndex === oIndex;
                    const isYours = yourAnswer === oIndex;
                    return (
                      <div
                        key={oIndex}
                        className={[
                          "flex items-center gap-2 rounded-none border px-3 py-2 text-sm",
                          isCorrect
                            ? "border-[#1E3A24] bg-[#1E3A24]/50 text-[#6BD68A]"
                            : isYours
                              ? "border-[#7F1D1D] bg-[#7F1D1D]/40 text-[#F5F5F0]"
                              : "border-[rgba(245,245,240,0.14)] text-[#A3A3A3]",
                        ].join(" ")}
                      >
                        <span>{option}</span>
                        {isCorrect ? (
                          <IconCheck className="ml-auto h-4 w-4 shrink-0" />
                        ) : null}
                        {isYours && !isCorrect ? (
                          <span className="ml-auto shrink-0 furniture">
                            Your pick
                          </span>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="flex justify-center">
        <motion.div whileTap={TAP_PRESS} className="inline-flex">
          <Link
            href="/boss-battles"
            className="inline-flex items-center gap-2 rounded-none bg-[#EA580C] px-5 py-2.5 furniture font-bold text-[#050505] transition-colors hover:bg-[#F97316]"
          >
            Back to Lobby <IconChevronRight className="h-4 w-4" />
          </Link>
        </motion.div>
      </div>
    </div>
  );
}
