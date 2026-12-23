import { redirect } from "next/navigation";
import { auth, currentUser } from "@clerk/nextjs/server";
import { UserButton } from "@clerk/nextjs";
import Sidebar from "@/components/Sidebar";
import { IconBell, IconChevronDown } from "@/components/icons";
import { getComebackCount } from "@/lib/comeback-server";
import { getUserStats } from "@/lib/stats-server";

export default async function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  const [user, stats, comebackCount] = await Promise.all([
    currentUser(),
    getUserStats(userId),
    getComebackCount(userId),
  ]);
  const displayName =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    user?.username ||
    user?.primaryEmailAddress?.emailAddress ||
    "Adventurer";

  return (
    <div className="flex min-h-screen flex-col bg-[#050505] text-[#F5F5F0] md:flex-row">
      <Sidebar comebackCount={comebackCount} />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-end gap-6 border-b border-[rgba(245,245,240,0.14)] bg-[#050505] px-6 py-3">
          <button
            type="button"
            aria-label="Notifications"
            className="relative cursor-pointer text-[#A3A3A3] transition-colors hover:text-[#F5F5F0]"
          >
            <IconBell className="h-[18px] w-[18px]" />
          </button>

          <div className="flex items-center gap-3">
            <UserButton
              appearance={{
                elements: {
                  avatarBox: "h-9 w-9 rounded-none ring-1 ring-[#EA580C]",
                },
              }}
            />
            <div className="hidden leading-tight sm:block">
              <p className="text-sm font-medium text-[#F5F5F0]">
                {displayName}
              </p>
              <p className="furniture text-[#A3A3A3]">
                Level{" "}
                <span className="tabular-nums text-[#EA580C]">
                  {stats.level}
                </span>
              </p>
            </div>
            <IconChevronDown className="hidden h-4 w-4 text-[#A3A3A3] sm:block" />
          </div>
        </header>

        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}
