"use client";

import { useActionState, useEffect, useId } from "react";
import type { AuthState } from "./actions";

type Props = {
  action: (state: AuthState, formData: FormData) => Promise<AuthState>;
  submitLabel: string;
  /** 成功した後に開く画面 */
  destination: "/" | "/welcome";
  passwordHint?: string;
  passwordAutoComplete: "current-password" | "new-password";
};

export function AuthForm({
  action,
  submitLabel,
  destination,
  passwordHint,
  passwordAutoComplete,
}: Props) {
  const [state, formAction, pending] = useActionState(action, { email: "" });
  const id = useId();
  const emailError = state.fieldErrors?.email?.[0];
  const passwordError = state.fieldErrors?.password?.[0];
  const busy = pending || state.done;

  useEffect(() => {
    // 前の利用者の画面が裏に残らないよう、ページ全体を読み直して移動する。
    if (state.done) window.location.replace(destination);
  }, [state.done, destination]);

  return (
    <form action={formAction} noValidate className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-email`} className="font-medium">
          メールアドレス
        </label>
        <input
          id={`${id}-email`}
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={state.email}
          aria-invalid={Boolean(emailError)}
          aria-describedby={`${id}-email-error`}
          className="border-line bg-card min-h-11 rounded-xl border px-3 text-base"
        />
        <p id={`${id}-email-error`} className="text-danger text-sm">
          {emailError}
        </p>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-password`} className="font-medium">
          パスワード
        </label>
        <input
          id={`${id}-password`}
          name="password"
          type="password"
          autoComplete={passwordAutoComplete}
          aria-invalid={Boolean(passwordError)}
          aria-describedby={`${id}-password-hint ${id}-password-error`}
          className="border-line bg-card min-h-11 rounded-xl border px-3 text-base"
        />
        {passwordHint && (
          <p id={`${id}-password-hint`} className="text-ink-sub text-sm">
            {passwordHint}
          </p>
        )}
        <p id={`${id}-password-error`} className="text-danger text-sm">
          {passwordError}
        </p>
      </div>
      <p role="alert" className="text-danger text-sm">
        {state.formError}
      </p>
      <button
        type="submit"
        disabled={busy}
        className="bg-main min-h-12 rounded-xl font-bold disabled:opacity-60"
      >
        {busy ? "処理中…" : submitLabel}
      </button>
    </form>
  );
}
