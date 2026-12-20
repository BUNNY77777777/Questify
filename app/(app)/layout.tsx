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
    <div className="flex min-h-screen flex-col bg-[#0D0D0D] text-[#F4F4F5] md:flex-row">
      <Sidebar comebackCount={comebackCount} />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-end gap-6 border-b border-[#2A2A2A] px-6 py-3">
          <button
            type="button"
            aria-label="Notifications"
            className="relative cursor-pointer text-[#A1A1AA] transition-colors hover:text-[#F4F4F5]"
          >
            <IconBell className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-3">
            <UserButton
              appearance={{
                elements: {
                  avatarBox: "h-9 w-9 ring-2 ring-[#8F2432]",
                },
              }}
            />
            <div className="hidden leading-tight sm:block">
              <p className="text-sm font-medium text-[#F4F4F5]">
                {displayName}
              </p>
              <p className="text-xs text-[#A1A1AA]">Lv.{stats.level}</p>
            </div>
            <IconChevronDown className="hidden h-4 w-4 text-[#A1A1AA] sm:block" />
          </div>
        </header>

        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}
