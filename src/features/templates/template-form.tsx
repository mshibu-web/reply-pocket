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
import { flushSync } from "react-dom";
import { Field } from "@/components/ui/field";
import { buttonStyles, cardStyles, inputStyles } from "@/components/ui/styles";
import { useUnsavedChanges } from "@/components/leave-guard";
import { useToast } from "@/components/ui/toast";
import type { Category } from "@/domain/categories";
import { countCharacters } from "@/domain/text";
import { addHonorific } from "@/domain/variables";
import { CategoryOptions } from "@/features/categories/category-options";
import { SAVE_FAILED } from "@/lib/action-result";
import { saveTemplate } from "./actions";
import { BlockEditor } from "./block-editor";
import type { Template } from "./queries";
import { BODY_MAX } from "./schema";
import { VariableSettings } from "./variable-settings";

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
  const bodyTouched = useRef(false);
  const [errors, setErrors] = useState<Errors>({});
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const toast = useToast();
  const id = useId();
  const returnTo = template ? (`/templates/${template.id}` as const) : "/";

  const initial = {
    title: template?.title ?? "",
    body: template?.body ?? "",
    categoryId: template?.categoryId ?? "",
    variablesEnabled: template?.variablesEnabled ?? false,
    blockBreaks: template?.blockBreaks ?? null,
  };
  const dirty =
    !saved &&
    (title !== initial.title ||
      body !== initial.body ||
      categoryId !== initial.categoryId ||
      variablesEnabled !== initial.variablesEnabled ||
      String(blockBreaks) !== String(initial.blockBreaks));
  useUnsavedChanges(dirty);

  function changeBody(next: string) {
    setBody(next);
    // 行がずれて意図しない場所で区切られないよう、自動の区切りに戻す。
    if (blockBreaks) {
      setBlockBreaks(null);
      setBreaksReset(true);
    }
  }

  function insertAtCursor(inserted: string) {
    // 本文をまだ触っていないときは、カーソルの位置がブラウザで異なるため、末尾に入れる。
    const textarea = bodyTouched.current ? bodyRef.current : null;
    const start = textarea?.selectionStart ?? body.length;
    const end = textarea?.selectionEnd ?? body.length;
    // カーソルを後から動かすと、続けて入力した文字の位置がずれるため、すぐに反映する。
    flushSync(() =>
      changeBody(body.slice(0, start) + inserted + body.slice(end)),
    );
    const caret = start + inserted.length;
    bodyRef.current?.focus();
    bodyRef.current?.setSelectionRange(caret, caret);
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
          setSaved(true);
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
      className={`${cardStyles} flex flex-col gap-2.5 md:gap-4`}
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
          onFocus={() => {
            bodyTouched.current = true;
          }}
          value={body}
          onChange={(event) => changeBody(event.target.value)}
          rows={7}
          aria-invalid={Boolean(errors.body)}
          aria-describedby={`${id}-body-error`}
          className={`${inputStyles} leading-relaxed md:min-h-72`}
        />
      </Field>
      <VariableSettings
        body={body}
        enabled={variablesEnabled}
        onEnabledChange={setVariablesEnabled}
        onInsert={insertAtCursor}
        onAddHonorific={(name) => setBody(addHonorific(body, name))}
      />
      {body.trim() !== "" && (
        <details>
          <summary className="flex min-h-10 cursor-pointer items-center text-xs font-bold md:min-h-11 md:text-base md:font-medium">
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
      <p role="status" className="text-ink-sub text-xs empty:hidden md:text-sm">
        {breaksReset &&
          "本文を変えたため、部分コピーの区切りを自動に戻しました。"}
      </p>
      <p role="alert" className="text-danger text-xs empty:hidden md:text-sm">
        {errors.form}
      </p>
      <div className="flex gap-2 md:gap-3">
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
