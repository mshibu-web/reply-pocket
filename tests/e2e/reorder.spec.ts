import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { cleanUp, field, loginAs, signedInClient } from "./helpers";

// 開発者のデータ（ユーザーA）の並びを変えないよう、並び替えはテスト用ユーザーBで確かめる。
let run: string;

test.beforeEach(async ({ page }) => {
  run = `E2E ${randomUUID().slice(0, 8)}`;
  await loginAs(page, "B");
});
test.afterEach(() => cleanUp(run, "B"));

/** 見本を登録する。後から登録したものが上に出るため、逆の順に登録し、titles の順に表示させる。 */
async function seed(page: Page, titles: string[]) {
  const client = await signedInClient("B");
  for (const title of [...titles].reverse()) {
    const { error } = await client.from("templates").insert({ title, body: `${title}の本文` });
    if (error) throw new Error(`見本の登録に失敗：${error.code}`);
  }
  await client.auth.signOut({ scope: "local" });
  await page.reload();
  await expect(page.getByRole("heading", { name: titles[0], exact: true })).toBeVisible();
}

const cards = (page: Page) => page.getByTestId("template-card").filter({ visible: true });
/** 表示中のカードのタイトルを、上から順に返す（このテストで作ったものだけ）。 */
const order = async (page: Page) =>
  (await cards(page).locator("h2").allInnerTexts()).filter((title) => title.startsWith(run));
const heading = (page: Page, title: string) =>
  page.getByRole("heading", { name: title, exact: true });
const names = (...keys: string[]) => keys.map((key) => `${run} ${key}`);

async function center(page: Page, title: string) {
  const box = await heading(page, title).boundingBox();
  if (!box) throw new Error(`見つからない：${title}`);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** PC：マウスでつかみ、target のカードの位置まで動かして離す。 */
async function mouseDrag(page: Page, title: string, target: string) {
  const from = await center(page, title);
  const to = await center(page, target);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x, from.y + (to.y > from.y ? 10 : -10), { steps: 3 });
  await page.mouse.move(to.x, to.y, { steps: 15 });
  await page.mouse.up();
}

/** スマホ：長押ししてから、target のカードの位置まで指を動かして離す。 */
async function touchDrag(page: Page, title: string, target: string, holdMs = 600) {
  const cdp = await page.context().newCDPSession(page);
  const from = await center(page, title);
  const to = await center(page, target);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", x: number, y: number) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: type === "touchEnd" ? [] : [{ x, y }],
    });
  await touch("touchStart", from.x, from.y);
  await page.waitForTimeout(holdMs);
  const steps = 15;
  for (let i = 1; i <= steps; i++) {
    await touch("touchMove", from.x, from.y + ((to.y - from.y) * i) / steps);
    await page.waitForTimeout(16);
  }
  await touch("touchEnd", to.x, to.y);
  await cdp.detach();
}

const drag = (page: Page, mobile: boolean, title: string, target: string) =>
  mobile ? touchDrag(page, title, target) : mouseDrag(page, title, target);

test("ドラッグ（PC）・長押し（スマホ）で並び替え、再読み込み・別の端末でも同じ順番", async ({
  page,
  browser,
}, info) => {
  const mobile = info.project.name === "mobile";
  const [a, b, c, d] = names("A", "B", "C", "D");
  await seed(page, [a, b, c, d]);
  await expect(page.getByText(mobile ? "長押しで並び替え" : "ドラッグで並び替え")).toBeVisible();
  expect(await order(page)).toEqual([a, b, c, d]);

  // 一番下のDを一番上へ。詳細画面は開かない
  await drag(page, mobile, d, a);
  await expect.poll(() => order(page)).toEqual([d, a, b, c]);
  await expect(page).toHaveURL("/");
  // Aを3番目（Bの位置）へ
  await drag(page, mobile, a, b);
  await expect.poll(() => order(page)).toEqual([d, b, a, c]);

  // 保存されている：再読み込みしても、別の端末（別のブラウザ）でログインしても同じ
  await expect.poll(async () => {
    await page.reload();
    await expect(heading(page, a)).toBeVisible();
    return order(page);
  }).toEqual([d, b, a, c]);
  const other = await browser.newContext();
  const otherPage = await other.newPage();
  await loginAs(otherPage, "B");
  await expect(heading(otherPage, a)).toBeVisible();
  expect(await order(otherPage)).toEqual([d, b, a, c]);
  await other.close();
});

test("スマホ：短いタップは詳細を開き、すぐ指を動かすとスクロールする", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "タッチ操作の確認");
  const titles = names(...Array.from({ length: 14 }, (_, i) => String(i + 1).padStart(2, "0")));
  await seed(page, titles);
  const cdp = await page.context().newCDPSession(page);
  const start = await center(page, titles[3]);
  // 長押しせずに上へ払うと、並びは変わらずにスクロールする
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [start] });
  for (let i = 1; i <= 10; i++) {
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: start.x, y: start.y - i * 30 }],
    });
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
  expect(await order(page)).toEqual(titles);
  await cdp.detach();
  // 短いタップは、今までどおり詳細を開く
  await heading(page, titles[5]).tap();
  await expect(page).toHaveURL(/\/templates\/[^/]+$/);
});

test("メニューで1つ上・下へ、絞り込み中の並び替え、☆・編集・新規登録で位置が変わらない", async ({
  page,
}, info) => {
  const mobile = info.project.name === "mobile";
  const [a, b, c, d] = names("A 赤", "B 青", "C 赤", "D 青");
  await seed(page, [a, b, c, d]);
  const menu = (title: string) => page.getByRole("button", { name: `「${title}」のメニュー` });

  // 「⋯」の「1つ下へ」「1つ上へ」。端では押せない
  await menu(a).click();
  await expect(page.getByRole("button", { name: "1つ上へ" })).toBeDisabled();
  await page.getByRole("button", { name: "1つ下へ" }).click();
  await expect.poll(() => order(page)).toEqual([b, a, c, d]);
  await menu(c).click();
  await page.getByRole("button", { name: "1つ上へ" }).click();
  await expect.poll(() => order(page)).toEqual([b, c, a, d]);

  // 絞り込み中（「赤」だけ表示）に並び替えても、隠れている定型文どうしの順番は変わらない
  const search = page.getByLabel("キーワードで検索");
  await search.fill(`${run} 赤`);
  await expect.poll(() => order(page)).toEqual([c, a]);
  await drag(page, mobile, a, c);
  await expect.poll(() => order(page)).toEqual([a, c]);
  await search.fill("");
  await expect.poll(() => order(page)).toEqual([b, a, c, d]);

  // ☆を付けても、上に移らない
  await page.getByRole("button", { name: `「${d}」をお気に入りにする` }).click();
  await expect(page.getByRole("button", { name: `「${d}」をお気に入りにする` })).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(heading(page, d)).toBeVisible();
  expect(await order(page)).toEqual([b, a, c, d]);

  // 編集しても、位置は変わらない
  await heading(page, c).click();
  await page.getByRole("link", { name: "編集" }).click();
  await field(page, "本文").fill("書き換えた本文");
  await page.getByRole("button", { name: "保存する" }).click();
  await expect(page).toHaveURL(/\/templates\/[^/]+$/);
  await expect(page.getByText("書き換えた本文").filter({ visible: true })).toBeVisible();
  await page.getByRole("link", { name: "Reply Pocket" }).click();
  await expect(page).toHaveURL("/");
  await expect.poll(() => order(page)).toEqual([b, a, c, d]);

  // 新しく登録したものは一番上に出る
  const e = `${run} E`;
  await page.getByRole("link", { name: "新規登録" }).click();
  await field(page, "タイトル").fill(e);
  await field(page, "本文").fill("新しい本文");
  await page.getByRole("button", { name: "保存する" }).click();
  await expect(heading(page, e)).toBeVisible();
  expect(await order(page)).toEqual([e, b, a, c, d]);

  // お気に入り・最近使ったの表示では並び替えない（案内も出さない）
  await page.getByRole("button", { name: "お気に入り", exact: true }).click();
  await expect(page.getByText(/で並び替え$/)).toHaveCount(0);
});
