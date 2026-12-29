-- Chalk 0006: the customer order link.
-- Customers send requests through the order-link Edge Function (which uses the service role).
-- They never read or write these tables directly: anon has no access at all.
-- The business sees its own requests and turns one into an order with accept_order_request().

-- What the link shows the customer. Both are optional; empty means "not shown".
alter table public.profiles
  add column deposit_minor integer check (deposit_minor >= 0),
  add column rush_fee_minor integer check (rush_fee_minor >= 0);

create table public.order_requests (
  -- Made by the customer's phone, so a double tap or a retry is stored once.
  id uuid primary key,
  owner_id uuid not null references public.profiles (owner_id) on delete cascade,
  customer_name text not null check (length(trim(customer_name)) between 1 and 80),
  phone text not null check (length(phone) between 6 and 20),
  item text check (length(item) <= 120),
  details text check (length(details) <= 1000),
  speed text not null check (speed in ('standard', 'rush')),
  needed_by date not null,
  -- The deposit and rush fee as the customer saw them when sending.
  deposit_minor integer check (deposit_minor >= 0),
  rush_fee_minor integer check (rush_fee_minor >= 0),
  -- A one-way hash of the sender's network address, only to limit repeated sends. Not the address itself.
  sender_hash text not null,
  created_at timestamptz not null default now(),
  handled_at timestamptz,
  outcome text check (outcome in ('accepted', 'declined')),
  order_id uuid references public.orders (id) on delete set null,
  check ((handled_at is null) = (outcome is null))
);

create index order_requests_open on public.order_requests (owner_id, created_at) where handled_at is null;
create index order_requests_sender on public.order_requests (owner_id, sender_hash, created_at);

alter table public.order_requests enable row level security;

create policy "Owners read their requests" on public.order_requests
  for select to authenticated using (owner_id = (select auth.uid()));
create policy "Owners handle their requests" on public.order_requests
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

revoke all on public.order_requests from anon, authenticated;
grant select, update on public.order_requests to authenticated;
grant all on public.order_requests to service_role;

-- Turns a request into an order, in one step: the order is added and the request marked accepted together.
-- Runs as the signed-in business (security invoker), so row level security still applies.
-- Accepting twice (a double tap) returns the same order instead of adding a second one.
create or replace function public.accept_order_request(p_request_id uuid)
returns public.orders
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_request public.order_requests;
  v_order public.orders;
  v_today date;
begin
  select * into v_request
  from public.order_requests
  where id = p_request_id and owner_id = (select auth.uid())
  for update;

  if not found then
    raise exception 'request_not_found';
  end if;

  if v_request.handled_at is not null then
    if v_request.outcome = 'accepted' and v_request.order_id is not null then
      select * into v_order from public.orders where id = v_request.order_id;
      return v_order;
    end if;
    raise exception 'request_already_handled';
  end if;

  select (now() at time zone p.timezone)::date into v_today
  from public.profiles p
  where p.owner_id = v_request.owner_id;

  insert into public.orders (customer_name, phone, item, details, speed, source, ordered_on, due_on)
  values (
    v_request.customer_name,
    v_request.phone,
    nullif(trim(coalesce(v_request.item, '')), ''),
    nullif(trim(coalesce(v_request.details, '')), ''),
    v_request.speed,
    'link',
    v_today,
    v_request.needed_by
  )
  returning * into v_order;

  update public.order_requests
  set handled_at = now(), outcome = 'accepted', order_id = v_order.id
  where id = v_request.id;

  return v_order;
end;
$$;

revoke execute on function public.accept_order_request(uuid) from public, anon;
grant execute on function public.accept_order_request(uuid) to authenticated;
