import type { Metadata } from "next";
import Link from "next/link";

import { SignOutButton } from "@/components/auth/sign-out-button";
import { StudioDashboard } from "@/components/studio/studio-dashboard";
import { Button } from "@/components/ui/button";
import { getCurrentProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "스튜디오",
};

export default async function StudioPage() {
  const profile = await getCurrentProfile();
  const supabase = createClient();

  const { data: broadcasts } = await supabase
    .from("broadcasts")
    .select("id, title, status, playback_url, ingest_endpoint, created_at")
    .eq("host_id", profile!.id)
    .order("created_at", { ascending: false });

  const { data: credentials } = await supabase
    .from("broadcast_host_credentials")
    .select("broadcast_id, ingest_endpoint, stream_key");

  const credentialsById = Object.fromEntries(
    (credentials ?? []).map((row) => [
      row.broadcast_id,
      {
        ingest_endpoint: row.ingest_endpoint,
        stream_key: row.stream_key,
      },
    ]),
  );

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-6 px-4 py-8">
      <header className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">호스트 스튜디오</h1>
          <p className="text-sm text-muted-foreground">
            {profile ? `${profile.nickname} · 호스트` : "방송 제어 대시보드"}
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
        initialBroadcasts={broadcasts ?? []}
        credentialsById={credentialsById}
      />
    </main>
  );
}
