-- =============================================================================
-- StyleLoop V2 — Complete PostgreSQL Schema, RLS Policies & Storage Setup
-- Run this migration in your Supabase SQL Editor (or via supabase db push).
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. Admin Users & Helper Function
-- -----------------------------------------------------------------------------
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text,
  role text not null default 'admin' check (role in ('admin', 'super_admin')),
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

-- Security-definer helpers prevent infinite recursion in RLS policies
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

drop policy if exists "Admins can view own admin record" on public.admin_users;
create policy "Admins can view own admin record"
  on public.admin_users for select
  using (auth.uid() = user_id or public.is_super_admin());

drop policy if exists "Super admins manage admin_users" on public.admin_users;
create policy "Super admins manage admin_users"
  on public.admin_users for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- -----------------------------------------------------------------------------
-- 2. Categories & Brands
-- -----------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  slug text unique not null,
  parent_group text not null default 'General',
  description text not null default '',
  banner_url text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Safely upgrade existing V1 categories table if columns are missing
alter table public.categories add column if not exists slug text;
alter table public.categories add column if not exists parent_group text not null default 'General';
alter table public.categories add column if not exists description text not null default '';
alter table public.categories add column if not exists banner_url text;
alter table public.categories add column if not exists sort_order integer not null default 0;
alter table public.categories add column if not exists is_active boolean not null default true;
alter table public.categories add column if not exists created_at timestamptz not null default now();

create table if not exists public.brands (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  slug text unique not null,
  description text not null default '',
  logo_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 3. Products & Images
-- -----------------------------------------------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text unique,
  name text not null,
  description text not null default '',
  category_id uuid references public.categories(id) on delete set null,
  brand_id uuid references public.brands(id) on delete set null,
  brand text not null default '',
  subcategory text not null default '',
  audience text not null default 'Unisex' check (audience in ('Men', 'Women', 'Unisex')),
  price integer not null check (price >= 0),
  original_price integer check (original_price is null or original_price >= price),
  discount_verified boolean not null default false,
  demo_rating numeric(3,2) not null default 0 check (demo_rating >= 0 and demo_rating <= 5),
  review_count integer not null default 0 check (review_count >= 0),
  sizes text[] not null default '{}',
  colours text[] not null default '{}',
  tags text[] not null default '{}',
  fabric text not null default '',
  fit text not null default '',
  occasion text not null default '',
  in_stock boolean not null default true,
  stock_status text not null default 'in_stock' check (stock_status in ('in_stock', 'low_stock', 'out_of_stock')),
  featured boolean not null default false,
  is_trending boolean not null default false,
  is_new_arrival boolean not null default false,
  popularity_score integer not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Backfill columns safely if upgrading from V1 schema
alter table public.products add column if not exists slug text;
alter table public.products add column if not exists brand_id uuid references public.brands(id) on delete set null;
alter table public.products add column if not exists subcategory text not null default '';
alter table public.products add column if not exists discount_verified boolean not null default false;
alter table public.products add column if not exists tags text[] not null default '{}';
alter table public.products add column if not exists fabric text not null default '';
alter table public.products add column if not exists fit text not null default '';
alter table public.products add column if not exists occasion text not null default '';
alter table public.products add column if not exists in_stock boolean not null default true;
alter table public.products add column if not exists stock_status text not null default 'in_stock';
alter table public.products add column if not exists is_trending boolean not null default false;
alter table public.products add column if not exists is_new_arrival boolean not null default false;
alter table public.products add column if not exists popularity_score integer not null default 0;
alter table public.products add column if not exists updated_at timestamptz not null default now();

create index if not exists idx_products_published on public.products(published);
create index if not exists idx_products_audience on public.products(audience);
create index if not exists idx_products_category on public.products(category_id);
create index if not exists idx_products_brand on public.products(brand_id);
create index if not exists idx_products_price on public.products(price);
create index if not exists idx_products_created on public.products(created_at desc);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  alt text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_product_images_product on public.product_images(product_id, sort_order);

-- -----------------------------------------------------------------------------
-- 4. Collections & Festive Offers
-- -----------------------------------------------------------------------------
create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  subtitle text not null default '',
  description text not null default '',
  banner_url text,
  collection_type text not null default 'festive' check (collection_type in ('festive', 'traditional', 'editorial', 'offer')),
  verified_discount integer check (verified_discount is null or (verified_discount >= 1 and verified_discount <= 90)),
  discount_verified boolean not null default false,
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean not null default true,
  featured_on_home boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.collection_products (
  collection_id uuid not null references public.collections(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  sort_order integer not null default 0,
  primary key (collection_id, product_id)
);

-- -----------------------------------------------------------------------------
-- 5. Affiliate Links & Click Tracking
-- -----------------------------------------------------------------------------
create table if not exists public.affiliate_links (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  platform text not null check (platform in ('Amazon', 'Flipkart')),
  url text not null,
  is_verified boolean not null default true,
  verified_at timestamptz,
  last_price integer check (last_price is null or last_price >= 0),
  created_at timestamptz not null default now(),
  unique (product_id, platform)
);

create table if not exists public.affiliate_clicks (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete set null,
  platform text not null check (platform in ('Amazon', 'Flipkart')),
  source text not null default 'product_detail',
  referrer text,
  clicked_at timestamptz not null default now()
);

create index if not exists idx_affiliate_clicks_date on public.affiliate_clicks(clicked_at desc);
create index if not exists idx_affiliate_clicks_product on public.affiliate_clicks(product_id);
create index if not exists idx_affiliate_clicks_platform on public.affiliate_clicks(platform);

-- -----------------------------------------------------------------------------
-- 6. Reviews & Wishlists
-- -----------------------------------------------------------------------------
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  author_name text not null default 'StyleLoop Shopper',
  rating smallint not null check (rating between 1 and 5),
  title text not null default '',
  body text not null,
  verified_purchase boolean not null default false,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

alter table public.reviews add column if not exists author_name text not null default 'StyleLoop Shopper';
alter table public.reviews add column if not exists title text not null default '';
alter table public.reviews add column if not exists status text not null default 'pending';

create index if not exists idx_reviews_product_status on public.reviews(product_id, status);

create table if not exists public.wishlists (
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

-- -----------------------------------------------------------------------------
-- 7. Updated-at Triggers
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

drop trigger if exists trg_collections_updated_at on public.collections;
create trigger trg_collections_updated_at
  before update on public.collections
  for each row execute function public.set_updated_at();

-- Helper view for currently active, non-expired festive/promotional collections
create or replace view public.active_collections as
select *
from public.collections
where is_active = true
  and (starts_at is null or starts_at <= now())
  and (ends_at is null or ends_at >= now())
order by sort_order asc, created_at desc;

-- -----------------------------------------------------------------------------
-- 8. Row Level Security (RLS) Policies
-- -----------------------------------------------------------------------------
alter table public.categories enable row level security;
alter table public.brands enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.collections enable row level security;
alter table public.collection_products enable row level security;
alter table public.affiliate_links enable row level security;
alter table public.affiliate_clicks enable row level security;
alter table public.reviews enable row level security;
alter table public.wishlists enable row level security;

-- Public Read Policies
drop policy if exists "Categories are public" on public.categories;
create policy "Categories are public"
  on public.categories for select
  using (is_active = true or public.is_admin());

drop policy if exists "Brands are public" on public.brands;
create policy "Brands are public"
  on public.brands for select
  using (is_active = true or public.is_admin());

drop policy if exists "Published catalog is public" on public.products;
create policy "Published catalog is public"
  on public.products for select
  using (published = true or public.is_admin());

drop policy if exists "Product images are public" on public.product_images;
create policy "Product images are public"
  on public.product_images for select
  using (
    exists (
      select 1 from public.products p
      where p.id = product_images.product_id and (p.published = true or public.is_admin())
    )
  );

drop policy if exists "Active collections are public" on public.collections;
create policy "Active collections are public"
  on public.collections for select
  using (
    public.is_admin()
    or (
      is_active = true
      and (starts_at is null or starts_at <= now())
      and (ends_at is null or ends_at >= now())
    )
  );

drop policy if exists "Collection products are public" on public.collection_products;
create policy "Collection products are public"
  on public.collection_products for select
  using (true);

drop policy if exists "Affiliate links are public" on public.affiliate_links;
create policy "Affiliate links are public"
  on public.affiliate_links for select
  using (true);

drop policy if exists "Approved reviews are public" on public.reviews;
drop policy if exists "Verified reviews are public" on public.reviews;
create policy "Approved reviews are public"
  on public.reviews for select
  using (status = 'approved' or public.is_admin());

-- Public Submission Policies (Safe / Restricted)
drop policy if exists "Anyone can submit pending review" on public.reviews;
create policy "Anyone can submit pending review"
  on public.reviews for insert
  with check (status = 'pending' and verified_purchase = false);

drop policy if exists "Anyone can record affiliate click" on public.affiliate_clicks;
create policy "Anyone can record affiliate click"
  on public.affiliate_clicks for insert
  with check (platform in ('Amazon', 'Flipkart'));

-- Authenticated User Wishlists
drop policy if exists "Users manage own wishlist" on public.wishlists;
create policy "Users manage own wishlist"
  on public.wishlists for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Admin Full Management Policies
drop policy if exists "Admin manage categories" on public.categories;
create policy "Admin manage categories"
  on public.categories for all
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin manage brands" on public.brands;
create policy "Admin manage brands"
  on public.brands for all
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin manage catalog" on public.products;
create policy "Admin manage catalog"
  on public.products for all
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin manage product images" on public.product_images;
create policy "Admin manage product images"
  on public.product_images for all
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin manage collections" on public.collections;
create policy "Admin manage collections"
  on public.collections for all
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin manage collection products" on public.collection_products;
create policy "Admin manage collection products"
  on public.collection_products for all
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin manage affiliate links" on public.affiliate_links;
create policy "Admin manage affiliate links"
  on public.affiliate_links for all
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin view affiliate clicks" on public.affiliate_clicks;
create policy "Admin view affiliate clicks"
  on public.affiliate_clicks for select
  using (public.is_admin());

drop policy if exists "Admin delete affiliate clicks" on public.affiliate_clicks;
create policy "Admin delete affiliate clicks"
  on public.affiliate_clicks for delete
  using (public.is_admin());

drop policy if exists "Admin manage reviews" on public.reviews;
create policy "Admin manage reviews"
  on public.reviews for all
  using (public.is_admin()) with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- 9. Supabase Storage Bucket for Product & Campaign Media
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'styleloop-media',
  'styleloop-media',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do nothing;

drop policy if exists "Public read styleloop-media" on storage.objects;
create policy "Public read styleloop-media"
  on storage.objects for select
  using (bucket_id = 'styleloop-media');

drop policy if exists "Admin upload styleloop-media" on storage.objects;
create policy "Admin upload styleloop-media"
  on storage.objects for insert
  with check (bucket_id = 'styleloop-media' and public.is_admin());

drop policy if exists "Admin update styleloop-media" on storage.objects;
create policy "Admin update styleloop-media"
  on storage.objects for update
  using (bucket_id = 'styleloop-media' and public.is_admin())
  with check (bucket_id = 'styleloop-media' and public.is_admin());

drop policy if exists "Admin delete styleloop-media" on storage.objects;
create policy "Admin delete styleloop-media"
  on storage.objects for delete
  using (bucket_id = 'styleloop-media' and public.is_admin());

-- Refresh PostgREST schema cache immediately
notify pgrst, 'reload schema';

-- ====== 003_admin_auth_upgrade.sql ======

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
