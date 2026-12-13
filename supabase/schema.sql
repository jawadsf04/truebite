-- TrueBite database setup.
-- Run once in Supabase: Dashboard > SQL Editor > New query > paste > Run.

-- One row per user holding that user's TrueBite data (profile, meals, weights, supplements, reminders).
create table if not exists public.user_data (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_data enable row level security;

grant select, insert, update, delete on public.user_data to authenticated;

-- Each user can only see and change their own row.
drop policy if exists "Users read own data" on public.user_data;
create policy "Users read own data" on public.user_data
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Users insert own data" on public.user_data;
create policy "Users insert own data" on public.user_data
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Users update own data" on public.user_data;
create policy "Users update own data" on public.user_data
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete own data" on public.user_data;
create policy "Users delete own data" on public.user_data
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Lets a signed-in user permanently delete their own account (required by the App Store and Google Play).
-- Runs with the owner's rights but only ever deletes the caller's own auth user; user_data goes with it (on delete cascade).
create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;
