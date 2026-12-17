"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useCopy } from "@/components/ui/copy-provider";
import { DeleteDialog } from "@/components/ui/delete-dialog";
import { buttonStyles, cardStyles, tagStyles } from "@/components/ui/styles";
import { useToast } from "@/components/ui/toast";
import { joinBlocks, splitBlocks } from "@/domain/blocks";
import { deleteTemplate } from "./actions";
import type { Template } from "./queries";

type Props = { template: Template; categoryName: string | null };

export function TemplateDetail({ template, categoryName }: Props) {
  const { id, title, body } = template;
  const [selected, setSelected] = useState<ReadonlySet<number>>(new Set());
  const [deleting, setDeleting] = useState(false);
  const copy = useCopy();
  const toast = useToast();
  const router = useRouter();
  const blocks = splitBlocks(body);

  function toggle(index: number) {
    const next = new Set(selected);
    if (!next.delete(index)) next.add(index);
    setSelected(next);
  }

  return (
    <article className="flex flex-col gap-4">
      <div className={cardStyles}>
        <h1 className="text-xl font-bold break-words">{title}</h1>
        <p className={`${tagStyles} mt-2`}>{categoryName ?? "未分類"}</p>
        <button
          type="button"
          onClick={() => copy(body, "全文をコピーしました")}
          className={`${buttonStyles.primary} mt-4 w-full`}
        >
          全文コピー
        </button>
      </div>

      <section aria-label="部分コピー">
        <h2 className="font-bold">部分コピー</h2>
        <p className="text-ink-sub mt-1 mb-3 text-sm">
          文章をタップして選ぶと、まとめてコピーできます。
        </p>
        <ul className="flex flex-col gap-3">
          {blocks.map((block, index) => {
            const active = selected.has(index);
            return (
              <li
                key={block.start}
                className={`flex items-stretch overflow-hidden rounded-2xl border-2 shadow-sm ${
                  active
                    ? "border-ink-sub bg-sub"
                    : "bg-card border-transparent"
                }`}
              >
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggle(index)}
                  className="flex min-w-0 flex-1 items-start gap-3 p-4 text-left"
                >
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded border-2 text-xs font-bold ${
                      active
                        ? "border-ink-sub bg-ink-sub text-white"
                        : "border-line"
                    }`}
                  >
                    {active && "✓"}
                  </span>
                  <span className="min-w-0 break-words whitespace-pre-wrap">
                    {block.text}
                  </span>
                </button>
                <button
                  type="button"
                  aria-label={`${index + 1}番目の文章をコピー`}
                  onClick={() => copy(block.text, "コピーしました")}
                  className="text-ink-sub border-sub shrink-0 border-l px-4 text-sm font-bold"
                >
                  コピー
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {selected.size > 0 && (
        <div className="sticky bottom-20 z-30 flex gap-3 md:bottom-4">
          <button
            type="button"
            onClick={() => setSelected(new Set())}
            className={`${buttonStyles.secondary} shadow-lg`}
          >
            解除
          </button>
          <button
            type="button"
            onClick={() =>
              copy(
                joinBlocks(body, blocks, selected),
                `選択した${selected.size}件をコピーしました`,
              )
            }
            className={`${buttonStyles.primary} flex-1 shadow-lg`}
          >
            選択した{selected.size}件をコピー
          </button>
        </div>
      )}

      <div className="mt-2 flex gap-3">
        <Link
          href={`/templates/${id}/edit`}
          className={`${buttonStyles.secondary} flex-1`}
        >
          編集
        </Link>
        <button
          type="button"
          onClick={() => setDeleting(true)}
          className={`${buttonStyles.dangerOutline} flex-1`}
        >
          削除
        </button>
      </div>

      {deleting && (
        <DeleteDialog
          title="定型文を削除しますか？"
          action={() => deleteTemplate(id)}
          onDeleted={() => {
            toast("削除しました");
            router.replace("/");
          }}
          onClose={() => setDeleting(false)}
        >
          <p className="break-words">
            「{title}」を削除します。削除すると元に戻せません。
          </p>
        </DeleteDialog>
      )}
    </article>
  );
}
