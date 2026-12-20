import Link from "next/link";
import { SignUp } from "@clerk/nextjs";
import { APP_NAME } from "@/lib/config";

export default function SignUpPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#0D0D0D] px-4 py-12 text-[#F4F4F5]">
      <div className="flex w-full flex-col items-center gap-6">
        <Link
          href="/"
          className="text-center transition-opacity hover:opacity-90"
        >
          <h1 className="font-wordmark text-3xl font-extrabold tracking-[0.14em] text-[#F4F4F5]">
            <span className="text-[#8F2432]">Q</span>
            {APP_NAME.slice(1)}
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Create your account and start your first quest
          </p>
        </Link>

        <SignUp
          routing="path"
          path="/sign-up"
          signInUrl="/sign-in"
          fallbackRedirectUrl="/dashboard"
        />
      </div>
    </main>
  );
}
