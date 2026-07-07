-- Run in Supabase SQL Editor after restoring the project.
-- Adds structured contacts and active offer expiry without deleting existing data.

alter table if exists public.profiles
  add column if not exists contact_type text default 'discord',
  add column if not exists contacts jsonb default '[]'::jsonb;

alter table if exists public.trades
  add column if not exists contact_type text default 'discord',
  add column if not exists expires_at timestamp with time zone,
  add column if not exists updated_at timestamp with time zone default timezone('utc'::text, now()) not null;

update public.trades
set expires_at = coalesce(expires_at, created_at + interval '14 days')
where expires_at is null;

create index if not exists trades_server_active_idx
  on public.trades(server, expires_at, updated_at desc);

drop view if exists public.profile_cards;
