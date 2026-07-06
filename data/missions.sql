-- Multi-mission support for ArchiTracker.
-- Run this on the Supabase project after the base schema/profile upgrade.

create table if not exists public.missions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null default 'Ocre principale',
  server text,
  owned_ids jsonb not null default '[]'::jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create index if not exists missions_user_id_idx on public.missions(user_id);
create index if not exists missions_updated_at_idx on public.missions(updated_at desc);

alter table public.missions enable row level security;

drop policy if exists "Users can select their own missions." on public.missions;
create policy "Users can select their own missions."
  on public.missions for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own missions." on public.missions;
create policy "Users can insert their own missions."
  on public.missions for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own missions." on public.missions;
create policy "Users can update their own missions."
  on public.missions for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own missions." on public.missions;
create policy "Users can delete their own missions."
  on public.missions for delete
  using (auth.uid() = user_id);

drop policy if exists "Admin can select all missions." on public.missions;
create policy "Admin can select all missions."
  on public.missions for select
  using ((auth.jwt() ->> 'email') = 'hbib6927@gmail.com');

insert into public.missions (user_id, name, server, owned_ids, updated_at)
select
  p.id,
  'Ocre principale',
  p.server,
  coalesce(p.owned_ids, '[]'::jsonb),
  coalesce(p.updated_at, now())
from public.profiles p
where not exists (
  select 1
  from public.missions m
  where m.user_id = p.id
);
