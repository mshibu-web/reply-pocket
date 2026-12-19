import { useId } from "react";
import { inputStyles } from "@/components/ui/styles";
import { isPersonName, sampleOf, writtenHonorific } from "@/domain/variables";

type Props = {
  body: string;
  /** 名前の後ろに付ける敬称。空文字は「なし」。 */
  honorific: string;
  names: string[];
  values: ReadonlyMap<string, string>;
  onChange: (values: ReadonlyMap<string, string>) => void;
};

/** コピーする前に、差し替える内容を入力する欄。 */
export function VariableInputs({ body, honorific, names, values, onChange }: Props) {
  const id = useId();
  // 以前の定型文は、本文に敬称が書かれていることがある。その場合は本文の敬称が付く。
  const written = writtenHonorific(body);
  const added = written ?? honorific;
  const items = names.map((name) => ({ name, value: values.get(name) ?? "" }));
  const missing = items.filter((item) => !item.value);
  const leftOver = written && missing.some((item) => isPersonName(item.name));

  return (
    <section
      aria-label="差し替える内容の入力"
      className="grid grid-cols-2 gap-x-2 gap-y-1.5 md:gap-3"
    >
      {items.map(({ name, value }, index) => {
        const hint =
          isPersonName(name) && added
            ? `「${added}」は自動で付きます`
            : null;
        const sample = sampleOf(name);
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
              placeholder={sample ? `例：${sample}` : undefined}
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
            leftOver
              ? `このままコピーすると「${written}」だけが残ります`
              : "空欄のままコピーされます"
          }）`}
      </p>
    </section>
  );
}
