import type { ComponentType, ReactNode, SVGProps } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@clerk/nextjs/server";
import CountUp from "@/components/CountUp";
import Reveal from "@/components/Reveal";
import SpotlightCard from "@/components/SpotlightCard";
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
  IconClock,
  IconFlame,
  IconGem,
  IconMedal,
  IconPuzzle,
  IconSparkles,
  IconStar,
  IconTimer,
  IconTrendingUp,
  IconTrophy,
  IconUsers,
} from "@/components/icons";

type IconComponent = ComponentType<SVGProps<SVGSVGElement>>;

interface StatCard {
  Icon: IconComponent;
  value: ReactNode;
  label: string;
  color: string;
}

const GAME_MODES: { Icon: IconComponent; label: string }[] = [
  { Icon: IconBolt, label: "Quick Quiz" },
  { Icon: IconFlame, label: "Boss Battle" },
  { Icon: IconBrain, label: "Brain Teasers" },
  { Icon: IconPuzzle, label: "Riddles & Puzzles" },
  { Icon: IconTimer, label: "Speed Challenge" },
  { Icon: IconUsers, label: "Knowledge Duel" },
];

const TOPICS = [
  "Mathematics",
  "Science",
  "Technology",
  "General Knowledge",
  "History",
  "Geography",
];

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
          stroke="#2A2A2A"
          strokeWidth="8"
        />
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          stroke="#C8323F"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference - dash}`}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-lg font-bold text-[#F4F4F5]">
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
      color: "#E0A82E",
    },
    {
      Icon: IconBolt,
      value: <CountUp value={stats.xp} />,
      label: "Total XP",
      color: "#E0A82E",
    },
    {
      Icon: IconFlame,
      value: (
        <>
          <CountUp value={streak} /> {streak === 1 ? "Day" : "Days"}
        </>
      ),
      label: "Streak",
      color: "#E06A2B",
    },
    {
      Icon: IconMedal,
      value: rank ? <CountUp value={rank} prefix="#" /> : "—",
      label: "Your Rank",
      color: "#E0A82E",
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
            { text: firstName, className: "text-[#C8323F]" },
            { text: "!" },
          ]}
          className="text-3xl font-bold tracking-tight text-[#F4F4F5]"
        />
        <p className="mt-2 text-sm text-[#A1A1AA]">
          Keep learning. Keep growing. 🚀
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {statCards.map(({ Icon, value, label, color }, index) => (
          <Reveal key={label} delay={index * 0.05}>
            <SpotlightCard className="flex h-full items-center gap-4 rounded-xl border border-[#2A2A2A] bg-[#161616] px-5 py-4">
              <Icon className="h-7 w-7 shrink-0" style={{ color }} />
              <div>
                <p className="text-lg font-bold text-[#F4F4F5]">{value}</p>
                <p className="text-xs text-[#A1A1AA]">{label}</p>
              </div>
            </SpotlightCard>
          </Reveal>
        ))}
      </div>

      {/* Daily quest + streak */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Reveal className="lg:col-span-2" delay={0.05}>
          <SpotlightCard className="relative h-full overflow-hidden rounded-xl border border-[#3A121C] bg-gradient-to-br from-[#2A0A11] via-[#1C0A0E] to-[#140A0C] p-6">
            <div className="relative z-10 max-w-md">
            <div className="flex flex-wrap items-center gap-2">
              <IconCalendar className="h-4 w-4 text-[#C8323F]" />
              <span className="text-sm font-medium text-[#F4F4F5]">
                Today&rsquo;s Daily Quest
              </span>
              <span className="rounded-full bg-[#1E3A24] px-2.5 py-0.5 text-xs font-medium text-[#6BD68A]">
                Easy
              </span>
            </div>

            <h2 className="mt-4 text-2xl font-bold text-[#F4F4F5]">
              Mind &amp; Logic Challenge
            </h2>
            <p className="mt-2 text-sm text-[#C9A9AF]">
              Test your reasoning skills with an exciting quiz!
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-5">
              <span className="inline-flex items-center gap-2 text-sm text-[#E8D6D9]">
                <IconBarChart className="h-4 w-4" /> {stats.totalQuestions} answered
              </span>
              <span className="inline-flex items-center gap-2 text-sm text-[#E8D6D9]">
                <IconStar className="h-4 w-4 text-[#E0A82E]" /> +{XP_PER_CORRECT} XP
                per correct
              </span>
              <Link
                href="/quizzes"
                className="inline-flex items-center gap-2 rounded-lg bg-[#C8323F] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#7A1C28]"
              >
                Start Quest <IconChevronRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <IconBrain className="pointer-events-none absolute -right-4 top-1/2 hidden h-48 w-48 -translate-y-1/2 text-[#C8323F]/40 drop-shadow-[0_0_30px_rgba(200,50,63,0.35)] sm:block" />
          </SpotlightCard>
        </Reveal>

        <Reveal className="flex flex-col gap-4" delay={0.1}>
          <SpotlightCard className="relative overflow-hidden rounded-xl border border-[#2A2A2A] bg-[#161616] p-5">
            <div className="flex items-center gap-2">
              <IconFlame className="h-4 w-4 text-[#E06A2B]" />
              <span className="text-sm font-medium text-[#F4F4F5]">
                Your Streak
              </span>
            </div>
            <p className="mt-4 text-3xl font-bold text-[#F4F4F5]">
              <CountUp value={streak} /> {streak === 1 ? "Day" : "Days"}
            </p>
            <p className="text-xs text-[#A1A1AA]">
              {streak > 0 ? "Keep going!" : "Play a quiz to start a streak"}
            </p>

            <div className="mt-4 flex gap-2">
              {Array.from({ length: STREAK_DOTS }).map((_, i) => (
                <span
                  key={i}
                  className={`h-2.5 w-2.5 rounded-full ${
                    i < Math.min(streak, STREAK_DOTS)
                      ? "bg-[#C8323F]"
                      : "bg-[#2A2A2A]"
                  }`}
                />
              ))}
            </div>

            <IconFlame className="pointer-events-none absolute right-4 top-5 h-16 w-16 text-[#E06A2B]/70 drop-shadow-[0_0_20px_rgba(224,106,43,0.4)]" />
          </SpotlightCard>

          <Link
            href="/rewards"
            className="flex items-center gap-3 rounded-xl border border-[#2A2A2A] bg-[#161616] px-5 py-4 transition-colors hover:border-[#8F2432]"
          >
            <IconGem className="h-6 w-6 shrink-0 text-[#C8323F]" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-[#F4F4F5]">Next Reward</p>
              <p className="truncate text-xs text-[#A1A1AA]">
                {nextBadge
                  ? `${nextBadge.title} · ${nextBadge.daysRemaining} ${
                      nextBadge.daysRemaining === 1 ? "day" : "days"
                    } left`
                  : "All 5 badges unlocked!"}
              </p>
            </div>
            <IconChevronRight className="h-5 w-5 shrink-0 text-[#A1A1AA]" />
          </Link>
        </Reveal>
      </div>

      {/* Game modes + progress */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Reveal className="lg:col-span-2" delay={0.05}>
          <SpotlightCard className="h-full rounded-xl border border-[#2A2A2A] bg-[#161616] p-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#F4F4F5]">Game Modes</h2>
            <Link
              href="/quizzes"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#A1A1AA] transition-colors hover:text-[#F4F4F5]"
            >
              View All <IconChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {GAME_MODES.map(({ Icon, label }) => (
              <div
                key={label}
                className="flex flex-col items-center gap-3 rounded-lg border border-[#2A2A2A] bg-[#0D0D0D] px-3 py-5 text-center"
              >
                <Icon className="h-7 w-7 text-[#C8323F]" />
                <span className="text-xs font-medium text-[#F4F4F5]">
                  {label}
                </span>
              </div>
            ))}
          </div>
          </SpotlightCard>
        </Reveal>

        <Reveal delay={0.1}>
          <SpotlightCard className="h-full rounded-xl border border-[#2A2A2A] bg-[#161616] p-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#F4F4F5]">Your Progress</h2>
            <Link
              href="/profile"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#A1A1AA] transition-colors hover:text-[#F4F4F5]"
            >
              View Details <IconChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="flex items-center gap-5">
            <ProgressRing value={accuracy} />
            <div className="flex-1 space-y-3">
              <div>
                <p className="text-sm text-[#A1A1AA]">Overall Accuracy</p>
                <p className="inline-flex items-center gap-1 text-xs font-medium text-[#6BD68A]">
                  <IconTrendingUp className="h-3.5 w-3.5" /> {stats.totalCorrect}/
                  {stats.totalQuestions} correct
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 border-t border-[#2A2A2A] pt-3">
                <div>
                  <p className="text-xs text-[#A1A1AA]">Quests Completed</p>
                  <p className="text-lg font-bold text-[#F4F4F5]">
                    {stats.totalQuizzes}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#A1A1AA]">Questions Answered</p>
                  <p className="text-lg font-bold text-[#F4F4F5]">
                    {stats.totalQuestions}
                  </p>
                </div>
              </div>
            </div>
          </div>
          </SpotlightCard>
        </Reveal>
      </div>

      {/* Topics + leaderboard */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Reveal className="lg:col-span-2" delay={0.05}>
          <SpotlightCard className="h-full rounded-xl border border-[#2A2A2A] bg-[#161616] p-6">
          <div className="mb-5 flex items-center gap-2">
            <IconSparkles className="h-4 w-4 text-[#C8323F]" />
            <h2 className="text-lg font-bold text-[#F4F4F5]">Explore Topics</h2>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {TOPICS.map((topic, i) => (
              <span
                key={topic}
                className={
                  i === 0
                    ? "rounded-full bg-[#C8323F] px-4 py-2 text-xs font-medium text-white"
                    : "rounded-full border border-[#2A2A2A] bg-[#0D0D0D] px-4 py-2 text-xs font-medium text-[#C7C7CC]"
                }
              >
                {topic}
              </span>
            ))}
            <Link
              href="/quizzes"
              className="inline-flex items-center gap-1 rounded-full border border-[#2A2A2A] bg-[#0D0D0D] px-4 py-2 text-xs font-medium text-[#C7C7CC] transition-colors hover:border-[#8F2432]"
            >
              More <IconChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          </SpotlightCard>
        </Reveal>

        <Reveal delay={0.1}>
          <SpotlightCard className="h-full rounded-xl border border-[#2A2A2A] bg-[#161616] p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <IconTrophy className="h-4 w-4 text-[#E0A82E]" />
              <h2 className="text-lg font-bold text-[#F4F4F5]">
                Leaderboard Preview
              </h2>
            </div>
            <Link
              href="/leaderboard"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#C8323F] transition-colors hover:text-[#F4F4F5]"
            >
              View Full Leaderboard <IconChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {topPlayers.length > 0 ? (
            <div className="space-y-2">
              {topPlayers.map((player) => {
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
                  <div
                    key={player.clerkUserId}
                    className={[
                      "flex items-center gap-3 rounded-lg border px-4 py-2.5",
                      isMe
                        ? "border-[#8F2432] bg-[#5C111B]/20"
                        : "border-[#2A2A2A] bg-[#0D0D0D]",
                    ].join(" ")}
                  >
                    <span
                      className={`w-5 text-sm font-bold ${
                        player.rank === 1
                          ? "text-[#E0A82E]"
                          : player.rank === 2
                            ? "text-[#D4D4D8]"
                            : "text-[#CD7F32]"
                      }`}
                    >
                      {player.rank}
                    </span>
                    {player.avatarUrl ? (
                      <span className="flex h-8 w-8 shrink-0 items-end justify-center overflow-hidden rounded-full border border-[#2A2A2A] bg-[#161616]">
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
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2A2A2A] text-xs font-semibold text-[#F4F4F5]">
                        {initials || "?"}
                      </span>
                    )}
                    <span className="flex-1 truncate text-sm font-medium text-[#F4F4F5]">
                      {player.displayName}
                    </span>
                    <span className="shrink-0 text-sm font-semibold text-[#A1A1AA]">
                      {player.xp} XP
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-lg border border-[#2A2A2A] bg-[#0D0D0D] px-4 py-3">
              <span className="w-4 text-sm font-semibold text-[#A1A1AA]">0</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#2A2A2A] text-xs font-semibold text-[#A1A1AA]">
                &mdash;
              </span>
              <span className="flex-1 text-sm font-medium text-[#A1A1AA]">
                No players yet
              </span>
              <span className="text-sm text-[#A1A1AA]">0 XP</span>
            </div>
          )}
          </SpotlightCard>
        </Reveal>
      </div>
    </div>
  );
}
