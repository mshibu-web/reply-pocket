import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { STARTERS } from "../../src/domain/starter-templates";
import {
  cleanUp,
  env,
  field,
  loginAs,
  readClipboard as clipboard,
} from "./helpers";

let run: string;

test.beforeEach(async ({ context, page }) => {
  run = `E2E ${randomUUID().slice(0, 8)}`;
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await loginAs(page, "A");
});
test.afterEach(() => cleanUp(run));

async function create(page: Page, title: string, body: string) {
  await page.goto("/templates/new");
  await field(page, "タイトル").fill(title);
  await field(page, "本文").fill(body);
  await page.getByRole("button", { name: "保存する" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
}
const open = (page: Page, title: string) =>
  page.getByRole("heading", { name: title, exact: true }).click();
const cards = (page: Page) =>
  page.getByRole("listitem").getByRole("heading", { name: run });

test("お気に入り・最近使った・複製", async ({ page }) => {
  await create(page, `${run} 1`, "一");
  await create(page, `${run} 2`, "二");
  await page.getByLabel("キーワードで検索").fill(run);
  await expect(cards(page)).toHaveText([`${run} 2`, `${run} 1`]);

  // お気に入りは先頭に並び、読み込み直しても残る
  const star = page.getByRole("button", {
    name: `「${run} 1」をお気に入りにする`,
  });
  await star.click();
  await expect(star).toHaveAttribute("aria-pressed", "true");
  await expect(cards(page)).toHaveText([`${run} 1`, `${run} 2`]);
  await expect(star).toBeEnabled();
  await page.reload();
  await page.getByLabel("キーワードで検索").fill(run);
  await expect(cards(page)).toHaveText([`${run} 1`, `${run} 2`]);
  await page.getByRole("button", { name: "お気に入り", exact: true }).click();
  await expect(cards(page)).toHaveText([`${run} 1`]);

  // コピーすると、最近使ったものに出る
  await page.getByRole("button", { name: "最近使った" }).click();
  await expect(cards(page)).toHaveCount(0);
  await page.getByRole("button", { name: "すべて", exact: true }).last().click();
  await page.getByRole("button", { name: `「${run} 2」を全文コピー` }).click();
  expect(await clipboard(page)).toBe("二");
  await page.getByRole("button", { name: "最近使った" }).click();
  await expect(cards(page)).toHaveText([`${run} 2`]);

  // 複製すると、編集画面が開く
  await open(page, `${run} 2`);
  await page.getByRole("button", { name: "複製" }).click();
  await expect(page).toHaveURL(/\/edit$/);
  await expect(field(page, "タイトル")).toHaveValue(`${run} 2 のコピー`);
  await expect(field(page, "本文")).toHaveValue("二");
});

test("変数の入力と、変数を反映したコピー", async ({ page }) => {
  const title = `${run} 変数`;
  const body = "{名前}\nお世話になります。\n\n代金は{金額}円です。";

  // 変数がOFFなら、{ } を含む文章もそのままコピーする
  await create(page, title, body);
  await page.getByRole("button", { name: `「${title}」を全文コピー` }).click();
  await expect.poll(() => clipboard(page)).toBe(body);

  await open(page, title);
  await page.getByRole("link", { name: "編集" }).click();
  await field(page, "変数を使う").check();
  await expect(page.getByText("使用中の変数：名前、金額")).toBeVisible();
  await page.getByRole("button", { name: "保存する" }).click();

  // 入力がリアルタイムで反映され、未入力の項目は知らせる
  await expect(field(page, "名前")).toBeVisible();
  await field(page, "名前").fill("山田様");
  await expect(page.getByText(/未入力の項目（金額）/)).toBeVisible();
  await expect(page.getByRole("button", { name: /山田様/ })).toBeVisible();
  await page.getByRole("button", { name: "全文コピー", exact: true }).click();
  await expect
    .poll(() => clipboard(page))
    .toBe("山田様\nお世話になります。\n\n代金は円です。");
  await field(page, "金額").fill("1,500");
  await page.getByRole("button", { name: "2番目の文章をコピー" }).click();
  await expect.poll(() => clipboard(page)).toBe("代金は1,500円です。");

  // ホームでは、{名前} のままコピーせず、入力画面へ案内する
  await page.getByRole("link", { name: "ホーム" }).click();
  await page
    .getByRole("link", { name: `「${title}」に入力してコピー` })
    .click();
  await expect(field(page, "名前")).toHaveValue("");
});

test("区切りの手動調整と、本文を変えたときの自動への復帰", async ({ page }) => {
  const title = `${run} 区切り`;
  await create(page, title, "一\n二\n\n三");
  await open(page, title);
  const copyButtons = page.getByRole("button", { name: /番目の文章をコピー/ });
  await expect(copyButtons).toHaveCount(2);

  await page.getByRole("link", { name: "編集" }).click();
  const summary = page.getByText("部分コピーの区切りを調整する");
  await summary.click();
  await page.getByRole("button", { name: "「二」の前で区切る" }).click();
  await page.getByRole("button", { name: "「三」の前で区切る" }).click();
  await page.getByRole("button", { name: "保存する" }).click();

  await expect(page).not.toHaveURL(/\/edit$/);
  await page.getByRole("button", { name: "2番目の文章をコピー" }).click();
  await expect.poll(() => clipboard(page)).toBe("二\n\n三");
  // 全文コピーは、区切りを変えても原文のまま
  await page.getByRole("button", { name: "全文コピー", exact: true }).click();
  await expect.poll(() => clipboard(page)).toBe("一\n二\n\n三");

  await page.getByRole("link", { name: "編集" }).click();
  await field(page, "本文").fill("一\n二\n\n三\n\n四");
  await expect(page.getByText(/区切りを自動に戻しました/)).toBeVisible();
  await page.getByRole("button", { name: "保存する" }).click();
  await expect(copyButtons).toHaveCount(3);
});

test("カテゴリーの並び替えが保存される", async ({ page }) => {
  await page.goto("/categories");
  for (const name of ["あ", "い", "う"]) {
    await page
      .getByRole("button", { name: "カテゴリーを追加", exact: true })
      .click();
    await page.getByLabel("カテゴリー名").fill(`${run} ${name}`);
    await page.getByRole("button", { name: "保存する" }).click();
    await expect(
      page.getByRole("button", { name: `「${run} ${name}」を編集` }),
    ).toBeVisible();
  }
  const order = () =>
    page
      .getByRole("button", { name: new RegExp(`「${run} .」を編集`) })
      .evaluateAll((items) =>
        items.map((item) => item.getAttribute("aria-label")!.slice(-5, -4)),
      );
  expect(await order()).toEqual(["あ", "い", "う"]);
  await page.getByRole("button", { name: `「${run} う」を上に移動` }).click();
  await expect.poll(order).toEqual(["あ", "う", "い"]);
  await page.reload();
  await expect.poll(order).toEqual(["あ", "う", "い"]);
});

test("パスワードの変更：入力の誤りと、違う現在のパスワードを知らせる", async ({
  page,
}) => {
  await page.goto("/settings");
  const submit = page.getByRole("button", { name: "パスワードを変更する" });
  await page.getByLabel("現在のパスワード").fill("wrong-password");
  await page.getByLabel(/新しいパスワード/).fill("short");
  await submit.click();
  await expect(page.getByText("8文字以上で入力してください。")).toBeVisible();
  await page.getByLabel(/新しいパスワード/).fill("new-password-123");
  await submit.click();
  await expect(page.getByText("現在のパスワードが違います。")).toBeVisible();
  // 同じパスワードへの変更は拒否される（実際のパスワードは変わらない）
  const password = env("TEST_USER_A_PASSWORD");
  await page.getByLabel("現在のパスワード").fill(password);
  await page.getByLabel(/新しいパスワード/).fill(password);
  await submit.click();
  await expect(
    page.getByText("現在と違うパスワードを入力してください。"),
  ).toBeVisible();
});

test("ホーム画面に追加するための設定がある", async ({ page }) => {
  const manifest = await (
    await page.request.get("/manifest.webmanifest")
  ).json();
  expect(manifest).toMatchObject({ display: "standalone", start_url: "/" });
  for (const { src } of manifest.icons) {
    expect((await page.request.get(src)).headers()["content-type"]).toBe(
      "image/png",
    );
  }
});

test("用途別の例文を追加できる", async ({ page, context }) => {
  // 例文は決まった名前で登録されるため、既存のデータがないときだけ確認する。
  await context.clearCookies();
  await loginAs(page, "B");
  const market = STARTERS[0];
  await expect(
    page.getByText(/まだ定型文がありません/).or(page.getByTestId("result-count")),
  ).toBeVisible();
  const empty = await page.getByText("まだ定型文がありません").isVisible();
  test.skip(!empty, "ユーザーBに定型文があるため省略");
  try {
    await page.getByRole("link", { name: "例文からはじめる" }).click();
    await page.getByLabel(market.name).check();
    await page.getByRole("button", { name: "選んだ例文を追加する" }).click();
    await expect(page).toHaveURL("/");
    await expect(page.getByTestId("result-count")).toHaveText(
      `${market.templates.length}件`,
    );
    await expect(page.getByText("フリマ・物販 / 発送時").first()).toBeVisible();
  } finally {
    for (const { title } of market.templates) await cleanUp(title, "B");
    await page.goto("/categories");
    for (const name of ["購入時", "発送時", "値下げ交渉", market.name]) {
      await page.getByRole("button", { name: `「${name}」を削除` }).click();
      await page.getByRole("button", { name: "削除する" }).click();
      await expect(
        page.getByRole("button", { name: `「${name}」を削除` }),
      ).toHaveCount(0);
    }
  }
});
