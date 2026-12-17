import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createSessionClient } from "@/lib/supabase/session-client";

/**
 * ログイン中の利用者を返す。ログインしていなければログイン画面へ移動する。
 * 各ページと、各Server Actionの先頭で必ず呼ぶ。
 */
export const requireUser = cache(async () => {
  const supabase = await createSessionClient();
  const { data } = await supabase.auth.getClaims();
  if (!data) redirect("/login");
  return { id: data.claims.sub, email: data.claims.email ?? "" };
});
