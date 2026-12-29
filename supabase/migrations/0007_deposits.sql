-- Chalk 0007: deposits paid through the order link with Paystack.
-- Each business's payout account is a Paystack subaccount on Chalk's Paystack account, so deposits go
-- straight to the business's own mobile money wallet or bank account. Chalk keeps nothing.

-- Kept apart from profiles on purpose: the business can read it, but only the server (paystack-payout)
-- can write it, so nobody can quietly point deposits at someone else's account from the app.
create table public.payout_accounts (
  owner_id uuid primary key references public.profiles (owner_id) on delete cascade,
  subaccount_code text not null,
  kind text not null check (kind in ('momo', 'bank')),
  bank_code text not null,
  bank_name text not null,
  account_last4 text not null,
  account_name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.payout_accounts enable row level security;

create policy "Owners read their payout account" on public.payout_accounts
  for select to authenticated using (owner_id = (select auth.uid()));

revoke all on public.payout_accounts from anon, authenticated;
grant select on public.payout_accounts to authenticated;
grant all on public.payout_accounts to service_role;

-- A request waiting for its deposit is hidden from the business until it is paid.
-- none: no online payment · pending: sent to Paystack · paid: deposit received, order added.
alter table public.order_requests
  add column payment_status text not null default 'none' check (payment_status in ('none', 'pending', 'paid')),
  add column payment_reference text unique,
  add column paid_minor integer check (paid_minor >= 0),
  add column paid_at timestamptz;

-- Called by the server once Paystack says a deposit succeeded (from the page coming back, or the webhook).
-- Adds the order with the deposit as paid and marks the request done. Safe to call twice: the second call
-- returns the same order and newly = false, so the business is only notified once.
-- Returns no row when the payment can't count: unknown request, too little, or not Ghana cedis.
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

  insert into public.orders (owner_id, customer_name, phone, item, details, speed, source, ordered_on, due_on, paid_minor, notes)
  values (
    v_request.owner_id,
    v_request.customer_name,
    v_request.phone,
    nullif(trim(coalesce(v_request.item, '')), ''),
    nullif(trim(coalesce(v_request.details, '')), ''),
    v_request.speed,
    'link',
    v_today,
    v_request.needed_by,
    p_amount_minor,
    'Deposit paid online (Paystack ' || p_reference || ')'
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

revoke execute on function public.complete_paid_request(uuid, text, integer, text) from public, anon, authenticated;
grant execute on function public.complete_paid_request(uuid, text, integer, text) to service_role;
