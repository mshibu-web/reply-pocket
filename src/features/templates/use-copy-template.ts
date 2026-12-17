"use client";

import { useCopy } from "@/components/ui/copy-provider";
import { recordUse } from "./actions";

/** 定型文の文章をコピーし、成功したら使用日時を裏で記録する。 */
export function useCopyTemplate() {
  const copy = useCopy();
  return async (id: string, text: string, message: string) => {
    if (!(await copy(text, message))) return;
    // 記録に失敗しても、コピーは済んでいるため知らせない。
    recordUse(id).catch(() => {});
  };
}
