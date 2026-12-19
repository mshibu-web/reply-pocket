import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FreshOnNavigate } from "@/components/fresh-on-navigate";
import { Loading } from "@/components/loading";
import { getCategories } from "@/features/categories/queries";
import { getTemplate } from "@/features/templates/queries";
import { TemplateForm } from "@/features/templates/template-form";

export const metadata: Metadata = { title: "編集" };

type Props = PageProps<"/templates/[id]/edit">;

export default function EditTemplatePage({ params }: Props) {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-2 text-base font-bold md:mb-4 md:text-xl">定型文を編集</h1>
      <Suspense fallback={<Loading />}>
        <Form params={params} />
      </Suspense>
    </div>
  );
}

async function Form({ params }: Pick<Props, "params">) {
  const { id } = await params;
  const [template, categories] = await Promise.all([
    getTemplate(id),
    getCategories(),
  ]);
  if (!template) notFound();
  return (
    <FreshOnNavigate>
      <TemplateForm template={template} categories={categories} />
    </FreshOnNavigate>
  );
}
