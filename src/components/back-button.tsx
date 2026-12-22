"use client";

import { usePathname } from "next/navigation";
import { parentPath } from "@/domain/navigation";
import { useAppNavigate } from "./app-navigation";
import { useLeave } from "./leave-guard";

/**
 * ヘッダーの「戻る」。ホーム画面に追加して使うとブラウザの戻るボタンがないため置く。
 * 1つ上の画面へ移る。ホームへは、すぐ下がホームなら履歴で戻る（検索などの状態が残る）。
 */
export function BackButton() {
  const pathname = usePathname();
  const go = useAppNavigate();
  const leave = useLeave();

  const parent = parentPath(pathname);
  if (!parent) return null;

  return (
    <button
      type="button"
      aria-label="戻る"
      onClick={() => leave(() => go(parent))}
      className="text-ink-sub -my-2 -ml-2 flex h-10 w-9 shrink-0 items-center justify-center rounded-full"
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-5 fill-none stroke-current stroke-[2.5]"
      >
        <path d="M15 5l-7 7 7 7" />
      </svg>
    </button>
  );
}
