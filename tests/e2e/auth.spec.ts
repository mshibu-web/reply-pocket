import { expect, test, type Page } from "@playwright/test";

function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`.env.local の ${name} が設定されていません。`);
  return value;
}

async function submit(page: Page, email: string, password: string, label: string) {
  await page.getByLabel("メールアドレス").fill(email);
  await page.getByLabel("パスワード", { exact: true }).fill(password);
  await page.getByRole("button", { name: label }).click();
}

const loginAs = (page: Page, user: "A" | "B") =>
  submit(
    page,
    env(`TEST_USER_${user}_EMAIL`),
    env(`TEST_USER_${user}_PASSWORD`),
    "ログイン",
  );

// メールアドレスを失敗時の出力に出さないよう、一致するかどうかだけを調べる。
async function expectUser(page: Page, user: "A" | "B") {
  await expect(page.getByRole("button", { name: "ログアウト" })).toBeVisible();
  const shown = await page.getByTestId("user-email").textContent();
  const expected = env(`TEST_USER_${user}_EMAIL`).toLowerCase();
  expect(shown?.toLowerCase() === expected, `ユーザー${user}で表示`).toBe(true);
}

test("未ログインでは、ホームからログイン画面へ移る", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL("/login");
});

test("入力の誤りと、違うパスワードを日本語で知らせる", async ({ page }) => {
  await page.goto("/login");
  await submit(page, "user", "", "ログイン");
  await expect(page.getByText("メールアドレスを正しく入力してください。")).toBeVisible();
  await expect(page.getByText("パスワードを入力してください。")).toBeVisible();
  await expect(page.getByLabel("メールアドレス")).toHaveValue("user");

  await submit(page, env("TEST_USER_A_EMAIL"), "wrong-password", "ログイン");
  await expect(
    page.getByText("メールアドレスまたはパスワードが違います。"),
  ).toBeVisible();
});

test("ログイン・再読み込み・ログアウト・別の利用者への切り替え", async ({
  page,
  context,
}) => {
  await page.goto("/login");
  await loginAs(page, "A");
  await expect(page).toHaveURL("/");
  await expectUser(page, "A");

  // CookieはJavaScriptから読めず、ブラウザを閉じても残る。
  const cookies = (await context.cookies()).filter((c) => c.name.startsWith("sb-"));
  expect(cookies.length).toBeGreaterThan(0);
  expect(cookies.every((c) => c.httpOnly && c.secure && c.expires > 0)).toBe(true);

  await page.reload();
  await expectUser(page, "A");
  await page.goto("/login");
  await expect(page).toHaveURL("/");

  await page.getByRole("button", { name: "ログアウト" }).click();
  await expect(page).toHaveURL("/login");
  expect((await context.cookies()).some((c) => c.name.startsWith("sb-"))).toBe(false);

  // 戻る操作でも、前の利用者の情報は表示されない。
  await page.goBack().catch(() => null);
  await expect(page.getByTestId("user-email")).toHaveCount(0);

  await page.goto("/login");
  await loginAs(page, "B");
  await expect(page).toHaveURL("/");
  await expectUser(page, "B");
  await page.getByRole("button", { name: "ログアウト" }).click();
  await expect(page).toHaveURL("/login");
});

// 実行するたびにアカウントが増えるため、E2E_SIGNUP_EMAIL を指定したときだけ実行する。
test("新規登録すると、そのままログインできる", async ({ page }, info) => {
  const email = process.env.E2E_SIGNUP_EMAIL;
  test.skip(!email || info.project.name !== "pc", "新規登録は指定時のみ");
  const password = crypto.randomUUID();

  await page.goto("/signup");
  await submit(page, email!, "short", "登録してはじめる");
  await expect(
    page.getByText("パスワードは8文字以上で入力してください。"),
  ).toBeVisible();

  await submit(page, email!, password, "登録してはじめる");
  await expect(page).toHaveURL("/");
  await expect(page.getByTestId("user-email")).toHaveText(email!);
  await page.getByRole("button", { name: "ログアウト" }).click();
  await expect(page).toHaveURL("/login");
  await submit(page, email!, password, "ログイン");
  await expect(page).toHaveURL("/");
  await page.getByRole("button", { name: "ログアウト" }).click();
  await expect(page).toHaveURL("/login");

  await page.goto("/signup");
  await submit(page, email!, password, "登録してはじめる");
  await expect(
    page.getByText("このメールアドレスは登録できません。"),
  ).toBeVisible();
});
