# StyleLoop V2 — Fashion Affiliate Discovery Platform

A full-stack editorial fashion discovery and affiliate platform built with **React**, **TypeScript**, **Tailwind CSS v4**, **Supabase** (PostgreSQL, Auth, Storage, RLS), and **Vercel** deployment configuration.

## Key Features

- **Premium Editorial Design**: Warm cream (`#f7f5ef`) canvas, ivory cards, deep espresso ink (`#171715`), beige/sand layers, and champagne accents (`#d7c6a7`).
- **Complete Shopping Routes**:
  - `/` (Home with festive banner, category edits, trending, new arrivals, deals under ₹499/₹999, try-on split)
  - `/men` (Men + unisex curated essentials & ethnic wear)
  - `/women` (Fixed! Includes unisex staples + 8 dedicated subsections: Western Wear, Ethnic Wear, Dresses, Kurtis, Sarees, Co-ord Sets, Tops, Footwear)
  - `/traditional` (10 dedicated categories: Men's Kurta, Sherwani, Ethnic Jackets, Women's Sarees, Lehengas, Anarkali Suits, Salwar Suits, Kurtis, Festive Wear, Wedding Wear)
  - `/festive` (Active non-expired campaigns only: Diwali, Wedding Season, Festive Ethnic Wear, Party Wear, Special Occasion Outfits)
  - `/sneakers`, `/accessories`, `/new-arrivals`, `/trending`, `/deals`, `/search`, `/wishlist`, `/shop`
- **Typo-Tolerant Global Search**: Damerau-Levenshtein fuzzy matching + fashion alias normalization (`tshirt`, `t shrt`, `oversizd`, `kurt`, `sare`, `snekers`, `hoodi`), live autocomplete suggestions, category suggestions, IME-safe Enter handling, and strict relevance filtering (never displays unrelated products to fill results).
- **8-Option Sorting + Combined Filters**: Recommended, Price Low→High, Price High→Low, Highest Rated, Most Reviewed, Biggest Verified Discount, Newest Arrivals, Most Popular — combined with price presets, min/max, category, brand, rating, colour, size, availability, verified-discount toggle, active filter chips, and mobile filter drawer.
- **Product Details (`/product/:id`)**: Dedicated URL (slug or UUID), image gallery + lightbox, colour/size selectors, verified discount badge only when verified, Wishlist, Try This Outfit (passes selected colour & size), Amazon & Flipkart affiliate buttons with click tracking, moderated reviews & review submission form, and similar products.
- **Prompt-Based Virtual Try-On (`/try-on/:id`)**: Zero AI APIs. Blob image downloader with cross-origin fallback, customizable garment colour/size/scene prompt builder, one-click clipboard copy, and instructions for external AI tools.
- **Protected Admin Dashboard (`/admin`)**:
  - Supabase Auth login verified against `public.admin_users`
  - **Overview**, **Add/Edit Product** (with Supabase Storage upload), **Manage Products** (search, publish/unpublish, delete confirm modal, bulk category assignment), **Collections & Festive Offers** (start/end dates, banner upload, auto-expiry status), **Analytics** (Amazon vs Flipkart SVG bar chart, category performance, top clicked products, date range filters, CSV export), **Review Moderation** (approve/reject/delete; zero fake reviews).

## Local Development

```bash
npm install
cp .env.example .env.local
# Fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm run dev
```

When Supabase environment variables are not configured, the storefront runs smoothly on a curated **Preview Catalog** clearly labeled `Demo` / `Preview Catalog`. Admin write actions, Storage uploads, live reviews, and click persistence require Supabase.

## Supabase Setup

1. Create a Supabase project.
2. Open **SQL Editor** and run:
   - [`supabase/migrations/001_styleloop_v2.sql`](supabase/migrations/001_styleloop_v2.sql) (creates all 10+ tables, `is_admin()` helper, RLS policies, triggers, and `styleloop-media` Storage bucket).
   - [`supabase/migrations/002_seed_catalog.sql`](supabase/migrations/002_seed_catalog.sql) (optional starter categories, brands, festive collections, and sample products — zero fake reviews or invented affiliate links).
3. In **Authentication → Users**, create your admin user account.
4. Copy that user's **UUID** and grant admin access in SQL Editor:
   ```sql
   insert into public.admin_users (user_id, email, role)
   values ('YOUR-USER-UUID', 'you@domain.com', 'super_admin');
   ```
5. In **Authentication → URL Configuration**, add your Vercel production domain to **Site URL** and **Redirect URLs**.

## Vercel Deployment Checklist

1. Push this repository to GitHub/GitLab/Bitbucket and import into **Vercel**.
2. Framework preset is automatically detected as **Vite** (`vercel.json` is preconfigured for SPA rewrites and `/api/*` serverless routes).
3. Add these **Environment Variables** in Vercel Project Settings:
   - `VITE_SUPABASE_URL` — your Supabase project URL
   - `VITE_SUPABASE_ANON_KEY` — your Supabase `anon` public key
   - `VITE_SITE_URL` — your deployed Vercel URL (e.g., `https://styleloop.vercel.app`)
   - `SUPABASE_URL` — same Supabase project URL (server-side API routes)
   - `SUPABASE_SERVICE_ROLE_KEY` — Supabase `service_role` key (**server-only, never prefix with `VITE_`**)
4. Deploy. Verify:
   - `GET /api/health` returns `{ ok: true, supabaseConfigured: true }`
   - Refreshing deep routes (`/women`, `/traditional`, `/festive`, `/product/...`, `/admin`) works without 404s.
   - Admin login works at `/admin` and new products/uploads persist after refresh.
   - Amazon/Flipkart button clicks record into `public.affiliate_clicks`.

## Scripts

- `npm run dev` — Start Vite dev server
- `npm run build` — Type-check (`tsc -b`) and build production bundle
- `npm run lint` — Run Oxlint checks
- `npm run preview` — Preview production build locally
