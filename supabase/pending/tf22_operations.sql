-- APPLY ONLY AFTER APPROVAL, TO A VERIFIED BACKUP/TEST PROJECT FIRST.
-- No production change is required for the development preview.
begin;
alter table public.products add column if not exists composition text;
alter table public.products add column if not exists care_instructions text;
alter table public.products add column if not exists size_guide text;

-- Existing admins have SELECT on their own row and the function has an empty search path.
alter policy admins_read_self on public.admins using (user_id=(select auth.uid()));
alter function public.is_admin() security invoker;
create index if not exists tf_products_category_idx on public.products(category_id);
create index if not exists tf_variants_product_idx on public.product_variants(product_id);
-- Authenticated admin & customer visibility are already protected by RLS. Combine
-- overlapping SELECT rules without granting more access to anonymous customers.
drop policy if exists categories_admin_read_all on public.categories;
drop policy if exists categories_auth_read on public.categories;
create policy categories_auth_read on public.categories for select to authenticated
using ((select public.is_admin()) or is_visible=true);
alter policy categories_public_read_visible on public.categories to anon;
drop policy if exists products_admin_read_all on public.products;
drop policy if exists products_auth_read on public.products;
create policy products_auth_read on public.products for select to authenticated
using ((select public.is_admin()) or (status in ('available','sold_out') and exists(select 1 from public.categories c where c.id=category_id and c.is_visible)));
alter policy products_public_read on public.products to anon;
drop policy if exists variants_admin_read_all on public.product_variants;
drop policy if exists variants_auth_read on public.product_variants;
create policy variants_auth_read on public.product_variants for select to authenticated
using ((select public.is_admin()) or exists(select 1 from public.products p join public.categories c on c.id=p.category_id where p.id=product_id and p.status in ('available','sold_out') and c.is_visible));
alter policy variants_public_read on public.product_variants to anon;
drop policy if exists media_admin_read_all on public.product_media;
drop policy if exists media_auth_read on public.product_media;
create policy media_auth_read on public.product_media for select to authenticated
using ((select public.is_admin()) or exists(select 1 from public.products p join public.categories c on c.id=p.category_id where p.id=product_id and p.status in ('available','sold_out') and c.is_visible));
alter policy media_public_read on public.product_media to anon;

create table if not exists public.tf_orders (
 id uuid primary key default gen_random_uuid(),
 reference text check (length(reference)<=80),
 status text not null default 'confirmed' check (status='confirmed'),
 created_at timestamptz not null default now(),
 total numeric(12,2) not null check(total>=0),
 items jsonb not null check(jsonb_typeof(items)='array' and jsonb_array_length(items)>0),
 actor uuid default auth.uid()
);
create unique index if not exists tf_orders_reference_unique on public.tf_orders(reference) where reference is not null;
create index if not exists tf_orders_created_idx on public.tf_orders(created_at desc);
alter table public.tf_orders enable row level security;
revoke all on public.tf_orders from public,anon,authenticated;
grant select,insert on public.tf_orders to authenticated;
drop policy if exists tf_orders_read on public.tf_orders;
create policy tf_orders_read on public.tf_orders for select to authenticated using ((select public.is_admin()));
drop policy if exists tf_orders_insert on public.tf_orders;
create policy tf_orders_insert on public.tf_orders for insert to authenticated with check ((select public.is_admin()) and actor=(select auth.uid()));

create table if not exists public.tf_catalog_history (
 id uuid primary key default gen_random_uuid(),
 product_name text not null,
 action text not null,
 changes jsonb not null default '{}',
 actor uuid,
 created_at timestamptz not null default now()
);
create index if not exists tf_history_created_idx on public.tf_catalog_history(created_at desc);
alter table public.tf_catalog_history enable row level security;
revoke all on public.tf_catalog_history from public,anon,authenticated;
grant select on public.tf_catalog_history to authenticated;
drop policy if exists tf_history_read on public.tf_catalog_history;
create policy tf_history_read on public.tf_catalog_history for select to authenticated using ((select public.is_admin()));

create schema if not exists tf_private;
revoke all on schema tf_private from public,anon,authenticated;
create or replace function tf_private.log_catalog_change() returns trigger
language plpgsql security definer set search_path='' as $$
declare old_row jsonb := '{}'; new_row jsonb := '{}'; diff jsonb; pname text; pid uuid;
begin
 if TG_OP<>'INSERT' then old_row=to_jsonb(old); end if;
 if TG_OP<>'DELETE' then new_row=to_jsonb(new); end if;
 if TG_TABLE_NAME='products' then
  pname=coalesce(new_row->>'name',old_row->>'name');
 else
  pid=coalesce(new_row->>'product_id',old_row->>'product_id')::uuid;
  select name into pname from public.products where id=pid;
  pname=coalesce(pname,'Produto removido')||' · '||coalesce(new_row->>'size',old_row->>'size','')||' '||coalesce(new_row->>'color',old_row->>'color','');
 end if;
 select coalesce(jsonb_object_agg(k,jsonb_build_object('old',old_row->k,'new',new_row->k)),'{}'::jsonb) into diff
 from unnest(array['name','description','price','status','is_new','composition','care_instructions','size_guide','size','color','active','stock_quantity','category_id']) k
 where old_row->k is distinct from new_row->k;
 if diff<>'{}'::jsonb then
  insert into public.tf_catalog_history(product_name,action,changes,actor)
  values(coalesce(pname,'Produto'),case TG_OP when 'INSERT' then 'Cadastro' when 'DELETE' then 'Remoção' else 'Edição' end,diff,auth.uid());
 end if;
 if TG_OP='DELETE' then return old; else return new; end if;
end $$;
revoke all on function tf_private.log_catalog_change() from public,anon,authenticated;
drop trigger if exists tf_products_history on public.products;
create trigger tf_products_history after insert or update or delete on public.products for each row execute function tf_private.log_catalog_change();
drop trigger if exists tf_variants_history on public.product_variants;
create trigger tf_variants_history after insert or update or delete on public.product_variants for each row execute function tf_private.log_catalog_change();

-- Update only explicitly edited fields, preserving existing variant IDs and counts.
create or replace function public.tf_save_variants(p_product uuid,p_rows jsonb)
returns void language plpgsql security invoker set search_path='' as $$
declare r jsonb; v public.product_variants%rowtype; rid uuid; amount integer; new_size text; new_color text; enabled boolean;
begin
 if not public.is_admin() then raise exception 'Acesso administrativo necessário'; end if;
 if jsonb_typeof(p_rows) is distinct from 'array' or jsonb_array_length(p_rows)>500 then raise exception 'Variantes inválidas'; end if;
 perform 1 from public.products where id=p_product for update;
 if not found then raise exception 'Produto não encontrado'; end if;
 for r in select value from jsonb_array_elements(p_rows) loop
  rid=nullif(r->>'id','')::uuid;
  new_size=nullif(trim(r->>'size'),''); new_color=nullif(trim(r->>'color'),'');
  enabled=coalesce((r->>'active')::boolean,true);
  amount=(r->>'stock_quantity')::integer;
  if amount<0 or amount>1000000 then raise exception 'Quantidade inválida'; end if;
  if rid is null then
   if exists(select 1 from public.product_variants where product_id=p_product and lower(coalesce(size,''))=lower(coalesce(new_size,'')) and lower(coalesce(color,''))=lower(coalesce(new_color,''))) then raise exception 'Combinação já cadastrada. Atualize a página.'; end if;
   insert into public.product_variants(product_id,size,color,stock_quantity,active) values(p_product,new_size,new_color,amount,enabled);
  else
   select * into v from public.product_variants where product_id=p_product and id=rid for update;
   if not found then raise exception 'Variante não encontrada. Atualize a página.'; end if;
   if coalesce((r->>'stock_changed')::boolean,false) and v.stock_quantity is distinct from (r->>'expected_stock')::integer then raise exception 'Estoque mudou. Atualize a página.'; end if;
   update public.product_variants set size=new_size,color=new_color,active=enabled,
     stock_quantity=case when coalesce((r->>'stock_changed')::boolean,false) then amount else v.stock_quantity end
    where id=rid and product_id=p_product;
  end if;
 end loop;
end $$;
revoke all on function public.tf_save_variants(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.tf_save_variants(uuid,jsonb) to authenticated;

-- Staff confirms WhatsApp sales. All prices and known stock are verified in one transaction.
-- Unknown inventory is never invented or deducted. No customer personal data is stored.
create or replace function public.tf_register_sale(p_items jsonb,p_reference text,p_allow_unknown boolean default false)
returns uuid language plpgsql security invoker set search_path='' as $$
declare ln record; p public.products%rowtype; v public.product_variants%rowtype;
 items jsonb:='[]'; total numeric(12,2):=0; result_id uuid; known boolean;
begin
 if not public.is_admin() then raise exception 'Acesso administrativo necessário'; end if;
 if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items)=0 or jsonb_array_length(p_items)>100 then raise exception 'Pedido inválido'; end if;
 if length(p_reference)>80 then raise exception 'Referência muito longa'; end if;
 if exists(select 1 from jsonb_array_elements(p_items) a where a->>'product_id' is null or coalesce(a->>'quantity','') !~ '^[1-9][0-9]?$') then raise exception 'Quantidade inválida'; end if;
 for ln in
  select (a->>'product_id')::uuid product_id,nullif(a->>'variant_id','')::uuid variant_id,sum((a->>'quantity')::int) qty
  from jsonb_array_elements(p_items) a group by 1,2 order by 1,2 nulls first
 loop
  if ln.qty<1 or ln.qty>99 then raise exception 'Quantidade inválida'; end if;
  select * into p from public.products where id=ln.product_id for update;
  if not found or p.status<>'available' or p.is_demo then raise exception 'Produto indisponível'; end if;
  known=false; v=null;
  if ln.variant_id is not null then
   select * into v from public.product_variants where id=ln.variant_id and product_id=p.id and active for update;
   if not found then raise exception 'Combinação indisponível'; end if;
   known=v.stock_quantity is not null;
   if known and v.stock_quantity<ln.qty then raise exception 'Estoque insuficiente: %',p.name; end if;
   if known then update public.product_variants set stock_quantity=stock_quantity-ln.qty where id=v.id; end if;
  elsif exists(select 1 from public.product_variants where product_id=p.id) then raise exception 'Selecione uma variante ativa';
  end if;
  if not known and not coalesce(p_allow_unknown,false) then raise exception 'Confirme a disponibilidade das peças sem contagem'; end if;
  items=items||jsonb_build_array(jsonb_build_object('product_id',p.id,'variant_id',ln.variant_id,'name',p.name,'size',v.size,'color',v.color,'quantity',ln.qty,'price',p.price,'stock_known',known));
  total=total+p.price*ln.qty;
 end loop;
 insert into public.tf_orders(reference,total,items) values(nullif(trim(p_reference),''),total,items) returning id into result_id;
 return result_id;
end $$;
revoke all on function public.tf_register_sale(jsonb,text,boolean) from public,anon,authenticated;
grant execute on function public.tf_register_sale(jsonb,text,boolean) to authenticated;
notify pgrst,'reload schema';
commit;
