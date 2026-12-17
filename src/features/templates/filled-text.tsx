import { fillVariables } from "@/domain/variables";

type Props = { text: string; values: ReadonlyMap<string, string> };

/** 差し替えた部分に色を付けて、文章を表示する。 */
export function FilledText({ text, values }: Props) {
  return fillVariables(text, values).map((part, index) =>
    part.variable === null ? (
      part.text
    ) : (
      <mark key={index} className="bg-sub text-ink rounded px-0.5">
        {part.text}
      </mark>
    ),
  );
}

/** 差し替えた後の文章のプレビュー。 */
export function FilledPreview({
  label,
  note,
  ...props
}: Props & { label: string; note?: string }) {
  return (
    <section aria-label={label} className="bg-page rounded-xl p-3">
      <h2 className="text-ink-sub text-sm font-bold">{label}</h2>
      {note && <p className="text-ink-sub text-xs">{note}</p>}
      <p className="mt-2 max-h-72 overflow-y-auto break-words whitespace-pre-wrap">
        <FilledText {...props} />
      </p>
    </section>
  );
}
