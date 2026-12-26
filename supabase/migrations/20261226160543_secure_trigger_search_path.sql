-- Fix the search path of existing timestamp triggers; no data or privileges change.
alter function public.set_updated_at() set search_path = '';
alter function public.touch_store_settings_updated_at() set search_path = '';
