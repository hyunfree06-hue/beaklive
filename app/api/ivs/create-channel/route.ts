import { NextResponse } from "next/server";

import { requireHostProfile } from "@/lib/auth/session";
import {
  provisionBroadcastInfrastructure,
  toUserFriendlyIvsMessage,
} from "@/lib/ivs";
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
        { error: "요청이 올바르지 않습니다" },
        { status: 400 },
      );
    }

    const supabase = createClient();
    const { data: broadcast, error } = await supabase
      .from("broadcasts")
      .select(
        "id, host_id, title, ivs_channel_arn, stage_arn, stream_key, ingest_endpoint, playback_url",
      )
      .eq("id", parsed.data.broadcastId)
      .maybeSingle();

    if (error || !broadcast) {
      return NextResponse.json({ error: "방송을 찾을 수 없습니다" }, { status: 404 });
    }

    if (broadcast.host_id !== host.id) {
      return NextResponse.json({ error: "권한이 없습니다" }, { status: 403 });
    }

    if (
      broadcast.ivs_channel_arn &&
      broadcast.stream_key &&
      broadcast.playback_url &&
      broadcast.ingest_endpoint
    ) {
      return NextResponse.json({
        broadcast: {
          id: broadcast.id,
          title: broadcast.title,
          playback_url: broadcast.playback_url,
          ingest_endpoint: broadcast.ingest_endpoint,
          stage_arn: broadcast.stage_arn,
          ivs_channel_arn: broadcast.ivs_channel_arn,
        },
        ingest: {
          endpoint: broadcast.ingest_endpoint,
          streamKey: broadcast.stream_key,
          rtmpUrl: `rtmps://${broadcast.ingest_endpoint}:443/app/`,
        },
        alreadyProvisioned: true,
      });
    }

    const provisioned = await provisionBroadcastInfrastructure(
      `somgo-${parsed.data.broadcastId.slice(0, 8)}-${parsed.data.title}`,
      {
        existingChannelArn: broadcast.ivs_channel_arn,
        existingStageArn: broadcast.stage_arn,
        existingStreamKey: broadcast.stream_key,
      },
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
        { error: "방송 정보를 저장하지 못했습니다. 잠시 후 다시 시도해 주세요." },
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
    return NextResponse.json(
      {
        error:
          status === 500 ? toUserFriendlyIvsMessage(error) : message,
      },
      { status },
    );
  }
}
