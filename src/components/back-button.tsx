"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { parentPath } from "@/domain/navigation";
import { useLeave } from "./leave-guard";

// 開いた画面の順番。前の画面はヘッダーごと裏に残る（Cache Components）ため、
// ボタンごとではなく、アプリ全体で1つの記録にする。
const visited: string[] = [];

/**
 * ヘッダーの「戻る」。ホーム画面に追加して使うとブラウザの戻るボタンがないため置く。
 * 直前の画面が1つ上の画面なら履歴で戻り（検索や選択の状態が残る）、
 * それ以外（URLを直接開いた、保存した直後など）は1つ上の画面へ移る。
 */
export function BackButton() {
  const pathname = usePathname();
  const router = useRouter();
  const leave = useLeave();
  // 表示されたときだけ動く（裏に残った画面では動かない）。
  useEffect(() => {
    if (visited.at(-1) !== pathname) visited.push(pathname);
    if (visited.length > 50) visited.splice(0, visited.length - 50);
  }, [pathname]);

  const parent = parentPath(pathname);
  if (!parent) return null;

  function handleClick() {
    leave(() => {
      if (visited.at(-2) === parent) {
        visited.pop();
        router.back();
      } else {
        router.push(parent!);
      }
    });
  }

  return (
    <button
      type="button"
      aria-label="戻る"
      onClick={handleClick}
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
