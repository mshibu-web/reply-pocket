import "server-only";
import { cache } from "react";
import { requireUser } from "@/features/auth/queries";
import { createSessionClient } from "@/lib/supabase/session-client";
import type { Tables } from "@/types/database.types";
import { idSchema } from "./schema";

export type Template = {
  id: string;
  title: string;
  body: string;
  categoryId: string | null;
  isFavorite: boolean;
  lastUsedAt: string | null;
  variablesEnabled: boolean;
  /** 名前の後ろに付ける敬称。空文字は「なし」。 */
  honorific: string;
  /** 手動の区切り（行の番号）。nullなら空行で自動分割する。 */
  blockBreaks: number[] | null;
};

const COLUMNS =
  "id, title, body, category_id, is_favorite, last_used_at, variables_enabled, honorific, block_breaks";
// APIが1回に返す件数の上限（supabase/config.jsonc の max_rows と同じ）。
const PAGE_SIZE = 1000;

type Row = Pick<
  Tables<"templates">,
  | "id"
  | "title"
  | "body"
  | "category_id"
  | "is_favorite"
  | "last_used_at"
  | "variables_enabled"
  | "honorific"
  | "block_breaks"
>;

const toTemplate = (row: Row): Template => ({
  id: row.id,
  title: row.title,
  body: row.body,
  categoryId: row.category_id,
  isFavorite: row.is_favorite,
  lastUsedAt: row.last_used_at,
  variablesEnabled: row.variables_enabled,
  honorific: row.honorific,
  blockBreaks: row.block_breaks,
});

/**
 * 本人の定型文を、利用者が並べた順番ですべて返す。
 * 番号のないもの（並べた後に登録・複製したもの）を先頭にし、その中は登録の新しい順。
 */
export const getTemplates = cache(async (): Promise<Template[]> => {
  await requireUser();
  const supabase = await createSessionClient();
  const rows: Row[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("templates")
      .select(COLUMNS)
      .order("sort_order", { ascending: true, nullsFirst: true })
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw new Error(`templates: ${error.code}`);
    rows.push(...data);
    if (data.length < PAGE_SIZE) return rows.map(toTemplate);
  }
});

/** 本人の定型文を1件返す。ない場合と、他人のものの場合はnull。 */
export async function getTemplate(id: string): Promise<Template | null> {
  await requireUser();
  if (!idSchema.safeParse(id).success) return null;
  const supabase = await createSessionClient();
  const { data, error } = await supabase
    .from("templates")
    .select(COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`template: ${error.code}`);
  return data && toTemplate(data);
}
