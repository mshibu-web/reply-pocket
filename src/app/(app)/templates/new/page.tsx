import type { Metadata } from "next";
import { Suspense } from "react";
import { FreshOnNavigate } from "@/components/fresh-on-navigate";
import { Loading } from "@/components/loading";
import { getCategories } from "@/features/categories/queries";
import { TemplateForm } from "@/features/templates/template-form";

export const metadata: Metadata = { title: "新規登録" };

export default function NewTemplatePage() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-2 text-base font-bold md:mb-4 md:text-xl">定型文を登録</h1>
      <Suspense fallback={<Loading />}>
        <Form />
      </Suspense>
    </div>
  );
}

async function Form() {
  const categories = await getCategories();
  return (
    <FreshOnNavigate>
      <TemplateForm categories={categories} />
    </FreshOnNavigate>
  );
}
