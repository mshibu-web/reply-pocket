"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { DeleteDialog } from "@/components/ui/delete-dialog";
import {
  buttonStyles,
  cardStyles,
  inputStyles,
  tagStyles,
} from "@/components/ui/styles";
import { useToast } from "@/components/ui/toast";
import { joinBlocks, splitBlocks } from "@/domain/blocks";
import { applyVariables, extractVariables } from "@/domain/variables";
import { deleteTemplate, duplicateTemplate } from "./actions";
import { FavoriteButton } from "./favorite-button";
import type { Template } from "./queries";
import { useCopyTemplate } from "./use-copy-template";

type Props = { template: Template; categoryName: string | null };

export function TemplateDetail({ template, categoryName }: Props) {
  const { id, title, body } = template;
  const [selected, setSelected] = useState<ReadonlySet<number>>(new Set());
  const [deleting, setDeleting] = useState(false);
  const [values, setValues] = useState<ReadonlyMap<string, string>>(new Map());
  const [duplicating, startDuplicate] = useTransition();
  const fieldId = useId();
  const copyTemplate = useCopyTemplate();
  const toast = useToast();
  const router = useRouter();
  const blocks = splitBlocks(body, template.blockBreaks);
  const variables = template.variablesEnabled ? extractVariables(body) : [];
  const missing = variables.filter((name) => !values.get(name));

  // 変数がないときは、{ } を含む文章も原文のまま扱う。
  const fill = (text: string) =>
    variables.length > 0 ? applyVariables(text, values) : text;
  const copy = (text: string, message: string) =>
    copyTemplate(id, fill(text), message);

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
          <section
            aria-label="変数の入力"
            className="mt-4 grid gap-3 sm:grid-cols-2"
          >
            {variables.map((name, index) => (
              <div key={name} className="flex flex-col gap-1">
                <label
                  htmlFor={`${fieldId}-${index}`}
                  className="text-sm font-medium break-words"
                >
                  {name}
                </label>
                <input
                  id={`${fieldId}-${index}`}
                  value={values.get(name) ?? ""}
                  onChange={(event) =>
                    setValues(new Map(values).set(name, event.target.value))
                  }
                  autoComplete="off"
                  className={inputStyles}
                />
              </div>
            ))}
            <p role="status" className="text-ink-sub text-sm sm:col-span-2">
              {missing.length > 0
                ? `未入力の項目（${missing.join("、")}）は、空欄のままコピーされます。下の文章で確認できます。`
                : "すべて入力しました。下の文章で確認できます。"}
            </p>
          </section>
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
                    {fill(block.text).trim() ? (
                      fill(block.text)
                    ) : (
                      <span className="text-ink-sub text-sm">（空欄）</span>
                    )}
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
