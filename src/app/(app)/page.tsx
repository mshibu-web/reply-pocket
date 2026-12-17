import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { getCategories } from "@/features/categories/queries";
import { getTemplates } from "@/features/templates/queries";
import { TemplateList } from "@/features/templates/template-list";

export default function HomePage() {
  return (
    <>
      <h1 className="sr-only">定型文の一覧</h1>
      <Suspense fallback={<Loading />}>
        <Templates />
      </Suspense>
    </>
  );
}

async function Templates() {
  const [templates, categories] = await Promise.all([
    getTemplates(),
    getCategories(),
  ]);
  return <TemplateList templates={templates} categories={categories} />;
}
