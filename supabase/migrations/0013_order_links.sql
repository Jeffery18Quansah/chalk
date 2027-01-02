-- Chalk 0013: more than one order link.
-- Run once in Supabase: SQL Editor > New query > paste this file > Run.
-- Each business has a main link for any order, and can add more: one per promo or status post,
-- each with its own name, photos and end date, and each turned on or off by itself.
-- The link a business already shared becomes its main link, with the same address.

begin;

create table public.order_links (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null default auth.uid() references public.profiles (owner_id) on delete cascade,
  -- The part after /o/ in the address. Random, so links can't be guessed.
  token       text not null unique check (token ~ '^[A-Za-z0-9]{16,64}$'),
  title       text not null check (length(trim(title)) between 1 and 60),
  description text check (length(description) <= 300),
  photo_paths text[] not null default '{}' check (cardinality(photo_paths) <= 4),
  -- The main link is for any order. It can't be deleted and doesn't end.
  is_main     boolean not null default false,
  is_on       boolean not null default true,
  -- The last day customers can use it, in the business's time zone. Null: no end.
  ends_on     date,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  check (not (is_main and ends_on is not null))
);

create unique index order_links_one_main on public.order_links (owner_id) where is_main;
create index order_links_owner on public.order_links (owner_id, created_at);

create trigger order_links_set_updated_at
  before update on public.order_links
  for each row execute function public.set_updated_at();

alter table public.order_links enable row level security;

create policy "Owners read their links" on public.order_links
  for select to authenticated using (owner_id = (select auth.uid()));
create policy "Owners add links" on public.order_links
  for insert to authenticated with check (owner_id = (select auth.uid()) and not is_main);
create policy "Owners change their links" on public.order_links
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));
create policy "Owners delete their links, except the main one" on public.order_links
  for delete to authenticated using (owner_id = (select auth.uid()) and not is_main);

revoke all on public.order_links from anon, authenticated;
grant select, insert, update, delete on public.order_links to authenticated;
grant all on public.order_links to service_role;

-- The main link can't stop being the main link, and no other link can become one.
create or replace function public.keep_main_link()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.is_main is distinct from old.is_main then
    raise exception 'main_link_fixed';
  end if;
  return new;
end;
$$;

create trigger order_links_keep_main
  before update on public.order_links
  for each row execute function public.keep_main_link();

-- Every business gets a main link when it is set up. It starts off until they turn it on.
create or replace function public.add_main_link()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.order_links (owner_id, token, title, is_main, is_on)
  values (new.owner_id, replace(gen_random_uuid()::text, '-', ''), 'Main link', true, false)
  on conflict do nothing;
  return new;
end;
$$;

create trigger profiles_add_main_link
  after insert on public.profiles
  for each row execute function public.add_main_link();

-- Businesses already set up: the link they shared becomes the main link, with the same address.
-- Those without one get a main link that is off.
insert into public.order_links (owner_id, token, title, is_main, is_on)
select
  owner_id,
  coalesce(order_link_token, replace(gen_random_uuid()::text, '-', '')),
  'Main link',
  true,
  order_link_token is not null
from public.profiles
on conflict do nothing;

-- No longer used: links live in order_links now. Kept for now so an app that hasn't updated yet
-- doesn't fail while saving Settings.
comment on column public.profiles.order_link_token is 'Replaced by order_links (0013). Not read any more.';

commit;
