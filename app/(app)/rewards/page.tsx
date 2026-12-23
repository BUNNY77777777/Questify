import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import BadgeEmblem from "@/components/BadgeEmblem";
import Reveal from "@/components/Reveal";
import SpotlightCard from "@/components/SpotlightCard";
import {
  IconCheck,
  IconChevronRight,
  IconCrown,
  IconFlame,
  IconLock,
  IconMedal,
} from "@/components/icons";
import { getBadgeProgressList, getNextBadge } from "@/lib/badges";
import { getUserStats, liveStreak } from "@/lib/stats-server";

// Streaks update after every daily quest, so always read them fresh.
export const dynamic = "force-dynamic";

const PATH_DAYS = 30;
const MILESTONE_DAYS = new Set([7, 14, 21, 30]);

export default async function RewardsPage() {
  const { userId } = await auth();
  if (!userId) {
    redirect("/sign-in");
  }

  const stats = await getUserStats(userId);
  const currentStreak = liveStreak(stats);
  const bestStreak = Math.max(stats.longestStreak, currentStreak);
  const badges = getBadgeProgressList(bestStreak);
  const nextBadge = getNextBadge(bestStreak);
  const unlockedCount = badges.filter((badge) => badge.unlocked).length;

  const thirtyDayCompleted = Math.min(currentStreak, PATH_DAYS);
  const thirtyDayBadgeUnlocked = bestStreak >= PATH_DAYS;
  const thirtyDayPercent = thirtyDayBadgeUnlocked
    ? 100
    : Math.round((thirtyDayCompleted / PATH_DAYS) * 100);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-6 py-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="furniture text-[#A3A3A3]">Rewards</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#F5F5F0]">
            30-Day Streak Path &amp; Badges
          </h1>
          <p className="mt-1 text-sm text-[#A3A3A3]">
            Keep your daily quest streak alive to unlock profile badges at 30, 50,
            100, 150, and 300 days.
          </p>
        </div>

        <Link
          href="/profile"
          className="inline-flex items-center gap-1.5 rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] px-4 py-2 furniture text-[#F5F5F0] transition-colors hover:bg-[#141414]"
        >
          View on Profile <IconChevronRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] px-5 py-4">
          <p className="furniture text-[#A3A3A3]">Current Streak</p>
          <p className="mt-1.5 inline-flex items-center gap-1.5 text-2xl font-bold text-[#F5F5F0] tabular-nums">
            <IconFlame className="h-5 w-5 text-[#EA580C]" />
            {currentStreak} {currentStreak === 1 ? "day" : "days"}
          </p>
        </div>

        <div className="rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] px-5 py-4">
          <p className="furniture text-[#A3A3A3]">Best Streak</p>
          <p className="mt-1.5 text-2xl font-bold text-[#F5F5F0] tabular-nums">
            {bestStreak} {bestStreak === 1 ? "day" : "days"}
          </p>
        </div>

        <div className="rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] px-5 py-4">
          <p className="furniture text-[#A3A3A3]">Badges Unlocked</p>
          <p className="mt-1.5 inline-flex items-center gap-1.5 text-2xl font-bold text-[#F5F5F0] tabular-nums">
            <IconMedal className="h-5 w-5 text-[#7A7A7A]" />
            {unlockedCount} / {badges.length}
          </p>
        </div>

        <div className="rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] px-5 py-4">
          <p className="furniture text-[#A3A3A3]">Next Badge</p>
          <p className="mt-1.5 text-lg font-bold text-[#F5F5F0]">
            {nextBadge ? `${nextBadge.days} Days` : "All Unlocked"}
          </p>
          <p className="text-[11px] text-[#A3A3A3]">
            {nextBadge
              ? `${nextBadge.daysRemaining} ${
                  nextBadge.daysRemaining === 1 ? "day" : "days"
                } left`
              : "Mythic status reached"}
          </p>
        </div>
      </div>

      {/* 30-Day Streak Path */}
      <Reveal delay={0.05}>
        <SpotlightCard className="rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="furniture text-[#A3A3A3]">30-Day Quest Path</p>
              <h2 className="mt-1 text-xl font-bold text-[#F5F5F0]">
                Road to the 30-Day Ember Badge
              </h2>
              <p className="mt-1 text-xs text-[#A3A3A3]">
                {thirtyDayBadgeUnlocked
                  ? "Unlocked! Keep going to claim the 50, 100, 150, and 300-day badges."
                  : `Day ${thirtyDayCompleted} of ${PATH_DAYS} completed — ${
                      PATH_DAYS - thirtyDayCompleted
                    } ${
                      PATH_DAYS - thirtyDayCompleted === 1 ? "day" : "days"
                    } left to unlock your first profile badge.`}
              </p>
            </div>

            <Link
              href="/quizzes"
              className="inline-flex items-center gap-2 rounded-none bg-[#EA580C] px-5 py-2.5 furniture font-bold text-[#050505] transition-colors hover:bg-[#F97316]"
            >
              Play Today&apos;s Quest <IconChevronRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Progress bar */}
          <div className="mt-5">
            <div className="flex items-center justify-between furniture text-[#A3A3A3]">
              <span className="tabular-nums">
                {thirtyDayBadgeUnlocked ? PATH_DAYS : thirtyDayCompleted} /{" "}
                {PATH_DAYS} days
              </span>
              <span className="tabular-nums text-[#EA580C]">
                {thirtyDayPercent}%
              </span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-none bg-[#141414]">
              <div
                className="h-full rounded-none bg-[#EA580C] transition-all"
                style={{ width: `${thirtyDayPercent}%` }}
              />
            </div>
          </div>

          {/* 30-node trail */}
          <div className="mt-6 grid grid-cols-5 gap-2.5 sm:grid-cols-6 md:grid-cols-10">
            {Array.from({ length: PATH_DAYS }, (_, idx) => {
              const day = idx + 1;
              const isComplete =
                thirtyDayBadgeUnlocked || day <= thirtyDayCompleted;
              const isNext =
                !thirtyDayBadgeUnlocked && day === thirtyDayCompleted + 1;
              const isMilestone = MILESTONE_DAYS.has(day);
              const isFinal = day === PATH_DAYS;

              return (
                <div
                  key={day}
                  className={[
                    "relative flex h-14 flex-col items-center justify-center rounded-none border text-center transition-colors",
                    isFinal && isComplete
                      ? "border-[#EA580C] bg-[#141414] text-[#EA580C]"
                      : isFinal
                        ? "border-[#EA580C] bg-[#050505] text-[#EA580C]"
                        : isComplete
                          ? "border-[#EA580C] bg-[#EA580C] text-[#050505]"
                          : isNext
                            ? "border-[#F97316] bg-[#050505] text-[#F5F5F0]"
                            : isMilestone
                              ? "border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] text-[#F5F5F0]"
                              : "border-[rgba(245,245,240,0.14)] bg-[#050505] text-[#A3A3A3]",
                  ].join(" ")}
                >
                  {isFinal ? (
                    <IconCrown className="h-4 w-4" />
                  ) : isComplete ? (
                    <IconCheck className="h-4 w-4" />
                  ) : (
                    <span className="text-sm font-bold tabular-nums">{day}</span>
                  )}
                  <span
                    className={[
                      "mt-0.5 furniture",
                      isFinal
                        ? "text-[#EA580C]"
                        : isComplete
                          ? "text-[#050505]"
                          : isNext
                            ? "text-[#F97316]"
                            : "text-[#A3A3A3]",
                    ].join(" ")}
                  >
                    {isFinal ? "Badge" : isNext ? "Next" : `D${day}`}
                  </span>
                </div>
              );
            })}
          </div>
        </SpotlightCard>
      </Reveal>

      {/* 5 Milestone Badges */}
      <Reveal delay={0.08}>
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="furniture text-[#A3A3A3]">Profile Badges</p>
              <h2 className="mt-1 text-xl font-bold text-[#F5F5F0]">
                5 Streak Milestones
              </h2>
            </div>
            <span className="furniture text-[#A3A3A3]">
              Based on your best streak ({bestStreak}d)
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {badges.map((badge) => (
              <SpotlightCard
                key={badge.id}
                className={[
                  "flex flex-col rounded-none border bg-[#0D0D0D] p-5",
                  badge.unlocked
                    ? "border-[#EA580C]"
                    : "border-[rgba(245,245,240,0.14)]",
                ].join(" ")}
              >
                <div className="flex items-start justify-between gap-3">
                  <BadgeEmblem badge={badge} unlocked={badge.unlocked} size="md" />
                  {badge.unlocked ? (
                    <span className="inline-flex items-center gap-1 rounded-none border border-[#EA580C] bg-[#050505] px-2.5 py-0.5 furniture text-[#EA580C]">
                      <IconCheck className="h-3 w-3" /> Unlocked
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-none border border-[rgba(245,245,240,0.14)] bg-[#050505] px-2.5 py-0.5 furniture text-[#A3A3A3]">
                      <IconLock className="h-3 w-3" /> Locked
                    </span>
                  )}
                </div>

                <h3 className="mt-4 text-base font-bold text-[#F5F5F0]">
                  {badge.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#A3A3A3]">
                  {badge.subtitle}
                </p>

                <div className="mt-auto pt-4">
                  <div className="flex items-center justify-between furniture text-[#A3A3A3]">
                    <span className="tabular-nums">
                      {badge.progressDays} / {badge.days} days
                    </span>
                    <span
                      className={[
                        "tabular-nums",
                        badge.unlocked ? "text-[#EA580C]" : "text-[#F5F5F0]",
                      ].join(" ")}
                    >
                      {badge.unlocked ? "Earned" : `${badge.daysRemaining} left`}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-none bg-[#141414]">
                    <div
                      className="h-full rounded-none bg-[#EA580C] transition-all"
                      style={{ width: `${badge.percent}%` }}
                    />
                  </div>
                </div>
              </SpotlightCard>
            ))}
          </div>
        </section>
      </Reveal>
    </div>
  );
}
