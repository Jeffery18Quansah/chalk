-- Chalk 0002: let signed-in users reach the tables at all.
-- Run once in Supabase: SQL Editor > New query > paste this file > Run.
--
-- Newer Supabase projects don't grant table access automatically, so without this every request
-- fails with "permission denied for table ...". These grants open the door; the row level security
-- rules in 0001 still decide which rows each account sees (only its own).
--
-- Anonymous users count as "authenticated" in Supabase, so this covers them too.
-- Visitors who aren't signed in ("anon") get nothing.
-- No delete: a cancelled order is marked cancelled, not removed.

grant select, insert, update on public.profiles to authenticated;
grant select, insert, update on public.orders   to authenticated;
