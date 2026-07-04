-- ArchiTracker profile upgrade.
-- Run this after the initial Supabase restore.

alter table public.profiles
  add column if not exists display_name text,
  add column if not exists server text,
  add column if not exists contact text,
  add column if not exists bio text,
  add column if not exists avatar text default 'dofus-ocre',
  add column if not exists is_public boolean default true;

update public.profiles
set
  display_name = coalesce(nullif(display_name, ''), 'Joueur ' || upper(right(id::text, 4))),
  avatar = coalesce(nullif(avatar, ''), 'dofus-ocre'),
  is_public = coalesce(is_public, true)
where display_name is null
   or display_name = ''
   or avatar is null
   or avatar = ''
   or is_public is null;

update public.profiles p
set display_name = split_part(u.email, '@', 1)
from auth.users u
where p.id = u.id
  and u.email is not null
  and (p.display_name is null or p.display_name like 'Joueur %');

drop view if exists public.profile_cards;
create view public.profile_cards as
select
  id,
  display_name,
  server,
  contact,
  bio,
  avatar,
  updated_at,
  coalesce(jsonb_array_length(owned_ids), 0) as owned_count
from public.profiles
where is_public = true;

grant select on public.profile_cards to anon, authenticated;
