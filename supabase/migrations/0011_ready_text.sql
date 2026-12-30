-- Chalk 0011: text the customer when their order is marked ready (sent by the ready-text Edge Function).

-- The business can turn the texts off in Settings.
alter table public.profiles
  add column ready_text boolean not null default true;

-- What happened with the text for each order, shown on the order page.
-- sent: Africa's Talking accepted it · failed: it didn't · no_phone: no usable number, nothing sent.
alter table public.orders
  add column ready_text_at timestamptz,
  add column ready_text_status text check (ready_text_status in ('sent', 'failed', 'no_phone'));
