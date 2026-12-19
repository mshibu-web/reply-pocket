import { useId } from "react";
import { inputStyles } from "@/components/ui/styles";
import { honorificAfter, isPersonName, sampleOf } from "@/domain/variables";

type Props = {
  body: string;
  names: string[];
  values: ReadonlyMap<string, string>;
  onChange: (values: ReadonlyMap<string, string>) => void;
};

/** 敬称の要・不要を案内する。人の名前ではない項目には、何も出さない。 */
function hintFor(name: string, value: string, honorific: string | null) {
  if (honorific) {
    return value.trim().endsWith(honorific)
      ? `「${honorific}」が重なっています。名前だけを入力してください。`
      : `本文に「${honorific}」が入っているので、名前だけで大丈夫です。`;
  }
  return isPersonName(name)
    ? "「様」などの敬称も一緒に入力してください。"
    : null;
}

function placeholderFor(name: string, honorific: string | null) {
  const sample = sampleOf(name);
  if (!sample) return undefined;
  return `例：${sample}${name === "名前" && !honorific ? "様" : ""}`;
}

/** コピーする前に、差し替える内容を入力する欄。 */
export function VariableInputs({ body, names, values, onChange }: Props) {
  const id = useId();
  const items = names.map((name) => ({
    name,
    value: values.get(name) ?? "",
    honorific: honorificAfter(body, name),
  }));
  const missing = items.filter((item) => !item.value);
  const left = missing.find((item) => item.honorific)?.honorific;

  return (
    <section
      aria-label="差し替える内容の入力"
      className="grid grid-cols-2 gap-x-2 gap-y-1.5 md:gap-3"
    >
      {items.map(({ name, value, honorific }, index) => {
        const hint = hintFor(name, value, honorific);
        return (
          <div key={name} className="flex min-w-0 flex-col gap-0.5 md:gap-1">
            <label
              htmlFor={`${id}-${index}`}
              className="text-xs font-bold break-words md:text-sm md:font-medium"
            >
              {name}
            </label>
            <input
              id={`${id}-${index}`}
              value={value}
              onChange={(event) =>
                onChange(new Map(values).set(name, event.target.value))
              }
              placeholder={placeholderFor(name, honorific)}
              autoComplete="off"
              aria-describedby={hint ? `${id}-${index}-hint` : undefined}
              className={inputStyles}
            />
            {hint && (
              <p id={`${id}-${index}-hint`} className="text-ink-sub text-[11px] leading-snug md:text-sm">
                {hint}
              </p>
            )}
          </div>
        );
      })}
      <p role="status" className="text-ink-sub col-span-2 text-[11px] empty:hidden md:text-sm">
        {missing.length > 0 &&
          `未入力：${missing.map((item) => item.name).join("、")}（${
            left
              ? `このままコピーすると「${left}」だけが残ります`
              : "空欄のままコピーされます"
          }）`}
      </p>
    </section>
  );
}
