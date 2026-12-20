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
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8F2432]">
            Rewards
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#F4F4F5]">
            30-Day Streak Path &amp; Badges
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Keep your daily quest streak alive to unlock profile badges at 30, 50,
            100, 150, and 300 days.
          </p>
        </div>

        <Link
          href="/profile"
          className="inline-flex items-center gap-1.5 rounded-md border border-[#2A2A2A] bg-[#161616] px-4 py-2 text-xs font-semibold text-[#F4F4F5] transition-colors hover:border-[#8F2432]"
        >
          View on Profile <IconChevronRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-[#2A2A2A] bg-[#161616] px-5 py-4">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-[#A1A1AA]">
            Current Streak
          </p>
          <p className="mt-1.5 inline-flex items-center gap-1.5 text-2xl font-bold text-[#F4F4F5]">
            <IconFlame className="h-5 w-5 text-[#E06A2B]" />
            {currentStreak} {currentStreak === 1 ? "day" : "days"}
          </p>
        </div>

        <div className="rounded-xl border border-[#2A2A2A] bg-[#161616] px-5 py-4">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-[#A1A1AA]">
            Best Streak
          </p>
          <p className="mt-1.5 text-2xl font-bold text-[#F4F4F5]">
            {bestStreak} {bestStreak === 1 ? "day" : "days"}
          </p>
        </div>

        <div className="rounded-xl border border-[#2A2A2A] bg-[#161616] px-5 py-4">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-[#A1A1AA]">
            Badges Unlocked
          </p>
          <p className="mt-1.5 inline-flex items-center gap-1.5 text-2xl font-bold text-[#F4F4F5]">
            <IconMedal className="h-5 w-5 text-[#E0A82E]" />
            {unlockedCount} / {badges.length}
          </p>
        </div>

        <div className="rounded-xl border border-[#2A2A2A] bg-[#161616] px-5 py-4">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-[#A1A1AA]">
            Next Badge
          </p>
          <p className="mt-1.5 text-lg font-bold text-[#F4F4F5]">
            {nextBadge ? `${nextBadge.days} Days` : "All Unlocked"}
          </p>
          <p className="text-[11px] text-[#A1A1AA]">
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
        <SpotlightCard className="rounded-xl border border-[#2A2A2A] bg-[#161616] p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8F2432]">
                30-Day Quest Path
              </p>
              <h2 className="mt-1 text-xl font-bold text-[#F4F4F5]">
                Road to the 30-Day Ember Badge
              </h2>
              <p className="mt-1 text-xs text-[#A1A1AA]">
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
              className="inline-flex items-center gap-2 rounded-md bg-[#5C111B] px-5 py-2.5 text-sm font-semibold text-[#F4F4F5] transition-colors hover:bg-[#7A1C28]"
            >
              Play Today&apos;s Quest <IconChevronRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Progress bar */}
          <div className="mt-5">
            <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
              <span>
                {thirtyDayBadgeUnlocked ? PATH_DAYS : thirtyDayCompleted} /{" "}
                {PATH_DAYS} days
              </span>
              <span className="font-semibold text-[#F4F4F5]">
                {thirtyDayPercent}%
              </span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#2A2A2A]">
              <div
                className="h-full rounded-full bg-[#C8323F] transition-all"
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
                    "relative flex h-14 flex-col items-center justify-center rounded-lg border text-center transition-colors",
                    isFinal && isComplete
                      ? "border-[#E0A82E] bg-[#211A0A] text-[#E0A82E]"
                      : isFinal
                        ? "border-[#6E5215] bg-[#1A1508] text-[#E0A82E]"
                        : isComplete
                          ? "border-[#8F2432] bg-[#5C111B] text-[#F4F4F5]"
                          : isNext
                            ? "border-[#C8323F] bg-[#0D0D0D] text-[#F4F4F5]"
                            : isMilestone
                              ? "border-[#3A3A3A] bg-[#0D0D0D] text-[#D4D4D8]"
                              : "border-[#2A2A2A] bg-[#0D0D0D] text-[#A1A1AA]",
                  ].join(" ")}
                >
                  {isFinal ? (
                    <IconCrown className="h-4 w-4" />
                  ) : isComplete ? (
                    <IconCheck className="h-4 w-4" />
                  ) : (
                    <span className="text-sm font-bold">{day}</span>
                  )}
                  <span
                    className={[
                      "mt-0.5 text-[9px] font-semibold uppercase tracking-wide",
                      isFinal
                        ? "text-[#E0A82E]"
                        : isComplete
                          ? "text-[#E8D6D9]"
                          : isNext
                            ? "text-[#C8323F]"
                            : "text-[#71717A]",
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
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8F2432]">
                Profile Badges
              </p>
              <h2 className="mt-1 text-xl font-bold text-[#F4F4F5]">
                5 Streak Milestones
              </h2>
            </div>
            <span className="text-xs text-[#A1A1AA]">
              Based on your best streak ({bestStreak}d)
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {badges.map((badge) => {
              const unlockedBorderClass =
                badge.tier === "ember"
                  ? "border-[#8F2432]"
                  : badge.tier === "vanguard"
                    ? "border-[#6E3416]"
                    : badge.tier === "centurion"
                      ? "border-[#52525B]"
                      : badge.tier === "legend"
                        ? "border-[#6E5215]"
                        : "border-[#8F2432]";
              return (
                <SpotlightCard
                  key={badge.id}
                  className={[
                    "flex flex-col rounded-xl border bg-[#161616] p-5",
                    badge.unlocked ? unlockedBorderClass : "border-[#2A2A2A]",
                  ].join(" ")}
                >
                  <div className="flex items-start justify-between gap-3">
                    <BadgeEmblem badge={badge} unlocked={badge.unlocked} size="md" />
                    {badge.unlocked ? (
                      <span
                        style={{
                          borderColor: badge.border,
                          backgroundColor: badge.surface,
                          color: badge.accent,
                        }}
                        className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
                      >
                        <IconCheck className="h-3 w-3" /> Unlocked
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#2A2A2A] bg-[#0D0D0D] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#A1A1AA]">
                        <IconLock className="h-3 w-3" /> Locked
                      </span>
                    )}
                  </div>

                  <h3 className="mt-4 text-base font-bold text-[#F4F4F5]">
                    {badge.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#A1A1AA]">
                    {badge.subtitle}
                  </p>

                  <div className="mt-auto pt-4">
                    <div className="flex items-center justify-between text-[11px] text-[#A1A1AA]">
                      <span>
                        {badge.progressDays} / {badge.days} days
                      </span>
                      <span className="font-semibold text-[#F4F4F5]">
                        {badge.unlocked
                          ? "Earned"
                          : `${badge.daysRemaining} left`}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#2A2A2A]">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${badge.percent}%`,
                          backgroundColor: badge.unlocked
                            ? badge.accent
                            : "#5C111B",
                        }}
                      />
                    </div>
                  </div>
                </SpotlightCard>
              );
            })}
          </div>
        </section>
      </Reveal>
    </div>
  );
}
