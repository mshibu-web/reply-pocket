const base =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-4 text-center font-bold disabled:opacity-60";

export const buttonStyles = {
  primary: `${base} bg-main hover:brightness-95`,
  secondary: `${base} border border-line bg-card hover:bg-page`,
  danger: `${base} bg-danger text-white hover:brightness-95`,
  dangerOutline: `${base} border border-danger bg-card text-danger hover:bg-page`,
};

export const inputStyles =
  "border-line bg-card min-h-11 w-full rounded-xl border px-3 py-2 text-base";

export const cardStyles = "bg-card rounded-2xl p-4 shadow-sm sm:p-5";

export const tagStyles =
  "bg-sub text-ink-sub inline-block max-w-full rounded-full px-2.5 py-0.5 text-xs break-words";
