import { auth } from "@clerk/nextjs/server";
import LandingPage from "@/components/LandingPage";

export default async function HomePage() {
  const { userId } = await auth();
  const isSignedIn = Boolean(userId);

  return <LandingPage isSignedIn={isSignedIn} />;
}
