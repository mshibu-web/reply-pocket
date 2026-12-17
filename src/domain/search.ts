import type { Category } from "./categories";

/** "all"：すべて、"none"：未分類、それ以外：カテゴリーのID */
export type CategoryFilter = "all" | "none" | (string & {});

type Searchable = { title: string; body: string; categoryId: string | null };

/** 全角・半角と、大文字・小文字の違いをなくす。 */
function normalize(text: string): string {
  return text.normalize("NFKC").toLowerCase();
}

/** キーワード（空白区切りはすべて含むもの）とカテゴリーで絞り込む。 */
export function filterTemplates<T extends Searchable>(
  templates: T[],
  categories: Category[],
  query: string,
  filter: CategoryFilter,
): T[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  // 親を選んだときは、子カテゴリーの定型文も含める。
  const ids = new Set(
    categories
      .filter((item) => item.id === filter || item.parentId === filter)
      .map((item) => item.id),
  );

  return templates.filter((template) => {
    if (filter === "none" && template.categoryId !== null) return false;
    if (filter !== "all" && filter !== "none") {
      if (template.categoryId === null || !ids.has(template.categoryId)) {
        return false;
      }
    }
    const text = normalize(`${template.title}\n${template.body}`);
    return words.every((word) => text.includes(word));
  });
}
