/** 1つ上（-1）または下（+1）に動かした並びを返す。動かせないときはnull。 */
export function moveItem<T>(
  items: readonly T[],
  index: number,
  offset: -1 | 1,
): T[] | null {
  const target = index + offset;
  if (index < 0 || index >= items.length) return null;
  if (target < 0 || target >= items.length) return null;
  const moved = [...items];
  [moved[index], moved[target]] = [moved[target], moved[index]];
  return moved;
}

/**
 * 表示中の一覧（visible）の中で id を toIndex へ動かし、全体の並び（all）に戻して返す。
 * 動かした先の次に見えているものの直前（末尾なら、直前に見えているものの直後）に入れる。
 * 絞り込みで隠れているものどうしの順番は変えない。動かせないときはnull。
 */
export function moveWithin<T>(
  all: readonly T[],
  visible: readonly T[],
  id: T,
  toIndex: number,
): T[] | null {
  const from = visible.indexOf(id);
  if (from < 0 || !all.includes(id)) return null;
  if (toIndex < 0 || toIndex >= visible.length || toIndex === from) return null;
  const shown = visible.filter((item) => item !== id);
  shown.splice(toIndex, 0, id);
  const rest = all.filter((item) => item !== id);
  const next = shown[toIndex + 1];
  const position =
    next !== undefined
      ? rest.indexOf(next)
      : rest.indexOf(shown[toIndex - 1]) + 1;
  rest.splice(position, 0, id);
  return rest;
}
