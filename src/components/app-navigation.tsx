"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, type ComponentProps } from "react";
import { navigate, trackPathname } from "@/lib/app-history";
import { releaseGuard, useLeave } from "./leave-guard";

/** アプリ内の画面移動（履歴の形をそろえる。詳しくは lib/app-history.ts）。 */
export function useAppNavigate() {
  const router = useRouter();
  return useCallback((href: string) => navigate(router, href), [router]);
}

type Props = Omit<ComponentProps<typeof Link>, "href"> & {
  href: string;
  /** falseなら、保存していない変更があっても確かめずに移る（「キャンセル」など、破棄が明らかな操作）。 */
  confirmLeave?: boolean;
};

/**
 * アプリ内のリンク。保存していない変更があれば確かめ、履歴の形をそろえて移動する。
 * 新しいタブで開く操作（Ctrlキーなど）は、ふつうのリンクとして扱う。
 */
export function AppLink({
  href,
  onClick,
  confirmLeave = true,
  ...props
}: Props) {
  const go = useAppNavigate();
  const leave = useLeave();
  return (
    <Link
      href={href}
      {...props}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        if (
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        ) {
          return;
        }
        event.preventDefault();
        if (confirmLeave) leave(() => go(href));
        else void releaseGuard().then(() => go(href));
      }}
    />
  );
}

/** 表示中の画面を記録する。ホームに戻ったときは、追加や削除を反映するため最新の内容を取得する。 */
export function NavigationTracker() {
  const pathname = usePathname();
  const router = useRouter();
  useEffect(() => {
    const from = trackPathname(pathname);
    if (pathname === "/" && from !== null && from !== "/") router.refresh();
  }, [pathname, router]);
  return null;
}
