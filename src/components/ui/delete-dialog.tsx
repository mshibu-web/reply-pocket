"use client";

import { useState, useTransition, type ReactNode } from "react";
import { DELETE_FAILED, type ActionResult } from "@/lib/action-result";
import { Modal } from "./modal";
import { buttonStyles } from "./styles";

type Props = {
  title: string;
  children: ReactNode;
  action: () => Promise<ActionResult>;
  onDeleted: () => void;
  onClose: () => void;
};

/** 削除の前の確認。失敗したときは閉じずに理由を示す。 */
export function DeleteDialog({
  title,
  children,
  action,
  onDeleted,
  onClose,
}: Props) {
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function handleDelete() {
    setError(undefined);
    startTransition(async () => {
      try {
        const result = await action();
        if (result.ok) onDeleted();
        else setError(result.formError ?? DELETE_FAILED);
      } catch {
        setError(DELETE_FAILED);
      }
    });
  }

  return (
    <Modal title={title} onClose={() => !pending && onClose()}>
      <div className="text-sm leading-relaxed">{children}</div>
      <p role="alert" className="text-danger mt-3 text-sm">
        {error}
      </p>
      <div className="mt-4 flex justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          disabled={pending}
          className={buttonStyles.secondary}
        >
          キャンセル
        </button>
        <button
          type="button"
          onClick={handleDelete}
          disabled={pending}
          className={buttonStyles.danger}
        >
          {pending ? "削除中…" : "削除する"}
        </button>
      </div>
    </Modal>
  );
}
