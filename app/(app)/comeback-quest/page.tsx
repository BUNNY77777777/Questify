import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import ComebackQuest from "@/components/ComebackQuest";
import {
  COMEBACK_ACCURACY_THRESHOLD,
  getComebackQuests,
} from "@/lib/comeback-server";
import { getPlayerProfile } from "@/lib/rooms-server";

// Attempts change on every quiz, so always read them fresh.
export const dynamic = "force-dynamic";

export default async function ComebackQuestPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  const [profile, items] = await Promise.all([
    getPlayerProfile(userId, "character"),
    getComebackQuests(userId),
  ]);

  return (
    <ComebackQuest
      displayName={profile.displayName}
      avatarUrl={profile.avatarUrl}
      items={items}
      passThreshold={COMEBACK_ACCURACY_THRESHOLD}
    />
  );
}
