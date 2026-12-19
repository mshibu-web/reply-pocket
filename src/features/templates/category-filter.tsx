import { inputStyles } from "@/components/ui/styles";
import { buildCategoryTree, type Category } from "@/domain/categories";
import type { CategoryFilter } from "@/domain/search";
import { CategoryOptions } from "@/features/categories/category-options";

type Props = {
  categories: Category[];
  value: CategoryFilter;
  onChange: (value: CategoryFilter) => void;
};

/** スマホ用：選択欄 */
export function CategorySelect({ categories, value, onChange }: Props) {
  return (
    <select
      aria-label="カテゴリーで絞り込む"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className={`${inputStyles} grow basis-36 md:hidden`}
    >
      <option value="all">全カテゴリー</option>
      <CategoryOptions categories={categories} />
      <option value="none">未分類</option>
    </select>
  );
}

/** PC用：左側の一覧 */
export function CategorySidebar({ categories, value, onChange }: Props) {
  const item = (id: CategoryFilter, name: string, indent = false) => (
    <li key={id}>
      <button
        type="button"
        aria-pressed={value === id}
        onClick={() => onChange(id)}
        className={`min-h-11 w-full rounded-xl py-2 pr-3 text-left text-sm break-words ${
          indent ? "pl-7" : "pl-3"
        } ${value === id ? "bg-sub text-ink-sub font-bold" : "hover:bg-card"}`}
      >
        {value === id && <span aria-hidden="true">✓ </span>}
        {name}
      </button>
    </li>
  );

  return (
    <nav aria-label="カテゴリー" className="hidden w-52 shrink-0 md:block">
      <ul className="flex flex-col gap-1">
        {item("all", "すべて")}
        {buildCategoryTree(categories).flatMap((parent) => [
          item(parent.id, parent.name),
          ...parent.children.map((child) => item(child.id, child.name, true)),
        ])}
        {item("none", "未分類")}
      </ul>
    </nav>
  );
}
