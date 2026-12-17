/** 保存・削除などのServer Actionの結果。 */
export type ActionResult<Field extends string = never> =
  | { ok: true }
  | {
      ok: false;
      fieldErrors?: Partial<Record<Field, string[]>>;
      formError?: string;
    };

export const SAVE_FAILED =
  "保存できませんでした。通信状況を確認して、もう一度お試しください。";
export const DELETE_FAILED =
  "削除できませんでした。通信状況を確認して、もう一度お試しください。";
