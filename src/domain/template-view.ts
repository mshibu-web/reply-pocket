/** ホームの表示。すべて・お気に入り・最近使った */
export type TemplateView = "all" | "favorite" | "recent";

type Usable = { isFavorite: boolean; lastUsedAt: string | null };

const RECENT_LIMIT = 20;

/** 表示に合わせて選び、並べる。すべて・お気に入りは、元の並び（利用者が並べた順番）のまま。 */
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
  // お気に入りも先に寄せず、並べた順番どおりに出す。
  return [...templates];
}
