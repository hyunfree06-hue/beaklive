import { LandingPage } from "@/components/landing/landing-page";
import { getCurrentProfile } from "@/lib/auth/session";

export default async function HomePage() {
  const profile = await getCurrentProfile().catch(() => null);

  return <LandingPage profile={profile} />;
}
