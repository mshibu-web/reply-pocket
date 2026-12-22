import { Suspense } from "react";
import { AppNav, NavLinks } from "@/components/app-nav";
import { NavigationTracker } from "@/components/app-navigation";
import { BackButton } from "@/components/back-button";
import { HomeLink } from "@/components/home-link";
import { LeaveGuardProvider } from "@/components/leave-guard";
import { RefreshOnReturn } from "@/components/refresh-on-return";
import { CopyProvider } from "@/components/ui/copy-provider";
import { ToastProvider } from "@/components/ui/toast";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <ToastProvider>
      <CopyProvider>
        <LeaveGuardProvider>
        <RefreshOnReturn />
        <Suspense fallback={null}>
          <NavigationTracker />
        </Suspense>
        <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-3 pt-2 pb-1.5 sm:px-6 md:pt-5 md:pb-3">
          {/* 戻るボタンは行を増やさず、アプリ名の左に置く。 */}
          <div className="flex min-w-0 items-center">
            <Suspense fallback={null}>
              <BackButton />
            </Suspense>
            <HomeLink />
          </div>
          <Suspense fallback={<NavLinks />}>
            <AppNav />
          </Suspense>
        </header>
        {/* スマホでは、下のナビゲーションに隠れない余白を取る。 */}
        <main className="mx-auto w-full max-w-5xl flex-1 px-3 pb-[calc(var(--nav-height)+env(safe-area-inset-bottom)+1.5rem)] sm:px-6 md:pb-12">
          {children}
        </main>
        </LeaveGuardProvider>
      </CopyProvider>
    </ToastProvider>
  );
}
