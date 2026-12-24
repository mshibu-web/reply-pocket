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
/** テスト用ユーザーとしてログインした、DBへの接続を返す（後始末や、見本データの登録に使う）。 */
export async function signedInClient(user: "A" | "B") {
  const client = createClient(
    env("NEXT_PUBLIC_SUPABASE_URL"),
    env("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const { error } = await client.auth.signInWithPassword({
    email: env(`TEST_USER_${user}_EMAIL`),
    password: env(`TEST_USER_${user}_PASSWORD`),
  });
  if (error) throw new Error(`テスト用ユーザーのログインに失敗：${error.code}`);
  return client;
}

export async function cleanUp(prefix: string, user: "A" | "B" = "A") {
  const client = await signedInClient(user);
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

/**
 * 表示中のページが、ページをまたいだ「戻る」（back_forward）で読み込まれていないことを確かめる。
 * 本番ではブラウザが保存していた古いページが表示され、一覧が更新されなかった。手元のサーバーは
 * no-store を返すため古いページは再現しないので、その原因（ページをまたいで戻ること）を確かめる。
 */
export async function expectNoCrossDocumentBack(page: Page) {
  const type = await page.evaluate(
    () =>
      (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming)
        .type,
  );
  expect(type).not.toBe("back_forward");
}
