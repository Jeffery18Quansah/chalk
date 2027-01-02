-- Chalk 0017: six new colour themes, so each use case has three that suit it (see src/lib/trades.ts).
-- The names must match the themes in src/lib/theme.ts and src/index.css.
-- Nobody's current colour changes. Safe to run twice.

begin;

alter table public.profiles drop constraint if exists profiles_theme_check;

alter table public.profiles
  add constraint profiles_theme_check check (theme in (
    'plum', 'lagoon', 'indigo', 'jade', 'rust', 'berry',
    'cocoa', 'pistachio', 'pepper', 'leaf', 'charcoal', 'walnut'
  ));

commit;
