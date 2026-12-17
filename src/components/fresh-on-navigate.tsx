"use client";

import { useRouter } from "next/navigation";
import { Fragment, type ReactNode } from "react";

/**
 * リンクなどで新しく開いたときに、入力や選択を初期状態に戻す。
 * Cache Componentsでは前の画面の状態が残り、編集をやめた内容が再び表示されるため。
 * ブラウザの「戻る」で戻ったときは、状態を維持する。
 */
export function FreshOnNavigate({ children }: { children: ReactNode }) {
  const { bfcacheId } = useRouter();
  return <Fragment key={bfcacheId}>{children}</Fragment>;
}
