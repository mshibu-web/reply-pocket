"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/features/auth/queries";
import {
  DELETE_FAILED,
  SAVE_FAILED,
  type ActionResult,
} from "@/lib/action-result";
import { createSessionClient } from "@/lib/supabase/session-client";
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

  const values = { name: parsed.data.name, parent_id: parsed.data.parentId };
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
