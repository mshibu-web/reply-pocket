import { inputStyles } from "@/components/ui/styles";
import {
  COMMON_VARIABLES,
  extractVariables,
  HONORIFICS,
  hasPersonName,
  sampleValues,
  writtenHonorific,
} from "@/domain/variables";
import { FilledPreview } from "./filled-text";

type Props = {
  body: string;
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  /** 本文のカーソルの位置に文字を入れる。 */
  onInsert: (text: string) => void;
  /** 名前の後ろに付ける敬称。空文字は「なし」。 */
  honorific: string;
  onHonorificChange: (honorific: string) => void;
};

/** 登録・編集画面の「名前や金額を差し替えて使う」の設定。 */
export function VariableSettings({
  body,
  enabled,
  onEnabledChange,
  onInsert,
  honorific,
  onHonorificChange,
}: Props) {
  const names = extractVariables(body);
  const person = hasPersonName(body);
  // 本文に書いた敬称（「{名前}様」）は、その箇所ではそのまま使い、設定の敬称は付けない。
  const written = writtenHonorific(body);

  return (
    <div className="flex flex-col gap-2 md:gap-3">
      <label className="flex min-h-10 cursor-pointer items-start gap-2 md:min-h-11 md:gap-3">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(event) => onEnabledChange(event.target.checked)}
          aria-label="名前や金額を差し替えて使う"
          className="accent-ink-sub mt-0.5 size-4 shrink-0 md:size-5"
        />
        <span>
          <span className="block text-xs font-bold md:text-base md:font-medium">
            名前や金額を差し替えて使う
          </span>
          <span className="text-ink-sub text-[11px] md:text-sm">
            相手ごとに変わる部分だけを入力して、同じ文章を使い回せます。
          </span>
        </span>
      </label>
      {enabled && (
        <>
          <div>
            <p className="text-xs md:text-sm">
              ボタンを押すと、本文のカーソルの位置に項目が入ります。実際の名前や金額は、コピーするときに入力します。
            </p>
            <div className="mt-1.5 grid grid-cols-4 gap-1.5 md:mt-2 md:gap-2">
              {COMMON_VARIABLES.map(({ name, insert }) => (
                <button
                  key={name}
                  type="button"
                  aria-label={`${name}を本文に入れる`}
                  onClick={() => onInsert(insert)}
                  className="border-line bg-card hover:bg-page min-h-10 rounded-lg border px-1 text-xs font-bold whitespace-nowrap md:min-h-11 md:rounded-xl md:px-2 md:text-sm"
                >
                  ＋ {name}
                </button>
              ))}
            </div>
            {person ? (
              <div className="mt-1.5 md:mt-2">
                <label className="flex items-center gap-2">
                  <span className="shrink-0 text-xs font-bold md:text-sm">
                    名前に付ける敬称
                  </span>
                  <select
                    aria-label="名前の後ろに付ける敬称"
                    value={honorific}
                    onChange={(event) => onHonorificChange(event.target.value)}
                    className={`${inputStyles.replace("w-full", "")} w-28 md:w-36`}
                  >
                    {HONORIFICS.map((item) => (
                      <option key={item} value={item}>
                        {item || "なし"}
                      </option>
                    ))}
                  </select>
                </label>
                <p className="text-ink-sub mt-0.5 text-[11px] md:text-sm">
                  {written
                    ? `本文で「{名前}${written}」と書いた箇所は、本文の「${written}」を使います。`
                    : "使うときは名前だけを入力すれば、敬称が自動で付きます。"}
                </p>
              </div>
            ) : (
              <p className="text-ink-sub mt-1.5 text-[11px] md:mt-2 md:text-sm">
                ほかの項目は、本文に{"{住所}"}のように書くと使えます。
              </p>
            )}
          </div>
          {names.length > 0 && (
            <FilledPreview
              label="完成イメージ"
              note="色の付いた部分は見本です。コピーするときに入力した内容に変わります。"
              text={body}
              values={sampleValues(names)}
              honorific={honorific}
            />
          )}
        </>
      )}
    </div>
  );
}
