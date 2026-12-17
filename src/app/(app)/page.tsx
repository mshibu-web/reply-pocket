import { Suspense } from "react";
import { LogoutButton } from "@/features/auth/logout-button";
import { requireUser } from "@/features/auth/queries";

// 認証の確認用の仮のホーム画面。定型文の一覧は次の工程で実装する。
export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-5 py-10">
      <h1 className="text-2xl font-bold">Reply Pocket</h1>
      <Suspense fallback={<p>読み込み中…</p>}>
        <Account />
      </Suspense>
    </main>
  );
}

async function Account() {
  const { email } = await requireUser();
  return (
    <section className="bg-card flex flex-col gap-4 rounded-2xl p-6 shadow-sm">
      <p className="break-all">
        ログイン中：<span data-testid="user-email">{email}</span>
      </p>
      <LogoutButton />
    </section>
  );
}
