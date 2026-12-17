import "server-only";
import { cache } from "react";
import { requireUser } from "@/features/auth/queries";
import { createSessionClient } from "@/lib/supabase/session-client";
import { idSchema } from "./schema";

export type Template = {
  id: string;
  title: string;
  body: string;
  categoryId: string | null;
};

const COLUMNS = "id, title, body, category_id";
// APIが1回に返す件数の上限（supabase/config.jsonc の max_rows と同じ）。
const PAGE_SIZE = 1000;

type Row = {
  id: string;
  title: string;
  body: string;
  category_id: string | null;
};

const toTemplate = ({ category_id, ...row }: Row): Template => ({
  ...row,
  categoryId: category_id,
});

/** 本人の定型文を、更新の新しい順にすべて返す。 */
export const getTemplates = cache(async (): Promise<Template[]> => {
  await requireUser();
  const supabase = await createSessionClient();
  const rows: Row[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("templates")
      .select(COLUMNS)
      .order("updated_at", { ascending: false })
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
