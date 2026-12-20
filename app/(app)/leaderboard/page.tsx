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

  if (entry.avatarUrl) {
    return (
      <div
        className={[
          "relative flex shrink-0 items-end justify-center overflow-hidden rounded-full border bg-[#0D0D0D]",
          box,
          entry.rank === 1
            ? "border-[#E0A82E]"
            : entry.rank === 2
              ? "border-[#A1A1AA]"
              : entry.rank === 3
                ? "border-[#CD7F32]"
                : "border-[#2A2A2A]",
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
        "flex shrink-0 items-center justify-center rounded-full border bg-[#1E1E1E] font-bold text-[#F4F4F5]",
        box,
        textSize,
        entry.rank === 1
          ? "border-[#E0A82E]"
          : entry.rank === 2
            ? "border-[#A1A1AA]"
            : entry.rank === 3
              ? "border-[#CD7F32]"
              : "border-[#2A2A2A]",
      ].join(" ")}
    >
      {initials(entry.displayName)}
    </div>
  );
}

function rankAccent(rank: number): string {
  if (rank === 1) return "text-[#E0A82E]";
  if (rank === 2) return "text-[#D4D4D8]";
  if (rank === 3) return "text-[#CD7F32]";
  return "text-[#A1A1AA]";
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
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8F2432]">
            Leaderboard
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#F4F4F5]">
            Top Adventurers
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Every player who has signed in to Questify, ranked by total XP earned.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="rounded-lg border border-[#2A2A2A] bg-[#161616] px-4 py-2 text-center">
            <p className="text-[10px] uppercase tracking-wide text-[#A1A1AA]">
              Players
            </p>
            <p className="inline-flex items-center gap-1.5 text-lg font-bold text-[#F4F4F5]">
              <IconUsers className="h-4 w-4 text-[#C8323F]" />
              {entries.length}
            </p>
          </div>
          {me ? (
            <div className="rounded-lg border border-[#8F2432] bg-[#5C111B]/25 px-4 py-2 text-center">
              <p className="text-[10px] uppercase tracking-wide text-[#C9A9AF]">
                Your Rank
              </p>
              <p className="text-lg font-bold text-[#F4F4F5]">#{me.rank}</p>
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
                    "flex flex-col items-center rounded-xl border bg-[#161616] p-6 text-center",
                    isFirst
                      ? "border-[#E0A82E]/70 sm:order-2 sm:py-8"
                      : entry.rank === 2
                        ? "border-[#2A2A2A] sm:order-1"
                        : "border-[#2A2A2A] sm:order-3",
                    isMe ? "ring-1 ring-[#8F2432]" : "",
                  ].join(" ")}
                >
                  <div className="mb-3 flex items-center gap-1.5">
                    {isFirst ? (
                      <IconCrown className="h-5 w-5 text-[#E0A82E]" />
                    ) : (
                      <IconTrophy className={`h-4 w-4 ${rankAccent(entry.rank)}`} />
                    )}
                    <span
                      className={`text-xs font-bold uppercase tracking-[0.18em] ${rankAccent(
                        entry.rank
                      )}`}
                    >
                      #{entry.rank}
                    </span>
                  </div>

                  <PlayerAvatar entry={entry} size="lg" />

                  <p className="mt-4 max-w-full truncate text-base font-bold text-[#F4F4F5]">
                    {entry.displayName}
                    {isMe ? (
                      <span className="ml-1.5 rounded bg-[#5C111B] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#F4F4F5]">
                        You
                      </span>
                    ) : null}
                  </p>
                  {entry.avatarLabel ? (
                    <p className="mt-0.5 text-xs text-[#A1A1AA]">
                      {entry.avatarLabel}
                    </p>
                  ) : null}

                  <p className="mt-4 inline-flex items-center gap-1 text-xl font-bold text-[#F4F4F5]">
                    <IconBolt className="h-4 w-4 text-[#E0A82E]" />
                    {entry.xp} XP
                  </p>
                  <p className="mt-1 text-xs text-[#A1A1AA]">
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
        <section className="overflow-hidden rounded-xl border border-[#2A2A2A] bg-[#161616]">
          <div className="flex items-center justify-between border-b border-[#2A2A2A] px-5 py-4">
            <h2 className="text-sm font-bold uppercase tracking-[0.16em] text-[#F4F4F5]">
              All Players
            </h2>
            <span className="text-xs text-[#A1A1AA]">
              Ranked by total XP
            </span>
          </div>

          {entries.length > 0 ? (
            <div className="divide-y divide-[#2A2A2A]">
              {entries.map((entry) => {
                const isMe = entry.clerkUserId === userId;
                return (
                  <div
                    key={entry.clerkUserId}
                    className={[
                      "flex items-center gap-4 px-5 py-3.5 transition-colors",
                      isMe ? "bg-[#5C111B]/20" : "hover:bg-[#0D0D0D]/60",
                    ].join(" ")}
                  >
                    <span
                      className={`w-8 shrink-0 text-center text-sm font-bold ${rankAccent(
                        entry.rank
                      )}`}
                    >
                      #{entry.rank}
                    </span>

                    <PlayerAvatar entry={entry} />

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[#F4F4F5]">
                        {entry.displayName}
                        {isMe ? (
                          <span className="ml-2 rounded bg-[#5C111B] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#F4F4F5]">
                            You
                          </span>
                        ) : null}
                      </p>
                      <p className="truncate text-xs text-[#A1A1AA]">
                        {entry.avatarLabel ? `${entry.avatarLabel} · ` : ""}
                        Lv.{entry.level} · {entry.totalQuizzes}{" "}
                        {entry.totalQuizzes === 1 ? "quest" : "quests"}
                        {entry.totalQuizzes > 0 ? ` · ${entry.accuracy}% acc` : ""}
                      </p>
                    </div>

                    <div className="hidden items-center gap-1 text-xs text-[#A1A1AA] sm:flex">
                      <IconFlame className="h-4 w-4 text-[#E06A2B]" />
                      <span>
                        {entry.streak} {entry.streak === 1 ? "day" : "days"}
                      </span>
                    </div>

                    <div className="w-24 shrink-0 text-right">
                      <p className="text-sm font-bold text-[#F4F4F5]">
                        {entry.xp} XP
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="px-6 py-12 text-center">
              <IconTrophy className="mx-auto h-8 w-8 text-[#A1A1AA]" />
              <p className="mt-3 text-sm font-semibold text-[#F4F4F5]">
                No players on the board yet
              </p>
              <p className="mt-1 text-xs text-[#A1A1AA]">
                Complete a quiz to claim the #1 spot.
              </p>
              <Link
                href="/quizzes"
                className="mt-5 inline-flex items-center gap-2 rounded-md bg-[#5C111B] px-5 py-2.5 text-sm font-semibold text-[#F4F4F5] transition-colors hover:bg-[#7A1C28]"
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
