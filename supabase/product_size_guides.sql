create table public.product_size_guides (
  product_id uuid primary key references public.products(id) on delete cascade,
  measurements jsonb not null check (jsonb_typeof(measurements)='object' and octet_length(measurements::text) <= 64000)
);
alter table public.product_size_guides enable row level security;
revoke all on public.product_size_guides from public, anon, authenticated;
grant select on public.product_size_guides to anon, authenticated;
grant insert,update on public.product_size_guides to authenticated;
create policy visible_guides on public.product_size_guides for select to anon,authenticated
  using (exists (select 1 from public.products p where p.id=product_id));
create policy manage_guides on public.product_size_guides for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
