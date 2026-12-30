-- Chalk 0010: let the server functions read profiles and orders.
-- This project doesn't grant table access automatically (see 0002), and 0002 only granted the signed-in
-- role. The server functions (order-link, paystack-payout, and the reminders to come) use service_role,
-- which skips row level security but still needs these grants. Without them, reading profiles failed
-- and every order link answered "link is off". Safe to run twice.
grant all on public.profiles to service_role;
grant all on public.orders   to service_role;
