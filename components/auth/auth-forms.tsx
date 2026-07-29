"use client";

import { useFormState, useFormStatus } from "react-dom";

import {
  signInWithEmail,
  signInWithKakao,
  signUpWithEmail,
  type AuthActionState,
} from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const initialState: AuthActionState = { ok: false };

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full" disabled={pending} aria-busy={pending}>
      {pending ? "처리 중…" : label}
    </Button>
  );
}

function FieldError({ errors }: { errors?: string[] }) {
  if (!errors?.length) return null;
  return (
    <p className="text-xs text-destructive" role="alert">
      {errors[0]}
    </p>
  );
}

export function AuthForms({
  errorCode,
  next = "/",
}: {
  errorCode?: string;
  next?: string;
}) {
  const [signInState, signInAction] = useFormState(
    signInWithEmail,
    initialState,
  );
  const [signUpState, signUpAction] = useFormState(
    signUpWithEmail,
    initialState,
  );
  const safeNext =
    next.startsWith("/") && !next.startsWith("//") ? next : "/";

  return (
    <div className="space-y-6">
      {errorCode ? (
        <p
          className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          role="alert"
        >
          인증에 실패했습니다. 다시 시도해 주세요.
        </p>
      ) : null}

      <Tabs defaultValue="signin">
        <TabsList aria-label="인증 방식">
          <TabsTrigger value="signin">로그인</TabsTrigger>
          <TabsTrigger value="signup">회원가입</TabsTrigger>
        </TabsList>

        <TabsContent value="signin">
          <form action={signInAction} className="space-y-4">
            <input type="hidden" name="next" value={safeNext} />
            <div className="space-y-2">
              <Label htmlFor="signin-email">이메일</Label>
              <Input
                id="signin-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder="you@example.com"
              />
              <FieldError errors={signInState.fieldErrors?.email} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="signin-password">비밀번호</Label>
              <Input
                id="signin-password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                minLength={8}
              />
              <FieldError errors={signInState.fieldErrors?.password} />
            </div>
            {signInState.message && !signInState.ok ? (
              <p className="text-sm text-destructive" role="alert">
                {signInState.message}
              </p>
            ) : null}
            <SubmitButton label="이메일로 로그인" />
          </form>
        </TabsContent>
        <TabsContent value="signup">
          <form action={signUpAction} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="signup-nickname">닉네임</Label>
              <Input
                id="signup-nickname"
                name="nickname"
                required
                maxLength={40}
                placeholder="라이브에서 보일 이름"
              />
              <FieldError errors={signUpState.fieldErrors?.nickname} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="signup-email">이메일</Label>
              <Input
                id="signup-email"
                name="email"
                type="email"
                autoComplete="email"
                required
              />
              <FieldError errors={signUpState.fieldErrors?.email} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="signup-password">비밀번호</Label>
              <Input
                id="signup-password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
              />
              <FieldError errors={signUpState.fieldErrors?.password} />
            </div>
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">역할</legend>
              <div className="flex gap-4 text-sm">
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="role"
                    value="viewer"
                    defaultChecked
                    className="accent-[hsl(var(--primary))]"
                  />
                  시청자
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="role"
                    value="host"
                    className="accent-[hsl(var(--primary))]"
                  />
                  호스트
                </label>
              </div>
            </fieldset>
            {signUpState.message ? (
              <p
                className={
                  signUpState.ok
                    ? "text-sm text-emerald-600"
                    : "text-sm text-destructive"
                }
                role="status"
              >
                {signUpState.message}
              </p>
            ) : null}
            <SubmitButton label="회원가입" />
          </form>
        </TabsContent>
      </Tabs>

      <div className="relative">
        <div className="absolute inset-0 flex items-center" aria-hidden>
          <div className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-card px-2 text-muted-foreground">또는</span>
        </div>
      </div>

      <form action={signInWithKakao}>
        <input type="hidden" name="next" value={safeNext} />
        <Button type="submit" variant="outline" className="w-full">
          카카오로 계속하기
        </Button>
      </form>
    </div>
  );
}
