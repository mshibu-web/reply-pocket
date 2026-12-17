-- V1：お気に入り・使用日時・変数入力・手動ブロック分割・カテゴリーの並び替え。
-- 既存の行には既定値が入り、既存のデータは変わらない。

alter table public.templates
  add column is_favorite boolean not null default false,
  add column last_used_at timestamptz,
  add column variables_enabled boolean not null default false,
  -- 手動で決めた区切り。新しいブロックが始まる行の番号（0始まり）。nullは空行で自動分割
  add column block_breaks integer[]
    check (cardinality(block_breaks) <= 5000 and array_position(block_breaks, null) is null);

grant insert (variables_enabled, block_breaks),
  update (is_favorite, last_used_at, variables_enabled, block_breaks)
  on public.templates to authenticated;

-- 渡した順番に並べる。本人の権限で動くため、RLSにより他人のカテゴリーは変わらない
create function public.reorder_categories(ids uuid[]) returns void
language sql security invoker set search_path = '' as $$
  update public.categories c
    set sort_order = o.position
    from unnest(ids) with ordinality as o (id, position)
    where c.id = o.id;
$$;

revoke execute on function public.reorder_categories(uuid[]) from public, anon;
grant execute on function public.reorder_categories(uuid[]) to authenticated;
