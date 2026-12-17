"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { buttonStyles, cardStyles, tagStyles } from "@/components/ui/styles";
import { useToast } from "@/components/ui/toast";
import { joinBlocks, splitBlocks } from "@/domain/blocks";
import { applyVariables, extractVariables } from "@/domain/variables";
import { duplicateTemplate } from "./actions";
import { DeleteTemplateDialog } from "./delete-template-dialog";
import { FavoriteButton } from "./favorite-button";
import { FilledPreview, FilledText } from "./filled-text";
import type { Template } from "./queries";
import { useCopyTemplate } from "./use-copy-template";
import { VariableInputs } from "./variable-inputs";

type Props = { template: Template; categoryName: string | null };

export function TemplateDetail({ template, categoryName }: Props) {
  const { id, title, body } = template;
  const [selected, setSelected] = useState<ReadonlySet<number>>(new Set());
  const [deleting, setDeleting] = useState(false);
  const [values, setValues] = useState<ReadonlyMap<string, string>>(new Map());
  const [duplicating, startDuplicate] = useTransition();
  const copyTemplate = useCopyTemplate();
  const toast = useToast();
  const router = useRouter();
  const blocks = splitBlocks(body, template.blockBreaks);
  const variables = template.variablesEnabled ? extractVariables(body) : [];

  // 変数がないときは、{ } を含む文章も原文のまま扱う。
  const filling = variables.length > 0 ? values : null;
  // プレビューとコピーで同じ文章を使い、内容がずれないようにする。
  const selectedText = joinBlocks(body, blocks, selected);
  const copy = (text: string, message: string) =>
    copyTemplate(id, filling ? applyVariables(text, filling) : text, message);

  function handleDuplicate() {
    startDuplicate(async () => {
      const newId = await duplicateTemplate(id).catch(() => null);
      if (newId) {
        toast("複製しました");
        router.push(`/templates/${newId}/edit`);
      } else {
        toast("複製できませんでした");
      }
    });
  }

  function toggle(index: number) {
    const next = new Set(selected);
    if (!next.delete(index)) next.add(index);
    setSelected(next);
  }

  return (
    <article className="flex flex-col gap-4">
      <div className={cardStyles}>
        <div className="flex items-start justify-between gap-2">
          <h1 className="min-w-0 pt-1.5 text-xl font-bold break-words">
            {title}
          </h1>
          <FavoriteButton template={template} />
        </div>
        <p className={`${tagStyles} mt-2`}>{categoryName ?? "未分類"}</p>
        {variables.length > 0 && (
          <div className="mt-4 flex flex-col gap-3">
            <VariableInputs
              body={body}
              names={variables}
              values={values}
              onChange={setValues}
            />
            <FilledPreview
              label="全文のプレビュー"
              text={body}
              values={filling}
            />
          </div>
        )}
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
                    <FilledText text={block.text} values={filling} />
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
        <div className="bg-card border-sub sticky bottom-20 z-30 flex flex-col gap-3 rounded-2xl border p-3 shadow-lg md:bottom-4">
          <FilledPreview
            label="コピーされる文章"
            text={selectedText}
            values={filling}
            compact
          />
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setSelected(new Set())}
              className={buttonStyles.secondary}
            >
              解除
            </button>
            <button
              type="button"
              onClick={() =>
                copy(
                  selectedText,
                  `選択した${selected.size}件をコピーしました`,
                )
              }
              className={`${buttonStyles.primary} flex-1`}
            >
              選択した{selected.size}件をコピー
            </button>
          </div>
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
          onClick={handleDuplicate}
          disabled={duplicating}
          className={`${buttonStyles.secondary} flex-1`}
        >
          {duplicating ? "複製中…" : "複製"}
        </button>
        <button
          type="button"
          onClick={() => setDeleting(true)}
          className={`${buttonStyles.dangerOutline} flex-1`}
        >
          削除
        </button>
      </div>

      {deleting && (
        <DeleteTemplateDialog
          template={template}
          onDeleted={() => {
            toast("削除しました");
            router.replace("/");
          }}
          onClose={() => setDeleting(false)}
        />
      )}
    </article>
  );
}
