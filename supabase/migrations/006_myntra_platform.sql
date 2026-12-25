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
