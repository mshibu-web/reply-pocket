import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FreshOnNavigate } from "@/components/fresh-on-navigate";
import { Loading } from "@/components/loading";
import { categoryLabel } from "@/domain/categories";
import { getCategories } from "@/features/categories/queries";
import { getTemplate } from "@/features/templates/queries";
import { TemplateDetail } from "@/features/templates/template-detail";

export const metadata: Metadata = { title: "定型文" };

type Props = PageProps<"/templates/[id]">;

export default function TemplatePage({ params }: Props) {
  return (
    <div className="mx-auto max-w-2xl">
      <Suspense fallback={<Loading />}>
        <Detail params={params} />
      </Suspense>
    </div>
  );
}

async function Detail({ params }: Pick<Props, "params">) {
  const { id } = await params;
  const [template, categories] = await Promise.all([
    getTemplate(id),
    getCategories(),
  ]);
  if (!template) notFound();
  return (
    <FreshOnNavigate>
      {/* ほかの端末で本文や区切りが変わったときは、選択をやり直す。 */}
      <TemplateDetail
        key={`${template.blockBreaks}:${template.body}`}
        template={template}
        categoryName={categoryLabel(categories, template.categoryId)}
      />
    </FreshOnNavigate>
  );
}
