"use server";

import { z } from "zod";
import { createSessionClient } from "@/lib/supabase/session-client";
import { toAuthErrorMessage } from "./auth-error";
import { loginSchema, signupSchema } from "./schema";

export type AuthState = {
  /** 入力し直さずに済むよう、画面に戻すメールアドレス。パスワードは戻さない。 */
  email: string;
  fieldErrors?: { email?: string[]; password?: string[] };
  formError?: string;
  /** 成功。画面側でページ全体を読み直して移動する。 */
  done?: boolean;
};

async function authenticate(
  mode: "login" | "signup",
  formData: FormData,
): Promise<AuthState> {
  const rawEmail = formData.get("email");
  const email = typeof rawEmail === "string" ? rawEmail : "";
  const schema = mode === "login" ? loginSchema : signupSchema;
  const parsed = schema.safeParse({
    email: rawEmail,
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { email, fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const { auth } = await createSessionClient();
  const { data, error } =
    mode === "login"
      ? await auth.signInWithPassword(parsed.data)
      : await auth.signUp(parsed.data);
  if (error || !data.session) {
    // メールアドレスなどを記録しないよう、エラーコードだけを残す。
    // no_session は、Supabaseの確認メール（Confirm email）が有効なときに起こる。
    const code = error ? error.code : "no_session";
    console.error(`${mode}:`, code ?? "unknown");
    return { email, formError: toAuthErrorMessage(code) };
  }
  return { email: "", done: true };
}

export async function login(_previous: AuthState, formData: FormData) {
  return authenticate("login", formData);
}

export async function signup(_previous: AuthState, formData: FormData) {
  return authenticate("signup", formData);
}

/** この端末だけログアウトする。成功したかどうかを返す。 */
export async function logout(): Promise<boolean> {
  const { auth } = await createSessionClient();
  const { error } = await auth.signOut({ scope: "local" });
  if (error) console.error("logout:", error.code ?? "unknown");
  return !error;
}
