"use client";

import Link from "next/link";
import { useGuardedLinkClick } from "./leave-guard";

/** ヘッダーのアプリ名。保存していない変更があれば、移る前に確かめる。 */
export function HomeLink() {
  const guard = useGuardedLinkClick();
  return (
    <Link
      href="/"
      onClick={(event) => guard(event, "/")}
      className="truncate text-base font-bold md:text-xl"
    >
      Reply Pocket
    </Link>
  );
}
