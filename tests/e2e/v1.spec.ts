import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { STARTERS } from "../../src/domain/starter-templates";
import {
  cleanUp,
  env,
  field,
  loginAs,
  readClipboard as clipboard, expectNoCrossDocumentBack } from "./helpers";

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
const TOGGLE = "名前や金額を差し替えて使う";
const region = (page: Page, name: string) =>
  page.getByRole("region", { name }).filter({ visible: true });
const cards = (page: Page) =>
  page.getByRole("listitem").getByRole("heading", { name: run });

test("お気に入り・最近使った・複製", async ({ page }) => {
  await create(page, `${run} 1`, "一");
  await create(page, `${run} 2`, "二");
  await page.getByLabel("キーワードで検索").fill(run);
  await expect(cards(page)).toHaveText([`${run} 2`, `${run} 1`]);

  // お気に入りは残り、並びは変えない（並び替えた順番を保つ）。読み込み直しても残る
  const star = page.getByRole("button", {
    name: `「${run} 1」をお気に入りにする`,
  });
  await star.click();
  await expect(star).toHaveAttribute("aria-pressed", "true");
  await expect(cards(page)).toHaveText([`${run} 2`, `${run} 1`]);
  await expect(star).toBeEnabled();
  await page.reload();
  await page.getByLabel("キーワードで検索").fill(run);
  await expect(cards(page)).toHaveText([`${run} 2`, `${run} 1`]);
  await expect(star).toHaveAttribute("aria-pressed", "true");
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
  await field(page, TOGGLE).check();
  await page.getByRole("button", { name: "保存する" }).click();

  // 入力がリアルタイムで反映され、未入力の項目は知らせる
  await expect(field(page, "名前")).toBeVisible();
  // 名前だけを入力すれば、既定の「様」が付く
  await expect(page.getByText("「様」は自動で付きます")).toBeVisible();
  await expect(page.getByText(/敬称も一緒に/)).toHaveCount(0);
  await field(page, "名前").fill("山田");
  // 未入力の注意文は出さない（プレビューで確かめられるため）
  await expect(page.getByText(/未入力：/)).toHaveCount(0);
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

test("ホームのメニューから編集・複製・削除", async ({ page }) => {
  await create(page, `${run} 1`, "一");
  await create(page, `${run} 2`, "二");
  await page.getByLabel("キーワードで検索").fill(run);
  const count = page.getByTestId("result-count");
  const menu = (title: string) =>
    page.getByRole("button", { name: `「${title}」のメニュー` });
  const item = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await expect(count).toHaveText("2件");

  // 外側を押すと閉じるだけで、下のカードは開かない。Escでも閉じる
  await menu(`${run} 2`).click();
  await expect(item("複製")).toBeVisible();
  const card = await cards(page).last().boundingBox();
  await page.mouse.click(card!.x + 5, card!.y + 5);
  await expect(item("複製")).toHaveCount(0);
  await expect(page).toHaveURL("/");
  await menu(`${run} 2`).click();
  await page.keyboard.press("Escape");
  await expect(item("複製")).toHaveCount(0);
  await expect(menu(`${run} 2`)).toBeFocused();

  // 複製は、画面を移らずに一覧と件数へ反映する
  await menu(`${run} 1`).click();
  await item("複製").click();
  await expect(count).toHaveText("3件");
  await expect(cards(page)).toHaveText([
    `${run} 1 のコピー`,
    `${run} 2`,
    `${run} 1`,
  ]);
  await expect(page).toHaveURL("/");

  // 削除は確認してから行い、キャンセルでは消えない
  const dialog = page.getByRole("dialog");
  await menu(`${run} 1 のコピー`).click();
  await item("削除").click();
  await expect(dialog).toContainText(`「${run} 1 のコピー」を削除します`);
  await dialog.getByRole("button", { name: "キャンセル" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(count).toHaveText("3件");
  await menu(`${run} 1 のコピー`).click();
  await item("削除").click();
  await dialog.getByRole("button", { name: "削除する" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(count).toHaveText("2件");
  await expect(cards(page)).toHaveText([`${run} 2`, `${run} 1`]);
  await page.reload();
  await page.getByLabel("キーワードで検索").fill(run);
  await expect(count).toHaveText("2件");

  await menu(`${run} 1`).click();
  await page
    .getByRole("listitem")
    .getByRole("link", { name: "編集", exact: true })
    .click();
  await expect(page).toHaveURL(/\/edit$/);
  await expect(field(page, "タイトル")).toHaveValue(`${run} 1`);
});

test("ホームのカード：カテゴリーは左端で同じ幅、ボタンは縦にそろう", async ({
  page,
}) => {
  await create(page, `${run} コピー用`, "一");
  await create(page, `${run} 入力用`, "{名前}様");
  await page.getByRole("link", { name: "ホーム" }).click();
  await page.getByLabel("キーワードで検索").fill(run);
  // 差し替えをONにしたものは「入力」になる
  await open(page, `${run} 入力用`);
  await page.getByRole("link", { name: "編集" }).click();
  await field(page, TOGGLE).check();
  await page.getByRole("button", { name: "保存する" }).click();
  await expect(page).not.toHaveURL(/\/edit$/);
  await page.getByRole("link", { name: "ホーム" }).click();
  await page.getByLabel("キーワードで検索").fill(run);
  // カードの右端・左端からの距離で比べる（PCは2列のため）
  const layout = await page
    .getByRole("listitem")
    .filter({ hasText: run })
    .filter({ visible: true })
    .evaluateAll((cards) =>
      cards.map((card) => {
        const box = card.getBoundingClientRect();
        const rect = (selector: string) =>
          card.querySelector(selector)!.getBoundingClientRect();
        const star = rect('[aria-label$="をお気に入りにする"]');
        const pill = rect(
          '[aria-label$="を全文コピー"] span, [aria-label$="に入力してコピー"] span',
        );
        const tag = rect("[title]");
        return {
          star: Math.round(box.right - star.left),
          pill: Math.round(box.right - pill.left),
          pillWidth: Math.round(pill.width),
          tag: Math.round(tag.left - box.left),
          tagWidth: Math.round(tag.width),
        };
      }),
    );
  expect(layout).toHaveLength(2);
  expect(layout[0]).toEqual(layout[1]);
  // 押せる範囲は縦44px
  for (const name of [/をお気に入りにする$/, /のメニュー$/, /を全文コピー$/]) {
    const target = await page.getByRole("button", { name }).filter({ visible: true }).first().boundingBox();
    expect(target!.height).toBeGreaterThanOrEqual(44);
  }
});

test("戻るボタン：1つ上の画面へ戻り、保存していない変更は確かめる", async ({
  page,
}) => {
  const title = `${run} 戻る`;
  const back = page
    .getByRole("button", { name: "戻る", exact: true })
    .filter({ visible: true });
  await create(page, title, "一");
  await expect(back).toHaveCount(0);

  // 履歴で戻るため、ホームの検索が残る
  await page.getByLabel("キーワードで検索").fill(run);
  await open(page, title);
  await expect(page).toHaveURL(/\/templates\/[^/]+$/);
  await back.click();
  await expect(page).toHaveURL("/");
  await expect(page.getByLabel("キーワードで検索")).toHaveValue(run);

  // 変更がなければ、確かめずに戻る
  await open(page, title);
  await page.getByRole("link", { name: "編集" }).click();
  await expect(field(page, "タイトル")).toBeVisible();
  await back.click();
  await expect(page).toHaveURL(/\/templates\/[^/]+$/);

  // 変更があれば確かめ、「編集を続ける」なら内容が残る
  await page.getByRole("link", { name: "編集" }).click();
  await expect(field(page, "タイトル")).toBeVisible();
  await field(page, "タイトル").fill(`${title} 変更`);
  const dialog = page.getByRole("dialog");
  await back.click();
  await expect(dialog).toContainText("保存していない変更があります");
  await dialog.getByRole("button", { name: "編集を続ける" }).click();
  await expect(field(page, "タイトル")).toHaveValue(`${title} 変更`);
  await expect(page).toHaveURL(/\/edit$/);

  // 下のメニューや、アプリ名からの移動でも確かめる
  await page.getByRole("link", { name: "ホーム" }).click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "編集を続ける" }).click();
  await page.getByRole("link", { name: "Reply Pocket" }).click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "編集を続ける" }).click();

  // 破棄すると戻り、変更は保存されない
  await back.click();
  await dialog.getByRole("button", { name: "破棄して移動" }).click();
  await expect(page).toHaveURL(/\/templates\/[^/]+$/);
  await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();

  // 保存した直後は確かめない。保存後の「戻る」は編集画面ではなくホームへ
  await page.getByRole("link", { name: "編集" }).click();
  await expect(field(page, "タイトル")).toBeVisible();
  await field(page, "本文").fill("二");
  await page.getByRole("button", { name: "保存する" }).click();
  await expect(page).toHaveURL(/\/templates\/[^/]+$/);
  await back.click();
  await expect(dialog).toHaveCount(0);
  await expect(page).toHaveURL("/");

  // URLを直接開いたときも、1つ上の画面へ移る
  await page.goto("/categories");
  await back.click();
  await expect(page).toHaveURL("/settings");
});

test("端末の戻るボタン：詳細・編集・登録などから1回でホームへ戻る", ({ page }) =>
  deviceBack(page));

test("URLを直接開いた画面で保存しても、ホームに最新の一覧を表示する", async ({
  page,
}) => {
  // ページを読み込み直して開いた登録画面・編集画面から保存する
  await page.goto("/templates/new");
  await field(page, "タイトル").fill(`${run} 直接`);
  await field(page, "本文").fill("一");
  await page.getByRole("button", { name: "保存する" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", { name: `${run} 直接` })).toBeVisible();
  await expectNoCrossDocumentBack(page);
  await open(page, `${run} 直接`);
  await page.getByRole("link", { name: "編集" }).click();
  await expect(field(page, "タイトル")).toBeVisible();
  const editUrl = page.url();
  await page.goto(editUrl);
  await field(page, "タイトル").fill(`${run} 直接2`);
  await page.getByRole("button", { name: "戻る", exact: true }).filter({ visible: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "破棄して移動" }).click();
  await expect(page).toHaveURL(/\/templates\/[^/]+$/);
  await page.getByRole("button", { name: "戻る", exact: true }).filter({ visible: true }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", { name: `${run} 直接`, exact: true })).toBeVisible();
  await expectNoCrossDocumentBack(page);
});

test("端末の戻るボタン：Navigation APIのないブラウザでも同じ", async ({
  page,
}) => {
  // 古いSafariなどを想定し、Navigation APIを使えなくする
  await page.addInitScript(() => {
    Object.defineProperty(window, "navigation", { value: undefined });
  });
  await deviceBack(page);
});

async function deviceBack(page: Page) {
  const title = `${run} 端末の戻る`;
  const home = async () => {
    await expect(page).toHaveURL("/");
    await expect(page.getByLabel("キーワードで検索")).toBeVisible();
  };
  await create(page, title, "一\n\n二");
  const search = page.getByLabel("キーワードで検索");
  await search.fill(run);

  // 詳細 → 戻る：ホーム（検索の状態が残る）
  await open(page, title);
  await expect(page).toHaveURL(/\/templates\/[^/]+$/);
  await page.goBack();
  await home();
  await expect(search).toHaveValue(run);

  // 詳細 → 編集 → 保存 → 詳細 → 戻る：1回でホーム
  await open(page, title);
  await page.getByRole("link", { name: "編集" }).click();
  await expect(field(page, "タイトル")).toBeVisible();
  await field(page, "本文").fill("一\n\n三");
  await page.getByRole("button", { name: "保存する" }).click();
  await expect(page).toHaveURL(/\/templates\/[^/]+$/);
  await expect(page.getByRole("button", { name: /三/ }).filter({ visible: true })).toBeVisible();
  await page.goBack();
  await home();
  await expect(search).toHaveValue(run);

  // 編集 → 戻る（変更なし）：確認なしでホーム
  await open(page, title);
  await page.getByRole("link", { name: "編集" }).click();
  await expect(field(page, "タイトル")).toBeVisible();
  await page.goBack();
  await home();

  // 編集中（未保存）→ 戻る：確認を出し、続けるなら内容が残る
  const dialog = page.getByRole("dialog");
  await open(page, title);
  await page.getByRole("link", { name: "編集" }).click();
  await field(page, "タイトル").fill(`${title} 変更`);
  await page.goBack();
  await expect(dialog).toContainText("保存していない変更があります");
  await dialog.getByRole("button", { name: "編集を続ける" }).click();
  await expect(page).toHaveURL(/\/edit$/);
  await expect(field(page, "タイトル")).toHaveValue(`${title} 変更`);
  // もう一度戻ると、再び確かめる。破棄するとホームへ戻り、変更は保存されない
  await page.goBack();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "破棄して移動" }).click();
  await home();
  await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: `${title} 変更` })).toHaveCount(0);

  // 編集中に保存すれば、確認は出ず、戻るとホーム
  await open(page, title);
  await page.getByRole("link", { name: "編集" }).click();
  await field(page, "タイトル").fill(`${title}2`);
  await page.getByRole("button", { name: "保存する" }).click();
  await expect(page.getByRole("heading", { name: `${title}2`, exact: true }).filter({ visible: true })).toBeVisible();
  await page.goBack();
  await expect(dialog).toHaveCount(0);
  await home();
  // ホームに戻ったら、最新の内容（変更後のタイトル）を表示する
  await expect(page.getByRole("heading", { name: `${title}2`, exact: true })).toBeVisible();

  // 下のメニューの「新規登録」→ 戻る：ホーム。登録すると一覧に出る
  await page.getByRole("link", { name: "新規登録" }).click();
  await expect(field(page, "タイトル")).toBeVisible();
  await page.goBack();
  await home();
  await page.getByRole("link", { name: "新規登録" }).click();
  await field(page, "タイトル").fill(`${run} 追加`);
  await field(page, "本文").fill("追加");
  await page.getByRole("button", { name: "保存する" }).click();
  await home();
  await expect(page.getByRole("heading", { name: `${run} 追加` })).toBeVisible();

  // 設定 → カテゴリー → 戻る：ホーム
  await page.getByRole("link", { name: "設定" }).click();
  await page.getByRole("link", { name: "カテゴリーを管理する" }).click();
  await expect(page).toHaveURL("/categories");
  await page.goBack();
  await home();

  // 詳細から削除すると、ホームに戻り一覧から消える
  await open(page, `${run} 追加`);
  await page.getByRole("button", { name: "削除" }).filter({ visible: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "削除する" }).click();
  await home();
  await expect(page.getByRole("heading", { name: `${run} 追加` })).toHaveCount(0);
}

test("以前の「{名前}様」の定型文：様様にならず、編集すると敬称の設定に移る", async ({
  page,
}) => {
  const title = `${run} 以前の敬称`;
  await create(page, title, "{名前}様\nこんにちは");
  await open(page, title);
  await page.getByRole("link", { name: "編集" }).click();
  await field(page, TOGGLE).check();
  await page.getByRole("button", { name: "保存する" }).click();
  await expect(page).not.toHaveURL(/\/edit$/);

  // 本文の「様」を使い、設定の「様」は重ねない。入力に「様」があっても重ねない
  const preview = region(page, "全文のプレビュー");
  await field(page, "名前").fill("山田様");
  await expect.poll(() => preview.getByTestId("preview-text").textContent()).toBe(
    "山田様\nこんにちは",
  );
  await page.getByRole("button", { name: "全文コピー", exact: true }).click();
  await expect.poll(() => clipboard(page)).toBe("山田様\nこんにちは");

  // 編集画面では、本文の「様」が敬称の設定に移る（できあがる文章は同じ）
  await page.getByRole("link", { name: "編集" }).click();
  await expect(field(page, "本文")).toHaveValue("{名前}\nこんにちは");
  await expect(field(page, "名前の後ろに付ける敬称")).toHaveValue("様");
  await expect(region(page, "完成イメージ")).toContainText("山田様");
  // 何も変えずに戻るときは、確認を出さない
  await page.getByRole("button", { name: "戻る", exact: true }).filter({ visible: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).not.toHaveURL(/\/edit$/);
});

test("差し替え項目の追加・完成イメージ・敬称の案内", async ({ page }) => {
  const title = `${run} 差し替え`;
  await page.goto("/templates/new");
  await field(page, "タイトル").fill(title);
  const body = field(page, "本文");
  await body.fill("お世話になります。\n代金は円です。");
  const addName = page.getByRole("button", { name: "名前を本文に入れる" });
  const sample = region(page, "完成イメージ");

  // OFFのときは、ボタンもプレビューも出さない
  await expect(addName).toHaveCount(0);
  await field(page, TOGGLE).check();
  await expect(addName).toBeVisible();
  await expect(sample).toHaveCount(0);

  // カーソルの位置に入り、続けて文字を打てる
  await body.evaluate((el: HTMLTextAreaElement) => {
    el.focus();
    el.setSelectionRange(0, 0);
  });
  await addName.click();
  await expect(body).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(body).toHaveValue("{名前}\nお世話になります。\n代金は円です。");
  await body.evaluate((el: HTMLTextAreaElement) => {
    const at = el.value.indexOf("円");
    el.setSelectionRange(at, at);
  });
  await page.getByRole("button", { name: "金額を本文に入れる" }).click();
  await expect(sample).toContainText("山田様");
  await expect(sample).toContainText("代金は1,500円です。");
  // 敬称は定型文ごとに変えられ、完成イメージにすぐ反映する
  const honorific = field(page, "名前の後ろに付ける敬称");
  await expect(honorific).toHaveValue("様");
  await honorific.selectOption("さん");
  await expect(sample).toContainText("山田さん");

  await field(page, TOGGLE).uncheck();
  await expect(sample).toHaveCount(0);
  await field(page, TOGGLE).check();
  await page.getByRole("button", { name: "保存する" }).click();
  await expect(page).toHaveURL("/");
  await open(page, title);

  const preview = region(page, "全文のプレビュー");
  // 保存した敬称で案内し、未入力なら敬称も付けない
  await expect(page.getByText("「さん」は自動で付きます")).toBeVisible();
  await expect(page.getByText(/未入力：/)).toHaveCount(0);
  // 入力に敬称があれば重ねない
  await field(page, "名前").fill("佐藤さん");
  await expect(preview).toContainText("佐藤さん\n");
  await expect(preview).not.toContainText("さんさん");
  await field(page, "名前").fill("佐藤");
  await field(page, "金額").fill("800");
  await expect(preview).toContainText("代金は800円です。");
  await expect.poll(() => preview.getByTestId("preview-text").textContent()).toBe(
    "佐藤さん\nお世話になります。\n代金は800円です。",
  );
  await page.getByRole("button", { name: "全文コピー", exact: true }).click();
  await expect
    .poll(() => clipboard(page))
    .toBe("佐藤さん\nお世話になります。\n代金は800円です。");

  // 敬称を「なし」にできる。編集画面をまだ触っていなければ、ボタンの項目は末尾に入る
  await page.getByRole("link", { name: "編集" }).click();
  await expect(honorific).toHaveValue("さん");
  await page.getByRole("button", { name: "日付を本文に入れる" }).click();
  await expect(body).toHaveValue(/です。\{日付\}$/);
  await honorific.selectOption("");
  await page.getByRole("button", { name: "保存する" }).click();
  await expect(page).not.toHaveURL(/\/edit$/);
  await field(page, "名前").fill("佐藤");
  await expect(preview).toContainText("佐藤\nお世話になります。");
  await expect(page.getByText(/は自動で付きます/)).toHaveCount(0);

  // OFFにすると、使用時の入力欄とプレビューも出ない
  await page.getByRole("link", { name: "編集" }).click();
  await field(page, TOGGLE).uncheck();
  await page.getByRole("button", { name: "保存する" }).click();
  await expect(page).not.toHaveURL(/\/edit$/);
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(field(page, "名前")).toHaveCount(0);
  await expect(preview).toHaveCount(0);
});

test("部分コピーのプレビューが、コピーされる内容と一致する", async ({
  page,
}) => {
  const title = `${run} プレビュー`;
  const preview = region(page, "コピーされる文章").getByTestId("preview-text");
  const block = (text: RegExp) =>
    page.getByRole("button", { name: text }).filter({ visible: true });
  // プレビューの文章と、実際にコピーした文章の両方を確かめる
  const expectBoth = async (count: number, text: string) => {
    await expect.poll(() => preview.textContent()).toBe(text);
    await page
      .getByRole("button", { name: `選択した${count}件をコピー` })
      .click();
    await expect.poll(() => clipboard(page)).toBe(text);
  };

  // 差し替えがOFFなら、{ } も原文のまま
  await create(
    page,
    title,
    "{名前}様\nこんにちは👨‍👩‍👧\n\n\n　二つ目  \n改行あり🙇🏻‍♀️\n\n三つ目",
  );
  await open(page, title);
  await expect(block(/三つ目/)).toBeVisible();
  await expect(preview).toHaveCount(0);

  // 選んだ順ではなく元の順に並び、隣り合う文章の間は元の空行のまま
  await block(/三つ目/).click();
  await expectBoth(1, "三つ目");
  await block(/こんにちは/).click();
  await expectBoth(2, "{名前}様\nこんにちは👨‍👩‍👧\n\n三つ目");
  await block(/二つ目/).click();
  await expectBoth(
    3,
    "{名前}様\nこんにちは👨‍👩‍👧\n\n\n　二つ目  \n改行あり🙇🏻‍♀️\n\n三つ目",
  );
  await block(/三つ目/).click();
  await expectBoth(
    2,
    "{名前}様\nこんにちは👨‍👩‍👧\n\n\n　二つ目  \n改行あり🙇🏻‍♀️",
  );
  await page.getByRole("button", { name: "解除", exact: true }).click();
  await expect(preview).toHaveCount(0);

  // 差し替えがONなら、選んだ後の入力もすぐ反映する
  await page.getByRole("link", { name: "編集" }).click();
  await field(page, TOGGLE).check();
  await page.getByRole("button", { name: "保存する" }).click();
  await block(/こんにちは/).click();
  await expectBoth(1, "様\nこんにちは👨‍👩‍👧");
  await field(page, "名前").fill("佐藤");
  await expectBoth(1, "佐藤様\nこんにちは👨‍👩‍👧");
  await block(/こんにちは/).click();
  await expect(preview).toHaveCount(0);

  // 長い文章は枠の中でスクロールし、続きがあることを知らせる
  const more = page.getByText("スクロールで続きを表示");
  await page.getByRole("link", { name: "編集" }).click();
  await field(page, "本文").fill(
    Array.from({ length: 30 }, (_, i) => `${i + 1}行目`).join("\n"),
  );
  await field(page, TOGGLE).uncheck();
  await page.getByRole("button", { name: "保存する" }).click();
  await block(/30行目/).click();
  await expect(more).toBeVisible();
  await preview.evaluate((el) => el.scrollTo(0, el.scrollHeight));
  await expect(more).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "選択した1件をコピー" }),
  ).toBeInViewport({ ratio: 1 });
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
    await expect(page.getByTitle("フリマ・物販 / 発送時").first()).toHaveText(
      "発送時",
    );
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
