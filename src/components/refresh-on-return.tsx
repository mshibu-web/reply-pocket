"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

const MIN_INTERVAL_MS = 5_000;

/** ほかの端末での変更を反映するため、画面に戻ったときに最新の内容を取得する。 */
export function RefreshOnReturn() {
  const router = useRouter();

  useEffect(() => {
    let last = Date.now();
    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - last < MIN_INTERVAL_MS) return;
      last = Date.now();
      router.refresh();
    };
    // ブラウザが保存していたページを、戻る操作で表示したとき（bfcache）。内容が古い可能性がある。
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) router.refresh();
    };
    window.addEventListener("pageshow", onPageShow);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    return () => {
      window.removeEventListener("pageshow", onPageShow);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
    };
  }, [router]);

  return null;
}
