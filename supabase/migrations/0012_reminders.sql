-- Chalk 0012: the morning and evening reminders.
-- Run once in Supabase: SQL Editor > New query > paste this file > Run.
-- Adapted from Circle's 0008 and 0009. pg_cron calls push-reminders every 15 minutes; the
-- function checks each business's own hour, and push_log makes sure nothing is sent twice in a day.

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Where the functions live and the secret token the cron job sends. Server only.
create table public.push_runner (
  id            boolean primary key default true check (id),
  token         text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  functions_url text
);
insert into public.push_runner default values;

-- One row per reminder sent. The unique key is what stops a second send on the same day.
create table public.push_log (
  id         bigint generated always as identity primary key,
  owner_id   uuid not null references auth.users (id) on delete cascade,
  local_date date not null,
  kind       text not null check (kind in ('morning', 'evening')),
  created_at timestamptz not null default now(),
  unique (owner_id, local_date, kind)
);

alter table public.push_runner enable row level security; -- server only
alter table public.push_log    enable row level security; -- server only

revoke all on public.push_runner from anon, authenticated;
revoke all on public.push_log    from anon, authenticated;
grant select on public.push_runner to service_role;
grant select, insert, delete on public.push_log to service_role;

-- Every 15 minutes, so a missed run still sends within the same hour. Does nothing until
-- functions_url is set (see the step below).
do $$ begin perform cron.unschedule('chalk-reminders'); exception when others then null; end $$;
select cron.schedule('chalk-reminders', '*/15 * * * *', $job$
  select net.http_post(
    url := r.functions_url || '/push-reminders',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-run-token', r.token),
    body := '{}'::jsonb
  )
  from public.push_runner r
  where r.functions_url is not null;
$job$);

-- After running this file, run this once with your project's address:
-- update public.push_runner set functions_url = 'https://<project-ref>.supabase.co/functions/v1';
