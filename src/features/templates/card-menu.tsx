"use client";

import { AppLink } from "@/components/app-navigation";
import { useId, useRef, useState } from "react";
import type { Template } from "./queries";

type Props = {
  template: Pick<Template, "id" | "title">;
  compact?: boolean;
  duplicating: boolean;
  onDuplicate: () => void;
  onDelete: () => void;
  /** 並び替えできる表示のとき。端にあって動かせない向きはundefined。 */
  move?: { up?: () => void; down?: () => void };
};

const itemStyles =
  "hover:bg-page flex min-h-11 w-full items-center px-4 text-left text-sm font-bold disabled:opacity-60";

/** ホームのカードの「⋯」。編集・複製・削除をまとめる。 */
export function CardMenu({
  template: { id, title },
  compact = false,
  duplicating,
  onDuplicate,
  onDelete,
  move,
}: Props) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  // メニューの項目は消えるため、フォーカスを「⋯」に戻してから実行する。
  function closeAnd(action?: () => void) {
    setOpen(false);
    buttonRef.current?.focus();
    action?.();
  }

  return (
    <div
      ref={wrapperRef}
      className="relative"
      onKeyDown={(event) => {
        if (open && event.key === "Escape") closeAnd();
      }}
      onBlur={({ relatedTarget }) => {
        if (relatedTarget && !wrapperRef.current?.contains(relatedTarget)) {
          setOpen(false);
        }
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-label={`「${title}」のメニュー`}
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen(!open)}
        className={`text-ink-sub flex shrink-0 items-center justify-center rounded-full ${
        compact ? "h-11 w-[30px]" : "size-11"
      }`}
      >
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="size-[18px] fill-current"
        >
          <circle cx="5" cy="12" r="2" />
          <circle cx="12" cy="12" r="2" />
          <circle cx="19" cy="12" r="2" />
        </svg>
      </button>
      {open && (
        <>
          {/* 外側を押したときは閉じるだけにし、下のカードやボタンが反応しないようにする。 */}
          <div
            aria-hidden="true"
            data-testid="menu-backdrop"
            onClick={() => closeAnd()}
            className="fixed inset-0 z-40"
          />
          <ul
            id={menuId}
            className="bg-card border-sub absolute top-full right-0 z-50 w-36 overflow-hidden rounded-xl border py-1 shadow-lg"
          >
            <li>
              <AppLink
                href={`/templates/${id}/edit`}
                onClick={() => setOpen(false)}
                className={itemStyles}
              >
                編集
              </AppLink>
            </li>
            <li>
              <button
                type="button"
                disabled={duplicating}
                onClick={() => closeAnd(onDuplicate)}
                className={itemStyles}
              >
                {duplicating ? "複製中…" : "複製"}
              </button>
            </li>
            {move && (
              <>
                <li>
                  <button
                    type="button"
                    disabled={!move.up}
                    onClick={() => closeAnd(move.up)}
                    className={itemStyles}
                  >
                    1つ上へ
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    disabled={!move.down}
                    onClick={() => closeAnd(move.down)}
                    className={itemStyles}
                  >
                    1つ下へ
                  </button>
                </li>
              </>
            )}
            <li>
              <button
                type="button"
                onClick={() => closeAnd(onDelete)}
                className={`${itemStyles} text-danger`}
              >
                削除
              </button>
            </li>
          </ul>
        </>
      )}
    </div>
  );
}
