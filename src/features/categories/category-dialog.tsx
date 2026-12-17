"use client";

import { useId, useState, useTransition, type FormEvent } from "react";
import { Field } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { buttonStyles, inputStyles } from "@/components/ui/styles";
import type { Category } from "@/domain/categories";
import { SAVE_FAILED } from "@/lib/action-result";
import { saveCategory } from "./actions";

type Props = {
  /** 編集するカテゴリー。なければ追加。 */
  category?: Category;
  initialParentId: string | null;
  /** 親に選べるカテゴリー */
  parents: Category[];
  /** 子カテゴリーがあるものは、2階層を超えるため親を変えられない。 */
  parentLocked?: boolean;
  onSaved: () => void;
  onClose: () => void;
};

type Errors = Partial<Record<"name" | "parentId" | "form", string>>;

export function CategoryDialog({
  category,
  initialParentId,
  parents,
  parentLocked = false,
  onSaved,
  onClose,
}: Props) {
  const [name, setName] = useState(category?.name ?? "");
  const [parentId, setParentId] = useState(initialParentId ?? "");
  const [errors, setErrors] = useState<Errors>({});
  const [pending, startTransition] = useTransition();
  const id = useId();

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setErrors({});
    startTransition(async () => {
      try {
        const result = await saveCategory(category?.id ?? null, {
          name,
          parentId: parentId || null,
        });
        if (result.ok) {
          onSaved();
          return;
        }
        setErrors({
          name: result.fieldErrors?.name?.[0],
          parentId: result.fieldErrors?.parentId?.[0],
          form: result.formError,
        });
      } catch {
        setErrors({ form: SAVE_FAILED });
      }
    });
  }

  return (
    <Modal
      title={category ? "カテゴリーを編集" : "カテゴリーを追加"}
      onClose={() => !pending && onClose()}
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
        <Field id={`${id}-name`} label="カテゴリー名" error={errors.name}>
          <input
            id={`${id}-name`}
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoFocus
            aria-invalid={Boolean(errors.name)}
            aria-describedby={`${id}-name-error`}
            className={inputStyles}
          />
        </Field>
        <Field
          id={`${id}-parent`}
          label="親カテゴリー"
          error={errors.parentId}
          hint={
            parentLocked &&
            "子カテゴリーがあるため、ほかのカテゴリーの中には移せません。"
          }
        >
          <select
            id={`${id}-parent`}
            value={parentId}
            onChange={(event) => setParentId(event.target.value)}
            disabled={parentLocked}
            aria-invalid={Boolean(errors.parentId)}
            aria-describedby={`${id}-parent-error`}
            className={inputStyles}
          >
            <option value="">なし（いちばん上の階層）</option>
            {parents
              .filter((parent) => parent.id !== category?.id)
              .map((parent) => (
                <option key={parent.id} value={parent.id}>
                  {parent.name}
                </option>
              ))}
          </select>
        </Field>
        <p role="alert" className="text-danger text-sm">
          {errors.form}
        </p>
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            className={buttonStyles.secondary}
          >
            キャンセル
          </button>
          <button
            type="submit"
            disabled={pending}
            className={buttonStyles.primary}
          >
            {pending ? "保存中…" : "保存する"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
