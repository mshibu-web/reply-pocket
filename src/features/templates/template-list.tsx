"use client";

import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { useCopy } from "@/components/ui/copy-provider";
import {
  buttonStyles,
  cardStyles,
  inputStyles,
  tagStyles,
} from "@/components/ui/styles";
import { categoryLabel, type Category } from "@/domain/categories";
import { filterTemplates, type CategoryFilter } from "@/domain/search";
import { CategorySelect, CategorySidebar } from "./category-filter";
import type { Template } from "./queries";

type Props = { templates: Template[]; categories: Category[] };

export function TemplateList({ templates, categories }: Props) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<CategoryFilter>("all");
  const copy = useCopy();
  const deferredQuery = useDeferredValue(query);

  if (templates.length === 0) {
    return (
      <div className={`${cardStyles} py-10 text-center`}>
        <p className="font-bold">まだ定型文がありません</p>
        <p className="text-ink-sub mt-2 mb-6 text-sm">
          よく使う返信文を登録すると、ここからワンタップでコピーできます。
        </p>
        <Link href="/templates/new" className={buttonStyles.primary}>
          最初の定型文を登録する
        </Link>
      </div>
    );
  }

  // 選んでいたカテゴリーが削除されたときは、すべてに戻す。
  const filter =
    selected === "none" || categories.some((item) => item.id === selected)
      ? selected
      : "all";
  const visible = filterTemplates(templates, categories, deferredQuery, filter);
  const filterProps = { categories, value: filter, onChange: setSelected };

  return (
    <div className="flex gap-6">
      <CategorySidebar {...filterProps} />
      <div className="min-w-0 flex-1">
        <div className="mb-4 flex flex-col gap-3">
          <input
            type="search"
            aria-label="キーワードで検索"
            placeholder="タイトル・本文を検索"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className={inputStyles}
          />
          <CategorySelect {...filterProps} />
        </div>
        <p
          role="status"
          data-testid="result-count"
          className="text-ink-sub mb-3 text-sm"
        >
          {visible.length}件
        </p>
        {visible.length === 0 && (
          <p className={`${cardStyles} text-center`}>
            条件に合う定型文がありません。
          </p>
        )}
        <ul className="grid gap-3 lg:grid-cols-2">
          {visible.map((template) => (
            <li key={template.id} className={`${cardStyles} flex flex-col`}>
              <Link
                href={`/templates/${template.id}`}
                className="flex-1 rounded-lg"
              >
                <h2 className="font-bold break-words">{template.title}</h2>
                <p className={`${tagStyles} mt-1.5`}>
                  {categoryLabel(categories, template.categoryId) ?? "未分類"}
                </p>
                <p className="mt-2 line-clamp-3 text-sm break-words whitespace-pre-wrap">
                  {template.body}
                </p>
              </Link>
              <button
                type="button"
                aria-label={`「${template.title}」を全文コピー`}
                onClick={() => copy(template.body, "全文をコピーしました")}
                className={`${buttonStyles.primary} mt-3 w-full`}
              >
                全文コピー
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
