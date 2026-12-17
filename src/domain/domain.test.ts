import { describe, expect, test } from "vitest";
import { joinBlocks, splitBlocks } from "./blocks";
import { buildCategoryTree, categoryLabel, type Category } from "./categories";
import { filterTemplates } from "./search";
import { countCharacters, normalizeNewlines } from "./text";

const texts = (body: string) => splitBlocks(body).map((block) => block.text);
const join = (body: string, ...selected: number[]) =>
  joinBlocks(body, splitBlocks(body), new Set(selected));

describe("ブロック分割", () => {
  test.each([
    ["空行で分ける", "a\nb\n\nc", ["a\nb", "c"]],
    ["連続する空行", "a\n\n\n\nb", ["a", "b"]],
    ["空白だけの行（全角を含む）", "a\n 　\t\nb", ["a", "b"]],
    ["先頭と末尾の空行", "\n\na\n\n", ["a"]],
    ["空行なし", "a\nb", ["a\nb"]],
    ["空", "", []],
    ["空白だけ", " \n　\n", []],
    ["行頭・行末の空白を残す", "　a \n\nb", ["　a ", "b"]],
    ["絵文字（結合文字）", "😊👨‍👩‍👧\n\n🙇🏻‍♀️", ["😊👨‍👩‍👧", "🙇🏻‍♀️"]],
  ])("%s", (_name, body, expected) => {
    expect(texts(body)).toEqual(expected);
  });

  test("位置で切り出した文字列が、ブロックの文字列と一致する", () => {
    const body = "\nこんにちは😊\n\n\n購入\nありがとう\n";
    for (const { start, end, text } of splitBlocks(body)) {
      expect(body.slice(start, end)).toBe(text);
    }
  });
});

describe("組み合わせ", () => {
  const body = "一\n\n\n二😊\n二の続き\n\n三\n";

  test("選んだ順ではなく、元の順序で結合する", () => {
    expect(join(body, 2, 0)).toBe("一\n\n三");
  });
  test("隣り合うブロックは、原文の空行を維持する", () => {
    expect(join(body, 1, 0)).toBe("一\n\n\n二😊\n二の続き");
  });
  test("1つだけ・なし", () => {
    expect(join(body, 1)).toBe("二😊\n二の続き");
    expect(join(body)).toBe("");
  });
});

describe("カテゴリーと検索", () => {
  const categories: Category[] = [
    { id: "p", parentId: null, name: "メルカリ", sortOrder: 1 },
    { id: "c", parentId: "p", name: "購入時", sortOrder: 1 },
    { id: "q", parentId: null, name: "ビジネス", sortOrder: 2 },
  ];
  const templates = [
    { title: "お礼", body: "ご購入ありがとうございます", categoryId: "c" },
    { title: "ＡＢＣ便", body: "ﾒﾙｶﾘ便で発送", categoryId: "p" },
    { title: "日程", body: "打合せの件", categoryId: "q" },
    { title: "挨拶", body: "こんにちは", categoryId: null },
  ];
  const titles = (query: string, filter = "all") =>
    filterTemplates(templates, categories, query, filter).map((t) => t.title);

  test("2階層にまとめ、名前を表示する", () => {
    const tree = buildCategoryTree(categories);
    expect(tree.map((n) => [n.id, n.children.length])).toEqual([
      ["p", 1],
      ["q", 0],
    ]);
    expect(categoryLabel(categories, "c")).toBe("メルカリ / 購入時");
    expect(categoryLabel(categories, null)).toBeNull();
  });
  test("タイトルと本文の両方を検索する", () => {
    expect(titles("お礼")).toEqual(["お礼"]);
    expect(titles("発送")).toEqual(["ＡＢＣ便"]);
  });
  test("全角・半角と大文字・小文字を区別しない", () => {
    expect(titles("abc")).toEqual(["ＡＢＣ便"]);
    expect(titles("メルカリ")).toEqual(["ＡＢＣ便"]);
  });
  test("全角の空白でも区切り、すべて含むものだけにする", () => {
    expect(titles("ABC　発送")).toEqual(["ＡＢＣ便"]);
    expect(titles("ABC 日程")).toEqual([]);
  });
  test("親は子を含み、子は子だけ、未分類は未分類だけ", () => {
    expect(titles("", "p")).toEqual(["お礼", "ＡＢＣ便"]);
    expect(titles("", "c")).toEqual(["お礼"]);
    expect(titles("", "none")).toEqual(["挨拶"]);
    expect(titles("  ")).toHaveLength(4);
  });
});

test("改行だけを統一し、文字数は絵文字を1文字と数える", () => {
  expect(normalizeNewlines(" a\r\n\r\nb\rc　")).toBe(" a\n\nb\nc　");
  expect(countCharacters("あ😊")).toBe(2);
});
