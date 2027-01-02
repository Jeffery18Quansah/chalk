-- Chalk 0016: remember what each business makes (its use case), and add Food.
-- Before this, setup only copied the starting words (item_word, details_label) and forgot the choice.
-- Existing businesses get the use case their starting words came from; anyone who changed them gets 'other'.

begin;

alter table public.profiles
  add column trade text not null default 'other'
  check (trade in ('clothes', 'cakes', 'food', 'shoes', 'furniture', 'other'));

update public.profiles
set trade = case item_word
  when 'Clothes order' then 'clothes'
  when 'Cake order' then 'cakes'
  when 'Shoe order' then 'shoes'
  when 'Furniture order' then 'furniture'
  else 'other'
end;

comment on column public.profiles.trade is 'What the business makes. Sets starting words and examples; see src/lib/trades.ts.';

commit;
