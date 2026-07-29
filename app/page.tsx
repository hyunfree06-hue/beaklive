import { AppHeader } from "@/components/home/app-header";
import { HomeFeed } from "@/components/home/home-feed";
import { LandingPage } from "@/components/landing/landing-page";
import { getCurrentProfile } from "@/lib/auth/session";
import { getHomeBroadcasts } from "@/lib/broadcasts/home";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const profile = await getCurrentProfile().catch(() => null);

  if (!profile) {
    return <LandingPage />;
  }

  const { live, upcoming, ended } = await getHomeBroadcasts().catch(() => ({
    live: [],
    upcoming: [],
    ended: [],
  }));

  return (
    <div className="min-h-dvh bg-[#faf8f7]">
      <AppHeader profile={profile} />
      <HomeFeed
        live={live}
        upcoming={upcoming}
        ended={ended}
        nickname={profile.nickname || "회원"}
      />
    </div>
  );
}
