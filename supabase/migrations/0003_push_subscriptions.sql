-- Chalk 0003: phones that can receive notifications.
-- Run once in Supabase: SQL Editor > New query > paste this file > Run.
-- Adapted from Circle's 0008 and 0009. The morning and evening reminders come in a later file.

create table public.push_subscriptions (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint   text not null,
  p256dh     text not null,
  auth       text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, endpoint)
);
create index push_subscriptions_owner on public.push_subscriptions (owner_id);

alter table public.push_subscriptions enable row level security;

create policy "Owners read their phones" on public.push_subscriptions
  for select to authenticated using (owner_id = (select auth.uid()));
create policy "Owners remove their phones" on public.push_subscriptions
  for delete to authenticated using (owner_id = (select auth.uid()));

-- Adding goes through register_push_subscription below, never straight into the table.
revoke all on public.push_subscriptions from anon, authenticated;
grant select, delete on public.push_subscriptions to authenticated;
grant select, delete on public.push_subscriptions to service_role;

-- A phone belongs to one account at a time. Registering it here takes it away from any other
-- account, so a shared or handed-down phone never shows someone else's orders.
create or replace function public.register_push_subscription(p_endpoint text, p_p256dh text, p_auth text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid := auth.uid();
begin
  if v_owner is null then
    raise exception 'not_signed_in';
  end if;
  if p_endpoint is null or p_endpoint !~ '^https://' or char_length(p_endpoint) > 1000
     or coalesce(p_p256dh, '') = '' or coalesce(p_auth, '') = '' then
    raise exception 'bad_subscription';
  end if;

  delete from public.push_subscriptions where endpoint = p_endpoint and owner_id <> v_owner;

  insert into public.push_subscriptions (owner_id, endpoint, p256dh, auth)
  values (v_owner, p_endpoint, p_p256dh, p_auth)
  on conflict (owner_id, endpoint)
  do update set p256dh = excluded.p256dh, auth = excluded.auth, updated_at = now();
end;
$$;

revoke execute on function public.register_push_subscription(text, text, text) from public, anon;
grant execute on function public.register_push_subscription(text, text, text) to authenticated;
