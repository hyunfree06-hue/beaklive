import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .email("올바른 이메일을 입력하세요");

export const passwordSchema = z
  .string()
  .min(8, "비밀번호는 8자 이상이어야 합니다")
  .max(72, "비밀번호가 너무 깁니다");

export const nicknameSchema = z
  .string()
  .trim()
  .min(1, "닉네임을 입력하세요")
  .max(40, "닉네임은 40자 이하여야 합니다");

export const signInSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

export const signUpSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  nickname: nicknameSchema,
  role: z.enum(["viewer", "host"]).default("viewer"),
});

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;
