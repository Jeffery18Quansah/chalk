-- Chalk 0008: the business's colour theme, picked in Settings.
-- Saved on the profile so it follows the business to any phone and colours their order link too.
-- The names must match the themes in src/lib/theme.ts and src/index.css.
alter table public.profiles
  add column theme text not null default 'plum' check (theme in ('plum', 'lagoon', 'indigo', 'jade', 'rust', 'berry'));
