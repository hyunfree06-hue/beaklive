"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { signInSchema, signUpSchema } from "@/lib/auth/schemas";
import { createClient } from "@/lib/supabase/server";
import { getPublicEnv } from "@/lib/env";

export type AuthActionState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string[]>;
};

function zodFieldErrors(error: z.ZodError): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key !== "string") continue;
    const existing = fieldErrors[key] ?? [];
    existing.push(issue.message);
    fieldErrors[key] = existing;
  }
  return fieldErrors;
}

export async function signInWithEmail(
  _prev: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "입력값을 확인하세요",
      fieldErrors: zodFieldErrors(parsed.error),
    };
  }

  const supabase = createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    return {
      ok: false,
      message: error.message === "Invalid login credentials"
        ? "이메일 또는 비밀번호가 올바르지 않습니다"
        : error.message,
    };
  }

  const nextRaw = formData.get("next");
  const next =
    typeof nextRaw === "string" &&
    nextRaw.startsWith("/") &&
    !nextRaw.startsWith("//")
      ? nextRaw
      : "/";
  redirect(next);
}

export async function signUpWithEmail(
  _prev: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = signUpSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    nickname: formData.get("nickname"),
    role: formData.get("role") || "viewer",
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "입력값을 확인하세요",
      fieldErrors: zodFieldErrors(parsed.error),
    };
  }

  const { appUrl } = getPublicEnv();
  const supabase = createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${appUrl}/auth/callback`,
      data: {
        nickname: parsed.data.nickname,
        role: parsed.data.role,
      },
    },
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  // Confirm-email disabled → session may already exist
  if (data.session) {
    redirect(parsed.data.role === "host" ? "/studio" : "/");
  }

  // No session: ask user to sign in immediately
  return {
    ok: true,
    message: "가입이 완료되었습니다. 바로 로그인해주세요.",
  };
}

export async function signInWithKakao(formData: FormData): Promise<void> {
  const { appUrl } = getPublicEnv();
  const supabase = createClient();
  const nextRaw = formData.get("next");
  const next =
    typeof nextRaw === "string" &&
    nextRaw.startsWith("/") &&
    !nextRaw.startsWith("//")
      ? nextRaw
      : "/";

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "kakao",
    options: {
      redirectTo: `${appUrl}/auth/callback?next=${encodeURIComponent(next)}`,
      skipBrowserRedirect: true,
    },
  });

  if (error || !data.url) {
    redirect(
      `/login?error=${encodeURIComponent(error?.message ?? "kakao_oauth")}`,
    );
  }

  redirect(data.url);
}

export async function signOut(): Promise<void> {
  const supabase = createClient();
  await supabase.auth.signOut();
  redirect("/");
}
