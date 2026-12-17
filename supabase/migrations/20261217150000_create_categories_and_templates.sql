-- カテゴリーと定型文。利用者ごとのデータ分離は、RLS・列単位のGRANT・複合外部キーで保証する。

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  parent_id uuid,
  name text not null check (char_length(name) between 1 and 30 and btrim(name) <> ''),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- 複合外部キーの参照先
  unique (id, user_id),
  -- 同じ階層での名前の重複を防ぐ（親カテゴリー同士も対象）
  constraint categories_name_unique unique nulls not distinct (user_id, parent_id, name),
  -- 他人のカテゴリーを親にできない。子がある親は削除できない
  constraint categories_parent_fkey foreign key (parent_id, user_id)
    references public.categories (id, user_id) on delete no action
);

create index categories_parent_idx on public.categories (parent_id, user_id);

create table public.templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  category_id uuid,
  title text not null check (char_length(title) between 1 and 100 and btrim(title) <> ''),
  -- 原文のまま保存する。改行はLFに統一する
  body text not null check (char_length(body) between 1 and 5000 and position(E'\r' in body) = 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- 他人のカテゴリーを指定できない。カテゴリーを削除すると「未分類」になる
  constraint templates_category_fkey foreign key (category_id, user_id)
    references public.categories (id, user_id) on delete set null (category_id)
);

create index templates_user_updated_idx on public.templates (user_id, updated_at desc);
create index templates_category_idx on public.templates (category_id, user_id);

-- カテゴリーは最大2階層
create function public.enforce_category_depth() returns trigger
language plpgsql set search_path = '' as $$
declare
  grandparent_id uuid;
begin
  if new.parent_id is null then
    return new;
  end if;

  -- 同時に操作されても3階層にならないよう、親の行をロックして確認する
  select c.parent_id into grandparent_id
    from public.categories c where c.id = new.parent_id for update;

  if grandparent_id is not null
    or new.parent_id = new.id
    or exists (select 1 from public.categories c where c.parent_id = new.id)
  then
    raise exception 'category_depth_exceeded' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger categories_enforce_depth
  before insert or update of parent_id on public.categories
  for each row execute function public.enforce_category_depth();

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger categories_set_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

-- カテゴリーの削除で「未分類」になっただけのときは、更新日時を変えない
create trigger templates_set_updated_at
  before update on public.templates
  for each row
  when ((old.title, old.body) is distinct from (new.title, new.body))
  execute function public.set_updated_at();

revoke execute on function public.enforce_category_depth() from public, anon, authenticated;
revoke execute on function public.set_updated_at() from public, anon, authenticated;

-- 権限：未ログイン（anon）には何も許可しない。user_id と日時は本人も書き込めない
revoke all on public.categories, public.templates from anon, authenticated;
grant select, delete on public.categories, public.templates to authenticated;
grant insert (id, parent_id, name, sort_order), update (parent_id, name, sort_order)
  on public.categories to authenticated;
grant insert (id, category_id, title, body), update (category_id, title, body)
  on public.templates to authenticated;

-- RLS：本人の行だけ
alter table public.categories enable row level security;
alter table public.templates enable row level security;

create policy "本人だけが読める" on public.categories
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "本人だけが追加できる" on public.categories
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "本人だけが更新できる" on public.categories
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "本人だけが削除できる" on public.categories
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "本人だけが読める" on public.templates
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "本人だけが追加できる" on public.templates
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "本人だけが更新できる" on public.templates
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "本人だけが削除できる" on public.templates
  for delete to authenticated using ((select auth.uid()) = user_id);
