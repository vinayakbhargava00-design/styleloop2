-- =============================================================================
-- StyleLoop V2 — PostgreSQL Role Grants (Required for Supabase API Roles)
-- RLS stays 100% ENABLED on every table. Grants only allow PostgREST roles to
-- reach the tables so RLS policies can evaluate access safely.
-- =============================================================================

grant usage on schema public to anon, authenticated, service_role;

-- Server-side service_role (used ONLY in /api and scripts/setup-admin.mjs)
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant all on all routines in schema public to service_role;

-- Helper functions used by RLS policies
grant execute on function public.is_admin() to anon, authenticated, service_role;
grant execute on function public.is_super_admin() to anon, authenticated, service_role;

-- Anonymous (public storefront) — strictly read-only catalog + safe click/review submit
grant select on table
  public.categories,
  public.brands,
  public.products,
  public.product_images,
  public.collections,
  public.collection_products,
  public.affiliate_links,
  public.reviews,
  public.active_collections
to anon;

grant insert on table
  public.affiliate_clicks,
  public.reviews
to anon;

-- Authenticated users — RLS strictly restricts admin actions to public.is_admin()
-- and wishlists to auth.uid() = user_id.
grant select on table
  public.admin_users,
  public.active_collections
to authenticated;

grant select, insert, update, delete on table
  public.categories,
  public.brands,
  public.products,
  public.product_images,
  public.collections,
  public.collection_products,
  public.affiliate_links,
  public.affiliate_clicks,
  public.reviews,
  public.wishlists
to authenticated;

-- Explicitly ensure anon/authenticated CANNOT insert/update/delete admin_users
revoke insert, update, delete, truncate on table public.admin_users from anon, authenticated;
revoke select on table public.admin_users from anon;
revoke select on table public.affiliate_clicks from anon;

grant usage, select on all sequences in schema public to anon, authenticated;

-- Refresh PostgREST schema cache
notify pgrst, 'reload schema';
