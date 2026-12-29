-- Chalk 0004: up to 4 photos per order instead of one.
-- Copies each existing photo into the new list before removing the old column, so no photo is lost.
-- Run it once in the Supabase SQL editor. It runs as one transaction: if any step fails, nothing changes.

begin;

alter table public.orders
  add column photo_paths text[] not null default '{}';

update public.orders
  set photo_paths = array[photo_path]
  where photo_path is not null;

alter table public.orders
  add constraint orders_photo_paths_max check (cardinality(photo_paths) <= 4);

alter table public.orders
  drop column photo_path;

commit;
