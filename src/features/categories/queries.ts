import "server-only";
import { cache } from "react";
import type { Category } from "@/domain/categories";
import { requireUser } from "@/features/auth/queries";
import { createSessionClient } from "@/lib/supabase/session-client";

/** 本人のカテゴリーを、並び順どおりに返す。 */
export const getCategories = cache(async (): Promise<Category[]> => {
  await requireUser();
  const supabase = await createSessionClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id, name, parent_id, sort_order")
    .order("sort_order")
    .order("created_at")
    .order("id");
  if (error) throw new Error(`categories: ${error.code}`);
  return data.map(({ id, name, parent_id, sort_order }) => ({
    id,
    name,
    parentId: parent_id,
    sortOrder: sort_order,
  }));
});
