import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { LiveRoomShell } from "@/components/live/LiveRoomShell";
import { getCurrentProfile } from "@/lib/auth/session";
import type { ChatBroadcastPayload } from "@/lib/realtime";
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
      "id, title, status, playback_url, host_id, started_at, ended_at, heart_count, stage_arn",
    )
    .eq("id", params.broadcastId)
    .maybeSingle();

  if (!broadcast) {
    notFound();
  }

  const { data: rows } = await supabase
    .from("chat_messages")
    .select(
      "id, broadcast_id, user_id, content, type, is_pinned, created_at, profiles:user_id (nickname, avatar_url)",
    )
    .eq("broadcast_id", broadcast.id)
    .order("created_at", { ascending: false })
    .limit(50);

  const profile = await getCurrentProfile().catch(() => null);

  const initialMessages: ChatBroadcastPayload[] = (rows ?? [])
    .slice()
    .reverse()
    .map((row) => {
      const author = Array.isArray(row.profiles)
        ? row.profiles[0]
        : row.profiles;
      return {
        id: row.id,
        broadcastId: row.broadcast_id,
        userId: row.user_id,
        nickname: author?.nickname ?? "user",
        avatarUrl: author?.avatar_url ?? null,
        content: row.content,
        type: row.type,
        createdAt: row.created_at,
      };
    });

  const initialQuestions = (rows ?? [])
    .filter((row) => row.type === "question")
    .map((row) => {
      const author = Array.isArray(row.profiles)
        ? row.profiles[0]
        : row.profiles;
      return {
        id: row.id,
        content: row.content,
        nickname: author?.nickname ?? "user",
        userId: row.user_id,
        createdAt: row.created_at,
        isPinned: row.is_pinned,
      };
    });

  const { data: bannerLink } = await supabase
    .from("broadcast_products")
    .select(
      "product_id, products:product_id (id, name, price, stock, thumbnail_url)",
    )
    .eq("broadcast_id", broadcast.id)
    .eq("is_active_banner", true)
    .maybeSingle();

  const bannerProductRaw = bannerLink
    ? Array.isArray(bannerLink.products)
      ? bannerLink.products[0]
      : bannerLink.products
    : null;

  const initialBannerProduct = bannerProductRaw
    ? {
        id: bannerProductRaw.id,
        name: bannerProductRaw.name,
        price: bannerProductRaw.price,
        stock: bannerProductRaw.stock,
        thumbnailUrl: bannerProductRaw.thumbnail_url,
      }
    : null;

  return (
    <LiveRoomShell
      broadcastId={broadcast.id}
      title={broadcast.title}
      initialStatus={broadcast.status}
      playbackUrl={broadcast.playback_url}
      heartCount={broadcast.heart_count}
      initialMessages={initialMessages}
      initialQuestions={initialQuestions}
      initialBannerProduct={initialBannerProduct}
      stageAvailable={Boolean(broadcast.stage_arn)}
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
