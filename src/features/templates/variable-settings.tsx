import {
  COMMON_VARIABLES,
  extractVariables,
  honorificAfter,
  sampleValues,
} from "@/domain/variables";
import { FilledPreview } from "./filled-text";

type Props = {
  body: string;
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  /** 本文のカーソルの位置に文字を入れる。 */
  onInsert: (text: string) => void;
};

/** 登録・編集画面の「名前や金額を差し替えて使う」の設定。 */
export function VariableSettings({
  body,
  enabled,
  onEnabledChange,
  onInsert,
}: Props) {
  const names = extractVariables(body);
  const honorific = names
    .map((name) => honorificAfter(body, name))
    .find((item) => item !== null);

  return (
    <div className="flex flex-col gap-3">
      <label className="flex min-h-11 cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(event) => onEnabledChange(event.target.checked)}
          aria-label="名前や金額を差し替えて使う"
          className="accent-ink-sub mt-0.5 size-5 shrink-0"
        />
        <span>
          <span className="block text-sm font-medium md:text-base">
            名前や金額を差し替えて使う
          </span>
          <span className="text-ink-sub text-xs md:text-sm">
            相手ごとに変わる部分だけを入力して、同じ文章を使い回せます。
          </span>
        </span>
      </label>
      {enabled && (
        <>
          <div>
            <p className="text-sm">
              ボタンを押すと、本文のカーソルの位置に項目が入ります。実際の名前や金額は、コピーするときに入力します。
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {COMMON_VARIABLES.map(({ name, insert }) => (
                <button
                  key={name}
                  type="button"
                  aria-label={`${name}を本文に入れる`}
                  onClick={() => onInsert(insert)}
                  className="border-line bg-card hover:bg-page min-h-11 rounded-xl border px-2 text-sm font-bold"
                >
                  ＋ {name}
                </button>
              ))}
            </div>
            <p className="text-ink-sub mt-2 text-sm">
              {honorific
                ? `「${honorific}」は本文の一部です。別の敬称に変えたり、消したりできます。`
                : "ほかの項目は、本文に{住所}のように書くと使えます。"}
            </p>
          </div>
          {names.length > 0 && (
            <FilledPreview
              label="完成イメージ"
              note="色の付いた部分は見本です。コピーするときに入力した内容に変わります。"
              text={body}
              values={sampleValues(names)}
            />
          )}
        </>
      )}
    </div>
  );
}
