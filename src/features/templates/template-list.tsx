"use client";

import Link from "next/link";
import { useDeferredValue, useState } from "react";
import {
  buttonStyles,
  cardStyles,
  inputStyles,
  tagStyles,
} from "@/components/ui/styles";
import { useToast } from "@/components/ui/toast";
import { categoryLabel, type Category } from "@/domain/categories";
import { filterTemplates, type CategoryFilter } from "@/domain/search";
import { arrangeTemplates, type TemplateView } from "@/domain/template-view";
import { extractVariables } from "@/domain/variables";
import { duplicateTemplate } from "./actions";
import { CardMenu } from "./card-menu";
import { CategorySelect, CategorySidebar } from "./category-filter";
import { DeleteTemplateDialog } from "./delete-template-dialog";
import { FavoriteButton } from "./favorite-button";
import type { Template } from "./queries";
import { useCopyTemplate } from "./use-copy-template";

const VIEWS: { value: TemplateView; label: string; empty: string }[] = [
  { value: "all", label: "すべて", empty: "条件に合う定型文がありません。" },
  {
    value: "favorite",
    label: "お気に入り",
    empty: "お気に入りの定型文がありません。☆を押すと、ここに表示されます。",
  },
  {
    value: "recent",
    label: "最近使った",
    empty: "最近使った定型文がありません。コピーすると、ここに表示されます。",
  },
];

type Props = { templates: Template[]; categories: Category[] };

/** {名前} のまま送ってしまわないよう、変数があるものは詳細画面で入力してもらう。 */
const needsInput = ({ variablesEnabled, body }: Template) =>
  variablesEnabled && extractVariables(body).length > 0;

export function TemplateList({ templates, categories }: Props) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<CategoryFilter>("all");
  const [view, setView] = useState<TemplateView>("all");
  const [deleting, setDeleting] = useState<Template>();
  const [duplicatingId, setDuplicatingId] = useState<string>();
  const copyTemplate = useCopyTemplate();
  const toast = useToast();
  const deferredQuery = useDeferredValue(query);

  async function handleDuplicate(id: string) {
    setDuplicatingId(id);
    const newId = await duplicateTemplate(id).catch(() => null);
    setDuplicatingId(undefined);
    if (!newId) toast("複製できませんでした");
    // 複製はお気に入りでも使用済みでもないため、ほかの表示では一覧に出ない。
    else if (view !== "all") toast("複製しました（「すべて」に表示）");
    else toast("複製しました");
  }

  if (templates.length === 0) {
    return (
      <div className={`${cardStyles} py-10 text-center`}>
        <p className="font-bold">まだ定型文がありません</p>
        <p className="text-ink-sub mt-2 mb-6 text-sm">
          よく使う返信文を登録すると、ここからワンタップでコピーできます。
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/welcome" className={buttonStyles.primary}>
            例文からはじめる
          </Link>
          <Link href="/templates/new" className={buttonStyles.secondary}>
            自分で登録する
          </Link>
        </div>
      </div>
    );
  }

  // 選んでいたカテゴリーが削除されたときは、すべてに戻す。
  const filter =
    selected === "none" || categories.some((item) => item.id === selected)
      ? selected
      : "all";
  const visible = filterTemplates(
    arrangeTemplates(templates, view),
    categories,
    deferredQuery,
    filter,
  );
  const filterProps = { categories, value: filter, onChange: setSelected };

  return (
    <div className="flex gap-6">
      <CategorySidebar {...filterProps} />
      <div className="min-w-0 flex-1">
        <div className="mb-2 flex flex-col gap-2 md:mb-4 md:gap-3">
          <input
            type="search"
            aria-label="キーワードで検索"
            placeholder="タイトル・本文を検索"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className={inputStyles}
          />
          <CategorySelect {...filterProps} />
          <div
            role="group"
            aria-label="表示する定型文"
            className="bg-card flex rounded-xl p-0.5 shadow-sm md:p-1"
          >
            {VIEWS.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={view === value}
                onClick={() => setView(value)}
                className={`min-h-10 flex-1 rounded-lg px-1 text-sm md:min-h-11 ${
                  view === value ? "bg-sub text-ink-sub font-bold" : ""
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <p
          role="status"
          data-testid="result-count"
          className="text-ink-sub mb-1.5 text-xs md:mb-3 md:text-sm"
        >
          {visible.length}件
        </p>
        {visible.length === 0 && (
          <p className={`${cardStyles} text-center`}>
            {query.trim() || filter !== "all"
              ? VIEWS[0].empty
              : VIEWS.find((item) => item.value === view)?.empty}
          </p>
        )}
        <ul className="grid gap-2 md:gap-3 lg:grid-cols-2">
          {visible.map((template) => (
            <li
              key={template.id}
              className={`${cardStyles} relative flex flex-col`}
            >
              <div className="absolute top-0.5 right-0.5 flex md:top-2 md:right-2">
                <FavoriteButton template={template} />
                <CardMenu
                  template={template}
                  duplicating={duplicatingId === template.id}
                  onDuplicate={() => handleDuplicate(template.id)}
                  onDelete={() => setDeleting(template)}
                />
              </div>
              <Link
                href={`/templates/${template.id}`}
                className="flex-1 rounded-lg"
              >
                {/* タグはタイトルの後ろに並べ、入りきらないときだけ次の行に送る。 */}
                <div className="flex min-h-7 flex-wrap items-center gap-x-1.5 gap-y-1 pr-20">
                  <h2 className="min-w-0 text-[15px] leading-snug font-bold break-words md:text-base">
                    {template.title}
                  </h2>
                  <span className={tagStyles}>
                    {categoryLabel(categories, template.categoryId) ?? "未分類"}
                  </span>
                </div>
                {/* 改行や空行でカードが大きくならないよう、1つの段落にまとめて2行までにする。 */}
                <p className="text-ink-sub mt-1 line-clamp-2 text-sm leading-5 break-words">
                  {template.body}
                </p>
              </Link>
              {needsInput(template) ? (
                <Link
                  href={`/templates/${template.id}`}
                  aria-label={`「${template.title}」に入力してコピー`}
                  className={`${buttonStyles.secondary} mt-2 w-full md:mt-3`}
                >
                  入力してコピー
                </Link>
              ) : (
                <button
                  type="button"
                  aria-label={`「${template.title}」を全文コピー`}
                  onClick={() =>
                    copyTemplate(
                      template.id,
                      template.body,
                      "全文をコピーしました",
                    )
                  }
                  className={`${buttonStyles.primary} mt-2 w-full md:mt-3`}
                >
                  全文コピー
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>
      {deleting && (
        <DeleteTemplateDialog
          template={deleting}
          onDeleted={() => {
            setDeleting(undefined);
            toast("削除しました");
          }}
          onClose={() => setDeleting(undefined)}
        />
      )}
    </div>
  );
}
