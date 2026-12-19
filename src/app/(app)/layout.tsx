import Link from "next/link";
import { Suspense } from "react";
import { AppNav, NavLinks } from "@/components/app-nav";
import { RefreshOnReturn } from "@/components/refresh-on-return";
import { CopyProvider } from "@/components/ui/copy-provider";
import { ToastProvider } from "@/components/ui/toast";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <ToastProvider>
      <CopyProvider>
        <RefreshOnReturn />
        <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-3 pt-2 pb-1.5 sm:px-6 md:pt-5 md:pb-3">
          <Link href="/" className="text-base font-bold md:text-xl">
            Reply Pocket
          </Link>
          <Suspense fallback={<NavLinks />}>
            <AppNav />
          </Suspense>
        </header>
        {/* スマホでは、下のナビゲーションに隠れない余白を取る。 */}
        <main className="mx-auto w-full max-w-5xl flex-1 px-3 pb-[calc(var(--nav-height)+env(safe-area-inset-bottom)+1.5rem)] sm:px-6 md:pb-12">
          {children}
        </main>
      </CopyProvider>
    </ToastProvider>
  );
}
