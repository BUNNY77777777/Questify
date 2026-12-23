import Link from "next/link";
import { IconChevronRight } from "@/components/icons";

interface ComingSoonProps {
  title: string;
  description: string;
}

export default function ComingSoon({ title, description }: ComingSoonProps) {
  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-10">
      <section className="rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] p-8 sm:p-12">
        <p className="furniture text-[#A3A3A3]">Coming Soon</p>
        <h1 className="mt-5 font-display text-4xl font-bold tracking-tight text-[#F5F5F0] sm:text-5xl">
          {title}
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#A3A3A3]">
          {description}
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[rgba(245,245,240,0.14)] pt-6">
          <span className="script-mark text-2xl leading-none">stay tuned</span>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-none bg-[#EA580C] px-5 py-2.5 furniture font-bold text-[#050505] transition-colors hover:bg-[#F97316]"
          >
            Back to Dashboard
            <IconChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>
    </div>
  );
}
