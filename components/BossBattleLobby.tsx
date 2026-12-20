"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Reveal from "@/components/Reveal";
import SpotlightCard from "@/components/SpotlightCard";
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
        <div className="rounded-md border border-[#8F2432] bg-[#5C111B]/25 px-4 py-3 text-sm text-[#F4F4F5]">
          {error}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Create Room */}
        <Reveal className="flex" delay={0.05}>
          <SpotlightCard
            as="form"
            onSubmit={handleCreate}
            className="flex h-full w-full flex-col rounded-xl border border-[#2A2A2A] bg-[#161616] p-6"
          >
          <div className="flex items-center gap-2">
            <IconTrophy className="h-5 w-5 text-[#C8323F]" />
            <h2 className="text-lg font-bold text-[#F4F4F5]">Create Room</h2>
          </div>
          <p className="mt-2 text-sm text-[#A1A1AA]">
            Pick a topic, generate a shareable code, and battle 1&ndash;3 friends
            live.
          </p>

          <label
            htmlFor="room-topic"
            className="mt-6 block text-sm font-medium text-[#F4F4F5]"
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
            className="mt-2 w-full rounded-md border border-[#2A2A2A] bg-[#0D0D0D] px-4 py-2.5 text-sm text-[#F4F4F5] placeholder-[#666666] focus:border-[#8F2432] focus:outline-none"
          />

          <div className="mt-3 flex flex-wrap gap-2">
            {SUGGESTED_TOPICS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setTopic(item)}
                className={[
                  "cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  topic === item
                    ? "border-[#8F2432] bg-[#5C111B] text-[#F4F4F5]"
                    : "border-[#2A2A2A] bg-[#0D0D0D] text-[#A1A1AA] hover:border-[#8F2432] hover:text-[#F4F4F5]",
                ].join(" ")}
              >
                {item}
              </button>
            ))}
          </div>

          <span className="mt-6 block text-sm font-medium text-[#F4F4F5]">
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
                  "h-10 w-12 cursor-pointer rounded-md border text-sm font-semibold transition-colors",
                  count === option
                    ? "border-[#8F2432] bg-[#5C111B] text-[#F4F4F5]"
                    : "border-[#2A2A2A] bg-[#0D0D0D] text-[#A1A1AA] hover:border-[#8F2432] hover:text-[#F4F4F5]",
                ].join(" ")}
              >
                {option}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={busy !== null}
            className="mt-8 inline-flex cursor-pointer items-center justify-center gap-2 rounded-md bg-[#5C111B] px-6 py-3 text-sm font-semibold text-[#F4F4F5] transition-colors hover:bg-[#7A1C28] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy === "create" ? (
              "Creating…"
            ) : (
              <>
                Create Room <IconChevronRight className="h-4 w-4" />
              </>
            )}
          </button>
          </SpotlightCard>
        </Reveal>

        {/* Join Room */}
        <Reveal className="flex" delay={0.1}>
          <SpotlightCard
            as="form"
            onSubmit={handleJoin}
            className="flex h-full w-full flex-col rounded-xl border border-[#2A2A2A] bg-[#161616] p-6"
          >
          <div className="flex items-center gap-2">
            <IconUsers className="h-5 w-5 text-[#C8323F]" />
            <h2 className="text-lg font-bold text-[#F4F4F5]">Join Room</h2>
          </div>
          <p className="mt-2 text-sm text-[#A1A1AA]">
            Got a code from a friend? Enter it below to jump into their room.
          </p>

          <label
            htmlFor="room-code"
            className="mt-6 block text-sm font-medium text-[#F4F4F5]"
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
            className="mt-2 w-full rounded-md border border-[#2A2A2A] bg-[#0D0D0D] px-4 py-3 text-center text-2xl font-bold tracking-[0.5em] text-[#F4F4F5] placeholder-[#555555] focus:border-[#8F2432] focus:outline-none"
          />

          <button
            type="submit"
            disabled={busy !== null}
            className="mt-auto inline-flex cursor-pointer items-center justify-center gap-2 rounded-md border border-[#8F2432] bg-[#0D0D0D] px-6 py-3 text-sm font-semibold text-[#F4F4F5] transition-colors hover:bg-[#5C111B] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy === "join" ? (
              "Joining…"
            ) : (
              <>
                Join Room <IconBolt className="h-4 w-4" />
              </>
            )}
          </button>
          </SpotlightCard>
        </Reveal>
      </div>

      <p className="text-center text-xs text-[#A1A1AA]">
        Rooms support 2&ndash;4 players. The host starts once everyone is in.
      </p>
    </div>
  );
}
