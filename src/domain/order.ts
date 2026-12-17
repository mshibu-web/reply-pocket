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
