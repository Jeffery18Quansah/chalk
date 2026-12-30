-- Chalk 0009: the final theme names.
-- 0008 was first run with an earlier list of themes, so its check still allows only the old names and
-- saving a new theme fails with "violates check constraint profiles_theme_check". This swaps the check.
-- Safe to run whichever version of 0008 was run, and safe to run twice.

alter table public.profiles drop constraint if exists profiles_theme_check;

-- Move anyone on a theme that no longer exists to its closest new one.
update public.profiles
set theme = case theme
  when 'forest' then 'jade'
  when 'emerald' then 'jade'
  when 'ocean' then 'indigo'
  when 'violet' then 'indigo'
  when 'clay' then 'rust'
  when 'sunset' then 'rust'
  else 'plum'
end
where theme not in ('plum', 'lagoon', 'indigo', 'jade', 'rust', 'berry');

alter table public.profiles
  add constraint profiles_theme_check check (theme in ('plum', 'lagoon', 'indigo', 'jade', 'rust', 'berry'));
