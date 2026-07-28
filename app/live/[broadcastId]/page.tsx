import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { LiveRoomShell } from "@/components/live/LiveRoomShell";
import { getCurrentProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

type LivePageProps = {
  params: { broadcastId: string };
};

export async function generateMetadata({
  params,
}: LivePageProps): Promise<Metadata> {
  return { title: `라이브 ${params.broadcastId.slice(0, 8)}` };
}

export default async function LivePage({ params }: LivePageProps) {
  const supabase = createClient();
  const { data: broadcast } = await supabase
    .from("broadcasts")
    .select(
      "id, title, status, playback_url, host_id, started_at, ended_at, heart_count",
    )
    .eq("id", params.broadcastId)
    .maybeSingle();

  if (!broadcast) {
    notFound();
  }

  const profile = await getCurrentProfile().catch(() => null);

  return (
    <LiveRoomShell
      broadcastId={broadcast.id}
      title={broadcast.title}
      initialStatus={broadcast.status}
      playbackUrl={broadcast.playback_url}
      presence={
        profile
          ? {
              userId: profile.id,
              nickname: profile.nickname,
              role: profile.role === "host" ? "host" : "viewer",
            }
          : {
              role: "viewer",
              nickname: "guest",
            }
      }
    />
  );
}
