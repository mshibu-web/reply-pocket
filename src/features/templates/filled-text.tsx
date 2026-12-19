"use client";

import { useEffect, useRef, useState } from "react";
import { fillVariables } from "@/domain/variables";

type Props = {
  text: string;
  /** 差し替える内容。nullなら、{ } を含む文章も原文のまま表示する。 */
  values: ReadonlyMap<string, string> | null;
  /** 名前の後ろに付ける敬称。 */
  honorific?: string;
};

/** 差し替えた部分に色を付けて、文章を表示する。何も残らないときは空欄と示す。 */
export function FilledText({ text, values, honorific }: Props) {
  const parts = values
    ? fillVariables(text, values, honorific)
    : [{ text, variable: null }];
  if (parts.every((part) => part.text.trim() === "")) {
    return <span className="text-ink-sub text-sm">（空欄）</span>;
  }
  return parts.map((part, index) =>
    part.variable === null ? (
      part.text
    ) : (
      <mark key={index} className="bg-sub text-ink rounded px-0.5">
        {part.text}
      </mark>
    ),
  );
}

/** コピーの前に、できあがる文章を見せる。 */
export function FilledPreview({
  label,
  note,
  compact = false,
  ...props
}: Props & { label: string; note?: string; compact?: boolean }) {
  const boxRef = useRef<HTMLParagraphElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [hasMore, setHasMore] = useState(false);

  // 途中で切れた文章が全部だと誤解されないよう、続きがあるかを調べる。
  const checkMore = () => {
    const box = boxRef.current;
    if (!box) return;
    setHasMore(box.scrollHeight - box.scrollTop - box.clientHeight > 4);
  };
  useEffect(() => {
    const observer = new ResizeObserver(checkMore);
    if (boxRef.current) observer.observe(boxRef.current);
    if (textRef.current) observer.observe(textRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section aria-label={label} className="bg-page rounded-lg px-2.5 py-1.5 md:rounded-xl md:p-3">
      <div className="text-ink-sub flex items-baseline justify-between gap-2">
        <h2 className="text-[11px] font-bold md:text-sm">{label}</h2>
        {hasMore && (
          <p className="shrink-0 text-[10px] md:text-xs">
            <span aria-hidden="true">↓ </span>スクロールで続きを表示
          </p>
        )}
      </div>
      {note && <p className="text-ink-sub text-[10px] md:text-xs">{note}</p>}
      <p
        ref={boxRef}
        onScroll={checkMore}
        data-testid="preview-text"
        className={`overflow-y-auto overscroll-contain break-words whitespace-pre-wrap ${
          compact
            ? "mt-0.5 max-h-[min(8rem,22dvh)] text-xs md:text-sm"
            : "mt-0.5 max-h-48 text-[13px] md:mt-2 md:max-h-72 md:text-base"
        }`}
      >
        <span ref={textRef} className="block">
          <FilledText {...props} />
        </span>
      </p>
    </section>
  );
}
