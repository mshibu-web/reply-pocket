// {名前} の形の変数。日本語入力で打ちやすいよう、全角の｛｝も使える。
const PATTERN = /[{｛]([^{}｛｝\n]{1,30})[}｝]/g;

/** 本文の中の変数の名前を、出てきた順に重複なしで返す。 */
export function extractVariables(text: string): string[] {
  const names = Array.from(text.matchAll(PATTERN), (match) => match[1].trim());
  return [...new Set(names.filter(Boolean))];
}

/** 変数を入力内容に置き換える。未入力の変数は空にする。 */
export function applyVariables(
  text: string,
  values: ReadonlyMap<string, string>,
): string {
  return text.replace(PATTERN, (original, rawName: string) => {
    const name = rawName.trim();
    return name ? (values.get(name) ?? "") : original;
  });
}
