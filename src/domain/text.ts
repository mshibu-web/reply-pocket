/** 改行をLFに統一する。ほかの文字（空白・空行・絵文字）は変えない。 */
export function normalizeNewlines(text: string): string {
  return text.replace(/\r\n?/g, "\n");
}

/** DBの文字数制限（char_length）と同じ数え方。絵文字を2文字と数えない。 */
export function countCharacters(text: string): number {
  return Array.from(text).length;
}
