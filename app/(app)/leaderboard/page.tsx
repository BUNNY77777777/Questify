import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import Reveal from "@/components/Reveal";
import SpotlightCard from "@/components/SpotlightCard";
import {
  IconBolt,
  IconChevronRight,
  IconCrown,
  IconFlame,
  IconTrophy,
  IconUsers,
} from "@/components/icons";
import { getLeaderboard, type LeaderboardEntry } from "@/lib/leaderboard-server";

// XP and logins change continuously — always render fresh standings.
export const dynamic = "force-dynamic";

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function PlayerAvatar({
  entry,
  size = "md",
}: {
  entry: LeaderboardEntry;
  size?: "md" | "lg";
}) {
  const box = size === "lg" ? "h-20 w-20" : "h-11 w-11";
  const textSize = size === "lg" ? "text-xl" : "text-sm";
  const isCharacterCutout = Boolean(entry.avatarUrl?.startsWith("/avatars/"));
  const borderClass =
    entry.rank === 1
      ? "border-[#EA580C]"
      : "border-[rgba(245,245,240,0.14)]";

  if (entry.avatarUrl) {
    return (
      <div
        className={[
          "relative flex shrink-0 items-end justify-center overflow-hidden rounded-none border bg-[#050505]",
          box,
          borderClass,
        ].join(" ")}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={entry.avatarUrl}
          alt={entry.avatarLabel ?? entry.displayName}
          className={
            isCharacterCutout
              ? "h-full w-full object-contain object-bottom pt-1"
              : "h-full w-full object-cover object-center"
          }
        />
      </div>
    );
  }

  return (
    <div
      className={[
        "flex shrink-0 items-center justify-center rounded-none border bg-[#141414] font-bold text-[#F5F5F0]",
        box,
        textSize,
        borderClass,
      ].join(" ")}
    >
      {initials(entry.displayName)}
    </div>
  );
}

function rankAccent(rank: number): string {
  return rank === 1 ? "text-[#EA580C]" : "text-[#A3A3A3]";
}

export default async function LeaderboardPage() {
  const { userId } = await auth();
  if (!userId) {
    redirect("/sign-in");
  }

  const entries = await getLeaderboard();
  const me = entries.find((entry) => entry.clerkUserId === userId) ?? null;
  const topThree = entries.slice(0, 3);
  const podiumOrder =
    topThree.length === 3
      ? [topThree[1], topThree[0], topThree[2]]
      : topThree;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-6 py-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="furniture text-[#A3A3A3]">Leaderboard</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#F5F5F0]">
            Top Adventurers
          </h1>
          <p className="mt-1 text-sm text-[#A3A3A3]">
            Every player who has signed in to Questify, ranked by total XP earned.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] px-4 py-2 text-center">
            <p className="furniture text-[#A3A3A3]">Players</p>
            <p className="inline-flex items-center gap-1.5 text-lg font-bold text-[#F5F5F0] tabular-nums">
              <IconUsers className="h-4 w-4 text-[#7A7A7A]" />
              {entries.length}
            </p>
          </div>
          {me ? (
            <div className="rounded-none border border-[#EA580C] bg-[#0D0D0D] px-4 py-2 text-center">
              <p className="furniture text-[#A3A3A3]">Your Rank</p>
              <p className="text-lg font-bold text-[#EA580C] tabular-nums">
                #{me.rank}
              </p>
            </div>
          ) : null}
        </div>
      </div>

      {/* Top 3 Podium */}
      {topThree.length > 0 ? (
        <Reveal delay={0.04}>
          <div className="grid gap-4 sm:grid-cols-3 sm:items-end">
            {podiumOrder.map((entry) => {
              const isMe = entry.clerkUserId === userId;
              const isFirst = entry.rank === 1;
              return (
                <SpotlightCard
                  key={entry.clerkUserId}
                  className={[
                    "relative flex flex-col items-center rounded-none border bg-[#0D0D0D] p-6 text-center",
                    isFirst || isMe
                      ? "border-[#EA580C]"
                      : "border-[rgba(245,245,240,0.14)]",
                    isFirst
                      ? "sm:order-2 sm:py-8"
                      : entry.rank === 2
                        ? "sm:order-1"
                        : "sm:order-3",
                  ].join(" ")}
                >
                  {isFirst ? (
                    <span className="script-mark absolute right-5 top-4 text-2xl leading-none">
                      MVP
                    </span>
                  ) : null}

                  <div className="mb-3 flex items-center gap-1.5">
                    {isFirst ? (
                      <IconCrown className="h-5 w-5 text-[#EA580C]" />
                    ) : (
                      <IconTrophy className={`h-4 w-4 ${rankAccent(entry.rank)}`} />
                    )}
                    <span
                      className={`furniture font-bold ${rankAccent(
                        entry.rank
                      )}`}
                    >
                      #{entry.rank}
                    </span>
                  </div>

                  <PlayerAvatar entry={entry} size="lg" />

                  <p className="font-display mt-4 max-w-full truncate text-base font-bold text-[#F5F5F0]">
                    {entry.displayName}
                    {isMe ? (
                      <span className="ml-1.5 rounded-none bg-[#EA580C] px-1.5 py-0.5 furniture font-bold text-[#050505]">
                        You
                      </span>
                    ) : null}
                  </p>
                  {entry.avatarLabel ? (
                    <p className="mt-0.5 text-xs text-[#A3A3A3]">
                      {entry.avatarLabel}
                    </p>
                  ) : null}

                  <p className="mt-4 inline-flex items-center gap-1 text-xl font-bold text-[#EA580C] tabular-nums">
                    <IconBolt className="h-4 w-4" />
                    {entry.xp} XP
                  </p>
                  <p className="mt-1 text-xs text-[#A3A3A3]">
                    Lv.{entry.level} · {entry.streak}{" "}
                    {entry.streak === 1 ? "day" : "days"} streak
                  </p>
                </SpotlightCard>
              );
            })}
          </div>
        </Reveal>
      ) : null}

      {/* Full Rankings Table */}
      <Reveal delay={0.08}>
        <section className="overflow-hidden rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D]">
          <div className="flex items-center justify-between border-b border-[rgba(245,245,240,0.14)] px-5 py-4">
            <h2 className="furniture text-[#F5F5F0]">All Players</h2>
            <span className="furniture text-[#A3A3A3]">
              Ranked by total XP
            </span>
          </div>

          {entries.length > 0 ? (
            <div className="divide-y divide-[rgba(245,245,240,0.14)]">
              {entries.map((entry) => {
                const isMe = entry.clerkUserId === userId;
                return (
                  <div
                    key={entry.clerkUserId}
                    className={[
                      "flex items-center gap-4 px-5 py-3.5 transition-colors",
                      isMe ? "bg-[#141414]" : "hover:bg-[#141414]",
                    ].join(" ")}
                  >
                    <span
                      className={`w-8 shrink-0 text-center furniture font-bold tabular-nums ${rankAccent(
                        entry.rank
                      )}`}
                    >
                      {String(entry.rank).padStart(2, "0")}
                    </span>

                    <PlayerAvatar entry={entry} />

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[#F5F5F0]">
                        {entry.displayName}
                        {isMe ? (
                          <span className="ml-2 rounded-none bg-[#EA580C] px-1.5 py-0.5 furniture font-bold text-[#050505]">
                            You
                          </span>
                        ) : null}
                      </p>
                      <p className="truncate text-xs text-[#A3A3A3]">
                        {entry.avatarLabel ? `${entry.avatarLabel} · ` : ""}
                        Lv.{entry.level} · {entry.totalQuizzes}{" "}
                        {entry.totalQuizzes === 1 ? "quest" : "quests"}
                        {entry.totalQuizzes > 0 ? ` · ${entry.accuracy}% acc` : ""}
                      </p>
                    </div>

                    <div className="hidden items-center gap-1 text-xs text-[#A3A3A3] sm:flex">
                      <IconFlame className="h-4 w-4 text-[#7A7A7A]" />
                      <span className="tabular-nums">
                        {entry.streak} {entry.streak === 1 ? "day" : "days"}
                      </span>
                    </div>

                    <div className="w-24 shrink-0 text-right">
                      <p className="text-sm font-bold text-[#EA580C] tabular-nums">
                        {entry.xp} XP
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="px-6 py-12 text-center">
              <IconTrophy className="mx-auto h-8 w-8 text-[#7A7A7A]" />
              <p className="mt-3 text-sm font-semibold text-[#F5F5F0]">
                No players on the board yet
              </p>
              <p className="mt-1 text-xs text-[#A3A3A3]">
                Complete a quiz to claim the #1 spot.
              </p>
              <Link
                href="/quizzes"
                className="mt-5 inline-flex items-center gap-2 rounded-none bg-[#EA580C] px-5 py-2.5 furniture font-bold text-[#050505] transition-colors hover:bg-[#F97316]"
              >
                Start a Quest <IconChevronRight className="h-4 w-4" />
              </Link>
            </div>
          )}
        </section>
      </Reveal>
    </div>
  );
}
