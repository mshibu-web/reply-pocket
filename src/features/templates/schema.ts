import { z } from "zod";
import { countCharacters, normalizeNewlines } from "@/domain/text";

export const TITLE_MAX = 100;
export const BODY_MAX = 5000;

export const templateSchema = z.object({
  title: z
    .string("タイトルを入力してください。")
    .trim()
    .min(1, "タイトルを入力してください。")
    .refine((value) => countCharacters(value) <= TITLE_MAX, {
      message: `タイトルは${TITLE_MAX}文字以内で入力してください。`,
    }),
  // 原文を維持するため、前後の空白や空行を取り除かない。
  body: z
    .string("本文を入力してください。")
    .transform(normalizeNewlines)
    .refine((value) => value.trim() !== "", {
      message: "本文を入力してください。",
    })
    .refine((value) => countCharacters(value) <= BODY_MAX, {
      message: `本文は${BODY_MAX.toLocaleString()}文字以内で入力してください。`,
    }),
  categoryId: z.uuid("カテゴリーを選び直してください。").nullable(),
  variablesEnabled: z.boolean().default(false),
  /** 手動の区切り（行の番号）。nullなら空行で自動分割する。 */
  blockBreaks: z
    .array(z.int().min(0).max(BODY_MAX))
    .max(BODY_MAX)
    .nullable()
    .default(null),
});

export type TemplateInput = z.input<typeof templateSchema>;
export const idSchema = z.uuid();
