-- =============================================================================
-- StyleLoop V2 — Seed Catalog (Categories, Brands, Collections, Sample Products)
-- Safe to run multiple times (uses ON CONFLICT DO NOTHING).
-- NOTE: No fake reviews or fabricated affiliate URLs are seeded.
--       discount_verified is set to false until you verify live retailer prices.
-- =============================================================================

insert into public.categories (name, slug, parent_group, description, sort_order) values
  ('T-Shirts', 't-shirts', 'Western', 'Relaxed tees, oversized silhouettes, and everyday cotton staples.', 1),
  ('Shirts', 'shirts', 'Western', 'Linen blends, structured oxfords, and tailored button-downs.', 2),
  ('Hoodies', 'hoodies', 'Western', 'Warm neutral hoodies and brushed fleece layering essentials.', 3),
  ('Bottoms', 'bottoms', 'Western', 'Utility cargos, wide-leg trousers, and tailored chinos.', 4),
  ('Dresses', 'dresses', 'Women', 'Slip dresses, structured midis, and effortless occasion silhouettes.', 5),
  ('Tops', 'tops', 'Women', 'Minimalist knit tops, satin blouses, and everyday camis.', 6),
  ('Co-ord Sets', 'co-ord-sets', 'Women', 'Fluid matching sets designed for polished day-to-evening dressing.', 7),
  ('Footwear', 'footwear', 'Footwear', 'Strappy heels, minimalist mules, and everyday flats.', 8),
  ('Sneakers', 'sneakers', 'Footwear', 'Low-profile court trainers and archival retro runners.', 9),
  ('Accessories', 'accessories', 'Accessories', 'Sculpted bags, eyewear, watches, and refined accents.', 10),
  ('Kurtis', 'kurtis', 'Traditional', 'Handblock cotton, chikankari, and festive straight kurtis.', 11),
  ('Sarees', 'sarees', 'Traditional', 'Banarasi silk, organza, and contemporary drape sarees.', 12),
  ('Lehengas', 'lehengas', 'Traditional', 'Heritage bridal and festive lehenga choli ensembles.', 13),
  ('Anarkali Suits', 'anarkali-suits', 'Traditional', 'Flared floor-length anarkalis with zari and mirror accents.', 14),
  ('Salwar Suits', 'salwar-suits', 'Traditional', 'Graceful palazzo, straight-cut, and sharara suit sets.', 15),
  ('Men''s Kurta', 'mens-kurta', 'Traditional', 'Tailored cotton, silk-blend, and embroidered festive kurtas.', 16),
  ('Sherwani', 'sherwani', 'Traditional', 'Regal embroidered sherwanis for weddings and grand celebrations.', 17),
  ('Ethnic Jackets', 'ethnic-jackets', 'Traditional', 'Nehru jackets and woven bundi vests for layered ethnic style.', 18)
on conflict (slug) do nothing;

insert into public.brands (name, slug, description) values
  ('StyleLoop Studio', 'styleloop-studio', 'Core minimalist wardrobe essentials.'),
  ('North & Loom', 'north-and-loom', 'Heavyweight fleece and relaxed contemporary basics.'),
  ('Urban Field', 'urban-field', 'Functional silhouettes and clean utility wear.'),
  ('Court Standard', 'court-standard', 'Timeless low-profile sneakers.'),
  ('Atelier Linen', 'atelier-linen', 'Breathable linen and warm neutral tailoring.'),
  ('Forma', 'forma', 'Sculpted accessories and understated hardware.'),
  ('Élan', 'elan', 'Fluid women''s western separates and co-ord sets.'),
  ('Loop Athletics', 'loop-athletics', 'Lightweight retro running footwear.'),
  ('Katha Heritage', 'katha-heritage', 'Artisan-woven sarees, lehengas, and festive silhouettes.'),
  ('Noor Atelier', 'noor-atelier', 'Modern kurtis, anarkalis, and salwar suit sets.'),
  ('Rivaaz Men', 'rivaaz-men', 'Tailored kurtas, Nehru jackets, and wedding sherwanis.'),
  ('Viraasat Loom', 'viraasat-loom', 'Handloom weaves crafted for Diwali and wedding season.')
on conflict (slug) do nothing;

-- Seed Festive & Traditional Collections
insert into public.collections (slug, title, subtitle, description, banner_url, collection_type, verified_discount, discount_verified, starts_at, ends_at, is_active, featured_on_home, sort_order) values
  ('diwali-collection', 'Diwali Collection', 'FESTIVE EDIT', 'Luminous silks, champagne embroideries, and candlelit silhouettes curated for the festival of lights.', 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1600&q=85', 'festive', null, false, now() - interval '7 days', now() + interval '90 days', true, true, 1),
  ('wedding-season', 'Wedding Season', 'CEREMONY & CELEBRATION', 'Heirloom lehengas, regal sherwanis, and zari-bordered sarees for sangeets, pheras, and receptions.', 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=1600&q=85', 'festive', null, false, now() - interval '7 days', now() + interval '120 days', true, true, 2),
  ('festive-ethnic-wear', 'Festive Ethnic Wear', 'ARTISAN PICKS', 'Graceful anarkalis, embroidered kurtas, and woven ethnic jackets designed for effortless festive style.', 'https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=1600&q=85', 'festive', null, false, now() - interval '7 days', now() + interval '90 days', true, false, 3),
  ('party-wear', 'Party Wear', 'AFTER DARK', 'Fluid satin dresses, sculpted accessories, and sleek tailoring built for cocktail evenings.', 'https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=1600&q=85', 'festive', null, false, now() - interval '7 days', now() + interval '60 days', true, false, 4),
  ('special-occasion-outfits', 'Special Occasion Outfits', 'CURATED OCCASIONS', 'Standout co-ords, draped sarees, and tailored separates for milestone moments and family gatherings.', 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=1600&q=85', 'festive', null, false, now() - interval '7 days', now() + interval '90 days', true, false, 5)
on conflict (slug) do nothing;

-- Sample Products (expand or edit anytime via /admin)
insert into public.products (slug, name, description, category_id, brand_id, brand, subcategory, audience, price, original_price, discount_verified, demo_rating, review_count, sizes, colours, tags, fabric, fit, occasion, in_stock, stock_status, featured, is_trending, is_new_arrival, popularity_score, published)
select 'essential-oversized-tee', 'Essential Oversized Tee', 'A relaxed everyday tee in substantial 240 GSM cotton jersey, shaped with dropped shoulders for an easy oversized silhouette.', c.id, b.id, b.name, 'Oversized', 'Unisex', 499, 899, false, 4.4, 18, array['XS','S','M','L','XL'], array['Ivory','Black','Stone'], array['tshirt','t-shirt','oversized','cotton','casual','streetwear'], '100% Cotton Jersey', 'Oversized', 'Everyday', true, 'in_stock', true, true, true, 92, true
from public.categories c, public.brands b where c.slug = 't-shirts' and b.slug = 'styleloop-studio'
on conflict (slug) do nothing;

insert into public.products (slug, name, description, category_id, brand_id, brand, subcategory, audience, price, original_price, discount_verified, demo_rating, review_count, sizes, colours, tags, fabric, fit, occasion, in_stock, stock_status, featured, is_trending, is_new_arrival, popularity_score, published)
select 'champagne-hooded-sweatshirt', 'Champagne Hooded Sweatshirt', 'A softly structured hoodie in warm neutral champagne tones with brushed fleece interior for considered everyday layering.', c.id, b.id, b.name, 'Pullover Hoodie', 'Unisex', 999, 1799, false, 4.6, 32, array['S','M','L','XL'], array['Champagne','Charcoal'], array['hoodie','sweatshirt','winter','oversized','fleece','neutral'], 'Brushed Cotton Fleece', 'Relaxed', 'Casual', true, 'in_stock', true, true, false, 95, true
from public.categories c, public.brands b where c.slug = 'hoodies' and b.slug = 'north-and-loom'
on conflict (slug) do nothing;

insert into public.products (slug, name, description, category_id, brand_id, brand, subcategory, audience, price, original_price, discount_verified, demo_rating, review_count, sizes, colours, tags, fabric, fit, occasion, in_stock, stock_status, featured, is_trending, is_new_arrival, popularity_score, published)
select 'ivory-banarasi-silk-saree', 'Ivory Banarasi Silk Saree', 'A luminous ivory Banarasi weave featuring delicate antique gold zari motifs and a richly woven pallu.', c.id, b.id, b.name, 'Women''s Sarees', 'Women', 2899, 4999, false, 4.8, 41, array['Free Size'], array['Ivory','Gold','Champagne'], array['saree','banarasi','silk','traditional','ethnic','wedding','diwali','festive'], 'Banarasi Silk Blend', 'Regular Drape', 'Wedding & Festive', true, 'in_stock', true, true, true, 98, true
from public.categories c, public.brands b where c.slug = 'sarees' and b.slug = 'katha-heritage'
on conflict (slug) do nothing;

insert into public.products (slug, name, description, category_id, brand_id, brand, subcategory, audience, price, original_price, discount_verified, demo_rating, review_count, sizes, colours, tags, fabric, fit, occasion, in_stock, stock_status, featured, is_trending, is_new_arrival, popularity_score, published)
select 'champagne-chikankari-kurti', 'Champagne Chikankari Kurti', 'A breathable straight-cut kurti delicately finished with tonal Lucknowi chikankari embroidery.', c.id, b.id, b.name, 'Kurtis', 'Women', 849, 1499, false, 4.7, 36, array['XS','S','M','L','XL','XXL'], array['Champagne','Ivory','Dusty Rose'], array['kurti','kurta','chikankari','ethnic','traditional','women','festive','cotton'], 'Mul Cotton', 'Straight Fit', 'Festive & Casual', true, 'in_stock', true, true, true, 94, true
from public.categories c, public.brands b where c.slug = 'kurtis' and b.slug = 'noor-atelier'
on conflict (slug) do nothing;

insert into public.products (slug, name, description, category_id, brand_id, brand, subcategory, audience, price, original_price, discount_verified, demo_rating, review_count, sizes, colours, tags, fabric, fit, occasion, in_stock, stock_status, featured, is_trending, is_new_arrival, popularity_score, published)
select 'sand-linen-kurta-men', 'Sand Handloom Linen Kurta', 'A refined straight kurta tailored in airy sand linen with subtle placket detailing and wooden buttons.', c.id, b.id, b.name, 'Men''s Kurta', 'Men', 1199, 1999, false, 4.6, 29, array['S','M','L','XL','XXL'], array['Sand','Ivory','Olive'], array['kurta','mens kurta','traditional','ethnic','festive','diwali','linen'], 'Handloom Linen Blend', 'Tailored Regular', 'Festive', true, 'in_stock', true, false, true, 87, true
from public.categories c, public.brands b where c.slug = 'mens-kurta' and b.slug = 'rivaaz-men'
on conflict (slug) do nothing;

insert into public.products (slug, name, description, category_id, brand_id, brand, subcategory, audience, price, original_price, discount_verified, demo_rating, review_count, sizes, colours, tags, fabric, fit, occasion, in_stock, stock_status, featured, is_trending, is_new_arrival, popularity_score, published)
select 'royal-ivory-sherwani', 'Royal Ivory Embroidered Sherwani', 'An heirloom wedding sherwani crafted in raw silk blend with understated resham and antique zari embroidery.', c.id, b.id, b.name, 'Sherwani', 'Men', 5499, 8999, false, 4.9, 19, array['S','M','L','XL','XXL'], array['Ivory','Champagne'], array['sherwani','wedding','traditional','ethnic','groom','festive','men'], 'Raw Silk Blend', 'Structured Tailored', 'Wedding', true, 'in_stock', true, false, true, 90, true
from public.categories c, public.brands b where c.slug = 'sherwani' and b.slug = 'rivaaz-men'
on conflict (slug) do nothing;

insert into public.products (slug, name, description, category_id, brand_id, brand, subcategory, audience, price, original_price, discount_verified, demo_rating, review_count, sizes, colours, tags, fabric, fit, occasion, in_stock, stock_status, featured, is_trending, is_new_arrival, popularity_score, published)
select 'minimal-court-sneakers', 'Minimal Court Sneakers', 'Low-profile trainers inspired by timeless court shoes, crafted with cushioned insoles for all-day wear.', c.id, b.id, b.name, 'Sneakers', 'Unisex', 1499, 2499, false, 4.7, 44, array['UK 6','UK 7','UK 8','UK 9','UK 10'], array['White','Sand'], array['sneakers','shoes','trainers','court','footwear','white'], 'Faux Leather', 'True to Size', 'Everyday', true, 'in_stock', true, true, false, 96, true
from public.categories c, public.brands b where c.slug = 'sneakers' and b.slug = 'court-standard'
on conflict (slug) do nothing;

insert into public.products (slug, name, description, category_id, brand_id, brand, subcategory, audience, price, original_price, discount_verified, demo_rating, review_count, sizes, colours, tags, fabric, fit, occasion, in_stock, stock_status, featured, is_trending, is_new_arrival, popularity_score, published)
select 'sculpted-mini-shoulder-bag', 'Sculpted Mini Shoulder Bag', 'A compact structured shoulder bag with understated brushed gold hardware and a refined matte finish.', c.id, b.id, b.name, 'Accessories', 'Women', 699, 1199, false, 4.5, 27, array['One size'], array['Cream','Black','Beige'], array['bag','shoulder bag','accessories','women','handbag','minimal'], 'Vegan Leather', 'Compact', 'Everyday & Evening', true, 'in_stock', false, true, false, 84, true
from public.categories c, public.brands b where c.slug = 'accessories' and b.slug = 'forma'
on conflict (slug) do nothing;
