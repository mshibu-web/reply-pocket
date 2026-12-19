// {名前} の形の差し替え項目（変数）。日本語入力で打ちやすいよう、全角の｛｝も使える。
const PATTERN = /[{｛]([^{}｛｝\n]{1,30})[}｝]/g;

/** よく使う項目。insertは本文に入れる文字、sampleは完成イメージと入力例に使う見本。 */
export const COMMON_VARIABLES = [
  { name: "名前", insert: "{名前}様", sample: "山田" },
  { name: "金額", insert: "{金額}", sample: "1,500" },
  { name: "日付", insert: "{日付}", sample: "12月20日" },
  { name: "商品名", insert: "{商品名}", sample: "花柄のポーチ" },
] as const;

export type TextPart = {
  text: string;
  /** 差し替えた部分なら項目の名前、それ以外はnull。 */
  variable: string | null;
};

/** 本文の中の変数の名前を、出てきた順に重複なしで返す。 */
export function extractVariables(text: string): string[] {
  const names = Array.from(text.matchAll(PATTERN), (match) => match[1].trim());
  return [...new Set(names.filter(Boolean))];
}

/** 変数を入力内容に置き換え、差し替えた部分がわかる形で返す。未入力の変数は空にする。 */
export function fillVariables(
  text: string,
  values: ReadonlyMap<string, string>,
): TextPart[] {
  const parts: TextPart[] = [];
  let position = 0;
  for (const match of text.matchAll(PATTERN)) {
    const name = match[1].trim();
    if (!name) continue;
    parts.push({ text: text.slice(position, match.index), variable: null });
    parts.push({ text: values.get(name) ?? "", variable: name });
    position = match.index + match[0].length;
  }
  parts.push({ text: text.slice(position), variable: null });
  return parts.filter((part) => part.text !== "");
}

/** 変数を入力内容に置き換えた文章を返す。 */
export function applyVariables(
  text: string,
  values: ReadonlyMap<string, string>,
): string {
  return fillVariables(text, values)
    .map((part) => part.text)
    .join("");
}

/** 完成イメージに使う見本の値。見本のない項目は「〇〇」にする。 */
export function sampleValues(names: string[]): Map<string, string> {
  return new Map(names.map((name) => [name, sampleOf(name) ?? "〇〇"]));
}

export function sampleOf(name: string): string | undefined {
  return COMMON_VARIABLES.find((item) => item.name === name)?.sample;
}

/** 敬称が必要そうな項目（人の名前）。 */
export const isPersonName = (name: string) => /名前|氏名|宛名/.test(name);

/** 敬称のない箇所にだけ、項目のすぐ後ろへ敬称を足す。すでに敬称がある箇所は変えない。 */
export function addHonorific(text: string, name: string, honorific = "様") {
  return text.replace(PATTERN, (original, rawName: string, offset: number) => {
    if (rawName.trim() !== name) return original;
    const after = text.slice(offset + original.length);
    return HONORIFIC.test(after) ? original : original + honorific;
  });
}

// 「様子」のような、敬称ではない言葉は除く。
const HONORIFIC = /^(様(?!子)|さま|さん|ちゃん|くん|君|殿|先生)/;

/**
 * 変数のすぐ後ろに書かれた敬称を返す。敬称のない箇所が1つでもあればnull
 * （「敬称の入力は不要」と案内すると、その箇所で敬称が抜けるため）。
 */
export function honorificAfter(text: string, name: string): string | null {
  let found: string | null = null;
  for (const match of text.matchAll(PATTERN)) {
    if (match[1].trim() !== name) continue;
    const after = text.slice(match.index + match[0].length);
    const honorific = HONORIFIC.exec(after)?.[1];
    if (!honorific) return null;
    found ??= honorific;
  }
  return found;
}
