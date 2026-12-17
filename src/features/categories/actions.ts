"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { Category } from "@/domain/categories";
import { requireUser } from "@/features/auth/queries";
import {
  DELETE_FAILED,
  SAVE_FAILED,
  type ActionResult,
} from "@/lib/action-result";
import { createSessionClient } from "@/lib/supabase/session-client";
import { getCategories } from "./queries";
import { categorySchema, type CategoryInput } from "./schema";

type SaveResult = ActionResult<"name" | "parentId">;

/** DBの制約の違反を、画面に表示する文言に変換する。 */
function toSaveError(code: string): SaveResult {
  switch (code) {
    case "23505":
      return {
        ok: false,
        fieldErrors: { name: ["同じ名前のカテゴリーがすでにあります。"] },
      };
    case "23503":
      return {
        ok: false,
        fieldErrors: {
          parentId: ["親カテゴリーが削除されています。選び直してください。"],
        },
      };
    case "23514":
      return {
        ok: false,
        fieldErrors: { parentId: ["カテゴリーは2階層までです。"] },
      };
    default:
      console.error("saveCategory:", code);
      return { ok: false, formError: SAVE_FAILED };
  }
}

function nextSortOrder(categories: Category[], parentId: string | null) {
  const orders = categories
    .filter((item) => item.parentId === parentId)
    .map((item) => item.sortOrder);
  return Math.max(0, ...orders) + 1;
}

/** カテゴリーを保存する。idがnullなら新規登録。 */
export async function saveCategory(
  id: string | null,
  input: CategoryInput,
): Promise<SaveResult> {
  await requireUser();
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  if (id !== null && !z.uuid().safeParse(id).success) {
    return { ok: false, formError: SAVE_FAILED };
  }

  const { name, parentId } = parsed.data;
  const categories = await getCategories();
  const moved =
    categories.find((item) => item.id === id)?.parentId !== parentId;
  const values = {
    name,
    parent_id: parentId,
    // 追加したときと、別の親に移したときは、いちばん後ろに置く。
    ...(moved && { sort_order: nextSortOrder(categories, parentId) }),
  };
  const supabase = await createSessionClient();
  const table = supabase.from("categories");
  const { data, error } =
    id === null
      ? await table.insert(values).select("id")
      : await table.update(values).eq("id", id).select("id");

  if (error) return toSaveError(error.code);
  if (data.length === 0) {
    return { ok: false, formError: "このカテゴリーはすでに削除されています。" };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

/** カテゴリーを削除する。中の定型文は、DBの制約で「未分類」になる。 */
export async function deleteCategory(id: string): Promise<ActionResult> {
  await requireUser();
  if (!z.uuid().safeParse(id).success) {
    return { ok: false, formError: DELETE_FAILED };
  }
  const supabase = await createSessionClient();
  const { error } = await supabase.from("categories").delete().eq("id", id);
  if (error?.code === "23503") {
    return {
      ok: false,
      formError:
        "子カテゴリーがあるため削除できません。先に子カテゴリーを削除するか、別の親に移してください。",
    };
  }
  if (error) {
    console.error("deleteCategory:", error.code);
    return { ok: false, formError: DELETE_FAILED };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

/** 同じ階層のカテゴリーを、渡した順番に並べる。 */
export async function reorderCategories(ids: string[]): Promise<ActionResult> {
  await requireUser();
  const parsed = z.array(z.uuid()).min(1).max(1000).safeParse(ids);
  if (!parsed.success) return { ok: false, formError: SAVE_FAILED };

  const supabase = await createSessionClient();
  const { error } = await supabase.rpc("reorder_categories", {
    ids: parsed.data,
  });
  if (error) {
    console.error("reorderCategories:", error.code);
    return { ok: false, formError: SAVE_FAILED };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}
