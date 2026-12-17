import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { cleanUp, loginAs } from "./helpers";

const BODY =
  "〇〇様\nはじめまして😊\n\n\nご購入ありがとうございます👨‍👩‍👧\n　明日発送します　\n\nどうぞよろしくお願いいたします🙇🏻‍♀️\n";
const BLOCKS = [
  "〇〇様\nはじめまして😊",
  "ご購入ありがとうございます👨‍👩‍👧\n　明日発送します　",
  "どうぞよろしくお願いいたします🙇🏻‍♀️",
];

let run: string;

test.beforeEach(async ({ context }) => {
  run = `E2E ${randomUUID().slice(0, 8)}`;
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
});
test.afterEach(() => cleanUp(run));

// Windowsのクリップボードは改行をCRLFで返すため、LFにそろえて比べる。
const clipboard = async (page: Page) =>
  (await page.evaluate(() => navigator.clipboard.readText())).replace(
    /\r\n/g,
    "\n",
  );

// 前に開いた画面も裏に残っているため、見えている入力欄だけを対象にする。
const field = (page: Page, label: string) =>
  page.getByLabel(label).filter({ visible: true });

async function createTemplate(page: Page, title: string, body: string) {
  await page.getByRole("link", { name: "新規登録" }).click();
  await field(page, "タイトル").fill(title);
  await field(page, "本文").fill(body);
  await page.getByRole("button", { name: "保存する" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
}

const search = (page: Page, text: string) =>
  page.getByLabel("キーワードで検索").fill(text);
const count = (page: Page) => page.getByTestId("result-count");

test("登録 → 検索 → 3種類のコピー → 編集 → 削除", async ({ page }) => {
  await loginAs(page, "A");
  const title = `${run} 購入のお礼`;

  // 未入力のエラーと、入力の維持
  await page.getByRole("link", { name: "新規登録" }).click();
  await field(page, "タイトル").fill(title);
  await page.getByRole("button", { name: "保存する" }).click();
  await expect(page.getByText("本文を入力してください。")).toBeVisible();
  await expect(field(page, "タイトル")).toHaveValue(title);
  await field(page, "本文").fill(BODY);
  await page.getByRole("button", { name: "保存する" }).click();
  await expect(page).toHaveURL("/");

  // 登録後に「戻る」で開いても、登録した内容は残っていない
  await page.goBack();
  await expect(page).toHaveURL("/templates/new");
  await expect(field(page, "タイトル")).toHaveValue("");
  await expect(field(page, "本文")).toHaveValue("");
  await page.getByRole("link", { name: "ホーム" }).click();

  // 検索（全角・半角を区別しない）
  await search(page, `${run.replace("E2E", "ｅ２ｅ")}　ﾊｯｿｳ`);
  await expect(count(page)).toHaveText("0件");
  await search(page, `${run.replace("E2E", "ｅ２ｅ")}　発送`);
  await expect(count(page)).toHaveText("1件");

  // ホームでの全文コピー（1回の操作で完了）
  await page.getByRole("button", { name: `「${title}」を全文コピー` }).click();
  await expect(page.getByText("全文をコピーしました")).toBeVisible();
  expect(await clipboard(page)).toBe(BODY);

  // 部分コピー
  await page.getByRole("heading", { name: title }).click();
  await page.getByRole("button", { name: "2番目の文章をコピー" }).click();
  await expect.poll(() => clipboard(page)).toBe(BLOCKS[1]);

  // 組み合わせコピー：選んだ順ではなく、元の順序になる
  await page.getByRole("button", { name: /どうぞよろしく/ }).click();
  await page.getByRole("button", { name: /はじめまして/ }).click();
  await page.getByRole("button", { name: "選択した2件をコピー" }).click();
  await expect
    .poll(() => clipboard(page))
    .toBe(`${BLOCKS[0]}\n\n${BLOCKS[2]}`);

  // 編集をやめると、次に開いたときは元の内容に戻る
  await page.getByRole("link", { name: "編集" }).click();
  await expect(field(page, "本文")).toHaveValue(BODY);
  await field(page, "タイトル").fill("やめる");
  await page.getByRole("link", { name: "キャンセル" }).click();
  await page.getByRole("link", { name: "編集" }).click();
  await expect(field(page, "タイトル")).toHaveValue(title);

  await field(page, "タイトル").fill(`${title} 改`);
  await page.getByRole("button", { name: "保存する" }).click();
  await expect(
    page.getByRole("heading", { name: `${title} 改` }),
  ).toBeVisible();

  // 削除は確認してから
  await page.getByRole("button", { name: "削除", exact: true }).click();
  await page.getByRole("button", { name: "キャンセル" }).click();
  await page.getByRole("button", { name: "削除", exact: true }).click();
  await page.getByRole("button", { name: "削除する" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByText("削除しました")).toBeVisible();
  await expect(page.getByRole("heading", { name: title })).toHaveCount(0);
});

test("カテゴリーの追加・絞り込み・削除後の未分類への移動", async ({
  page,
}, info) => {
  const mobile = info.project.name === "mobile";
  const [parent, child] = [`${run} 親`, `${run} 子`];
  await loginAs(page, "A");

  await page.goto("/categories");
  await page.getByRole("button", { name: "カテゴリーを追加", exact: true }).click();
  await page.getByLabel("カテゴリー名").fill(parent);
  await page.getByRole("button", { name: "保存する" }).click();
  await page
    .getByRole("button", { name: `「${parent}」に子カテゴリーを追加` })
    .click();
  await page.getByLabel("カテゴリー名").fill(child);
  await page.getByRole("button", { name: "保存する" }).click();
  await expect(page.getByText(child)).toBeVisible();

  // 同じ名前は登録できない
  await page.getByRole("button", { name: "カテゴリーを追加", exact: true }).click();
  await page.getByLabel("カテゴリー名").fill(parent);
  await page.getByRole("button", { name: "保存する" }).click();
  await expect(
    page.getByText("同じ名前のカテゴリーがすでにあります。"),
  ).toBeVisible();
  await page.getByRole("button", { name: "キャンセル" }).click();

  // 子カテゴリーに定型文を登録し、親で絞り込む
  await page.getByRole("link", { name: "新規登録" }).click();
  await field(page, "タイトル").fill(`${run} 発送`);
  await field(page, "カテゴリー（任意）").selectOption({ label: `　└ ${child}` });
  await field(page, "本文").fill("発送しました");
  await page.getByRole("button", { name: "保存する" }).click();
  await expect(page).toHaveURL("/");

  const filterBy = async (name: string) => {
    if (mobile) {
      await page.getByLabel("カテゴリーで絞り込む").selectOption({ label: name });
    } else {
      await page
        .getByRole("navigation", { name: "カテゴリー" })
        .getByRole("button", { name })
        .click();
    }
  };
  await search(page, run);
  await filterBy(parent);
  await expect(count(page)).toHaveText("1件");
  await expect(page.getByText(`${parent} / ${child}`)).toBeVisible();
  await filterBy("未分類");
  await expect(count(page)).toHaveText("0件");

  // 子がある親は削除できず、子を削除すると定型文は未分類になる
  await page.getByRole("link", { name: "設定" }).click();
  await page.getByRole("link", { name: "カテゴリーを管理する" }).click();
  await page.getByRole("button", { name: `「${parent}」を削除` }).click();
  await expect(page.getByText("削除できません")).toBeVisible();
  await page.getByRole("button", { name: "閉じる" }).click();
  await page.getByRole("button", { name: `「${child}」を削除` }).click();
  await expect(page.getByText("1件）は削除されず")).toBeVisible();
  await page.getByRole("button", { name: "削除する" }).click();
  await expect(
    page.getByRole("button", { name: `「${child}」を削除` }),
  ).toHaveCount(0);

  await page.getByRole("link", { name: "ホーム" }).click();
  await search(page, run);
  await filterBy("未分類");
  await expect(count(page)).toHaveText("1件");
});

test("別の端末での変更が、画面に戻ったときに反映される", async ({
  page,
  browser,
}) => {
  await loginAs(page, "A");
  await createTemplate(page, `${run} 端末1`, "本文");

  const other = await browser.newContext();
  const otherPage = await other.newPage();
  await loginAs(otherPage, "A");
  await createTemplate(otherPage, `${run} 端末2`, "本文");
  await other.close();

  await expect(
    page.getByRole("heading", { name: `${run} 端末2` }),
  ).toHaveCount(0);
  await expect(async () => {
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    await expect(
      page.getByRole("heading", { name: `${run} 端末2` }),
    ).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });
});

test("コピーできない環境では、手動でコピーする画面を開く", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "clipboard", { value: undefined }),
  );
  await loginAs(page, "A");
  await createTemplate(page, `${run} 手動`, "手動の本文");
  await page
    .getByRole("button", { name: `「${run} 手動」を全文コピー` })
    .click();
  await expect(page.getByLabel("コピーする文章")).toHaveValue("手動の本文");
});

test("他人の定型文と、存在しないURLは表示しない", async ({ page, browser }) => {
  await loginAs(page, "A");
  await createTemplate(page, `${run} 秘密`, "Aだけの本文");
  await page.getByRole("heading", { name: `${run} 秘密` }).click();
  await expect(page).toHaveURL(/\/templates\/[0-9a-f-]+$/);
  const url = page.url();

  const other = await browser.newContext();
  const otherPage = await other.newPage();
  await loginAs(otherPage, "B");
  for (const target of [url, `${url}/edit`, "/templates/abc"]) {
    await otherPage.goto(target);
    await expect(otherPage.getByText("定型文が見つかりません")).toBeVisible();
  }
  await expect(otherPage.getByText("Aだけの本文")).toHaveCount(0);
  await other.close();
});
