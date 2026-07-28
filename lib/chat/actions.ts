"use server";

import { z } from "zod";

import { getCurrentProfile } from "@/lib/auth/session";
import { containsBannedWord } from "@/lib/realtime/rate-limit";
import { createClient } from "@/lib/supabase/server";

const sendSchema = z.object({
  broadcastId: z.string().uuid(),
  content: z.string().trim().min(1).max(500),
  type: z.enum(["chat", "question"]).default("chat"),
  clientId: z.string().max(64).optional(),
});

export type SendChatResult =
  | {
      ok: true;
      message: {
        id: string;
        broadcast_id: string;
        user_id: string;
        content: string;
        type: "chat" | "question";
        is_pinned: boolean;
        created_at: string;
        nickname: string;
        avatar_url: string | null;
        clientId?: string;
      };
    }
  | { ok: false; message: string };

export async function sendChatMessageAction(
  input: z.infer<typeof sendSchema>,
): Promise<SendChatResult> {
  const parsed = sendSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "메시지 형식이 올바르지 않습니다" };
  }

  if (containsBannedWord(parsed.data.content)) {
    return { ok: false, message: "금지된 표현이 포함되어 있습니다" };
  }

  const profile = await getCurrentProfile();
  if (!profile) {
    return { ok: false, message: "로그인이 필요합니다" };
  }

  const supabase = createClient();

  const { data: banned } = await supabase
    .from("broadcast_bans")
    .select("user_id")
    .eq("broadcast_id", parsed.data.broadcastId)
    .eq("user_id", profile.id)
    .maybeSingle();

  if (banned) {
    return { ok: false, message: "이 방송에서 채팅이 제한되었습니다" };
  }

  const { data, error } = await supabase
    .from("chat_messages")
    .insert({
      broadcast_id: parsed.data.broadcastId,
      user_id: profile.id,
      content: parsed.data.content,
      type: parsed.data.type,
    })
    .select("id, broadcast_id, user_id, content, type, is_pinned, created_at")
    .single();

  if (error || !data) {
    return { ok: false, message: error?.message ?? "전송 실패" };
  }

  return {
    ok: true,
    message: {
      ...data,
      nickname: profile.nickname,
      avatar_url: profile.avatar_url,
      clientId: parsed.data.clientId,
    },
  };
}

const pinSchema = z.object({
  broadcastId: z.string().uuid(),
  messageId: z.string().uuid().nullable(),
});

export async function pinQuestionAction(
  input: z.infer<typeof pinSchema>,
): Promise<{ ok: boolean; message?: string }> {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== "host") {
    return { ok: false, message: "호스트만 핀할 수 있습니다" };
  }

  const parsed = pinSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Invalid input" };
  }

  const supabase = createClient();
  const { data: broadcast } = await supabase
    .from("broadcasts")
    .select("id")
    .eq("id", parsed.data.broadcastId)
    .eq("host_id", profile.id)
    .maybeSingle();

  if (!broadcast) {
    return { ok: false, message: "Forbidden" };
  }

  // Clear existing pin
  await supabase
    .from("chat_messages")
    .update({ is_pinned: false })
    .eq("broadcast_id", parsed.data.broadcastId)
    .eq("is_pinned", true);

  if (parsed.data.messageId) {
    const { error } = await supabase
      .from("chat_messages")
      .update({ is_pinned: true })
      .eq("id", parsed.data.messageId)
      .eq("broadcast_id", parsed.data.broadcastId)
      .eq("type", "question");

    if (error) {
      return { ok: false, message: error.message };
    }
  }

  return { ok: true };
}

const heartSchema = z.object({
  broadcastId: z.string().uuid(),
  count: z.number().int().min(1).max(50),
});

export async function applyHeartBatchAction(
  input: z.infer<typeof heartSchema>,
): Promise<{ ok: boolean; total?: number; message?: string }> {
  const profile = await getCurrentProfile();
  if (!profile) {
    return { ok: false, message: "로그인이 필요합니다" };
  }

  const parsed = heartSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Invalid input" };
  }

  const supabase = createClient();
  const { data, error } = await supabase.rpc("apply_heart_batch", {
    p_broadcast_id: parsed.data.broadcastId,
    p_count: parsed.data.count,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  return { ok: true, total: data ?? undefined };
}

const banSchema = z.object({
  broadcastId: z.string().uuid(),
  userId: z.string().uuid(),
  reason: z.string().max(200).optional(),
});

export async function banViewerAction(
  input: z.infer<typeof banSchema>,
): Promise<{ ok: boolean; message?: string }> {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== "host") {
    return { ok: false, message: "호스트만 밴할 수 있습니다" };
  }

  const parsed = banSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Invalid input" };
  }

  const supabase = createClient();
  const { error } = await supabase.from("broadcast_bans").upsert({
    broadcast_id: parsed.data.broadcastId,
    user_id: parsed.data.userId,
    banned_by: profile.id,
    reason: parsed.data.reason ?? null,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  return { ok: true };
}
