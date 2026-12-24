-- =============================================================================
-- StyleLoop V2 — Admin Users Upgrade & Strict Role Security Migration
-- Run in Supabase SQL Editor after 001_styleloop_v2.sql
-- Safe & idempotent: checks existing tables/columns/constraints before altering.
-- =============================================================================

create extension if not exists "pgcrypto";

-- Ensure admin_users table has all required columns
create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique not null references auth.users(id) on delete cascade,
  email text unique not null,
  display_name text not null default '',
  role text not null default 'admin' check (role in ('admin', 'super_admin')),
  created_at timestamptz not null default now()
);

-- Safely upgrade existing V1/V2 admin_users table if columns are missing
alter table public.admin_users add column if not exists id uuid default gen_random_uuid();
alter table public.admin_users add column if not exists email text;
alter table public.admin_users add column if not exists display_name text not null default '';
alter table public.admin_users add column if not exists role text not null default 'admin';
alter table public.admin_users add column if not exists created_at timestamptz not null default now();

-- Backfill any null IDs
update public.admin_users set id = gen_random_uuid() where id is null;

-- Safely ensure role check constraint allows only 'admin' or 'super_admin'
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.admin_users'::regclass
      and conname = 'admin_users_role_check'
  ) then
    alter table public.admin_users
      add constraint admin_users_role_check check (role in ('admin', 'super_admin'));
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.admin_users'::regclass
      and conname = 'admin_users_user_id_key'
      and contype in ('u', 'p')
  ) then
    -- Ensure a unique constraint/index exists on user_id for ON CONFLICT (user_id)
    create unique index if not exists idx_admin_users_user_id_unique on public.admin_users(user_id);
  end if;
end $$;

create unique index if not exists idx_admin_users_id_unique on public.admin_users(id);
create index if not exists idx_admin_users_user_id on public.admin_users(user_id);
create index if not exists idx_admin_users_email on public.admin_users(lower(email));

-- Security-definer helper functions prevent infinite RLS recursion on admin_users
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users
    where user_id = auth.uid()
      and role in ('admin', 'super_admin')
  );
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users
    where user_id = auth.uid()
      and role = 'super_admin'
  );
$$;

-- Prevent regular authenticated users from ever modifying roles or admin records
create or replace function public.protect_admin_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Service role (auth.uid() is null) is allowed during authorized server setup
  if auth.uid() is null or public.is_super_admin() then
    if tg_op = 'DELETE' then
      return old;
    end if;
    return new;
  end if;

  raise exception 'Unauthorized: only super_admin or server setup may modify admin_users';
end;
$$;

drop trigger if exists trg_protect_admin_role on public.admin_users;
create trigger trg_protect_admin_role
  before insert or update or delete on public.admin_users
  for each row execute function public.protect_admin_role();

alter table public.admin_users enable row level security;

-- Lock down policies using security-definer helper (zero recursion)
drop policy if exists "Admins can view own admin record" on public.admin_users;
create policy "Admins can view own admin record"
  on public.admin_users for select
  using (auth.uid() = user_id or public.is_super_admin());

drop policy if exists "Super admins manage admin_users" on public.admin_users;
create policy "Super admins manage admin_users"
  on public.admin_users for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- Explicit guarantee: regular users have NO INSERT/UPDATE/DELETE policies on admin_users.
-- Account creation and initial role assignment happen strictly via service_role on the server.

-- Refresh PostgREST schema cache immediately
notify pgrst, 'reload schema';
