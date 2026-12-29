-- Conteúdo das páginas, independente das capas e dos cartões da home.
create table public.category_pages (
  page_key text primary key,
  category_id uuid unique references public.categories(id) on delete cascade,
  description text not null default '' check (length(description) <= 1800),
  desktop text not null default '',
  mobile text not null default '',
  show_banner boolean not null default true,
  greeting text not null default '' check (length(greeting) <= 240),
  seo_title text not null default '' check (length(seo_title) <= 90),
  seo_description text not null default '' check (length(seo_description) <= 200),
  check ((category_id is null and page_key in ('all','new'))
      or (category_id is not null and page_key = category_id::text))
);
alter table public.category_pages enable row level security;
revoke all on public.category_pages from public, anon, authenticated;
grant select on public.category_pages to anon, authenticated;
grant insert, update on public.category_pages to authenticated;
create policy read_pages on public.category_pages for select to anon, authenticated
  using (category_id is null or exists (
    select 1 from public.categories c where c.id = category_id and c.is_visible is not false
  ));
create policy manage_pages on public.category_pages for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
