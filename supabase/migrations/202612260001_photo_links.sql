alter table public.product_media
  add column if not exists photo_color text,
  add column if not exists photo_view text check (photo_view in ('front','back','detail','general'));
