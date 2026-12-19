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
    copyTemplate(
      id,
      filling ? applyVariables(text, filling, template.honorific) : text,
      message,
    );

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
    <article className="flex flex-col gap-2 md:gap-4">
      <div className={cardStyles}>
        <div className="flex items-start justify-between gap-1">
          <h1 className="min-w-0 pt-2.5 text-base leading-snug font-bold break-words md:pt-1.5 md:text-xl">
            {title}
          </h1>
          <FavoriteButton template={template} compact />
        </div>
        <p className={`${tagStyles} mt-0.5`}>{categoryName ?? "未分類"}</p>
        {variables.length > 0 && (
          <div className="mt-2 flex flex-col gap-2 md:mt-4 md:gap-3">
            <VariableInputs
              body={body}
              honorific={template.honorific}
              names={variables}
              values={values}
              onChange={setValues}
            />
            <FilledPreview
              label="全文のプレビュー"
              text={body}
              values={filling}
              honorific={template.honorific}
            />
          </div>
        )}
        <button
          type="button"
          onClick={() => copy(body, "全文をコピーしました")}
          className={`${buttonStyles.primary} mt-2 w-full md:mt-4`}
        >
          全文コピー
        </button>
      </div>

      <section aria-label="部分コピー">
        <h2 className="text-sm font-bold md:text-base">部分コピー</h2>
        <p className="text-ink-sub mb-1.5 text-[11px] md:mt-1 md:mb-3 md:text-sm">
          文章をタップして選ぶと、まとめてコピーできます。
        </p>
        <ul className="flex flex-col gap-1.5 md:gap-3">
          {blocks.map((block, index) => {
            const active = selected.has(index);
            return (
              <li
                key={block.start}
                className={`flex items-stretch overflow-hidden rounded-xl border-2 shadow-sm md:rounded-2xl ${
                  active
                    ? "border-ink-sub bg-sub"
                    : "bg-card border-transparent"
                }`}
              >
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggle(index)}
                  className="flex min-w-0 flex-1 items-start gap-2 px-2.5 py-2 text-left text-[13px] leading-normal md:gap-3 md:p-4 md:text-base md:leading-relaxed"
                >
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 flex size-4 md:mt-1 md:size-5 shrink-0 items-center justify-center rounded border-2 text-xs font-bold ${
                      active
                        ? "border-ink-sub bg-ink-sub text-white"
                        : "border-line"
                    }`}
                  >
                    {active && "✓"}
                  </span>
                  <span className="min-w-0 break-words whitespace-pre-wrap">
                    <FilledText
                      text={block.text}
                      values={filling}
                      honorific={template.honorific}
                    />
                  </span>
                </button>
                <button
                  type="button"
                  aria-label={`${index + 1}番目の文章をコピー`}
                  onClick={() => copy(block.text, "コピーしました")}
                  className="text-ink-sub border-sub shrink-0 border-l px-2.5 text-xs font-bold md:px-4 md:text-sm"
                >
                  コピー
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {selected.size > 0 && (
        <div className="bg-card border-sub sticky bottom-[calc(var(--nav-height)+env(safe-area-inset-bottom)+0.5rem)] z-30 flex flex-col gap-1.5 rounded-xl border p-2 shadow-lg md:bottom-4 md:gap-3 md:rounded-2xl md:p-3">
          <FilledPreview
            label="コピーされる文章"
            text={selectedText}
            values={filling}
            honorific={template.honorific}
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

      <div className="flex gap-2 md:mt-2 md:gap-3">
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
