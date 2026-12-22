import type { Metadata } from "next";
import { AppLink } from "@/components/app-navigation";
import { Suspense } from "react";
import { FreshOnNavigate } from "@/components/fresh-on-navigate";
import { Loading } from "@/components/loading";
import { buttonStyles, cardStyles } from "@/components/ui/styles";
import { LogoutButton } from "@/features/auth/logout-button";
import { PasswordForm } from "@/features/auth/password-form";
import { requireUser } from "@/features/auth/queries";

export const metadata: Metadata = { title: "設定" };

export default function SettingsPage() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <h1 className="text-base font-bold md:text-xl">設定</h1>
      <section className={cardStyles}>
        <h2 className="mb-3 font-bold">カテゴリー</h2>
        <AppLink href="/categories" className={buttonStyles.secondary}>
          カテゴリーを管理する
        </AppLink>
      </section>
      <section className={cardStyles}>
        <h2 className="mb-3 font-bold">例文</h2>
        <AppLink href="/welcome" className={buttonStyles.secondary}>
          用途別の例文を追加する
        </AppLink>
      </section>
      <section className={cardStyles}>
        <h2 className="mb-3 font-bold">アカウント</h2>
        <Suspense fallback={<Loading />}>
          <Account />
        </Suspense>
      </section>
      <section className={cardStyles}>
        <h2 className="mb-3 font-bold">パスワードの変更</h2>
        <FreshOnNavigate>
          <PasswordForm />
        </FreshOnNavigate>
      </section>
    </div>
  );
}

async function Account() {
  const { email } = await requireUser();
  return (
    <div className="flex flex-col items-start gap-4">
      <p className="text-sm break-all">
        ログイン中：<span data-testid="user-email">{email}</span>
      </p>
      <LogoutButton />
    </div>
  );
}
