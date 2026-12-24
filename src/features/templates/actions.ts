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
import { getTemplate } from "./queries";
import {
  idSchema,
  templateSchema,
  TITLE_MAX,
  type TemplateInput,
} from "./schema";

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

  const values = {
    title: parsed.data.title,
    body: parsed.data.body,
    category_id: parsed.data.categoryId,
    variables_enabled: parsed.data.variablesEnabled,
    honorific: parsed.data.honorific,
    block_breaks: parsed.data.blockBreaks,
  };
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

export async function setFavorite(
  id: string,
  isFavorite: boolean,
): Promise<ActionResult> {
  await requireUser();
  const parsed = z
    .object({ id: idSchema, isFavorite: z.boolean() })
    .safeParse({ id, isFavorite });
  if (!parsed.success) return { ok: false, formError: SAVE_FAILED };

  const supabase = await createSessionClient();
  const { error } = await supabase
    .from("templates")
    .update({ is_favorite: parsed.data.isFavorite })
    .eq("id", parsed.data.id);
  if (error) {
    console.error("setFavorite:", error.code);
    return { ok: false, formError: SAVE_FAILED };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

/** コピーした日時を記録する。コピーは済んでいるため、失敗しても画面には知らせない。 */
export async function recordUse(id: string): Promise<void> {
  await requireUser();
  if (!idSchema.safeParse(id).success) return;
  const supabase = await createSessionClient();
  const { error } = await supabase
    .from("templates")
    .update({ last_used_at: new Date().toISOString() })
    .eq("id", id);
  if (error) console.error("recordUse:", error.code);
  else revalidatePath("/", "layout");
}

/** 定型文を複製し、複製した定型文のIDを返す。失敗したときはnull。 */
export async function duplicateTemplate(id: string): Promise<string | null> {
  const source = await getTemplate(id);
  if (!source) return null;

  const suffix = " のコピー";
  const title =
    Array.from(source.title)
      .slice(0, TITLE_MAX - suffix.length)
      .join("") + suffix;
  const supabase = await createSessionClient();
  const { data, error } = await supabase
    .from("templates")
    .insert({
      title,
      body: source.body,
      category_id: source.categoryId,
      variables_enabled: source.variablesEnabled,
      honorific: source.honorific,
      block_breaks: source.blockBreaks,
    })
    .select("id")
    .single();
  if (error) {
    console.error("duplicateTemplate:", error.code);
    return null;
  }
  revalidatePath("/", "layout");
  return data.id;
}

/** 定型文を、渡した順番に並べる。 */
export async function reorderTemplates(ids: string[]): Promise<ActionResult> {
  await requireUser();
  const parsed = z.array(z.uuid()).min(1).max(10_000).safeParse(ids);
  if (!parsed.success || new Set(parsed.data).size !== parsed.data.length) {
    return { ok: false, formError: SAVE_FAILED };
  }
  const supabase = await createSessionClient();
  const { error } = await supabase.rpc("reorder_templates", {
    ids: parsed.data,
  });
  if (error) {
    console.error("reorderTemplates:", error.code);
    return { ok: false, formError: SAVE_FAILED };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}
