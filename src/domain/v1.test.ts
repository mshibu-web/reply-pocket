import { describe, expect, test } from "vitest";
import { categorySchema } from "@/features/categories/schema";
import { templateSchema } from "@/features/templates/schema";
import { autoBreaks, joinBlocks, splitBlocks } from "./blocks";
import { categoryShortName } from "./categories";
import { parentPath } from "./navigation";
import { moveItem, moveWithin } from "./order";
import { STARTERS } from "./starter-templates";
import { arrangeTemplates } from "./template-view";
import {
  applyVariables,
  COMMON_VARIABLES,
  extractVariables,
  fillVariables,
  moveHonorificToSetting,
  writtenHonorific,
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
    expect(applyVariables("{名前}へ｛金額｝円、{名前}", values, "様")).toBe(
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
  test("ボタンで本文に入るのは項目だけ（敬称は設定で付ける）", () => {
    expect(COMMON_VARIABLES.map((item) => item.insert)).toEqual([
      "{名前}",
      "{金額}",
      "{日付}",
      "{商品名}",
    ]);
  });
  test("見本の値で完成イメージを作り、見本のない項目は〇〇にする", () => {
    const body = "{名前}\n{住所}へ{金額}円";
    expect(applyVariables(body, sampleValues(extractVariables(body)), "様")).toBe(
      "山田様\n〇〇へ1,500円",
    );
  });
  test("差し替えた部分（敬称を含む）だけに印を付ける", () => {
    expect(
      fillVariables("{名前}😊{金額}", new Map([["名前", "山田"]]), "さん"),
    ).toEqual([
      { text: "山田さん", variable: "名前" },
      { text: "😊", variable: null },
    ]);
  });
});

describe("敬称", () => {
  const name = (value: string) => new Map([["名前", value]]);
  test("人の名前にだけ、設定の敬称を付ける", () => {
    expect(applyVariables("{名前}へ{金額}円", new Map([["名前", "山田"], ["金額", "800"]]), "様")).toBe(
      "山田様へ800円",
    );
    expect(applyVariables("{お客様の氏名}、{宛名}", new Map([["お客様の氏名", "佐藤"], ["宛名", "鈴木"]]), "殿")).toBe(
      "佐藤殿、鈴木殿",
    );
    expect(applyVariables("{名前}へ", name("山田"), "")).toBe("山田へ");
  });
  test("未入力なら敬称も付けない", () => {
    expect(applyVariables("{名前}\nこんにちは", new Map(), "様")).toBe("\nこんにちは");
  });
  test("入力に敬称があれば付けない（様様にしない）", () => {
    expect(applyVariables("{名前}へ", name("山田様"), "様")).toBe("山田様へ");
    expect(applyVariables("{名前}へ", name("山田さん "), "様")).toBe("山田さん へ");
  });
  test("以前の定型文：本文の「{名前}様」には付けず、入力の敬称も重ねない", () => {
    expect(applyVariables("{名前}様\n", name("山田"), "様")).toBe("山田様\n");
    expect(applyVariables("{名前}様\n", name("山田様"), "様")).toBe("山田様\n");
    expect(applyVariables("{名前}さん、{名前}", name("山田"), "様")).toBe("山田さん、山田様");
    // 「様子」は敬称ではない
    expect(applyVariables("{名前}様子", name("山田"), "様")).toBe("山田様様子");
  });
  test("プレビューとコピーは同じ文章になる", () => {
    const body = "{名前}様、{名前}\n{金額}円";
    const values = new Map([["名前", "山田様"], ["金額", "1,500"]]);
    expect(fillVariables(body, values, "さん").map((part) => part.text).join("")).toBe(
      applyVariables(body, values, "さん"),
    );
  });
  test("本文に書かれた敬称を見つける", () => {
    expect(writtenHonorific("{金額}円 ｛ 名前 ｝ちゃんへ")).toBe("ちゃん");
    expect(writtenHonorific("{名前}\n様")).toBeNull();
    expect(writtenHonorific("{金額}様")).toBeNull();
  });
  test("編集画面：そろった敬称は本文から設定に移し、文章は変わらない", () => {
    const old = "{名前}様\nこんにちは{金額}様、{名前}様";
    const moved = moveHonorificToSetting(old, "様");
    expect(moved).toEqual({ body: "{名前}\nこんにちは{金額}様、{名前}", honorific: "様" });
    expect(moveHonorificToSetting("{名前}さん", "様")).toEqual({ body: "{名前}", honorific: "さん" });
    const values = new Map([["名前", "山田"], ["金額", "1"]]);
    expect(applyVariables(moved.body, values, moved.honorific)).toBe(applyVariables(old, values, "様"));
  });
  test("編集画面：敬称がない・そろっていないときは、そのまま", () => {
    for (const body of ["{名前}", "{名前}様、{名前}", "{名前}様、{名前}さん", "{名前}君", "金額だけ{金額}"]) {
      expect(moveHonorificToSetting(body, "様")).toEqual({ body, honorific: "様" });
    }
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

describe("並び替え（表示中の一覧の中で動かす）", () => {
  const all = ["a", "b", "c", "d", "e"];
  test("絞り込みなし：上へ・下へ・先頭・末尾", () => {
    expect(moveWithin(all, all, "c", 0)).toEqual(["c", "a", "b", "d", "e"]);
    expect(moveWithin(all, all, "a", 4)).toEqual(["b", "c", "d", "e", "a"]);
    expect(moveWithin(all, all, "b", 3)).toEqual(["a", "c", "d", "b", "e"]);
    expect(moveWithin(all, all, "d", 1)).toEqual(["a", "d", "b", "c", "e"]);
  });
  test("絞り込み中：隠れているものどうしの順番は変えない", () => {
    const visible = ["b", "d", "e"];
    // eを先頭へ：次に見えているbの直前
    expect(moveWithin(all, visible, "e", 0)).toEqual(["a", "e", "b", "c", "d"]);
    // bを末尾へ：直前に見えているeの直後
    expect(moveWithin(all, visible, "b", 2)).toEqual(["a", "c", "d", "e", "b"]);
    // bを真ん中へ：次に見えているeの直前（隠れたcはbの前に残る）
    expect(moveWithin(all, visible, "b", 1)).toEqual(["a", "c", "d", "b", "e"]);
  });
  test("動かせないときはnull", () => {
    expect(moveWithin(all, all, "a", 0)).toBeNull();
    expect(moveWithin(all, all, "z", 0)).toBeNull();
    expect(moveWithin(all, all, "a", 5)).toBeNull();
    expect(moveWithin(all, ["a"], "a", -1)).toBeNull();
  });
});

test("すべて・お気に入りは並べた順番のまま、最近使ったものは使った順に並べる", () => {
  const items = [
    { id: 1, isFavorite: false, lastUsedAt: "2026-12-01T00:00:00+00:00" },
    { id: 2, isFavorite: true, lastUsedAt: null },
    { id: 3, isFavorite: false, lastUsedAt: "2026-12-02T00:00:00+00:00" },
  ];
  const ids = (view: "all" | "favorite" | "recent") =>
    arrangeTemplates(items, view).map((item) => item.id);
  expect(ids("all")).toEqual([1, 2, 3]);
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
