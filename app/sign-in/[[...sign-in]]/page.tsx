import Link from "next/link";
import { SignIn } from "@clerk/nextjs";
import { APP_NAME } from "@/lib/config";

export default function SignInPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#050505] px-4 py-12 text-[#F5F5F0]">
      <div className="flex w-full flex-col items-center gap-6">
        <Link
          href="/"
          className="text-center transition-opacity hover:opacity-90"
        >
          <h1 className="font-display text-3xl font-medium tracking-[0.14em] text-[#F5F5F0]">
            <span className="text-[#EA580C]">Q</span>
            {APP_NAME.slice(1)}
          </h1>
          <p className="furniture mt-2 text-[#A3A3A3]">
            Sign in to continue your daily quests
          </p>
        </Link>

        <SignIn
          routing="path"
          path="/sign-in"
          signUpUrl="/sign-up"
          fallbackRedirectUrl="/dashboard"
        />
      </div>
    </main>
  );
}
