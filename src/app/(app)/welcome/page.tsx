import type { Metadata } from "next";
import { Suspense } from "react";
import { FreshOnNavigate } from "@/components/fresh-on-navigate";
import { Loading } from "@/components/loading";
import { STARTERS } from "@/domain/starter-templates";
import { requireUser } from "@/features/auth/queries";
import { StarterForm } from "@/features/starters/starter-form";

export const metadata: Metadata = { title: "例文を選ぶ" };

export default function WelcomePage() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-base font-bold md:text-xl">どんな場面で使いますか？</h1>
      <p className="text-ink-sub mt-1 mb-4 text-sm">
        選んだ用途の例文を追加します。あとから自由に編集・削除できます。
      </p>
      <Suspense fallback={<Loading />}>
        <Starters />
      </Suspense>
    </div>
  );
}

async function Starters() {
  await requireUser();
  const starters = STARTERS.map(({ key, name, description }) => ({
    key,
    name,
    description,
  }));
  return (
    <FreshOnNavigate>
      <StarterForm starters={starters} />
    </FreshOnNavigate>
  );
}
