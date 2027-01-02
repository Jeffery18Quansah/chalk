-- Chalk 0014: items with prices on order links.
-- Run once in Supabase: SQL Editor > New query > paste this file > Run.
-- A link can list items, each with its own price. The customer picks items and how many, and sees the total.
-- The order-link function prices the order itself from the link's items, never from what the page sends.
-- When the request becomes an order, the items go in its details and the total becomes its price.

begin;

-- [{ "id": "…", "name": "Jollof", "price_minor": 3000 }, …]. Empty: customers type what they'd like instead.
alter table public.order_links
  add column items jsonb not null default '[]'
  check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) <= 30);

-- What the customer picked, priced by the server: [{ "name": "Jollof", "price_minor": 3000, "quantity": 2 }, …].
-- total_minor is the items plus the rush fee when they chose Sooner.
alter table public.order_requests
  add column items jsonb check (items is null or jsonb_typeof(items) = 'array'),
  add column total_minor integer check (total_minor >= 0);

-- The order's details: one line per item ("2 × Jollof"), then what the customer wrote.
create or replace function public.request_details(p_items jsonb, p_details text)
returns text
language sql
immutable
set search_path = ''
as $$
  select nullif(concat_ws(
    E'\n\n',
    (select string_agg((line ->> 'quantity') || ' × ' || (line ->> 'name'), E'\n' order by position)
       from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) with ordinality as t(line, position)),
    nullif(trim(coalesce(p_details, '')), '')
  ), '');
$$;

-- Same as 0006, now also copying the items into the details and the total into the price.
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

  insert into public.orders (customer_name, phone, item, details, speed, source, ordered_on, due_on, price_minor)
  values (
    v_request.customer_name,
    v_request.phone,
    nullif(trim(coalesce(v_request.item, '')), ''),
    public.request_details(v_request.items, v_request.details),
    v_request.speed,
    'link',
    v_today,
    v_request.needed_by,
    v_request.total_minor
  )
  returning * into v_order;

  update public.order_requests
  set handled_at = now(), outcome = 'accepted', order_id = v_order.id
  where id = v_request.id;

  return v_order;
end;
$$;

-- Same as 0007, now also copying the items into the details and the total into the price.
create or replace function public.complete_paid_request(p_request_id uuid, p_reference text, p_amount_minor integer, p_currency text)
returns table (order_id uuid, newly boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_request public.order_requests;
  v_order_id uuid;
  v_today date;
begin
  select * into v_request from public.order_requests where id = p_request_id for update;
  if not found then
    return;
  end if;

  if v_request.payment_status = 'paid' then
    return query select v_request.order_id, false;
    return;
  end if;

  if p_currency <> 'GHS' or v_request.deposit_minor is null or p_amount_minor < v_request.deposit_minor then
    return;
  end if;

  select (now() at time zone p.timezone)::date into v_today
  from public.profiles p
  where p.owner_id = v_request.owner_id;

  insert into public.orders (owner_id, customer_name, phone, item, details, speed, source, ordered_on, due_on, price_minor, paid_minor, notes)
  values (
    v_request.owner_id,
    v_request.customer_name,
    v_request.phone,
    nullif(trim(coalesce(v_request.item, '')), ''),
    public.request_details(v_request.items, v_request.details),
    v_request.speed,
    'link',
    v_today,
    v_request.needed_by,
    v_request.total_minor,
    p_amount_minor,
    'Paid online to book (Paystack ' || p_reference || ')'
  )
  returning id into v_order_id;

  update public.order_requests
  set payment_status = 'paid',
      payment_reference = p_reference,
      paid_minor = p_amount_minor,
      paid_at = now(),
      handled_at = now(),
      outcome = 'accepted',
      order_id = v_order_id
  where id = v_request.id;

  return query select v_order_id, true;
end;
$$;

revoke execute on function public.request_details(jsonb, text) from public, anon;
grant execute on function public.request_details(jsonb, text) to authenticated, service_role;

commit;
