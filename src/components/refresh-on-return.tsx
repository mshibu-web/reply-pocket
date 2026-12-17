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
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
    };
  }, [router]);

  return null;
}
