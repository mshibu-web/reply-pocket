import { createClient } from "@supabase/supabase-js";
import { expect, type Page } from "@playwright/test";

export function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`.env.local の ${name} が設定されていません。`);
  return value;
}

export async function submitAuth(
  page: Page,
  email: string,
  password: string,
  label: string,
) {
  await page.getByLabel("メールアドレス").fill(email);
  await page.getByLabel("パスワード", { exact: true }).fill(password);
  await page.getByRole("button", { name: label }).click();
}

export async function loginAs(page: Page, user: "A" | "B") {
  await page.goto("/login");
  await submitAuth(
    page,
    env(`TEST_USER_${user}_EMAIL`),
    env(`TEST_USER_${user}_PASSWORD`),
    "ログイン",
  );
  await expect(page).toHaveURL("/");
}

/** 前に開いた画面も裏に残っているため、見えている入力欄だけを対象にする。 */
export const field = (page: Page, label: string) =>
  page.getByLabel(label, { exact: true }).filter({ visible: true });

/** Windowsのクリップボードは改行をCRLFで返すため、LFにそろえる。 */
export const readClipboard = async (page: Page) =>
  (await page.evaluate(() => navigator.clipboard.readText())).replace(
    /\r\n/g,
    "\n",
  );

/** 名前が prefix で始まるテストデータだけを、本人の権限で削除する。 */
export async function cleanUp(prefix: string, user: "A" | "B" = "A") {
  const client = createClient(
    env("NEXT_PUBLIC_SUPABASE_URL"),
    env("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const { error } = await client.auth.signInWithPassword({
    email: env(`TEST_USER_${user}_EMAIL`),
    password: env(`TEST_USER_${user}_PASSWORD`),
  });
  if (error) throw new Error(`後始末のログインに失敗：${error.code}`);
  const pattern = `${prefix}%`;
  await client.from("templates").delete().like("title", pattern);
  await client
    .from("categories")
    .delete()
    .like("name", pattern)
    .not("parent_id", "is", null);
  await client.from("categories").delete().like("name", pattern);
  await client.auth.signOut({ scope: "local" });
}
