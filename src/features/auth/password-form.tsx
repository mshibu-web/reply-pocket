"use client";

import { useId, useState, useTransition, type FormEvent } from "react";
import { Field } from "@/components/ui/field";
import { buttonStyles, inputStyles } from "@/components/ui/styles";
import { useToast } from "@/components/ui/toast";
import { SAVE_FAILED } from "@/lib/action-result";
import { changePassword } from "./actions";

type Errors = Partial<Record<"current" | "next" | "form", string>>;

export function PasswordForm() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [pending, startTransition] = useTransition();
  const toast = useToast();
  const id = useId();

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setErrors({});
    startTransition(async () => {
      try {
        const result = await changePassword({ current, next });
        if (result.ok) {
          setCurrent("");
          setNext("");
          toast("パスワードを変更しました");
          return;
        }
        setErrors({
          current: result.fieldErrors?.current?.[0],
          next: result.fieldErrors?.next?.[0],
          form: result.formError,
        });
      } catch {
        setErrors({ form: SAVE_FAILED });
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
      <Field
        id={`${id}-current`}
        label="現在のパスワード"
        error={errors.current}
      >
        <input
          id={`${id}-current`}
          type="password"
          autoComplete="current-password"
          value={current}
          onChange={(event) => setCurrent(event.target.value)}
          aria-invalid={Boolean(errors.current)}
          aria-describedby={`${id}-current-error`}
          className={inputStyles}
        />
      </Field>
      <Field
        id={`${id}-next`}
        label="新しいパスワード（8文字以上）"
        error={errors.next}
      >
        <input
          id={`${id}-next`}
          type="password"
          autoComplete="new-password"
          value={next}
          onChange={(event) => setNext(event.target.value)}
          aria-invalid={Boolean(errors.next)}
          aria-describedby={`${id}-next-error`}
          className={inputStyles}
        />
      </Field>
      <p role="alert" className="text-danger text-sm">
        {errors.form}
      </p>
      <button
        type="submit"
        disabled={pending}
        className={`${buttonStyles.secondary} self-start`}
      >
        {pending ? "変更中…" : "パスワードを変更する"}
      </button>
    </form>
  );
}
