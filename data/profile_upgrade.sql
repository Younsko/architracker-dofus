-- ArchiTracker profile upgrade.
-- Run this after the initial Supabase restore.

alter table public.profiles
  add column if not exists display_name text,
  add column if not exists server text,
  add column if not exists contact text,
  add column if not exists contact_type text default 'discord',
  add column if not exists contacts jsonb default '[]'::jsonb,
  add column if not exists bio text,
  add column if not exists avatar text default 'dofus-ocre',
  add column if not exists is_public boolean default false;

alter table public.profiles
  alter column is_public set default false;

update public.profiles
set
  display_name = coalesce(nullif(display_name, ''), 'Joueur ' || upper(right(id::text, 4))),
  avatar = coalesce(nullif(avatar, ''), 'dofus-ocre'),
  is_public = false
where display_name is null
   or display_name = ''
   or avatar is null
   or avatar = ''
   or is_public is distinct from false;

drop view if exists public.profile_cards;
