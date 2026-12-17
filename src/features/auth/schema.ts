import { z } from "zod";

const EMAIL_MESSAGE = "メールアドレスを正しく入力してください。";
const PASSWORD_REQUIRED = "パスワードを入力してください。";

const email = z
  .string(EMAIL_MESSAGE)
  .trim()
  .max(254, EMAIL_MESSAGE)
  .pipe(z.email(EMAIL_MESSAGE));

export const loginSchema = z.object({
  email,
  password: z
    .string(PASSWORD_REQUIRED)
    .min(1, PASSWORD_REQUIRED)
    .max(200, "パスワードが長すぎます。"),
});

const newPassword = z
  .string(PASSWORD_REQUIRED)
  .min(8, "パスワードは8文字以上で入力してください。")
  // Supabase（bcrypt）の上限は72バイト。
  .refine((value) => new TextEncoder().encode(value).length <= 72, {
    message: "パスワードは72文字以内（半角）で入力してください。",
  });

export const signupSchema = z.object({ email, password: newPassword });

export const passwordChangeSchema = z.object({
  current: z
    .string(PASSWORD_REQUIRED)
    .min(1, "現在のパスワードを入力してください。")
    .max(200, "パスワードが長すぎます。"),
  next: newPassword,
});
