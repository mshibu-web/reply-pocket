import { autoBreaks } from "@/domain/blocks";

type Props = {
  body: string;
  /** 手動の区切り（行の番号）。nullなら自動。 */
  breaks: number[] | null;
  onChange: (breaks: number[] | null) => void;
};

/** 行の間を押して、部分コピーの区切りを追加・解除する。 */
export function BlockEditor({ body, breaks, onChange }: Props) {
  const current = breaks ?? autoBreaks(body);
  // 空行には区切りを置かず、文章のある行だけを並べる。
  const lines = body
    .split("\n")
    .map((text, index) => ({ text, index }))
    .filter(({ text }) => text.trim() !== "");

  function toggle(index: number) {
    const next = current.includes(index)
      ? current.filter((item) => item !== index)
      : [...current, index].sort((a, b) => a - b);
    onChange(next);
  }

  return (
    <div>
      <div className="mb-2 flex min-h-11 items-center justify-between gap-3">
        <p role="status" className="text-ink-sub text-sm">
          {breaks ? "手動で区切っています。" : "空行で自動的に区切っています。"}
        </p>
        {breaks && (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="text-ink-sub min-h-11 shrink-0 text-sm font-bold underline"
          >
            自動に戻す
          </button>
        )}
      </div>
      <ol className="border-line rounded-xl border p-3 text-sm">
        {lines.map(({ text, index }, order) => {
          const divided = current.includes(index);
          return (
            <li key={index}>
              {order > 0 && (
                <button
                  type="button"
                  aria-pressed={divided}
                  aria-label={`「${text.trim().slice(0, 15)}」の前で区切る`}
                  onClick={() => toggle(index)}
                  className="text-ink-sub flex min-h-9 w-full items-center gap-2 text-xs"
                >
                  <span
                    aria-hidden="true"
                    className={`flex-1 border-t-2 ${
                      divided ? "border-ink-sub" : "border-sub border-dashed"
                    }`}
                  />
                  {divided ? "✂ 区切り（押すと結合）" : "＋ ここで区切る"}
                  <span
                    aria-hidden="true"
                    className={`flex-1 border-t-2 ${
                      divided ? "border-ink-sub" : "border-sub border-dashed"
                    }`}
                  />
                </button>
              )}
              <p className="break-words whitespace-pre-wrap">{text}</p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
