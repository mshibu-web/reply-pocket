const base =
  "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-4 text-center text-sm font-bold disabled:opacity-60 md:min-h-11 md:text-base";

export const buttonStyles = {
  primary: `${base} bg-main hover:brightness-95`,
  secondary: `${base} border border-line bg-card hover:bg-page`,
  danger: `${base} bg-danger text-white hover:brightness-95`,
  dangerOutline: `${base} border border-danger bg-card text-danger hover:bg-page`,
};

// 文字は16px以上にする（iPhoneで入力時に画面が拡大されないため）。
export const inputStyles =
  "border-line bg-card min-h-9 w-full rounded-xl border px-3 py-1 text-base md:min-h-11 md:py-2";

export const cardStyles = "bg-card rounded-2xl p-3 shadow-sm md:p-5";

export const tagStyles =
  "bg-sub text-ink-sub inline-block max-w-full rounded-full px-2 py-px text-[10px] leading-4 break-words md:px-2.5 md:py-0.5 md:text-xs";
