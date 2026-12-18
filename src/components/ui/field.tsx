import type { ReactNode } from "react";

type Props = {
  /** 入力欄のid。エラーの表示には `${id}-error` を使う。 */
  id: string;
  label: string;
  error?: string;
  hint?: ReactNode;
  children: ReactNode;
};

export function Field({ id, label, error, hint, children }: Props) {
  return (
    <div className="flex flex-col gap-1 md:gap-1.5">
      <label htmlFor={id} className="text-sm font-medium md:text-base">
        {label}
      </label>
      {children}
      {hint && <div className="text-ink-sub text-sm">{hint}</div>}
      <p id={`${id}-error`} role="alert" className="text-danger text-sm">
        {error}
      </p>
    </div>
  );
}
