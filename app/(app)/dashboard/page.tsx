import type { ComponentType, ReactNode, SVGProps } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@clerk/nextjs/server";
import CountUp from "@/components/CountUp";
import Reveal from "@/components/Reveal";
import WordReveal from "@/components/WordReveal";
import { getNextBadge } from "@/lib/badges";
import { getLeaderboard } from "@/lib/leaderboard-server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import {
  getUserRank,
  getUserStats,
  liveStreak,
  overallAccuracy,
} from "@/lib/stats-server";
import { XP_PER_CORRECT } from "@/lib/xp";
import {
  IconBarChart,
  IconBolt,
  IconBrain,
  IconCalendar,
  IconChevronRight,
  IconFlame,
  IconGem,
  IconMedal,
  IconStar,
  IconTrendingUp,
  IconTrophy,
} from "@/components/icons";

type IconComponent = ComponentType<SVGProps<SVGSVGElement>>;

interface StatCard {
  Icon: IconComponent;
  value: ReactNode;
  label: string;
  color: string;
}

const STREAK_DOTS = 7;

function ProgressRing({ value }: { value: number }) {
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const dash = (value / 100) * circumference;

  return (
    <div className="relative h-24 w-24 shrink-0">
      <svg viewBox="0 0 80 80" className="h-full w-full -rotate-90">
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          stroke="rgba(245,245,240,0.14)"
          strokeWidth="8"
        />
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          stroke="#EA580C"
          strokeWidth="8"
          strokeLinecap="butt"
          strokeDasharray={`${dash} ${circumference - dash}`}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-lg font-bold tabular-nums text-[#F5F5F0]">
          <CountUp value={value} suffix="%" />
        </span>
      </div>
    </div>
  );
}

export default async function DashboardPage() {
  const user = await currentUser();

  if (!user) {
    redirect("/sign-in");
  }

  const clerkName = [user.firstName, user.lastName].filter(Boolean).join(" ");
  let displayName =
    clerkName ||
    user.username ||
    user.primaryEmailAddress?.emailAddress ||
    "Adventurer";

  try {
    const supabase = getSupabaseAdmin();
    const { data } = await supabase
      .from("users")
      .select("name")
      .eq("clerk_user_id", user.id)
      .maybeSingle();

    if (data?.name) {
      displayName = data.name;
    }
  } catch {
    // Fall back to the Clerk profile if Supabase isn't configured yet
  }

  const [stats, topPlayers] = await Promise.all([
    getUserStats(user.id),
    getLeaderboard(3),
  ]);
  const rank = await getUserRank(stats.xp);
  const streak = liveStreak(stats);
  const bestStreak = Math.max(stats.longestStreak, streak);
  const nextBadge = getNextBadge(bestStreak);
  const accuracy = overallAccuracy(stats);

  const statCards: StatCard[] = [
    {
      Icon: IconStar,
      value: <CountUp value={stats.level} prefix="Lv." />,
      label: "Current Level",
      color: "#7A7A7A",
    },
    {
      Icon: IconBolt,
      value: <CountUp value={stats.xp} />,
      label: "Total XP",
      color: "#7A7A7A",
    },
    {
      Icon: IconFlame,
      value: (
        <>
          <CountUp value={streak} /> {streak === 1 ? "Day" : "Days"}
        </>
      ),
      label: "Streak",
      color: "#7A7A7A",
    },
    {
      Icon: IconMedal,
      value: rank ? <CountUp value={rank} prefix="#" /> : "—",
      label: "Your Rank",
      color: "#7A7A7A",
    },
  ];

  const firstName = displayName.split(/\s+/)[0];

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-6 py-8">
      {/* Welcome */}
      <div>
        <WordReveal
          segments={[
            { text: "Welcome back," },
            { text: firstName, className: "text-[#F97316] italic" },
            { text: "!" },
          ]}
          className="text-3xl font-bold tracking-tight text-[#F5F5F0]"
        />
        <p className="mt-2 text-sm text-[#A3A3A3]">
          Keep learning. Keep growing. 🚀
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-none border border-[rgba(245,245,240,0.14)] bg-[rgba(245,245,240,0.14)] lg:grid-cols-4">
        {statCards.map(({ Icon, value, label, color }, index) => (
          <Reveal key={label} delay={index * 0.05} className="bg-[#0D0D0D]">
            <div className="flex h-full flex-col justify-between gap-5 px-5 py-5">
              <div className="flex items-center justify-between">
                <span className="furniture tabular-nums text-[#7A7A7A]">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <Icon className="h-4 w-4 shrink-0" style={{ color }} />
              </div>
              <div>
                <p className="text-2xl font-bold tabular-nums text-[#EA580C]">
                  {value}
                </p>
                <p className="furniture mt-1.5 text-[#A3A3A3]">{label}</p>
              </div>
            </div>
          </Reveal>
        ))}
      </div>

      {/* Daily quest + streak */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Reveal className="lg:col-span-2" delay={0.05}>
          <div className="relative h-full overflow-hidden rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] p-6">
            <div className="relative z-10 max-w-md">
            <div className="flex flex-wrap items-center gap-3">
              <IconCalendar className="h-4 w-4 text-[#7A7A7A]" />
              <span className="furniture text-[#F5F5F0]">
                Today&rsquo;s Daily Quest
              </span>
              <span className="rounded-none border border-[#6BD68A] px-2.5 py-0.5 furniture text-[#6BD68A]">
                Easy
              </span>
            </div>

            <h2 className="mt-4 text-2xl font-bold text-[#F5F5F0]">
              Mind &amp; Logic Challenge
            </h2>
            <p className="mt-2 text-sm text-[#A3A3A3]">
              Test your reasoning skills with an exciting quiz!
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-5">
              <span className="inline-flex items-center gap-2 text-sm tabular-nums text-[#A3A3A3]">
                <IconBarChart className="h-4 w-4 text-[#7A7A7A]" />{" "}
                {stats.totalQuestions} answered
              </span>
              <span className="inline-flex items-center gap-2 text-sm tabular-nums text-[#A3A3A3]">
                <IconStar className="h-4 w-4 text-[#7A7A7A]" /> +{XP_PER_CORRECT} XP
                per correct
              </span>
              <Link
                href="/quizzes"
                className="inline-flex items-center gap-2 rounded-none bg-[#EA580C] px-5 py-2.5 furniture font-bold text-[#050505] transition-colors hover:bg-[#F97316]"
              >
                Start Quest <IconChevronRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <IconBrain className="pointer-events-none absolute -right-4 top-1/2 hidden h-48 w-48 -translate-y-1/2 text-[#EA580C]/10 sm:block" />
          </div>
        </Reveal>

        <Reveal className="flex flex-col gap-4" delay={0.1}>
          <div className="relative overflow-hidden rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] p-5">
            <div className="flex items-center gap-2">
              <IconFlame className="h-4 w-4 text-[#EA580C]" />
              <span className="furniture text-[#F5F5F0]">
                Your Streak
              </span>
            </div>
            <p className="mt-4 text-3xl font-bold tabular-nums text-[#EA580C]">
              <CountUp value={streak} /> {streak === 1 ? "Day" : "Days"}
            </p>
            <p className="text-xs text-[#A3A3A3]">
              {streak > 0 ? "Keep going!" : "Play a quiz to start a streak"}
            </p>

            <div className="mt-4 flex gap-2">
              {Array.from({ length: STREAK_DOTS }).map((_, i) => (
                <span
                  key={i}
                  className={`h-2.5 w-2.5 rounded-none ${
                    i < Math.min(streak, STREAK_DOTS)
                      ? "bg-[#EA580C]"
                      : "bg-[rgba(245,245,240,0.14)]"
                  }`}
                />
              ))}
            </div>

            <IconFlame className="pointer-events-none absolute right-4 top-5 h-16 w-16 text-[#EA580C]/10" />
          </div>

          <Link
            href="/rewards"
            className="flex items-center gap-3 rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] px-5 py-4 transition-colors hover:bg-[#141414]"
          >
            <IconGem className="h-6 w-6 shrink-0 text-[#EA580C]" />
            <div className="min-w-0 flex-1">
              <p className="furniture text-[#F5F5F0]">Next Reward</p>
              <p className="truncate text-xs tabular-nums text-[#A3A3A3]">
                {nextBadge
                  ? `${nextBadge.title} · ${nextBadge.daysRemaining} ${
                      nextBadge.daysRemaining === 1 ? "day" : "days"
                    } left`
                  : "All 5 badges unlocked!"}
              </p>
            </div>
            <IconChevronRight className="h-5 w-5 shrink-0 text-[#7A7A7A]" />
          </Link>
        </Reveal>
      </div>

      {/* Progress + leaderboard */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Reveal delay={0.05}>
          <div className="h-full rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] p-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#F5F5F0]">Your Progress</h2>
            <Link
              href="/profile"
              className="inline-flex items-center gap-1 furniture text-[#A3A3A3] transition-colors hover:text-[#F5F5F0]"
            >
              View Details <IconChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="flex items-center gap-5">
            <ProgressRing value={accuracy} />
            <div className="flex-1 space-y-3">
              <div>
                <p className="furniture text-[#A3A3A3]">Overall Accuracy</p>
                <p className="inline-flex items-center gap-1 text-xs font-medium tabular-nums text-[#6BD68A]">
                  <IconTrendingUp className="h-3.5 w-3.5" /> {stats.totalCorrect}/
                  {stats.totalQuestions} correct
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 border-t border-[rgba(245,245,240,0.14)] pt-3">
                <div>
                  <p className="furniture text-[#A3A3A3]">Quests Completed</p>
                  <p className="text-lg font-bold tabular-nums text-[#F5F5F0]">
                    {stats.totalQuizzes}
                  </p>
                </div>
                <div>
                  <p className="furniture text-[#A3A3A3]">Questions Answered</p>
                  <p className="text-lg font-bold tabular-nums text-[#F5F5F0]">
                    {stats.totalQuestions}
                  </p>
                </div>
              </div>
            </div>
          </div>
          </div>
        </Reveal>

        <Reveal delay={0.1}>
          <div className="h-full rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <IconTrophy className="h-4 w-4 text-[#7A7A7A]" />
              <h2 className="text-lg font-bold text-[#F5F5F0]">
                Leaderboard Preview
              </h2>
            </div>
            <Link
              href="/leaderboard"
              className="inline-flex items-center gap-1 furniture text-[#A3A3A3] transition-colors hover:text-[#F5F5F0]"
            >
              View Full Leaderboard <IconChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {topPlayers.length > 0 ? (
            <div className="divide-y divide-[rgba(245,245,240,0.14)] border-t border-[rgba(245,245,240,0.14)]">
              {topPlayers.map((player, index) => {
                const isMe = player.clerkUserId === user.id;
                const isCutout = Boolean(player.avatarUrl?.startsWith("/avatars/"));
                const initials = player.displayName
                  .trim()
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((part) => part[0] ?? "")
                  .join("")
                  .toUpperCase();
                return (
                  <Reveal key={player.clerkUserId} delay={index * 0.05}>
                    <div
                      className={[
                        "flex items-center gap-3 px-1 py-3",
                        isMe ? "bg-[#EA580C]/10" : "",
                      ].join(" ")}
                    >
                      <span className="w-6 furniture tabular-nums text-[#EA580C]">
                        {String(player.rank).padStart(2, "0")}
                      </span>
                      {player.avatarUrl ? (
                        <span className="flex h-8 w-8 shrink-0 items-end justify-center overflow-hidden rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={player.avatarUrl}
                            alt={player.displayName}
                            className={
                              isCutout
                                ? "h-full w-full object-contain object-bottom"
                                : "h-full w-full object-cover"
                            }
                          />
                        </span>
                      ) : (
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-none bg-[#141414] text-xs font-semibold text-[#F5F5F0]">
                          {initials || "?"}
                        </span>
                      )}
                      <span className="flex-1 truncate text-sm font-medium text-[#F5F5F0]">
                        {player.displayName}
                      </span>
                      {player.rank === 1 && (
                        <span className="script-mark text-sm">MVP</span>
                      )}
                      <span className="shrink-0 text-sm font-semibold tabular-nums text-[#A3A3A3]">
                        {player.xp} XP
                      </span>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center gap-3 border-t border-[rgba(245,245,240,0.14)] px-1 py-3">
              <span className="w-6 furniture tabular-nums text-[#A3A3A3]">00</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-none bg-[#141414] text-xs font-semibold text-[#A3A3A3]">
                &mdash;
              </span>
              <span className="flex-1 text-sm font-medium text-[#A3A3A3]">
                No players yet
              </span>
              <span className="text-sm tabular-nums text-[#A3A3A3]">0 XP</span>
            </div>
          )}
          </div>
        </Reveal>
      </div>
    </div>
  );
}
