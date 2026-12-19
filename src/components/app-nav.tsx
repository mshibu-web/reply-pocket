"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useGuardedLinkClick } from "./leave-guard";

const ITEMS = [
  { href: "/", label: "ホーム", icon: "M4 11l8-7 8 7v9h-5v-6H9v6H4z" },
  { href: "/templates/new", label: "新規登録", icon: "M12 5v14M5 12h14" },
  {
    href: "/settings",
    label: "設定",
    icon: "M4 7h9M17 7h3M4 17h3M11 17h9M13 7a2 2 0 1 0 4 0a2 2 0 1 0-4 0M7 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0",
  },
] as const;

export function AppNav() {
  return <NavLinks pathname={usePathname()} />;
}

/** スマホは画面の下、PCは上に表示する。 */
export function NavLinks({ pathname }: { pathname?: string }) {
  const guard = useGuardedLinkClick();
  return (
    <nav
      aria-label="メイン"
      className="bg-card border-sub fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)] md:static md:border-0 md:bg-transparent md:pb-0"
    >
      <ul className="flex justify-around md:gap-2">
        {ITEMS.map(({ href, label, icon }) => {
          const active = pathname === href;
          return (
            <li key={href} className="flex-1 md:flex-none">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                onClick={(event) => guard(event, href)}
                className={`flex min-h-(--nav-height) flex-col items-center justify-center gap-0 text-[10px] leading-tight md:min-h-11 md:flex-row md:gap-2 md:rounded-xl md:px-4 md:text-sm ${
                  active ? "bg-sub text-ink-sub font-bold" : ""
                }`}
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="size-[18px] fill-none stroke-current stroke-2 md:size-5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d={icon} />
                </svg>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
