import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { SignOutButton } from "@/components/auth/sign-out-button";
import type { QuestionItem } from "@/components/live/QuestionQueue";
import { StudioDashboard } from "@/components/studio/studio-dashboard";
import { Button } from "@/components/ui/button";
import { getCurrentProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "스튜디오",
};

export const dynamic = "force-dynamic";

export default async function StudioPage() {
  let profile;
  try {
    profile = await getCurrentProfile();
  } catch {
    redirect("/login?next=/studio");
  }

  if (!profile) {
    redirect("/login?next=/studio");
  }

  if (profile.role !== "host") {
    redirect("/?error=host_only");
  }

  const supabase = createClient();

  const { data: broadcasts } = await supabase
    .from("broadcasts")
    .select(
      "id, title, status, playback_url, ingest_endpoint, stage_arn, stream_key, created_at",
    )
    .eq("host_id", profile.id)
    .order("created_at", { ascending: false });

  const { data: credentials } = await supabase
    .from("broadcast_host_credentials")
    .select("broadcast_id, ingest_endpoint, stream_key");

  const credentialsById: Record<
    string,
    { ingest_endpoint: string | null; stream_key: string | null }
  > = {};

  for (const row of credentials ?? []) {
    if (!row.broadcast_id) continue;
    credentialsById[row.broadcast_id] = {
      ingest_endpoint: row.ingest_endpoint ?? null,
      stream_key: row.stream_key ?? null,
    };
  }

  const safeBroadcasts = (broadcasts ?? []).map((b) => ({
    id: b.id,
    title: b.title ?? "제목 없음",
    status: b.status ?? "idle",
    playback_url: b.playback_url ?? null,
    ingest_endpoint: b.ingest_endpoint ?? null,
    stage_arn: b.stage_arn ?? null,
    stream_key: b.stream_key ?? null,
    created_at: b.created_at ?? new Date().toISOString(),
  }));

  const broadcastIds = safeBroadcasts.map((b) => b.id);
  const questionsByBroadcastId: Record<string, QuestionItem[]> = {};

  if (broadcastIds.length > 0) {
    const { data: questions } = await supabase
      .from("chat_messages")
      .select(
        "id, broadcast_id, user_id, content, created_at, is_pinned, profiles:user_id (nickname)",
      )
      .in("broadcast_id", broadcastIds)
      .eq("type", "question")
      .order("created_at", { ascending: false })
      .limit(200);

    for (const row of questions ?? []) {
      if (!row.broadcast_id || !row.id) continue;
      const author = Array.isArray(row.profiles)
        ? row.profiles[0]
        : row.profiles;
      const list = questionsByBroadcastId[row.broadcast_id] ?? [];
      list.push({
        id: row.id,
        content: row.content ?? "",
        nickname: author?.nickname ?? "user",
        userId: row.user_id ?? "",
        createdAt: row.created_at ?? new Date().toISOString(),
        isPinned: Boolean(row.is_pinned),
      });
      questionsByBroadcastId[row.broadcast_id] = list;
    }
  }

  const { data: products } = await supabase
    .from("products")
    .select("id, name, price, stock, thumbnail_url")
    .eq("host_id", profile.id)
    .order("created_at", { ascending: false });

  const safeProducts = (products ?? []).map((p) => ({
    id: p.id,
    name: p.name ?? "상품",
    price: p.price ?? 0,
    stock: p.stock ?? 0,
    thumbnail_url: p.thumbnail_url ?? null,
  }));

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-6 px-4 py-8">
      <header className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">호스트 스튜디오</h1>
          <p className="text-sm text-muted-foreground">
            {profile.nickname} · 호스트
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/">홈</Link>
          </Button>
          <SignOutButton />
        </div>
      </header>

      <StudioDashboard
        initialBroadcasts={safeBroadcasts}
        credentialsById={credentialsById}
        hostPresence={{
          userId: profile.id,
          nickname: profile.nickname ?? "호스트",
        }}
        questionsByBroadcastId={questionsByBroadcastId}
        products={safeProducts}
      />
    </main>
  );
}
