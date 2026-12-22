"use client";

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
import { useAppNavigate, AppLink } from "@/components/app-navigation";
import { releaseGuard, useUnsavedChanges } from "@/components/leave-guard";
import { useToast } from "@/components/ui/toast";
import type { Category } from "@/domain/categories";
import { countCharacters } from "@/domain/text";
import {
  DEFAULT_HONORIFIC,
  moveHonorificToSetting,
} from "@/domain/variables";
import { CategoryOptions } from "@/features/categories/category-options";
import { SAVE_FAILED } from "@/lib/action-result";
import { saveTemplate } from "./actions";
import { BlockEditor } from "./block-editor";
import type { Template } from "./queries";
import { BODY_MAX, type TemplateInput } from "./schema";
import { VariableSettings } from "./variable-settings";

type Props = { template?: Template; categories: Category[] };
type Errors = Partial<Record<"title" | "body" | "categoryId" | "form", string>>;

export function TemplateForm({ template, categories }: Props) {
  // 以前の定型文の「{名前}様」は、本文から敬称の設定に移して表示する（できあがる文章は同じ）。
  const [start] = useState(() =>
    template?.variablesEnabled
      ? moveHonorificToSetting(template.body, template.honorific)
      : {
          body: template?.body ?? "",
          honorific: template?.honorific ?? DEFAULT_HONORIFIC,
        },
  );
  const [title, setTitle] = useState(template?.title ?? "");
  const [body, setBody] = useState(start.body);
  const [honorific, setHonorific] = useState(start.honorific);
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
  const go = useAppNavigate();
  const toast = useToast();
  const id = useId();
  const returnTo = template ? (`/templates/${template.id}` as const) : "/";

  const initial = {
    title: template?.title ?? "",
    body: start.body,
    honorific: start.honorific,
    categoryId: template?.categoryId ?? "",
    variablesEnabled: template?.variablesEnabled ?? false,
    blockBreaks: template?.blockBreaks ?? null,
  };
  const dirty =
    !saved &&
    (title !== initial.title ||
      body !== initial.body ||
      honorific !== initial.honorific ||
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
          honorific: honorific as TemplateInput["honorific"],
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
            setHonorific(DEFAULT_HONORIFIC);
            setBlockBreaks(null);
            setBreaksReset(false);
          }
          toast("保存しました");
          // 見張りの履歴を外してから移動する（外す前に移ると、履歴の形が崩れる）。
          await releaseGuard();
          go(returnTo);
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
        honorific={honorific}
        onHonorificChange={setHonorific}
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
        <AppLink
          href={returnTo}
          confirmLeave={false}
          className={`${buttonStyles.secondary} flex-1`}
        >
          キャンセル
        </AppLink>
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
