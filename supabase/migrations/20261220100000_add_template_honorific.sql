-- 差し替えた名前の後ろに付ける敬称。定型文ごとに持つ。空文字は「なし」。
-- 既存の行は既定値の「様」になる。本文はそのままで、本文の「{名前}」の直後に
-- 敬称が書かれている箇所には付けない（画面側で判断）ため、「様様」にはならない。
alter table public.templates
  add column honorific text not null default '様'
    check (char_length(honorific) <= 10);

grant insert (honorific), update (honorific) on public.templates to authenticated;
