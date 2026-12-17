import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { buttonStyles, cardStyles } from "@/components/ui/styles";
import { LogoutButton } from "@/features/auth/logout-button";
import { requireUser } from "@/features/auth/queries";

export const metadata: Metadata = { title: "設定" };

export default function SettingsPage() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <h1 className="text-xl font-bold">設定</h1>
      <section className={cardStyles}>
        <h2 className="mb-3 font-bold">カテゴリー</h2>
        <Link href="/categories" className={buttonStyles.secondary}>
          カテゴリーを管理する
        </Link>
      </section>
      <section className={cardStyles}>
        <h2 className="mb-3 font-bold">アカウント</h2>
        <Suspense fallback={<Loading />}>
          <Account />
        </Suspense>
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
