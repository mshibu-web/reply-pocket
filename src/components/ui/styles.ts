const base =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-4 text-center font-bold disabled:opacity-60";

export const buttonStyles = {
  primary: `${base} bg-main hover:brightness-95`,
  secondary: `${base} border border-line bg-card hover:bg-page`,
  danger: `${base} bg-danger text-white hover:brightness-95`,
  dangerOutline: `${base} border border-danger bg-card text-danger hover:bg-page`,
};

// 文字は16px以上にする（iPhoneで入力時に画面が拡大されないため）。
export const inputStyles =
  "border-line bg-card min-h-10 w-full rounded-xl border px-3 py-1.5 text-base md:min-h-11 md:py-2";

export const cardStyles = "bg-card rounded-2xl p-3 shadow-sm sm:p-4 md:p-5";

export const tagStyles =
  "bg-sub text-ink-sub inline-block max-w-full rounded-full px-2.5 py-0.5 text-xs break-words";
