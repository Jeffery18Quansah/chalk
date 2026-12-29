-- Chalk 0005: the most orders a business can finish in one day.
-- Empty (null) means no limit. Standard due dates skip days that have reached it.

alter table public.profiles
  add column max_per_day integer check (max_per_day between 1 and 999);
