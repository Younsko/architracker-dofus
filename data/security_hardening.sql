-- ArchiTracker security hardening.
-- Run in Supabase SQL Editor after the restore/upgrade scripts.
-- Goal: remove SECURITY DEFINER view exposure and keep private profile data behind RLS.

begin;

-- The app no longer needs this public profile view. Dropping it removes the
-- Supabase Advisor "Security Definer View" warning and avoids profile leakage.
drop view if exists public.profile_cards;

alter table if exists public.profiles enable row level security;
alter table if exists public.profiles force row level security;
alter table if exists public.trades enable row level security;
alter table if exists public.trades force row level security;
alter table if exists public.missions enable row level security;
alter table if exists public.missions force row level security;

-- Keep profile rows private: owners and the configured admin account only.
drop policy if exists "Users can select their own profile." on public.profiles;
create policy "Users can select their own profile."
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Users can insert their own profile." on public.profiles;
create policy "Users can insert their own profile."
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Users can update their own profile." on public.profiles;
create policy "Users can update their own profile."
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "Admin can select all profiles." on public.profiles;
create policy "Admin can select all profiles."
  on public.profiles for select
  using ((auth.jwt() ->> 'email') = 'hbib6927@gmail.com');

-- Offers are public only while active. Owners can still see their own offers.
drop policy if exists "Anyone can view trades." on public.trades;
drop policy if exists "Anyone can view active trades." on public.trades;
create policy "Anyone can view active trades."
  on public.trades for select
  using (expires_at is null or expires_at > now() or auth.uid() = user_id);

drop policy if exists "Users can insert their own trades." on public.trades;
create policy "Users can insert their own trades."
  on public.trades for insert
  with check (
    auth.uid() = user_id
    and char_length(trim(contact)) between 2 and 120
    and contact_type in ('discord', 'game', 'mail', 'other')
    and offer_type in ('have', 'want')
  );

drop policy if exists "Users can update their own trades." on public.trades;
create policy "Users can update their own trades."
  on public.trades for update
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and char_length(trim(contact)) between 2 and 120
    and contact_type in ('discord', 'game', 'mail', 'other')
    and offer_type in ('have', 'want')
  );

drop policy if exists "Users can delete their own trades." on public.trades;
create policy "Users can delete their own trades."
  on public.trades for delete
  using (auth.uid() = user_id);

drop policy if exists "Admin can manage all trades." on public.trades;
create policy "Admin can manage all trades."
  on public.trades for all
  using ((auth.jwt() ->> 'email') = 'hbib6927@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'hbib6927@gmail.com');

-- Multiple Ocre missions stay private to the owner/admin.
do $$
begin
  if to_regclass('public.missions') is not null then
    execute 'drop policy if exists "Users can select their own missions." on public.missions';
    execute 'create policy "Users can select their own missions." on public.missions for select using (auth.uid() = user_id)';

    execute 'drop policy if exists "Users can insert their own missions." on public.missions';
    execute 'create policy "Users can insert their own missions." on public.missions for insert with check (auth.uid() = user_id)';

    execute 'drop policy if exists "Users can update their own missions." on public.missions';
    execute 'create policy "Users can update their own missions." on public.missions for update using (auth.uid() = user_id) with check (auth.uid() = user_id)';

    execute 'drop policy if exists "Users can delete their own missions." on public.missions';
    execute 'create policy "Users can delete their own missions." on public.missions for delete using (auth.uid() = user_id)';

    execute 'drop policy if exists "Admin can select all missions." on public.missions';
    execute 'create policy "Admin can select all missions." on public.missions for select using ((auth.jwt() ->> ''email'') = ''hbib6927@gmail.com'')';

    execute 'revoke all on public.missions from anon, authenticated';
    execute 'grant select, insert, update, delete on public.missions to authenticated';
  end if;
end $$;

-- Tighten API privileges. RLS still decides which rows are visible/mutable.
revoke all on public.profiles from anon, authenticated;
grant select, insert, update on public.profiles to authenticated;

revoke all on public.trades from anon, authenticated;
grant select on public.trades to anon, authenticated;
grant insert, update, delete on public.trades to authenticated;

do $$
begin
  if to_regclass('public.trades_id_seq') is not null then
    grant usage, select on sequence public.trades_id_seq to authenticated;
  end if;
end $$;

commit;
