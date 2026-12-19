// {名前} の形の差し替え項目（変数）。日本語入力で打ちやすいよう、全角の｛｝も使える。
const PATTERN = /[{｛]([^{}｛｝\n]{1,30})[}｝]/g;

/** よく使う項目。insertは本文に入れる文字、sampleは完成イメージと入力例に使う見本。 */
export const COMMON_VARIABLES = [
  { name: "名前", insert: "{名前}", sample: "山田" },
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

/** 敬称の選択肢。空文字は「なし」。 */
export const HONORIFICS = [
  "様",
  "さん",
  "さま",
  "くん",
  "ちゃん",
  "殿",
  "先生",
  "御中",
  "",
] as const;
export const DEFAULT_HONORIFIC = "様";

/** 敬称を付ける項目（人の名前）。 */
export const isPersonName = (name: string) => /名前|氏名|宛名/.test(name);

// 「様子」のような、敬称ではない言葉は除く。
const HONORIFIC_PATTERN = "様(?!子)|さま|さん|ちゃん|くん|君|殿|先生|御中";
const HONORIFIC_START = new RegExp(`^(${HONORIFIC_PATTERN})`);
const HONORIFIC_END = new RegExp(`(${HONORIFIC_PATTERN.replace("(?!子)", "")})$`);

/** 本文で、項目のすぐ後ろに書かれている敬称。なければnull。 */
const writtenAfter = (text: string, end: number) =>
  HONORIFIC_START.exec(text.slice(end))?.[1] ?? null;

/**
 * 差し替える文字を決める。人の名前には敬称を付ける。敬称が重ならないよう、
 * - 本文のすぐ後ろに敬称がある（以前の「{名前}様」）ときは付けず、入力の末尾の敬称は外す
 * - 入力の末尾に敬称がある（「山田さん」）ときは、入力を優先して付けない
 * - 未入力なら何も付けない
 */
function filledValue(
  name: string,
  value: string,
  honorific: string,
  text: string,
  end: number,
) {
  if (!value || !isPersonName(name)) return value;
  if (writtenAfter(text, end)) return value.trimEnd().replace(HONORIFIC_END, "");
  if (!honorific || HONORIFIC_END.test(value.trimEnd())) return value;
  return value + honorific;
}

/** 変数を入力内容に置き換え、差し替えた部分がわかる形で返す。未入力の変数は空にする。 */
export function fillVariables(
  text: string,
  values: ReadonlyMap<string, string>,
  honorific = "",
): TextPart[] {
  const parts: TextPart[] = [];
  let position = 0;
  for (const match of text.matchAll(PATTERN)) {
    const name = match[1].trim();
    if (!name) continue;
    const end = match.index + match[0].length;
    parts.push({ text: text.slice(position, match.index), variable: null });
    parts.push({
      text: filledValue(name, values.get(name) ?? "", honorific, text, end),
      variable: name,
    });
    position = end;
  }
  parts.push({ text: text.slice(position), variable: null });
  return parts.filter((part) => part.text !== "");
}

/** 変数を入力内容に置き換えた文章を返す。プレビューと同じ処理を使い、内容をそろえる。 */
export function applyVariables(
  text: string,
  values: ReadonlyMap<string, string>,
  honorific = "",
): string {
  return fillVariables(text, values, honorific)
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

/** 本文に人の名前の項目があるか。 */
export const hasPersonName = (text: string) =>
  extractVariables(text).some(isPersonName);

/** 本文で、人の名前のすぐ後ろに書かれた敬称（1つ目）。どこにもなければnull。 */
export function writtenHonorific(text: string): string | null {
  for (const match of text.matchAll(PATTERN)) {
    if (!isPersonName(match[1].trim())) continue;
    const found = writtenAfter(text, match.index + match[0].length);
    if (found) return found;
  }
  return null;
}

/**
 * 以前の定型文は「{名前}様」のように敬称が本文にある。編集画面では、どの箇所も同じ選択肢の敬称なら
 * 本文から外して敬称の設定に移す。できあがる文章は変わらない。そろっていなければ、そのままにする。
 */
export function moveHonorificToSetting(
  text: string,
  honorific: string,
): { body: string; honorific: string } {
  const found = new Set<string | null>();
  for (const match of text.matchAll(PATTERN)) {
    if (!isPersonName(match[1].trim())) continue;
    found.add(writtenAfter(text, match.index + match[0].length));
  }
  const [only] = found;
  if (found.size !== 1 || !only || !(HONORIFICS as readonly string[]).includes(only)) {
    return { body: text, honorific };
  }
  let body = "";
  let position = 0;
  for (const match of text.matchAll(PATTERN)) {
    const end = match.index + match[0].length;
    if (!isPersonName(match[1].trim())) continue;
    body += text.slice(position, end);
    position = end + only.length;
  }
  return { body: body + text.slice(position), honorific: only };
}
