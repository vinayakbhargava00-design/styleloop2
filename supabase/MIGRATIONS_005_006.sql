-- =============================================================================
-- StyleLoop V2 — Migration 005: AI Product Importer, Team Management,
--                              Activity Logs & Site Settings
-- Safe & idempotent: preserves all existing tables and data, keeps RLS enabled.
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. Upgrade public.admin_users for Full-Access Team Management
-- -----------------------------------------------------------------------------
alter table public.admin_users add column if not exists status text not null default 'active';
alter table public.admin_users add column if not exists invited_by uuid references auth.users(id) on delete set null;
alter table public.admin_users add column if not exists last_login_at timestamptz;
alter table public.admin_users add column if not exists updated_at timestamptz not null default now();

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.admin_users'::regclass
      and conname = 'admin_users_status_check'
  ) then
    alter table public.admin_users
      add constraint admin_users_status_check
      check (status in ('active', 'invited', 'suspended'));
  end if;
end $$;

-- Normalize any existing admin rows so current owners remain active with full access
update public.admin_users set status = 'active' where status is null;

-- Recursion-safe active admin check (every active admin gets FULL permissions)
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
      and status = 'active'
      and role in ('admin', 'super_admin')
  );
$$;

-- Protect against accidentally suspending or deleting the LAST active administrator
create or replace function public.prevent_last_active_admin_loss()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  remaining_active integer;
begin
  if tg_op = 'DELETE' then
    if old.status = 'active' then
      select count(*) into remaining_active
      from public.admin_users
      where status = 'active' and user_id <> old.user_id;
      if remaining_active = 0 then
        raise exception 'Cannot remove the last active administrator account.';
      end if;
    end if;
    return old;
  end if;

  if tg_op = 'UPDATE' then
    if old.status = 'active' and new.status <> 'active' then
      select count(*) into remaining_active
      from public.admin_users
      where status = 'active' and user_id <> old.user_id;
      if remaining_active = 0 then
        raise exception 'Cannot suspend or deactivate the last active administrator account.';
      end if;
    end if;
    new.updated_at = now();
    return new;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_prevent_last_active_admin_loss on public.admin_users;
create trigger trg_prevent_last_active_admin_loss
  before update or delete on public.admin_users
  for each row execute function public.prevent_last_active_admin_loss();

-- Allow any active admin to view the full team directory (mutations stay server-only via service_role)
drop policy if exists "Admins can view own admin record" on public.admin_users;
create policy "Admins can view own admin record"
  on public.admin_users for select
  using (auth.uid() = user_id or public.is_admin());

-- Keep existing role-protection trigger so regular authenticated users can NEVER self-promote
create or replace function public.protect_admin_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Service role (auth.uid() is null) handles authorized server-side team management
  if auth.uid() is null or public.is_admin() then
    if tg_op = 'DELETE' then
      return old;
    end if;
    return new;
  end if;

  raise exception 'Unauthorized: only active admins or authorized server endpoints may modify admin_users';
end;
$$;

drop trigger if exists trg_protect_admin_role on public.admin_users;
create trigger trg_protect_admin_role
  before insert or update or delete on public.admin_users
  for each row execute function public.protect_admin_role();

-- -----------------------------------------------------------------------------
-- 2. Extend public.products (Reusing Existing Table — Zero Data Loss)
-- -----------------------------------------------------------------------------
alter table public.products add column if not exists short_description text not null default '';
alter table public.products add column if not exists source_url text;
alter table public.products add column if not exists source_platform text;
alter table public.products add column if not exists specifications jsonb not null default '{}'::jsonb;
alter table public.products add column if not exists imported_by uuid references auth.users(id) on delete set null;
alter table public.products add column if not exists updated_by uuid references auth.users(id) on delete set null;

create index if not exists idx_products_source_url
  on public.products (lower(source_url))
  where source_url is not null and source_url <> '';

-- -----------------------------------------------------------------------------
-- 3. Admin Activity Logs (Tamper-Resistant Audit Trail)
-- -----------------------------------------------------------------------------
create table if not exists public.admin_activity_logs (
  id uuid primary key default gen_random_uuid(),
  admin_user_id uuid references auth.users(id) on delete set null,
  admin_name text not null default '',
  admin_email text not null default '',
  action text not null,
  entity_type text not null,
  entity_id text,
  entity_label text not null default '',
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_activity_logs_created_at
  on public.admin_activity_logs (created_at desc);
create index if not exists idx_activity_logs_action
  on public.admin_activity_logs (action);
create index if not exists idx_activity_logs_admin
  on public.admin_activity_logs (admin_user_id);

alter table public.admin_activity_logs enable row level security;

drop policy if exists "Active admins view activity logs" on public.admin_activity_logs;
create policy "Active admins view activity logs"
  on public.admin_activity_logs for select
  using (public.is_admin());

drop policy if exists "Active admins insert activity logs" on public.admin_activity_logs;
create policy "Active admins insert activity logs"
  on public.admin_activity_logs for insert
  with check (public.is_admin());

-- No UPDATE or DELETE policies: audit logs are append-only for client roles.

-- -----------------------------------------------------------------------------
-- 4. Site Settings (Editable by Any Active Admin)
-- -----------------------------------------------------------------------------
create table if not exists public.site_settings (
  id text primary key default 'default',
  announcement_text text not null default 'Festive Season Edit Now Live — Curated Diwali, Wedding & Occasion Wear',
  announcement_link text not null default '/festive',
  hero_kicker text not null default 'Curated Fashion Discovery · V2',
  hero_title text not null default E'Your Style.\nYour Budget.',
  hero_description text not null default 'Editorial contemporary fashion, heritage Indian ethnic wear, and refined daily essentials curated from trusted retailers with transparent pricing.',
  hero_image_url text not null default 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1800&q=90',
  affiliate_disclosure text not null default 'Qualifying purchases made through affiliate links may earn StyleLoop a commission at no extra cost to you.',
  default_ai_tone text not null default 'gen-z' check (default_ai_tone in ('gen-z', 'editorial', 'minimal')),
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

insert into public.site_settings (id)
values ('default')
on conflict (id) do nothing;

alter table public.site_settings enable row level security;

drop policy if exists "Site settings are public read" on public.site_settings;
create policy "Site settings are public read"
  on public.site_settings for select
  using (true);

drop policy if exists "Active admins manage site settings" on public.site_settings;
create policy "Active admins manage site settings"
  on public.site_settings for all
  using (public.is_admin())
  with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- 5. PostgreSQL Role Grants (Keeping RLS 100% Enabled)
-- -----------------------------------------------------------------------------
grant usage on schema public to anon, authenticated, service_role;

grant all on table
  public.admin_activity_logs,
  public.site_settings
to service_role;

grant select on table public.site_settings to anon, authenticated;
grant insert, update on table public.site_settings to authenticated;

grant select, insert on table public.admin_activity_logs to authenticated;
revoke update, delete, truncate on table public.admin_activity_logs from anon, authenticated;
revoke select, insert, update, delete on table public.admin_activity_logs from anon;

grant execute on function public.is_admin() to anon, authenticated, service_role;

-- Refresh PostgREST schema cache immediately
notify pgrst, 'reload schema';

-- ====== 006_myntra_platform.sql ======

-- =============================================================================
-- StyleLoop V2 — Migration 006: Add Myntra Affiliate Platform Support
-- Safe & idempotent: keeps all existing data and RLS policies intact.
-- =============================================================================

-- Update affiliate_links platform check constraint to include Myntra
alter table public.affiliate_links drop constraint if exists affiliate_links_platform_check;
alter table public.affiliate_links
  add constraint affiliate_links_platform_check
  check (platform in ('Amazon', 'Flipkart', 'Myntra'));

-- Update affiliate_clicks platform check constraint to include Myntra
alter table public.affiliate_clicks drop constraint if exists affiliate_clicks_platform_check;
alter table public.affiliate_clicks
  add constraint affiliate_clicks_platform_check
  check (platform in ('Amazon', 'Flipkart', 'Myntra'));

-- Update RLS policy so anonymous shoppers can log Myntra affiliate clicks safely
drop policy if exists "Anyone can record affiliate click" on public.affiliate_clicks;
create policy "Anyone can record affiliate click"
  on public.affiliate_clicks for insert
  with check (platform in ('Amazon', 'Flipkart', 'Myntra'));

-- Refresh PostgREST schema cache immediately
notify pgrst, 'reload schema';
