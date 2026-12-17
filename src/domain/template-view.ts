/** ホームの表示。すべて・お気に入り・最近使った */
export type TemplateView = "all" | "favorite" | "recent";

type Usable = { isFavorite: boolean; lastUsedAt: string | null };

const RECENT_LIMIT = 20;

/** 表示に合わせて選び、並べる。元の並び（更新の新しい順）は、同じ条件の中で維持する。 */
export function arrangeTemplates<T extends Usable>(
  templates: T[],
  view: TemplateView,
): T[] {
  if (view === "favorite") return templates.filter((item) => item.isFavorite);
  if (view === "recent") {
    return templates
      .filter((item) => item.lastUsedAt !== null)
      .sort((a, b) => Date.parse(b.lastUsedAt!) - Date.parse(a.lastUsedAt!))
      .slice(0, RECENT_LIMIT);
  }
  // すべての表示では、お気に入りを先に出す。
  return [...templates].sort(
    (a, b) => Number(b.isFavorite) - Number(a.isFavorite),
  );
}
