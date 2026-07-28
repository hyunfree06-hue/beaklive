import { NextResponse } from "next/server";

import { getSessionUser } from "@/lib/auth/session";
import { createStageParticipantToken } from "@/lib/ivs";
import { stageTokenSchema } from "@/lib/ivs/types";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }

    const json: unknown = await request.json();
    const parsed = stageTokenSchema.safeParse({
      ...(typeof json === "object" && json ? json : {}),
      userId: user.id,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid body", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const supabase = createClient();
    const { data: broadcast, error } = await supabase
      .from("broadcasts")
      .select("id, host_id, stage_arn")
      .eq("id", parsed.data.broadcastId)
      .maybeSingle();

    if (error || !broadcast?.stage_arn) {
      return NextResponse.json(
        { error: "Stage not available for this broadcast" },
        { status: 404 },
      );
    }

    const isHost = broadcast.host_id === user.id;
    const role = isHost ? "host" : parsed.data.role;
    const capabilities =
      role === "viewer" ? (["SUBSCRIBE"] as const) : parsed.data.capabilities;

    if (!isHost && role === "host") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const token = await createStageParticipantToken(broadcast.stage_arn, {
      ...parsed.data,
      role,
      capabilities: [...capabilities],
    });

    return NextResponse.json({ token });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
