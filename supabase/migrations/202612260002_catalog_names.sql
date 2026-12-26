-- Atualização editorial de produtos existentes. Não altera slugs, mídias ou estoque.
-- Ajuste confirmado pelo responsável em 26/12/2026: Lingerie 03 = M, Vermelho, R$ 35.
begin;
do $$
declare target_id uuid;
begin
  select p.id into strict target_id
  from public.products p join public.categories c on c.id=p.category_id
  where c.slug='lingeries' and p.name='Lingerie 03' and p.price=26 and not p.is_demo;
  -- Ajusta a variante existente, mantendo seu ID e quantidade. Não cria estoque.
  if (select count(*) from public.product_variants where product_id=target_id and active) <> 1
     or (select count(*) from public.product_variants where product_id=target_id and active and upper(trim(size))='P' and lower(trim(color))='vermelho') <> 1 then
    raise exception 'Variante da Lingerie 03 mudou; conferir os dados antes de atualizar.';
  end if;
  update public.product_variants set size='M' where product_id=target_id and active and upper(trim(size))='P' and lower(trim(color))='vermelho';
  update public.products set price=35 where id=target_id;
exception when no_data_found then
  -- Migração pode ter sido aplicada anteriormente ou cadastro atualizado manualmente.
  if exists(select 1 from public.products p join public.categories c on c.id=p.category_id
    where c.slug='lingeries' and p.name='Lingerie 03' and p.price<>35) then
    raise exception 'Preço da Lingerie 03 mudou; confirmar antes de atualizar.';
  end if;
end $$;

with changes(category_name,old_name,new_name,description) as (
 values
  ('Camisolas', 'Camisola Encanto Rosé', 'Encanto de Renda', NULL),
  ('Conjuntos', 'Conjunto Amor em Renda', 'Amor em Renda', NULL),
  ('Conjuntos', 'Conjunto Encanto de Corações', 'Encanto de Corações', NULL),
  ('Lingeries', 'Lingerie 03', 'Laços de Paixão', 'Modelo com laços decorativos nas taças, tiras finas e calcinha combinando.'),
  ('Lingeries', 'Lingerie 02', 'Charme em Laços', 'Modelo com laços decorativos nas taças e tiras na cintura.'),
  ('Lingeries', 'Lingerie 04', 'Renda e Desejo', 'Modelo em renda com tiras decorativas na cintura e nas pernas.'),
  ('Lingeries', 'Lingerie Rosa com Bolinha', 'Doce Coração', 'Modelo com estampa de corações, detalhes em renda e laço central.'),
  ('Pijamas', 'Pijama Feminino Laços de Amor', 'Laços de Amor', NULL),
  ('Pijamas', 'Pijama Feminino Sonho de Lavanda', 'Sonho de Lavanda', NULL),
  ('Pijamas', 'Pijama Feminino Doce Beijo', 'Doce Beijo', NULL),
  ('Pijamas', 'Pijama Feminino Doce Mel', 'Doce Mel', NULL),
  ('Pijamas', 'Pijama Feminino Coração Noturno', 'Coração Noturno', NULL),
  ('Pijamas', 'Pijama Feminino Doce Ursinho', 'Doce Ursinho', NULL),
  ('Pijamas', 'Pijama Feminino Pérola Romântica', 'Pérola Romântica', NULL),
  ('Pijamas', 'Pijama Feminino Doce Morango', 'Doce Morango', NULL),
  ('Pijamas', 'Pijama Feminino Mundo Encantado', 'Mundo Encantado', NULL),
  ('Pijamas', 'Pijama Feminino Marine Charm', 'Marine Charm', NULL),
  ('Pijamas', 'Pijama Feminino Pink Charm', 'Sweet Charm', NULL),
  ('Pijamas', 'Pijama Curto Feminino Jardim Encantado', 'Jardim Encantado', NULL),
  ('Pijamas', 'Pijama Curto Feminino Encanto de Coelhinhos', 'Encanto de Coelhinhos', NULL),
  ('Pijamas', 'Pijama Curto Feminino Jardim de Girassóis', 'Jardim de Girassóis', NULL),
  ('Pijamas', 'Pijama Curto Feminino Jardim Rosé', 'Jardim Delicado', NULL),
  ('Baby Doll', 'Baby Doll Branco com Renda', 'Pérola de Renda', NULL),
  ('Baby Doll', 'Baby Doll Preto com Renda', 'Noite de Renda', NULL),
  ('Baby Doll', 'Baby Doll Vinho com Renda', 'Renda Majestosa', NULL),
  ('Baby Doll', 'Baby Doll Rosa com Renda', 'Renda Delicada', NULL),
  ('Baby Doll', 'Baby Doll Hello Kitty Gamer', 'Hello Kitty Gamer', NULL),
  ('Baby Doll', 'Baby Doll Stitch Listras Lilás', 'Stitch Listras', NULL),
  ('Baby Doll', 'Baby Doll Stitch Corações Azul', 'Stitch Corações', NULL),
  ('Baby Doll', 'Baby Doll Margarida Lilás', 'Margaridas', NULL),
  ('Baby Doll', 'Baby Doll Stitch Donuts', 'Stitch Donuts', NULL),
  ('Baby Doll', 'Baby Doll Love Hearts', 'Love Hearts', NULL),
  ('Baby Doll', 'Baby Doll Sweet Ice Cream', 'Sweet Ice Cream', NULL),
  ('Baby Doll', 'Baby Doll Mickey Melancia', 'Mickey Melancia', NULL),
  ('Baby Doll', 'Baby Doll Stitch Musical Pink', 'Stitch Musical Candy', NULL),
  ('Baby Doll', 'Baby Doll Florzinha Pink', 'Florzinha do Campo', NULL),
  ('Baby Doll', 'Baby Doll Coelhinhos Candy', 'Coelhinhos Candy', NULL),
  ('Baby Doll', 'Baby Doll Stitch & Angel Encanto', 'Stitch & Angel Encanto', NULL),
  ('Baby Doll', 'Baby Doll Mickey Green', 'Mickey Adventure', NULL),
  ('Baby Doll', 'Baby Doll Stitch Candy', 'Stitch Candy', NULL),
  ('Baby Doll', 'Baby Doll Stitch & Angel Tie-Dye', 'Stitch & Angel Tie-Dye', NULL),
  ('Baby Doll', 'Baby Doll Stitch & Angel Love', 'Stitch & Angel Love', NULL),
  ('Baby Doll', 'Baby Doll Stitch Musical', 'Stitch Musical', NULL),
  ('Baby Doll', 'Baby Doll Florzinha', 'Florzinha', NULL),
  ('Baby Doll', 'Baby Doll Feminino Stitch & Angel Floral', 'Stitch & Angel Floral', NULL),
  ('Baby Doll', 'Baby Doll Feminino Stitch Donuts', 'Stitch Donuts Classic', NULL),
  ('Baby Doll', 'Baby Doll Feminino Stitch & Angel', 'Stitch & Angel Duo', NULL),
  ('Baby Doll', 'Baby Doll Feminino Minnie Charm', 'Minnie Charm', NULL)
)
update public.products p
set name=changes.new_name,
    description=case when nullif(trim(p.description),'') is null then coalesce(changes.description,p.description) else p.description end
from changes, public.categories c
where p.category_id=c.id and c.name=changes.category_name and p.name=changes.old_name and p.is_demo=false;

commit;
