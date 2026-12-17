"use client";

import { buttonStyles, cardStyles } from "@/components/ui/styles";

export default function AppError({ retry }: { retry: () => void }) {
  return (
    <div className={`${cardStyles} mx-auto max-w-2xl py-10 text-center`}>
      <h1 className="font-bold">読み込めませんでした</h1>
      <p className="text-ink-sub mt-2 mb-6 text-sm">
        通信状況を確認して、もう一度お試しください。
      </p>
      <button type="button" onClick={retry} className={buttonStyles.primary}>
        もう一度読み込む
      </button>
    </div>
  );
}
