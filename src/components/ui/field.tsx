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
    <div className="flex flex-col gap-0.5 md:gap-1.5">
      <label htmlFor={id} className="text-xs font-bold md:text-base md:font-medium">
        {label}
      </label>
      {children}
      {hint && <div className="text-ink-sub text-xs md:text-sm">{hint}</div>}
      <p id={`${id}-error`} role="alert" className="text-danger text-xs empty:hidden md:text-sm">
        {error}
      </p>
    </div>
  );
}
