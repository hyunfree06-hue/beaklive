import { createClient } from "@/lib/supabase/server";
import type { BroadcastStatus } from "@/lib/types";

export type HomeBroadcastCard = {
  id: string;
  title: string;
  status: BroadcastStatus;
  playbackUrl: string | null;
  startedAt: string | null;
  endedAt: string | null;
  createdAt: string;
  viewerPeak: number;
  heartCount: number;
  host: {
    id: string;
    nickname: string;
    avatarUrl: string | null;
  };
  thumbnailUrl: string | null;
};

type BroadcastRow = {
  id: string;
  title: string;
  status: BroadcastStatus;
  playback_url: string | null;
  started_at: string | null;
  ended_at: string | null;
  created_at: string;
  viewer_peak: number;
  heart_count: number;
  host_id: string;
  profiles:
    | { nickname: string; avatar_url: string | null }
    | { nickname: string; avatar_url: string | null }[]
    | null;
};

function mapRow(row: BroadcastRow, thumbnailUrl: string | null): HomeBroadcastCard {
  const host = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
  return {
    id: row.id,
    title: row.title,
    status: row.status,
    playbackUrl: row.playback_url,
    startedAt: row.started_at,
    endedAt: row.ended_at,
    createdAt: row.created_at,
    viewerPeak: row.viewer_peak ?? 0,
    heartCount: row.heart_count ?? 0,
    host: {
      id: row.host_id,
      nickname: host?.nickname ?? "호스트",
      avatarUrl: host?.avatar_url ?? null,
    },
    thumbnailUrl,
  };
}

async function fetchThumbnails(
  broadcastIds: string[],
): Promise<Record<string, string | null>> {
  if (broadcastIds.length === 0) return {};
  const supabase = createClient();
  const { data } = await supabase
    .from("broadcast_products")
    .select(
      "broadcast_id, is_active_banner, products:product_id (thumbnail_url)",
    )
    .in("broadcast_id", broadcastIds)
    .eq("is_active_banner", true);

  const map: Record<string, string | null> = {};
  for (const row of data ?? []) {
    const product = Array.isArray(row.products) ? row.products[0] : row.products;
    map[row.broadcast_id] = product?.thumbnail_url ?? null;
  }
  return map;
}

export async function getHomeBroadcasts(): Promise<{
  live: HomeBroadcastCard[];
  upcoming: HomeBroadcastCard[];
  ended: HomeBroadcastCard[];
}> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("broadcasts")
    .select(
      "id, title, status, playback_url, started_at, ended_at, created_at, viewer_peak, heart_count, host_id, profiles:host_id (nickname, avatar_url)",
    )
    .order("created_at", { ascending: false })
    .limit(60);

  if (error || !data) {
    console.error("[home] broadcasts fetch failed:", error?.message);
    return { live: [], upcoming: [], ended: [] };
  }

  const rows = data as unknown as BroadcastRow[];
  const thumbs = await fetchThumbnails(rows.map((r) => r.id));

  const live: HomeBroadcastCard[] = [];
  const upcoming: HomeBroadcastCard[] = [];
  const ended: HomeBroadcastCard[] = [];

  for (const row of rows) {
    const card = mapRow(row, thumbs[row.id] ?? null);
    if (card.status === "live") live.push(card);
    else if (card.status === "idle") upcoming.push(card);
    else ended.push(card);
  }

  // Live first by started_at desc
  live.sort((a, b) => {
    const ta = a.startedAt ? Date.parse(a.startedAt) : 0;
    const tb = b.startedAt ? Date.parse(b.startedAt) : 0;
    return tb - ta;
  });

  return {
    live,
    upcoming: upcoming.slice(0, 12),
    ended: ended.slice(0, 12),
  };
}
