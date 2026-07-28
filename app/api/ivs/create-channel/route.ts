import { NextResponse } from "next/server";

import { requireHostProfile } from "@/lib/auth/session";
import { provisionBroadcastInfrastructure } from "@/lib/ivs";
import { createChannelSchema } from "@/lib/ivs/types";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  try {
    const host = await requireHostProfile();
    const json: unknown = await request.json();
    const parsed = createChannelSchema.safeParse(json);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid body", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const supabase = createClient();
    const { data: broadcast, error } = await supabase
      .from("broadcasts")
      .select("id, host_id, title, ivs_channel_arn")
      .eq("id", parsed.data.broadcastId)
      .maybeSingle();

    if (error || !broadcast) {
      return NextResponse.json({ error: "Broadcast not found" }, { status: 404 });
    }

    if (broadcast.host_id !== host.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (broadcast.ivs_channel_arn) {
      return NextResponse.json(
        { error: "Channel already provisioned" },
        { status: 409 },
      );
    }

    const provisioned = await provisionBroadcastInfrastructure(
      `somgo-${parsed.data.broadcastId.slice(0, 8)}-${parsed.data.title}`,
    );

    const admin = createServiceClient();
    const { data: updated, error: updateError } = await admin
      .from("broadcasts")
      .update({
        ivs_channel_arn: provisioned.channelArn,
        ivs_channel_id: provisioned.channelId,
        ingest_endpoint: provisioned.ingestEndpoint,
        stream_key: provisioned.streamKey,
        playback_url: provisioned.playbackUrl,
        stage_arn: provisioned.stageArn,
      })
      .eq("id", broadcast.id)
      .select(
        "id, title, status, playback_url, ingest_endpoint, stage_arn, ivs_channel_arn",
      )
      .single();

    if (updateError || !updated) {
      return NextResponse.json(
        { error: updateError?.message ?? "Failed to persist IVS metadata" },
        { status: 500 },
      );
    }

    return NextResponse.json({
      broadcast: updated,
      ingest: {
        endpoint: provisioned.ingestEndpoint,
        streamKey: provisioned.streamKey,
        rtmpUrl: `rtmps://${provisioned.ingestEndpoint}:443/app/`,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    const status =
      message === "UNAUTHORIZED"
        ? 401
        : message === "FORBIDDEN_HOST_ONLY"
          ? 403
          : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
