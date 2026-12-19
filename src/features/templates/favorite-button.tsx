"use client";

import { useOptimistic, useTransition } from "react";
import { useToast } from "@/components/ui/toast";
import { setFavorite } from "./actions";
import type { Template } from "./queries";

export function FavoriteButton({
  template: { id, title, isFavorite },
  compact = false,
}: {
  template: Pick<Template, "id" | "title" | "isFavorite">;
  /** 一覧用。見た目を小さくし、押せる範囲は縦44pxを保つ。 */
  compact?: boolean;
}) {
  const [shown, setShown] = useOptimistic(isFavorite);
  const [pending, startTransition] = useTransition();
  const toast = useToast();

  function handleClick() {
    startTransition(async () => {
      setShown(!isFavorite);
      try {
        const result = await setFavorite(id, !isFavorite);
        if (!result.ok) toast("お気に入りを変更できませんでした");
      } catch {
        toast("お気に入りを変更できませんでした");
      }
    });
  }

  return (
    <button
      type="button"
      aria-pressed={shown}
      aria-label={`「${title}」をお気に入りにする`}
      onClick={handleClick}
      disabled={pending}
      className={`text-ink-sub flex shrink-0 items-center justify-center rounded-full ${
        compact ? "h-11 w-[30px]" : "size-11"
      }`}
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        strokeLinejoin="round"
        className={`stroke-current ${compact ? "size-[18px]" : "size-6"} stroke-2 ${
          shown ? "fill-main" : "fill-none"
        }`}
      >
        <path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z" />
      </svg>
    </button>
  );
}
