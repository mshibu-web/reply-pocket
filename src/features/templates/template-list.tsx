"use client";

import { AppLink } from "@/components/app-navigation";
import {
  useDeferredValue,
  useOptimistic,
  useRef,
  useState,
  useTransition,
} from "react";
import {
  buttonStyles,
  cardStyles,
  inputStyles,
} from "@/components/ui/styles";
import { useToast } from "@/components/ui/toast";
import {
  categoryLabel,
  categoryShortName,
  type Category,
} from "@/domain/categories";
import { moveWithin } from "@/domain/order";
import { filterTemplates, type CategoryFilter } from "@/domain/search";
import { arrangeTemplates, type TemplateView } from "@/domain/template-view";
import { extractVariables } from "@/domain/variables";
import { duplicateTemplate, reorderTemplates } from "./actions";
import { CardMenu } from "./card-menu";
import { CategorySelect, CategorySidebar } from "./category-filter";
import { DeleteTemplateDialog } from "./delete-template-dialog";
import { FavoriteButton } from "./favorite-button";
import type { Template } from "./queries";
import { SortableCard, SortableList } from "./sortable-list";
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

// 入力・コピーのボタンは同じ幅にし、☆と「⋯」の位置がカードごとにずれないようにする。
const pillStyles =
  "block w-[3.25rem] rounded-lg border py-1 text-center text-xs font-bold md:w-16 md:text-sm";

type Props = { templates: Template[]; categories: Category[] };

/** {名前} のまま送ってしまわないよう、変数があるものは詳細画面で入力してもらう。 */
const needsInput = ({ variablesEnabled, body }: Template) =>
  variablesEnabled && extractVariables(body).length > 0;

/** ids の順番に並べる。ids にないもの（保存中に増えたもの）は先頭に置く。 */
function applyOrder(templates: Template[], ids: string[]): Template[] {
  const rank = new Map(ids.map((id, index) => [id, index]));
  return [...templates].sort(
    (a, b) => (rank.get(a.id) ?? -1) - (rank.get(b.id) ?? -1),
  );
}

export function TemplateList({ templates, categories }: Props) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<CategoryFilter>("all");
  const [view, setView] = useState<TemplateView>("all");
  const [deleting, setDeleting] = useState<Template>();
  const [duplicatingId, setDuplicatingId] = useState<string>();
  const copyTemplate = useCopyTemplate();
  const toast = useToast();
  const deferredQuery = useDeferredValue(query);
  // 並び替えはすぐ画面に反映し、保存が終わる（または失敗する）まで、この並びを表示する。
  const [ordered, showOrder] = useOptimistic(templates, applyOrder);
  const [, startTransition] = useTransition();
  const saving = useRef<Promise<unknown>>(Promise.resolve());
  const latest = useRef(0);

  /** 並びを保存する。続けて動かしたときは、順に送り、最後の並びだけを保存する。 */
  function saveOrder(ids: string[]) {
    const version = ++latest.current;
    startTransition(async () => {
      showOrder(ids);
      const run = saving.current.then(async () => {
        if (version !== latest.current) return true;
        const result = await reorderTemplates(ids).catch(() => null);
        return result?.ok ?? false;
      });
      saving.current = run;
      if (!(await run)) toast("並び替えを保存できませんでした");
    });
  }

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
          <AppLink href="/welcome" className={buttonStyles.primary}>
            例文からはじめる
          </AppLink>
          <AppLink href="/templates/new" className={buttonStyles.secondary}>
            自分で登録する
          </AppLink>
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
    arrangeTemplates(ordered, view),
    categories,
    deferredQuery,
    filter,
  );
  const filterProps = { categories, value: filter, onChange: setSelected };
  // 並び替えは「すべて」の表示で行う。絞り込み中も、表示中の定型文どうしで動かせる。
  const sortable = view === "all" && visible.length > 1;
  const visibleIds = visible.map((item) => item.id);
  function move(id: string, toIndex: number) {
    const next = moveWithin(
      ordered.map((item) => item.id),
      visibleIds,
      id,
      toIndex,
    );
    if (next) saveOrder(next);
  }

  return (
    <div className="flex gap-6">
      <CategorySidebar {...filterProps} />
      <div className="min-w-0 flex-1">
        <div className="mb-1.5 flex flex-wrap gap-1.5 md:mb-4 md:gap-3">
          <input
            type="search"
            aria-label="キーワードで検索"
            placeholder="タイトル・本文を検索"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className={`${inputStyles} basis-full`}
          />
          <CategorySelect {...filterProps} />
          <div
            role="group"
            aria-label="表示する定型文"
            className="bg-card flex grow basis-52 rounded-xl p-0.5 shadow-sm md:basis-full md:p-1"
          >
            {VIEWS.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={view === value}
                onClick={() => setView(value)}
                className={`min-h-8 flex-1 rounded-lg px-1 text-xs whitespace-nowrap md:min-h-10 md:text-sm ${
                  view === value ? "bg-sub text-ink-sub font-bold" : ""
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="text-ink-sub mb-1 flex items-baseline justify-between gap-2 text-[11px] md:mb-3 md:text-sm">
          <p role="status" data-testid="result-count">
            {visible.length}件
          </p>
          {sortable && (
            <p>
              <span className="pointer-coarse:hidden">ドラッグで並び替え</span>
              <span className="hidden pointer-coarse:inline">
                長押しで並び替え
              </span>
            </p>
          )}
        </div>
        {visible.length === 0 && (
          <p className={`${cardStyles} text-center`}>
            {query.trim() || filter !== "all"
              ? VIEWS[0].empty
              : VIEWS.find((item) => item.value === view)?.empty}
          </p>
        )}
        <ul className="grid gap-1.5 md:gap-2 lg:grid-cols-2">
          <SortableList
            ids={visibleIds}
            enabled={sortable}
            titleOf={(id) => visible.find((item) => item.id === id)?.title ?? ""}
            onMove={move}
          >
          {visible.map((template, index) => (
            <SortableCard
              key={template.id}
              id={template.id}
              enabled={sortable}
              className="bg-card relative flex min-w-0 items-center rounded-xl pr-1 pl-2.5 shadow-sm md:pl-3"
            >
              {/* 左端にカテゴリー（幅をそろえる）、右に1行目タイトル・2行目本文の書き出し。改行はまとめ、入りきらない分は省く。 */}
              <AppLink
                href={`/templates/${template.id}`}
                draggable={false}
                className="grid min-w-0 flex-1 grid-cols-[3.75rem_minmax(0,1fr)] items-center gap-x-2 self-stretch rounded-lg py-2 md:grid-cols-[4.5rem_minmax(0,1fr)] md:py-3"
              >
                <span
                  title={categoryLabel(categories, template.categoryId) ?? "未分類"}
                  className="bg-sub text-ink-sub truncate rounded-full px-1 text-center text-[10px] leading-4 md:text-xs md:leading-5"
                >
                  {categoryShortName(categories, template.categoryId) ?? "未分類"}
                </span>
                <h2 className="min-w-0 truncate text-sm leading-5 font-bold md:text-[15px]">
                  {template.title}
                </h2>
                <p className="text-ink-sub col-start-2 mt-0.5 truncate text-xs leading-4 md:text-[13px]">
                  {template.body}
                </p>
              </AppLink>
              <FavoriteButton template={template} compact />
              <CardMenu
                template={template}
                compact
                duplicating={duplicatingId === template.id}
                move={
                  sortable
                    ? {
                        up: index > 0 ? () => move(template.id, index - 1) : undefined,
                        down:
                          index < visible.length - 1
                            ? () => move(template.id, index + 1)
                            : undefined,
                      }
                    : undefined
                }
                onDuplicate={() => handleDuplicate(template.id)}
                onDelete={() => setDeleting(template)}
              />
              {/* 見た目は小さいボタンにし、押せる範囲は縦44pxにする。 */}
              {needsInput(template) ? (
                <AppLink
                  href={`/templates/${template.id}`}
                  aria-label={`「${template.title}」に入力してコピー`}
                  data-no-drag
                  className="flex min-h-11 shrink-0 items-center pl-0.5"
                >
                  <span className={`${pillStyles} border-line bg-card`}>
                    入力
                  </span>
                </AppLink>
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
                  className="group flex min-h-11 shrink-0 items-center pl-0.5"
                >
                  <span
                    className={`${pillStyles} bg-main border-transparent group-hover:brightness-95`}
                  >
                    コピー
                  </span>
                </button>
              )}
            </SortableCard>
          ))}
          </SortableList>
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
