import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import QuizRoom from "@/components/QuizRoom";

// Room state changes constantly (players join, scores update) — never cache.
export const dynamic = "force-dynamic";

export default async function RoomPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { userId } = await auth();
  if (!userId) {
    redirect("/sign-in");
  }

  const { code } = await params;

  return <QuizRoom code={code.toUpperCase()} />;
}
