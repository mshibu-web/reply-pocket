"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition, type FormEvent } from "react";
import { Field } from "@/components/ui/field";
import { buttonStyles, cardStyles, inputStyles } from "@/components/ui/styles";
import { useToast } from "@/components/ui/toast";
import type { Category } from "@/domain/categories";
import { countCharacters } from "@/domain/text";
import { CategoryOptions } from "@/features/categories/category-options";
import { SAVE_FAILED } from "@/lib/action-result";
import { saveTemplate } from "./actions";
import type { Template } from "./queries";
import { BODY_MAX } from "./schema";

type Props = { template?: Template; categories: Category[] };
type Errors = Partial<Record<"title" | "body" | "categoryId" | "form", string>>;

export function TemplateForm({ template, categories }: Props) {
  const [title, setTitle] = useState(template?.title ?? "");
  const [body, setBody] = useState(template?.body ?? "");
  const [categoryId, setCategoryId] = useState(template?.categoryId ?? "");
  const [errors, setErrors] = useState<Errors>({});
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const toast = useToast();
  const id = useId();
  const returnTo = template ? (`/templates/${template.id}` as const) : "/";

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setErrors({});
    startTransition(async () => {
      try {
        const result = await saveTemplate(template?.id ?? null, {
          title,
          body,
          categoryId: categoryId || null,
        });
        if (result.ok) {
          if (!template) {
            // 登録後に「戻る」で開いたとき、同じ内容を二重に登録しないようにする。
            setTitle("");
            setBody("");
            setCategoryId("");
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
          value={body}
          onChange={(event) => setBody(event.target.value)}
          rows={12}
          aria-invalid={Boolean(errors.body)}
          aria-describedby={`${id}-body-error`}
          className={`${inputStyles} leading-relaxed`}
        />
      </Field>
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
