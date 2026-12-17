"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { STARTERS } from "@/domain/starter-templates";
import { requireUser } from "@/features/auth/queries";
import { getCategories } from "@/features/categories/queries";
import { SAVE_FAILED, type ActionResult } from "@/lib/action-result";
import { createSessionClient } from "@/lib/supabase/session-client";

type NewCategory = {
  id: string;
  parent_id: string | null;
  name: string;
  sort_order: number;
};

/** 選んだ用途の例文を、カテゴリーと一緒に登録する。同じ名前のカテゴリーがあれば使う。 */
export async function addStarters(keys: string[]): Promise<ActionResult> {
  await requireUser();
  const parsed = z.array(z.string()).max(STARTERS.length).safeParse(keys);
  const starters = STARTERS.filter(
    ({ key }) => parsed.success && parsed.data.includes(key),
  );
  if (starters.length === 0) {
    return { ok: false, formError: "用途を1つ以上選んでください。" };
  }

  const existing = await getCategories();
  const added: NewCategory[] = [];
  const findOrAdd = (name: string, parentId: string | null): string => {
    const found =
      existing.find((c) => c.name === name && c.parentId === parentId) ??
      added.find((c) => c.name === name && c.parent_id === parentId);
    if (found) return found.id;
    const id = randomUUID();
    const sort_order = existing.length + added.length + 1;
    added.push({ id, parent_id: parentId, name, sort_order });
    return id;
  };

  const templates = starters.flatMap((starter) => {
    const parentId = findOrAdd(starter.name, null);
    return starter.templates.map((template) => ({
      title: template.title,
      body: template.body,
      category_id: findOrAdd(template.category, parentId),
      variables_enabled: template.variablesEnabled ?? false,
    }));
  });

  const supabase = await createSessionClient();
  // 子は親の登録後でないと追加できないため、階層ごとに登録する。
  const levels = [
    added.filter((c) => c.parent_id === null),
    added.filter((c) => c.parent_id !== null),
  ];
  let error = null;
  for (const rows of levels) {
    if (!error && rows.length > 0) {
      ({ error } = await supabase.from("categories").insert(rows));
    }
  }
  if (!error) ({ error } = await supabase.from("templates").insert(templates));

  if (error) {
    console.error("addStarters:", error.code);
    // 途中で失敗したときは、今回追加したカテゴリーだけを子から順に取り消す。
    for (const rows of levels.toReversed()) {
      await supabase
        .from("categories")
        .delete()
        .in(
          "id",
          rows.map((c) => c.id),
        );
    }
    return { ok: false, formError: SAVE_FAILED };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}
