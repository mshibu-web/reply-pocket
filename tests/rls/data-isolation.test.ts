// クラウドのDBで、利用者ごとのデータ分離と制約を確認する。
// テスト用ユーザーA・Bの権限だけを使い、このテストが作った行だけを最後に削除する。
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import type { Database } from "@/types/database.types";

type Client = SupabaseClient<Database>;

function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`.env.local の ${name} が設定されていません。`);
  return value;
}

function connect(): Client {
  return createClient<Database>(
    env("NEXT_PUBLIC_SUPABASE_URL"),
    env("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}

async function signIn(user: "A" | "B") {
  const client = connect();
  const { data, error } = await client.auth.signInWithPassword({
    email: env(`TEST_USER_${user}_EMAIL`),
    password: env(`TEST_USER_${user}_PASSWORD`),
  });
  // 認証情報を出さないよう、エラーコードだけを示す。
  if (error) throw new Error(`ユーザー${user}のログインに失敗：${error.code}`);
  return { client, id: data.user.id };
}

const run = `RLS ${randomUUID().slice(0, 8)}`;
const BODY = "ご購入ありがとうございます😊👨‍👩‍👧\n\n\n　発送します　\n";
const anon = connect();
let a: Client, b: Client, aId: string, bId: string;
let parentId: string, childId: string, templateId: string;

beforeAll(async () => {
  ({ client: a, id: aId } = await signIn("A"));
  ({ client: b, id: bId } = await signIn("B"));
  expect(aId).not.toBe(bId);

  const parent = await a
    .from("categories")
    .insert({ name: `${run} 親` })
    .select()
    .single();
  expect(parent.error).toBeNull();
  expect(parent.data!.user_id).toBe(aId);
  parentId = parent.data!.id;

  const child = await a
    .from("categories")
    .insert({ name: `${run} 子`, parent_id: parentId })
    .select()
    .single();
  expect(child.error).toBeNull();
  childId = child.data!.id;

  const template = await a
    .from("templates")
    .insert({ title: run, body: BODY, category_id: childId })
    .select()
    .single();
  expect(template.error).toBeNull();
  templateId = template.data!.id;
});

afterAll(async () => {
  for (const client of [a, b]) {
    if (!client) continue;
    await client.from("templates").delete().like("title", `${run}%`);
    // 子を先に削除する。
    await client
      .from("categories")
      .delete()
      .like("name", `${run}%`)
      .not("parent_id", "is", null);
    await client.from("categories").delete().like("name", `${run}%`);
    const rest = await client
      .from("categories")
      .select("id")
      .like("name", `${run}%`);
    expect(rest.data).toEqual([]);
    await client.auth.signOut({ scope: "local" });
  }
});

describe("他の利用者（B）", () => {
  test("Aのデータを読めない", async () => {
    for (const table of ["categories", "templates"] as const) {
      const all = await b.from(table).select("user_id");
      expect(all.error).toBeNull();
      expect(all.data!.every((row) => row.user_id === bId)).toBe(true);
    }
    const one = await b.from("templates").select().eq("id", templateId);
    expect(one.data).toEqual([]);
  });

  test("Aのデータを更新・削除できない", async () => {
    const updated = await b
      .from("templates")
      .update({ title: "改ざん" })
      .eq("id", templateId)
      .select();
    expect(updated.data).toEqual([]);
    await b.from("templates").delete().eq("id", templateId);
    await b.from("categories").delete().eq("id", childId);

    const kept = await a.from("templates").select().eq("id", templateId).single();
    expect(kept.data).toMatchObject({ title: run, category_id: childId });
  });

  test("Aのカテゴリーを、定型文にも親にも指定できない", async () => {
    const template = await b
      .from("templates")
      .insert({ title: run, body: "x", category_id: childId });
    expect(template.error?.code).toBe("23503");
    const category = await b
      .from("categories")
      .insert({ name: `${run} B`, parent_id: parentId });
    expect(category.error?.code).toBe("23503");
  });

  test("所有者をAにした行を作れない", async () => {
    const { error } = await b
      .from("templates")
      .insert({ title: run, body: "x", user_id: aId });
    expect(error?.code).toBe("42501");
  });
});

describe("V1の列と並び替え", () => {
  test("本人は、お気に入り・使用日時・変数・区切りを保存できる", async () => {
    const values = {
      is_favorite: true,
      last_used_at: "2026-12-18T00:00:00+00:00",
      variables_enabled: true,
      block_breaks: [1, 3],
    };
    const { data, error } = await a
      .from("templates")
      .update(values)
      .eq("id", templateId)
      .select("is_favorite, last_used_at, variables_enabled, block_breaks")
      .single();
    expect(error).toBeNull();
    expect(data).toEqual(values);
  });

  test("他人のお気に入りと、カテゴリーの並び順は変えられない", async () => {
    const { data } = await b
      .from("templates")
      .update({ is_favorite: false })
      .eq("id", templateId)
      .select();
    expect(data).toEqual([]);

    const order = () =>
      a.from("categories").select("id, sort_order").eq("id", parentId).single();
    const before = await order();
    await b.rpc("reorder_categories", { ids: [childId, parentId] });
    expect((await order()).data).toEqual(before.data);
    await a.rpc("reorder_categories", { ids: [childId, parentId] });
    expect((await order()).data?.sort_order).toBe(2);

    const denied = await anon.rpc("reorder_categories", { ids: [parentId] });
    expect(denied.error?.code).toBe("42501");
  });
  // 本人の定型文の並びは変えない（開発者のデータがあるため）。他人と未ログインだけを確かめる。
  test("他人の定型文の並び順は変えられず、未ログインでは並び替えられない", async () => {
    const order = () =>
      a.from("templates").select("sort_order").eq("id", templateId).single();
    const before = await order();
    const result = await b.rpc("reorder_templates", { ids: [templateId] });
    expect(result.error).toBeNull();
    expect((await order()).data).toEqual(before.data);

    const denied = await anon.rpc("reorder_templates", { ids: [templateId] });
    expect(denied.error?.code).toBe("42501");
    const column = await b
      .from("templates")
      .insert({ title: run, body: "x", sort_order: 1 });
    expect(column.error?.code).toBe("42501");
  });
});

test("本人でも、所有者は変更できない", async () => {
  const { error } = await a
    .from("templates")
    .update({ user_id: bId })
    .eq("id", templateId);
  expect(error?.code).toBe("42501");
});

test("未ログインでは、読み書きとも権限エラーになる", async () => {
  for (const table of ["categories", "templates"] as const) {
    expect((await anon.from(table).select()).error?.code).toBe("42501");
  }
  const { error } = await anon
    .from("templates")
    .insert({ title: run, body: "x" });
  expect(error?.code).toBe("42501");
});

describe("本人（A）のデータの制約", () => {
  test("絵文字・空行・空白を、原文のまま保存する", async () => {
    const { data } = await a
      .from("templates")
      .select("body")
      .eq("id", templateId)
      .single();
    expect(data!.body).toBe(BODY);
  });

  test("3階層目と、同じ階層での同名を拒否する", async () => {
    const third = await a
      .from("categories")
      .insert({ name: `${run} 孫`, parent_id: childId });
    expect(third.error?.code).toBe("23514");
    const same = await a.from("categories").insert({ name: `${run} 親` });
    expect(same.error?.code).toBe("23505");
  });

  test("子がある親は削除できず、子を削除すると定型文は未分類で残る", async () => {
    const parent = await a.from("categories").delete().eq("id", parentId);
    expect(parent.error?.code).toBe("23503");
    const child = await a.from("categories").delete().eq("id", childId);
    expect(child.error).toBeNull();
    const { data } = await a
      .from("templates")
      .select("category_id, body")
      .eq("id", templateId)
      .single();
    expect(data).toEqual({ category_id: null, body: BODY });
  });
});
