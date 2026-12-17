import { buildCategoryTree, type Category } from "@/domain/categories";

/** selectの選択肢。子カテゴリーは字下げして示す。 */
export function CategoryOptions({ categories }: { categories: Category[] }) {
  return buildCategoryTree(categories).flatMap((parent) => [
    <option key={parent.id} value={parent.id}>
      {parent.name}
    </option>,
    ...parent.children.map((child) => (
      <option key={child.id} value={child.id}>
        {`　└ ${child.name}`}
      </option>
    )),
  ]);
}
