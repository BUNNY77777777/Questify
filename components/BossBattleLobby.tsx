"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Reveal from "@/components/Reveal";
import {
  IconBolt,
  IconChevronRight,
  IconTrophy,
  IconUsers,
} from "@/components/icons";

const COUNT_OPTIONS = [3, 5, 7, 10];
const SUGGESTED_TOPICS = [
  "General Knowledge",
  "Science",
  "Technology",
  "Mathematics",
  "History",
  "Geography",
];

export default function BossBattleLobby() {
  const router = useRouter();
  const [topic, setTopic] = useState("General Knowledge");
  const [count, setCount] = useState(5);
  const [joinCode, setJoinCode] = useState("");
  const [busy, setBusy] = useState<"create" | "join" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy("create");
    setError(null);
    try {
      const res = await fetch("/api/rooms/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: topic.trim() || "General Knowledge", count }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error ?? "Failed to create the room.");
        return;
      }
      router.push(`/rooms/${data.code}`);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  async function handleJoin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const code = joinCode.trim().toUpperCase();
    if (code.length !== 6) {
      setError("Enter a valid 6-character room code.");
      return;
    }
    setBusy("join");
    setError(null);
    try {
      const res = await fetch("/api/rooms/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error ?? "Failed to join the room.");
        return;
      }
      router.push(`/rooms/${data.code}`);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      {error ? (
        <div className="rounded-none border border-[#EA580C] bg-[#EA580C]/15 px-4 py-3 text-sm text-[#F5F5F0]">
          {error}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Create Room */}
        <Reveal className="flex" delay={0.05}>
          <form
            onSubmit={handleCreate}
            className="flex h-full w-full flex-col rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] p-6"
          >
          <div className="flex items-center gap-2">
            <IconTrophy className="h-5 w-5 text-[#7A7A7A]" />
            <h2 className="text-lg font-bold text-[#F5F5F0]">Create Room</h2>
          </div>
          <p className="mt-2 text-sm text-[#A3A3A3]">
            Pick a topic, generate a shareable code, and battle 1&ndash;3 friends
            live.
          </p>

          <label
            htmlFor="room-topic"
            className="mt-6 block furniture text-[#A3A3A3]"
          >
            Topic
          </label>
          <input
            id="room-topic"
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g. Science, Movies, Football"
            maxLength={60}
            className="mt-2 w-full rounded-none border border-[rgba(245,245,240,0.14)] bg-[#050505] px-4 py-2.5 text-sm text-[#F5F5F0] placeholder-[#666666] focus:border-[#EA580C] focus:outline-none"
          />

          <div className="mt-3 flex flex-wrap gap-2">
            {SUGGESTED_TOPICS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setTopic(item)}
                className={[
                  "cursor-pointer rounded-none border px-3 py-1.5 furniture transition-colors",
                  topic === item
                    ? "border-[#EA580C] bg-[#EA580C] text-[#050505]"
                    : "border-[rgba(245,245,240,0.14)] bg-[#050505] text-[#A3A3A3] hover:border-[#EA580C] hover:text-[#F5F5F0]",
                ].join(" ")}
              >
                {item}
              </button>
            ))}
          </div>

          <span className="mt-6 block furniture text-[#A3A3A3]">
            Number of Questions
          </span>
          <div className="mt-2 flex flex-wrap gap-2">
            {COUNT_OPTIONS.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setCount(option)}
                aria-pressed={count === option}
                className={[
                  "h-10 w-12 cursor-pointer rounded-none border furniture tabular-nums transition-colors",
                  count === option
                    ? "border-[#EA580C] bg-[#EA580C] text-[#050505]"
                    : "border-[rgba(245,245,240,0.14)] bg-[#050505] text-[#A3A3A3] hover:border-[#EA580C] hover:text-[#F5F5F0]",
                ].join(" ")}
              >
                {option}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={busy !== null}
            className="mt-8 inline-flex cursor-pointer items-center justify-center gap-2 rounded-none bg-[#EA580C] px-5 py-2.5 furniture font-bold text-[#050505] transition-colors hover:bg-[#F97316] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy === "create" ? (
              "Creating…"
            ) : (
              <>
                Create Room <IconChevronRight className="h-4 w-4" />
              </>
            )}
          </button>
          </form>
        </Reveal>

        {/* Join Room */}
        <Reveal className="flex" delay={0.1}>
          <form
            onSubmit={handleJoin}
            className="flex h-full w-full flex-col rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] p-6"
          >
          <div className="flex items-center gap-2">
            <IconUsers className="h-5 w-5 text-[#7A7A7A]" />
            <h2 className="text-lg font-bold text-[#F5F5F0]">Join Room</h2>
          </div>
          <p className="mt-2 text-sm text-[#A3A3A3]">
            Got a code from a friend? Enter it below to jump into their room.
          </p>

          <label
            htmlFor="room-code"
            className="mt-6 block furniture text-[#A3A3A3]"
          >
            Room Code
          </label>
          <input
            id="room-code"
            type="text"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
            placeholder="Q7K9M2"
            maxLength={6}
            autoComplete="off"
            className="mt-2 w-full rounded-none border border-[rgba(245,245,240,0.14)] bg-[#050505] px-4 py-3 text-center font-display text-2xl font-bold tracking-[0.4em] text-[#F5F5F0] tabular-nums placeholder-[#555555] focus:border-[#EA580C] focus:outline-none"
          />

          <button
            type="submit"
            disabled={busy !== null}
            className="mt-auto inline-flex cursor-pointer items-center justify-center gap-2 rounded-none border border-[rgba(245,245,240,0.14)] bg-[#050505] px-5 py-2.5 furniture text-[#F5F5F0] transition-colors hover:bg-[#141414] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy === "join" ? (
              "Joining…"
            ) : (
              <>
                Join Room <IconBolt className="h-4 w-4" />
              </>
            )}
          </button>
          </form>
        </Reveal>
      </div>

      <p className="text-center furniture text-[#A3A3A3]">
        Rooms support 2&ndash;4 players. The host starts once everyone is in.
      </p>
    </div>
  );
}
