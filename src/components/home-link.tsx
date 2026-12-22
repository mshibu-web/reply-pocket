"use client";

import { AppLink } from "./app-navigation";

/** ヘッダーのアプリ名。保存していない変更があれば、移る前に確かめる。 */
export function HomeLink() {
  return (
    <AppLink href="/" className="truncate text-base font-bold md:text-xl">
      Reply Pocket
    </AppLink>
  );
}
