"use client";

import { useState } from "react";
import { DeleteDialog } from "@/components/ui/delete-dialog";
import { Modal } from "@/components/ui/modal";
import { buttonStyles, cardStyles } from "@/components/ui/styles";
import { useToast } from "@/components/ui/toast";
import { buildCategoryTree, type Category } from "@/domain/categories";
import { deleteCategory } from "./actions";
import { CategoryDialog } from "./category-dialog";

type Props = {
  categories: Category[];
  /** カテゴリーのIDごとの、定型文の件数 */
  counts: Record<string, number>;
};

type DialogState =
  | { type: "add"; parentId: string | null }
  | { type: "edit"; category: Category }
  | { type: "delete"; category: Category };

export function CategoryManager({ categories, counts }: Props) {
  const [dialog, setDialog] = useState<DialogState>();
  const toast = useToast();
  const tree = buildCategoryTree(categories);
  const hasChildren = ({ id }: Category) =>
    categories.some((item) => item.parentId === id);

  const close = () => setDialog(undefined);
  const finish = (message: string) => {
    close();
    toast(message);
  };

  const row = (category: Category) => (
    <div className="flex items-center gap-2">
      <p className="min-w-0 flex-1 break-words">
        {category.name}
        <span className="text-ink-sub ml-2 text-sm">
          {counts[category.id] ?? 0}件
        </span>
      </p>
      <button
        type="button"
        aria-label={`「${category.name}」を編集`}
        onClick={() => setDialog({ type: "edit", category })}
        className="text-ink-sub min-h-11 min-w-11 shrink-0 text-sm font-bold"
      >
        編集
      </button>
      <button
        type="button"
        aria-label={`「${category.name}」を削除`}
        onClick={() => setDialog({ type: "delete", category })}
        className="text-danger min-h-11 min-w-11 shrink-0 text-sm font-bold"
      >
        削除
      </button>
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      <button
        type="button"
        onClick={() => setDialog({ type: "add", parentId: null })}
        className={`${buttonStyles.primary} self-start`}
      >
        カテゴリーを追加
      </button>
      {tree.length === 0 && (
        <p className={`${cardStyles} text-center`}>
          まだカテゴリーがありません。
        </p>
      )}
      <ul className="flex flex-col gap-3">
        {tree.map((parent) => (
          <li key={parent.id} className={cardStyles}>
            <div className="font-bold">{row(parent)}</div>
            {parent.children.length > 0 && (
              <ul className="border-sub ml-2 border-l-2 pl-4">
                {parent.children.map((child) => (
                  <li key={child.id}>{row(child)}</li>
                ))}
              </ul>
            )}
            <button
              type="button"
              aria-label={`「${parent.name}」に子カテゴリーを追加`}
              onClick={() => setDialog({ type: "add", parentId: parent.id })}
              className="text-ink-sub mt-1 min-h-11 text-sm font-bold"
            >
              ＋ 子カテゴリーを追加
            </button>
          </li>
        ))}
      </ul>

      {dialog?.type === "add" && (
        <CategoryDialog
          initialParentId={dialog.parentId}
          parents={tree}
          onSaved={() => finish("追加しました")}
          onClose={close}
        />
      )}
      {dialog?.type === "edit" && (
        <CategoryDialog
          category={dialog.category}
          initialParentId={dialog.category.parentId}
          parents={tree}
          parentLocked={hasChildren(dialog.category)}
          onSaved={() => finish("保存しました")}
          onClose={close}
        />
      )}
      {dialog?.type === "delete" && hasChildren(dialog.category) && (
        <Modal title="削除できません" onClose={close}>
          <p className="text-sm leading-relaxed break-words">
            「{dialog.category.name}
            」には子カテゴリーがあります。先に子カテゴリーを削除するか、別の親に移してください。
          </p>
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onClick={close}
              className={buttonStyles.secondary}
            >
              閉じる
            </button>
          </div>
        </Modal>
      )}
      {dialog?.type === "delete" && !hasChildren(dialog.category) && (
        <DeleteDialog
          title="カテゴリーを削除しますか？"
          action={() => deleteCategory(dialog.category.id)}
          onDeleted={() => finish("削除しました")}
          onClose={close}
        >
          <p className="break-words">
            「{dialog.category.name}」を削除します。中の定型文（
            {counts[dialog.category.id] ?? 0}
            件）は削除されず、「未分類」に移ります。
          </p>
        </DeleteDialog>
      )}
    </div>
  );
}
