import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import WordReveal from "@/components/WordReveal";
import TopicMarquee from "@/components/TopicMarquee";
import ScrollFeatureSection from "@/components/ScrollFeatureSection";
import { APP_NAME, APP_TAGLINE } from "@/lib/config";

export default async function HomePage() {
  const { userId } = await auth();
  const isSignedIn = Boolean(userId);

  return (
    <main className="flex min-h-screen flex-col bg-[#0D0D0D] text-[#F4F4F5]">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between border-b border-[#2A2A2A] px-6 py-5">
        <Link
          href="/"
          className="font-wordmark text-lg font-extrabold tracking-[0.16em] text-[#F4F4F5] transition-colors hover:text-[#A1A1AA]"
        >
          <span className="text-[#8F2432]">Q</span>
          {APP_NAME.slice(1)}
        </Link>

        <nav className="flex items-center gap-3">
          {isSignedIn ? (
            <Link
              href="/dashboard"
              className="rounded-md bg-[#5C111B] px-4 py-2 text-sm font-medium text-[#F4F4F5] transition-colors hover:bg-[#7A1C28]"
            >
              Go to Dashboard
            </Link>
          ) : (
            <>
              <Link
                href="/sign-in"
                className="rounded-md px-4 py-2 text-sm font-medium text-[#A1A1AA] transition-colors hover:text-[#F4F4F5]"
              >
                Sign In
              </Link>
              <Link
                href="/sign-up"
                className="rounded-md bg-[#5C111B] px-4 py-2 text-sm font-medium text-[#F4F4F5] transition-colors hover:bg-[#7A1C28]"
              >
                Get Started
              </Link>
            </>
          )}
        </nav>
      </header>

      <section className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-6 pb-20 text-center">
        <p className="mb-5 text-xs font-semibold uppercase tracking-[0.2em] text-[#8F2432]">
          Daily Learning Quests
        </p>

        <WordReveal
          segments={[{ text: APP_NAME }]}
          className="font-wordmark text-4xl font-extrabold tracking-[0.14em] text-[#F4F4F5] sm:text-6xl"
        />

        <p className="mt-5 max-w-xl text-base leading-relaxed text-[#A1A1AA] sm:text-lg">
          {APP_TAGLINE}
        </p>

        <div className="mt-10 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
          {isSignedIn ? (
            <Link
              href="/dashboard"
              className="w-full rounded-md bg-[#5C111B] px-7 py-3 text-sm font-semibold text-[#F4F4F5] transition-colors hover:bg-[#7A1C28] sm:w-auto"
            >
              Go to Dashboard
            </Link>
          ) : (
            <>
              <Link
                href="/sign-up"
                className="w-full rounded-md bg-[#5C111B] px-7 py-3 text-sm font-semibold text-[#F4F4F5] transition-colors hover:bg-[#7A1C28] sm:w-auto"
              >
                Get Started
              </Link>
              <Link
                href="/sign-in"
                className="w-full rounded-md border border-[#2A2A2A] bg-[#161616] px-7 py-3 text-sm font-semibold text-[#F4F4F5] transition-colors hover:border-[#8F2432] sm:w-auto"
              >
                Sign In
              </Link>
            </>
          )}
        </div>
      </section>

      <TopicMarquee className="pb-4" />

      <ScrollFeatureSection />
    </main>
  );
}
