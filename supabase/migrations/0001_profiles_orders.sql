-- Chalk 0001: profiles, orders and the private photo bucket.
-- Every table has row level security: an owner only reads and writes their own rows.
-- Run this once in the Supabase SQL editor (or with `supabase db push`).

-- Keeps updated_at current on every change.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles: one row per business, made when setup is saved.
-- ---------------------------------------------------------------------------
create table public.profiles (
  owner_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  business_name text,
  item_word text not null default 'Order',
  details_label text not null default 'Details',
  usual_days integer not null default 5 check (usual_days between 1 and 365),
  -- 0 = Sunday … 6 = Saturday, the same as JavaScript's Date.getDay().
  working_days smallint[] not null default '{0,1,2,3,4,5,6}'
    check (cardinality(working_days) between 1 and 7 and working_days <@ '{0,1,2,3,4,5,6}'::smallint[]),
  morning_hour smallint not null default 7 check (morning_hour between 0 and 23),
  evening_hour smallint not null default 20 check (evening_hour between 0 and 23),
  evening_nudge boolean not null default true,
  timezone text not null default 'Africa/Accra',
  order_link_token text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;

create policy "Owners read their profile" on public.profiles
  for select to authenticated using (owner_id = (select auth.uid()));
create policy "Owners create their profile" on public.profiles
  for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "Owners update their profile" on public.profiles
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));
create policy "Owners delete their profile" on public.profiles
  for delete to authenticated using (owner_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- orders
-- Due dates are `date`, not timestamps, so they never shift by a day.
-- "Late" is worked out in the app from due_on and the owner's time zone; it is never saved.
-- Money is in pesewas as whole numbers.
-- ---------------------------------------------------------------------------
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  customer_name text not null check (length(trim(customer_name)) > 0),
  item text,
  speed text not null default 'standard' check (speed in ('standard', 'rush')),
  status text not null default 'to_do' check (status in ('to_do', 'ready', 'delivered', 'cancelled')),
  source text not null default 'other'
    check (source in ('snapchat', 'whatsapp', 'instagram', 'tiktok', 'call', 'in_person', 'link', 'other')),
  ordered_on date not null,
  due_on date not null,
  photo_path text,
  phone text,
  details text,
  notes text,
  price_minor integer check (price_minor >= 0),
  paid_minor integer check (paid_minor >= 0),
  ready_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Today, the week board and Orders all read an owner's orders by status and due date.
create index orders_owner_status_due_idx on public.orders (owner_id, status, due_on);

create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

alter table public.orders enable row level security;

create policy "Owners read their orders" on public.orders
  for select to authenticated using (owner_id = (select auth.uid()));
create policy "Owners add their orders" on public.orders
  for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "Owners update their orders" on public.orders
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));
create policy "Owners delete their orders" on public.orders
  for delete to authenticated using (owner_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Photos: a private bucket, one folder per owner: order-photos/<owner_id>/<file>.jpg
-- Anonymous users are still "authenticated" in Supabase, so these policies cover them.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('order-photos', 'order-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "Owners read their photos" on storage.objects
  for select to authenticated
  using (bucket_id = 'order-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Owners upload their photos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'order-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Owners replace their photos" on storage.objects
  for update to authenticated
  using (bucket_id = 'order-photos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'order-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Owners delete their photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'order-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
