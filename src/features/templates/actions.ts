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
import { idSchema, templateSchema, type TemplateInput } from "./schema";

/** 定型文を保存する。idがnullなら新規登録。 */
export async function saveTemplate(
  id: string | null,
  input: TemplateInput,
): Promise<ActionResult<"title" | "body" | "categoryId">> {
  await requireUser();
  const parsed = templateSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  if (id !== null && !idSchema.safeParse(id).success) {
    return { ok: false, formError: SAVE_FAILED };
  }

  const { title, body, categoryId } = parsed.data;
  const values = { title, body, category_id: categoryId };
  const supabase = await createSessionClient();
  const table = supabase.from("templates");
  const { data, error } =
    id === null
      ? await table.insert(values).select("id")
      : await table.update(values).eq("id", id).select("id");

  if (error?.code === "23503") {
    return {
      ok: false,
      fieldErrors: {
        categoryId: ["このカテゴリーは削除されています。選び直してください。"],
      },
    };
  }
  if (error) {
    console.error("saveTemplate:", error.code);
    return { ok: false, formError: SAVE_FAILED };
  }
  if (data.length === 0) {
    return {
      ok: false,
      formError:
        "この定型文はすでに削除されています。必要な場合は、本文を控えて新規登録してください。",
    };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteTemplate(id: string): Promise<ActionResult> {
  await requireUser();
  if (!idSchema.safeParse(id).success) {
    return { ok: false, formError: DELETE_FAILED };
  }
  const supabase = await createSessionClient();
  const { error } = await supabase.from("templates").delete().eq("id", id);
  if (error) {
    console.error("deleteTemplate:", error.code);
    return { ok: false, formError: DELETE_FAILED };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}
