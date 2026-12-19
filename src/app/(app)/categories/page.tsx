import type { Metadata } from "next";
import { Suspense } from "react";
import { FreshOnNavigate } from "@/components/fresh-on-navigate";
import { Loading } from "@/components/loading";
import { CategoryManager } from "@/features/categories/category-manager";
import { getCategories } from "@/features/categories/queries";
import { getTemplates } from "@/features/templates/queries";

export const metadata: Metadata = { title: "カテゴリー管理" };

export default function CategoriesPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-base font-bold md:text-xl">カテゴリー管理</h1>
      <p className="text-ink-sub mt-1 mb-4 text-sm">
        2階層まで作れます。カテゴリーを削除しても、定型文は残ります。
      </p>
      <Suspense fallback={<Loading />}>
        <Manager />
      </Suspense>
    </div>
  );
}

async function Manager() {
  const [categories, templates] = await Promise.all([
    getCategories(),
    getTemplates(),
  ]);
  const counts: Record<string, number> = {};
  for (const { categoryId } of templates) {
    if (categoryId) counts[categoryId] = (counts[categoryId] ?? 0) + 1;
  }
  return (
    <FreshOnNavigate>
      <CategoryManager categories={categories} counts={counts} />
    </FreshOnNavigate>
  );
}
