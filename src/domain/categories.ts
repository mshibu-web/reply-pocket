export type Category = {
  id: string;
  parentId: string | null;
  name: string;
  sortOrder: number;
};
export type CategoryNode = Category & { children: Category[] };

/** 2階層の一覧にする。並び順は受け取った順のまま。 */
export function buildCategoryTree(categories: Category[]): CategoryNode[] {
  return categories
    .filter((category) => category.parentId === null)
    .map((parent) => ({
      ...parent,
      children: categories.filter((child) => child.parentId === parent.id),
    }));
}

/** 「メルカリ / 購入時」の形の名前。 */
/** 一覧の狭い欄に出す名前。子カテゴリーは子の名前だけにする。 */
export function categoryShortName(
  categories: Category[],
  id: string | null,
): string | null {
  return categories.find((item) => item.id === id)?.name ?? null;
}

export function categoryLabel(
  categories: Category[],
  id: string | null,
): string | null {
  const category = categories.find((item) => item.id === id);
  if (!category) return null;
  const parent = categories.find((item) => item.id === category.parentId);
  return parent ? `${parent.name} / ${category.name}` : category.name;
}
