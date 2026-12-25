-- =============================================================================
-- StyleLoop V2 — Migration 007: Add AJIO Affiliate Platform Support
-- Safe & idempotent: keeps all existing data and RLS policies intact.
-- =============================================================================

alter table public.affiliate_links drop constraint if exists affiliate_links_platform_check;
alter table public.affiliate_links
  add constraint affiliate_links_platform_check
  check (platform in ('Amazon', 'Flipkart', 'Myntra', 'AJIO'));

alter table public.affiliate_clicks drop constraint if exists affiliate_clicks_platform_check;
alter table public.affiliate_clicks
  add constraint affiliate_clicks_platform_check
  check (platform in ('Amazon', 'Flipkart', 'Myntra', 'AJIO'));

drop policy if exists "Anyone can record affiliate click" on public.affiliate_clicks;
create policy "Anyone can record affiliate click"
  on public.affiliate_clicks for insert
  with check (platform in ('Amazon', 'Flipkart', 'Myntra', 'AJIO'));

notify pgrst, 'reload schema';
