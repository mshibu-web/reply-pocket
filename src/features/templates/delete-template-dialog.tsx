import { DeleteDialog } from "@/components/ui/delete-dialog";
import { deleteTemplate } from "./actions";
import type { Template } from "./queries";

type Props = {
  template: Pick<Template, "id" | "title">;
  onDeleted: () => void;
  onClose: () => void;
};

/** 定型文を削除する前の確認。ホームと詳細画面で使う。 */
export function DeleteTemplateDialog({
  template: { id, title },
  ...props
}: Props) {
  return (
    <DeleteDialog
      title="定型文を削除しますか？"
      action={() => deleteTemplate(id)}
      {...props}
    >
      <p className="break-words">
        「{title}」を削除します。削除すると元に戻せません。
      </p>
    </DeleteDialog>
  );
}
