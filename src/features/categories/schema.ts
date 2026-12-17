import { z } from "zod";
import { countCharacters } from "@/domain/text";

export const CATEGORY_NAME_MAX = 30;

export const categorySchema = z.object({
  name: z
    .string("カテゴリー名を入力してください。")
    .trim()
    .min(1, "カテゴリー名を入力してください。")
    .refine((value) => countCharacters(value) <= CATEGORY_NAME_MAX, {
      message: `カテゴリー名は${CATEGORY_NAME_MAX}文字以内で入力してください。`,
    }),
  parentId: z.uuid("親カテゴリーを選び直してください。").nullable(),
});

export type CategoryInput = z.input<typeof categorySchema>;
