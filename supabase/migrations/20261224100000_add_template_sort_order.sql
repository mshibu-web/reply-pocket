-- 定型文の並び替え。並べた順番を保存し、別の端末でも同じ順番にする。
-- 既存の行には、これまでの表示と同じ順番（お気に入りが上 → 更新の新しい順）の番号を入れる。
-- タイトル・本文は変えないため、更新日時のトリガーは動かない。

alter table public.templates add column sort_order integer;

update public.templates t
  set sort_order = o.position
  from (
    select id, row_number() over (
      partition by user_id
      order by is_favorite desc, updated_at desc, id
    ) as position
    from public.templates
  ) o
  where t.id = o.id;

-- 並び順：番号のないもの（新しく登録したもの）を先頭にし、その中は登録の新しい順
create index templates_user_sort_idx
  on public.templates (user_id, sort_order nulls first, created_at desc);

grant update (sort_order) on public.templates to authenticated;

-- 渡した順番に並べる。本人の権限で動くため、RLSにより他人の定型文は変わらない
create function public.reorder_templates(ids uuid[]) returns void
language sql security invoker set search_path = '' as $$
  update public.templates t
    set sort_order = o.position
    from unnest(ids) with ordinality as o (id, position)
    where t.id = o.id;
$$;

revoke execute on function public.reorder_templates(uuid[]) from public, anon;
grant execute on function public.reorder_templates(uuid[]) to authenticated;
