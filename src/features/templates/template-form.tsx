"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useId,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import { Field } from "@/components/ui/field";
import { buttonStyles, cardStyles, inputStyles } from "@/components/ui/styles";
import { useToast } from "@/components/ui/toast";
import type { Category } from "@/domain/categories";
import { countCharacters } from "@/domain/text";
import { extractVariables } from "@/domain/variables";
import { CategoryOptions } from "@/features/categories/category-options";
import { SAVE_FAILED } from "@/lib/action-result";
import { saveTemplate } from "./actions";
import { BlockEditor } from "./block-editor";
import type { Template } from "./queries";
import { BODY_MAX } from "./schema";

const VARIABLE_EXAMPLES = ["名前", "金額", "日付", "商品名"];

type Props = { template?: Template; categories: Category[] };
type Errors = Partial<Record<"title" | "body" | "categoryId" | "form", string>>;

export function TemplateForm({ template, categories }: Props) {
  const [title, setTitle] = useState(template?.title ?? "");
  const [body, setBody] = useState(template?.body ?? "");
  const [categoryId, setCategoryId] = useState(template?.categoryId ?? "");
  const [variablesEnabled, setVariablesEnabled] = useState(
    template?.variablesEnabled ?? false,
  );
  const [blockBreaks, setBlockBreaks] = useState(template?.blockBreaks ?? null);
  const [breaksReset, setBreaksReset] = useState(false);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const toast = useToast();
  const id = useId();
  const returnTo = template ? (`/templates/${template.id}` as const) : "/";

  const variables = extractVariables(body);

  function changeBody(next: string) {
    setBody(next);
    // 行がずれて意図しない場所で区切られないよう、自動の区切りに戻す。
    if (blockBreaks) {
      setBlockBreaks(null);
      setBreaksReset(true);
    }
  }

  function insertVariable(name: string) {
    const textarea = bodyRef.current;
    const start = textarea?.selectionStart ?? body.length;
    const end = textarea?.selectionEnd ?? body.length;
    const inserted = `{${name}}`;
    changeBody(body.slice(0, start) + inserted + body.slice(end));
    requestAnimationFrame(() => {
      textarea?.focus();
      textarea?.setSelectionRange(
        start + inserted.length,
        start + inserted.length,
      );
    });
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setErrors({});
    startTransition(async () => {
      try {
        const result = await saveTemplate(template?.id ?? null, {
          title,
          body,
          categoryId: categoryId || null,
          variablesEnabled,
          blockBreaks,
        });
        if (result.ok) {
          if (!template) {
            // 登録後に「戻る」で開いたとき、同じ内容を二重に登録しないようにする。
            setTitle("");
            setBody("");
            setCategoryId("");
            setVariablesEnabled(false);
            setBlockBreaks(null);
            setBreaksReset(false);
          }
          toast("保存しました");
          router.push(returnTo);
          return;
        }
        setErrors({
          title: result.fieldErrors?.title?.[0],
          body: result.fieldErrors?.body?.[0],
          categoryId: result.fieldErrors?.categoryId?.[0],
          form: result.formError,
        });
      } catch {
        // 入力は残したまま、もう一度保存できるようにする。
        setErrors({ form: SAVE_FAILED });
      }
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className={`${cardStyles} flex flex-col gap-4`}
    >
      <Field id={`${id}-title`} label="タイトル" error={errors.title}>
        <input
          id={`${id}-title`}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="例：購入のお礼"
          aria-invalid={Boolean(errors.title)}
          aria-describedby={`${id}-title-error`}
          className={inputStyles}
        />
      </Field>
      <Field
        id={`${id}-category`}
        label="カテゴリー（任意）"
        error={errors.categoryId}
      >
        <select
          id={`${id}-category`}
          value={categoryId}
          onChange={(event) => setCategoryId(event.target.value)}
          aria-invalid={Boolean(errors.categoryId)}
          aria-describedby={`${id}-category-error`}
          className={inputStyles}
        >
          <option value="">未分類</option>
          <CategoryOptions categories={categories} />
        </select>
      </Field>
      <Field
        id={`${id}-body`}
        label="本文"
        error={errors.body}
        hint={
          <div className="flex justify-between gap-3">
            <span>空行を入れると、そこで区切って部分コピーできます。</span>
            <span className="shrink-0">
              {countCharacters(body).toLocaleString()} /{" "}
              {BODY_MAX.toLocaleString()}
            </span>
          </div>
        }
      >
        <textarea
          id={`${id}-body`}
          ref={bodyRef}
          value={body}
          onChange={(event) => changeBody(event.target.value)}
          rows={12}
          aria-invalid={Boolean(errors.body)}
          aria-describedby={`${id}-body-error`}
          className={`${inputStyles} leading-relaxed`}
        />
      </Field>
      <div>
        <label className="flex min-h-11 items-center gap-3 font-medium">
          <input
            type="checkbox"
            checked={variablesEnabled}
            onChange={(event) => setVariablesEnabled(event.target.checked)}
            className="accent-ink-sub size-5 shrink-0"
          />
          変数を使う
        </label>
        {variablesEnabled && (
          <div className="text-ink-sub mt-1 text-sm">
            <p>
              本文に{"{名前}"}
              のように書くと、コピーの前に入力できます。「様」などの敬称は、入力するときに付けてください。
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {VARIABLE_EXAMPLES.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => insertVariable(name)}
                  className="border-line bg-card min-h-11 rounded-xl border px-3"
                >
                  ＋{`{${name}}`}
                </button>
              ))}
            </div>
            <p role="status" className="mt-2">
              {variables.length > 0
                ? `使用中の変数：${variables.join("、")}`
                : "本文に変数がまだありません。"}
            </p>
          </div>
        )}
      </div>
      {body.trim() !== "" && (
        <details>
          <summary className="min-h-11 cursor-pointer py-2.5 font-medium">
            部分コピーの区切りを調整する
          </summary>
          <BlockEditor
            body={body}
            breaks={blockBreaks}
            onChange={(next) => {
              setBlockBreaks(next);
              setBreaksReset(false);
            }}
          />
        </details>
      )}
      <p role="status" className="text-ink-sub text-sm">
        {breaksReset &&
          "本文を変えたため、部分コピーの区切りを自動に戻しました。"}
      </p>
      <p role="alert" className="text-danger text-sm">
        {errors.form}
      </p>
      <div className="flex gap-3">
        <Link href={returnTo} className={`${buttonStyles.secondary} flex-1`}>
          キャンセル
        </Link>
        <button
          type="submit"
          disabled={pending}
          className={`${buttonStyles.primary} flex-1`}
        >
          {pending ? "保存中…" : "保存する"}
        </button>
      </div>
    </form>
  );
}
