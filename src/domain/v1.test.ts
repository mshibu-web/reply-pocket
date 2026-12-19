import { describe, expect, test } from "vitest";
import { categorySchema } from "@/features/categories/schema";
import { templateSchema } from "@/features/templates/schema";
import { autoBreaks, joinBlocks, splitBlocks } from "./blocks";
import { categoryShortName } from "./categories";
import { parentPath } from "./navigation";
import { moveItem } from "./order";
import { STARTERS } from "./starter-templates";
import { arrangeTemplates } from "./template-view";
import {
  addHonorific,
  applyVariables,
  COMMON_VARIABLES,
  extractVariables,
  fillVariables,
  honorificAfter,
  sampleValues,
} from "./variables";

describe("手動の区切り", () => {
  const body = "一\n二\n\n三😊\n四\n";
  const texts = (breaks: number[] | null) =>
    splitBlocks(body, breaks).map((block) => block.text);

  test("nullと、自動の区切りを渡したときは同じ結果になる", () => {
    expect(autoBreaks(body)).toEqual([3]);
    expect(texts(null)).toEqual(["一\n二", "三😊\n四"]);
    expect(texts(autoBreaks(body))).toEqual(texts(null));
  });
  test("行の途中で分割し、空行をまたいで結合できる", () => {
    expect(texts([1, 3])).toEqual(["一", "二", "三😊\n四"]);
    expect(texts([])).toEqual(["一\n二\n\n三😊\n四"]);
  });
  test("空行や範囲外での区切りでも、空のブロックを作らない", () => {
    expect(texts([0, 2, 3, 5, 99])).toEqual(["一\n二", "三😊\n四"]);
  });
  test("隣り合うブロックは、原文の改行のまま結合する", () => {
    const blocks = splitBlocks(body, [1, 3]);
    expect(joinBlocks(body, blocks, new Set([0, 1]))).toBe("一\n二");
    expect(joinBlocks(body, blocks, new Set([0, 2]))).toBe("一\n\n三😊\n四");
  });
});

describe("変数", () => {
  test("出てきた順に、重複なしで取り出す（全角のかっこも可）", () => {
    expect(extractVariables("{名前} ｛ 金額 ｝円 {名前}")).toEqual([
      "名前",
      "金額",
    ]);
    expect(extractVariables("{} {改\n行} { } 変数なし")).toEqual([]);
  });
  test("入力内容に置き換え、未入力は空にする", () => {
    const values = new Map([["名前", "山田様"]]);
    expect(applyVariables("{名前}へ｛金額｝円、{名前}", values)).toBe(
      "山田様へ円、山田様",
    );
  });
  test("記号や変数の形の入力も、そのまま入れる", () => {
    const values = new Map([
      ["a", "$& $1 {b}"],
      ["b", "x"],
    ]);
    expect(applyVariables("{a}", values)).toBe("$& $1 {b}");
    expect(applyVariables("{constructor}{ }", new Map())).toBe("{ }");
  });
});

describe("差し替えの案内", () => {
  test("名前のボタンだけが、敬称つきで本文に入る", () => {
    expect(COMMON_VARIABLES.map((item) => item.insert)).toEqual([
      "{名前}様",
      "{金額}",
      "{日付}",
      "{商品名}",
    ]);
  });
  test("見本の値で完成イメージを作り、見本のない項目は〇〇にする", () => {
    const body = "{名前}様\n{住所}へ{金額}円";
    expect(applyVariables(body, sampleValues(extractVariables(body)))).toBe(
      "山田様\n〇〇へ1,500円",
    );
  });
  test("差し替えた部分だけに印を付ける", () => {
    expect(fillVariables("{名前}様😊{金額}", new Map([["名前", "山田"]]))).toEqual(
      [
        { text: "山田", variable: "名前" },
        { text: "様😊", variable: null },
      ],
    );
  });
  test("すぐ後ろの敬称を見つける", () => {
    expect(honorificAfter("{名前}様\n", "名前")).toBe("様");
    expect(honorificAfter("｛ 名前 ｝ちゃんへ", "名前")).toBe("ちゃん");
    expect(honorificAfter("{名前}\n様", "名前")).toBeNull();
    expect(honorificAfter("{お客}様子", "お客")).toBeNull();
    expect(honorificAfter("{金額}円", "金額")).toBeNull();
  });
  test("敬称のない箇所が混ざるときは、敬称なしとして扱う", () => {
    expect(honorificAfter("{名前}様、{名前}", "名前")).toBeNull();
    expect(honorificAfter("{名前}様、{名前}さん", "名前")).toBe("様");
  });
});

describe("敬称をあとから足す", () => {
  test("敬称のない箇所にだけ「様」を足す", () => {
    expect(addHonorific("{名前}\nこんにちは", "名前")).toBe("{名前}様\nこんにちは");
    expect(addHonorific("{名前}さん、{名前}へ｛名前｝", "名前")).toBe(
      "{名前}さん、{名前}様へ｛名前｝様",
    );
  });
  test("ほかの項目と、すでに敬称がある箇所は変えない", () => {
    expect(addHonorific("{金額}円 {名前}様", "名前")).toBe("{金額}円 {名前}様");
  });
});

test("戻る先は1つ上の画面", () => {
  expect(parentPath("/")).toBeNull();
  expect(parentPath("/templates/abc")).toBe("/");
  expect(parentPath("/templates/abc/edit")).toBe("/templates/abc");
  expect(parentPath("/templates/new")).toBe("/");
  expect(parentPath("/categories")).toBe("/settings");
  expect(parentPath("/settings")).toBe("/");
  expect(parentPath("/welcome")).toBe("/");
});

test("一覧のカテゴリーは子の名前だけにする", () => {
  const categories = [
    { id: "p", parentId: null, name: "フリマ", sortOrder: 1 },
    { id: "c", parentId: "p", name: "購入時", sortOrder: 1 },
  ];
  expect(categoryShortName(categories, "c")).toBe("購入時");
  expect(categoryShortName(categories, "p")).toBe("フリマ");
  expect(categoryShortName(categories, null)).toBeNull();
});

test("並び替え：端では動かさない", () => {
  expect(moveItem(["a", "b", "c"], 1, -1)).toEqual(["b", "a", "c"]);
  expect(moveItem(["a", "b"], 0, -1)).toBeNull();
  expect(moveItem(["a", "b"], 1, 1)).toBeNull();
  expect(moveItem(["a", "b"], -1, 1)).toBeNull();
});

test("お気に入りを先に、最近使ったものは使った順に並べる", () => {
  const items = [
    { id: 1, isFavorite: false, lastUsedAt: "2026-12-01T00:00:00+00:00" },
    { id: 2, isFavorite: true, lastUsedAt: null },
    { id: 3, isFavorite: false, lastUsedAt: "2026-12-02T00:00:00+00:00" },
  ];
  const ids = (view: "all" | "favorite" | "recent") =>
    arrangeTemplates(items, view).map((item) => item.id);
  expect(ids("all")).toEqual([2, 1, 3]);
  expect(ids("favorite")).toEqual([2]);
  expect(ids("recent")).toEqual([3, 1]);
});

describe("初期テンプレート", () => {
  test.each(STARTERS)("$name：3〜5種類で、登録できる内容", (starter) => {
    expect(starter.templates.length).toBeGreaterThanOrEqual(3);
    expect(starter.templates.length).toBeLessThanOrEqual(5);
    for (const { title, body, category, variablesEnabled } of starter.templates) {
      expect(
        templateSchema.safeParse({ title, body, categoryId: null }).success,
      ).toBe(true);
      expect(
        categorySchema.safeParse({ name: category, parentId: null }).success,
      ).toBe(true);
      expect(extractVariables(body).length > 0).toBe(Boolean(variablesEnabled));
    }
  });
});
