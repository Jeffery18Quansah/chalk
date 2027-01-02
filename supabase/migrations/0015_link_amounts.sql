-- Chalk 0015: each order link has its own pay to book amount and rush fee.
-- Before this they were one pair in Settings (profiles.deposit_minor and rush_fee_minor) for every link.
-- Every existing link starts with the business's current amounts, so nothing changes for customers.

begin;

alter table public.order_links
  add column deposit_minor integer check (deposit_minor >= 0),
  add column rush_fee_minor integer check (rush_fee_minor >= 0);

update public.order_links l
set deposit_minor = p.deposit_minor,
    rush_fee_minor = p.rush_fee_minor
from public.profiles p
where p.owner_id = l.owner_id;

comment on column public.profiles.deposit_minor is 'Replaced by order_links.deposit_minor (0015). Not read any more.';
comment on column public.profiles.rush_fee_minor is 'Replaced by order_links.rush_fee_minor (0015). Not read any more.';

commit;
