-- Run after restoring the dashboard backup on the new Supabase project.
-- This keeps regular RLS rules intact while allowing the admin account to inspect app data.

drop policy if exists "Admin can select all profiles." on public.profiles;
create policy "Admin can select all profiles."
  on public.profiles for select
  using ((auth.jwt() ->> 'email') = 'hbib6927@gmail.com');

drop policy if exists "Admin can manage all trades." on public.trades;
create policy "Admin can manage all trades."
  on public.trades for all
  using ((auth.jwt() ->> 'email') = 'hbib6927@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'hbib6927@gmail.com');

do $$
begin
  if to_regclass('public.missions') is not null then
    execute 'drop policy if exists "Admin can select all missions." on public.missions';
    execute 'create policy "Admin can select all missions." on public.missions for select using ((auth.jwt() ->> ''email'') = ''hbib6927@gmail.com'')';
  end if;
end $$;
