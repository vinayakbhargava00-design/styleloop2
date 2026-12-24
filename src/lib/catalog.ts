import { SEED_BRANDS, SEED_CATEGORIES, SEED_COLLECTIONS, SEED_PRODUCTS } from '../data/seedCatalog'
import type {
  AffiliateClick,
  Brand,
  Category,
  Collection,
  Product,
  Review,
  ReviewStatus,
} from '../types'
import { isCollectionActiveNow, slugify } from './format'
import { isSupabaseConfigured, supabase } from './supabase'

export interface CatalogSnapshot {
  products: Product[]
  categories: Category[]
  brands: Brand[]
  collections: Collection[]
  reviews: Review[]
  source: 'supabase' | 'demo'
  warning?: string
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

// Map DB row to Product domain type
function mapDbProduct(
  row: Record<string, any>,
  categoriesById: Map<string, string>,
  imagesByProduct: Map<string, string[]>,
  linksByProduct: Map<string, { amazon?: string; flipkart?: string; verified: boolean }>,
): Product {
  const imgs = imagesByProduct.get(row.id) || []
  const links = linksByProduct.get(row.id) || { verified: false }
  const categoryName = (row.category_id && categoriesById.get(row.category_id)) || row.category || 'Apparel'
  const slug = row.slug || slugify(row.name || row.id)

  return {
    id: row.id,
    slug,
    name: row.name,
    description: row.description || '',
    categoryId: row.category_id || null,
    category: categoryName,
    subcategory: row.subcategory || '',
    brandId: row.brand_id || null,
    brand: row.brand || 'StyleLoop',
    audience: (row.audience === 'Men' || row.audience === 'Women' ? row.audience : 'Unisex'),
    price: Number(row.price) || 0,
    originalPrice: row.original_price !== null && row.original_price !== undefined ? Number(row.original_price) : null,
    discountVerified: Boolean(row.discount_verified),
    rating: Number(row.demo_rating) || 0,
    reviewCount: Number(row.review_count) || 0,
    images: imgs.length > 0 ? imgs : ['https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=85'],
    sizes: Array.isArray(row.sizes) ? row.sizes : [],
    colours: Array.isArray(row.colours) ? row.colours : [],
    tags: Array.isArray(row.tags) ? row.tags : [],
    fabric: row.fabric || '',
    fit: row.fit || '',
    occasion: row.occasion || '',
    inStock: row.in_stock !== false && row.stock_status !== 'out_of_stock',
    stockStatus: row.stock_status || (row.in_stock === false ? 'out_of_stock' : 'in_stock'),
    featured: Boolean(row.featured),
    isTrending: Boolean(row.is_trending),
    isNewArrival: Boolean(row.is_new_arrival),
    popularityScore: Number(row.popularity_score) || 0,
    published: row.published !== false,
    amazonUrl: links.amazon || null,
    flipkartUrl: links.flipkart || null,
    affiliateVerified: links.verified,
    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || undefined,
    demoOnly: false,
  }
}

export async function loadCatalog(options?: { includeUnpublished?: boolean }): Promise<CatalogSnapshot> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      products: SEED_PRODUCTS,
      categories: SEED_CATEGORIES,
      brands: SEED_BRANDS,
      collections: SEED_COLLECTIONS,
      reviews: [],
      source: 'demo',
    }
  }

  try {
    const [catRes, brandRes, prodRes, imgRes, linkRes, colRes, colProdRes, revRes] = await Promise.all([
      supabase.from('categories').select('*').order('sort_order', { ascending: true }),
      supabase.from('brands').select('*').order('name', { ascending: true }),
      options?.includeUnpublished
        ? supabase.from('products').select('*').order('created_at', { ascending: false })
        : supabase.from('products').select('*').eq('published', true).order('created_at', { ascending: false }),
      supabase.from('product_images').select('*').order('sort_order', { ascending: true }),
      supabase.from('affiliate_links').select('*'),
      supabase.from('collections').select('*').order('sort_order', { ascending: true }),
      supabase.from('collection_products').select('*').order('sort_order', { ascending: true }),
      supabase.from('reviews').select('*').order('created_at', { ascending: false }),
    ])

    if (prodRes.error) {
      throw prodRes.error
    }

    const categories: Category[] = (catRes.data || []).map((c: any) => ({
      id: c.id,
      name: c.name,
      slug: c.slug || slugify(c.name),
      parentGroup: c.parent_group || 'General',
      description: c.description || '',
      bannerUrl: c.banner_url || null,
      sortOrder: Number(c.sort_order) || 0,
      isActive: c.is_active !== false,
    }))

    const brands: Brand[] = (brandRes.data || []).map((b: any) => ({
      id: b.id,
      name: b.name,
      slug: b.slug || slugify(b.name),
      description: b.description || '',
      logoUrl: b.logo_url || null,
      isActive: b.is_active !== false,
    }))

    const categoriesById = new Map<string, string>(categories.map((c) => [c.id, c.name]))
    const imagesByProduct = new Map<string, string[]>()
    for (const im of imgRes.data || []) {
      const list = imagesByProduct.get(im.product_id) || []
      list.push(im.url)
      imagesByProduct.set(im.product_id, list)
    }

    const linksByProduct = new Map<string, { amazon?: string; flipkart?: string; verified: boolean }>()
    for (const lk of linkRes.data || []) {
      const entry = linksByProduct.get(lk.product_id) || { verified: false }
      if (lk.platform === 'Amazon') entry.amazon = lk.url
      if (lk.platform === 'Flipkart') entry.flipkart = lk.url
      if (lk.is_verified !== false) entry.verified = true
      linksByProduct.set(lk.product_id, entry)
    }

    const products = (prodRes.data || []).map((row: any) =>
      mapDbProduct(row, categoriesById, imagesByProduct, linksByProduct),
    )

    // If database is connected but empty, show demo catalog with warning so the site never renders blank
    if (products.length === 0 && !options?.includeUnpublished) {
      return {
        products: SEED_PRODUCTS,
        categories: categories.length ? categories : SEED_CATEGORIES,
        brands: brands.length ? brands : SEED_BRANDS,
        collections: SEED_COLLECTIONS,
        reviews: [],
        source: 'demo',
        warning: 'Supabase is connected, but no published products exist yet. Showing preview catalog.',
      }
    }

    const colProdMap = new Map<string, string[]>()
    for (const cp of colProdRes.data || []) {
      const list = colProdMap.get(cp.collection_id) || []
      list.push(cp.product_id)
      colProdMap.set(cp.collection_id, list)
    }

    const collections: Collection[] = (colRes.data || []).map((c: any) => ({
      id: c.id,
      slug: c.slug,
      title: c.title,
      subtitle: c.subtitle || '',
      description: c.description || '',
      bannerUrl: c.banner_url || '',
      collectionType: c.collection_type || 'festive',
      verifiedDiscount: c.verified_discount !== null ? Number(c.verified_discount) : null,
      discountVerified: Boolean(c.discount_verified),
      startsAt: c.starts_at || null,
      endsAt: c.ends_at || null,
      isActive: c.is_active !== false,
      featuredOnHome: Boolean(c.featured_on_home),
      sortOrder: Number(c.sort_order) || 0,
      productIds: colProdMap.get(c.id) || [],
    }))

    const reviews: Review[] = (revRes.data || []).map((r: any) => ({
      id: r.id,
      productId: r.product_id,
      authorName: r.author_name || 'StyleLoop Shopper',
      rating: Number(r.rating) || 0,
      title: r.title || '',
      body: r.body || '',
      verifiedPurchase: Boolean(r.verified_purchase),
      status: r.status || 'approved',
      createdAt: r.created_at || new Date().toISOString(),
    }))

    return {
      products,
      categories: categories.length ? categories : SEED_CATEGORIES,
      brands: brands.length ? brands : SEED_BRANDS,
      collections: collections.length ? collections : SEED_COLLECTIONS,
      reviews,
      source: 'supabase',
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to reach Supabase catalog.'
    return {
      products: SEED_PRODUCTS,
      categories: SEED_CATEGORIES,
      brands: SEED_BRANDS,
      collections: SEED_COLLECTIONS,
      reviews: [],
      source: 'demo',
      warning: `Using preview catalog (${msg}).`,
    }
  }
}

export function getActiveCollections(collections: Collection[]): Collection[] {
  return collections
    .filter((c) => isCollectionActiveNow(c))
    .sort((a, b) => a.sortOrder - b.sortOrder)
}

// -----------------------------------------------------------------------------
// Affiliate Click Tracking (API route first, Supabase direct fallback)
// -----------------------------------------------------------------------------
export async function recordAffiliateClick(
  productId: string,
  platform: 'Amazon' | 'Flipkart',
  source = 'product_detail',
): Promise<void> {
  // Prefer Vercel serverless endpoint when deployed
  try {
    const res = await fetch('/api/click', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId, platform, source }),
      keepalive: true,
    })
    if (res.ok) return
  } catch {
    // Fallback to direct Supabase insert (e.g. local Vite dev server without /api)
  }

  if (supabase && UUID_RE.test(productId)) {
    try {
      await supabase.from('affiliate_clicks').insert({
        product_id: productId,
        platform,
        source,
        referrer: typeof document !== 'undefined' ? document.referrer.slice(0, 300) : null,
      })
    } catch {
      // Never block shopper navigation
    }
  }
}

// -----------------------------------------------------------------------------
// Reviews Submission (Always saved as pending moderation)
// -----------------------------------------------------------------------------
export async function submitReview(input: {
  productId: string
  authorName: string
  rating: number
  title: string
  body: string
}): Promise<{ ok: boolean; message: string }> {
  if (!supabase || !isSupabaseConfigured) {
    return {
      ok: false,
      message: 'Reviews require a connected Supabase backend. No fake review was saved.',
    }
  }
  if (!UUID_RE.test(input.productId)) {
    return {
      ok: false,
      message: 'Reviews can only be submitted for live database products.',
    }
  }
  const { error } = await supabase.from('reviews').insert({
    product_id: input.productId,
    author_name: input.authorName.trim() || 'StyleLoop Shopper',
    rating: Math.min(5, Math.max(1, Math.round(input.rating))),
    title: input.title.trim(),
    body: input.body.trim(),
    verified_purchase: false,
    status: 'pending',
  })
  if (error) {
    return { ok: false, message: error.message }
  }
  return {
    ok: true,
    message: 'Thank you! Your review has been submitted for moderation before publishing.',
  }
}

// -----------------------------------------------------------------------------
// Admin Authentication & Role Verification (Client + Server-side)
// -----------------------------------------------------------------------------
export interface AdminProfile {
  id: string
  userId: string
  email: string
  displayName: string
  role: 'admin' | 'super_admin'
}

export async function checkCurrentAdmin(): Promise<AdminProfile | null> {
  if (!supabase) return null
  const { data: sessionData } = await supabase.auth.getSession()
  const session = sessionData.session
  const user = session?.user
  if (!user || !session) return null

  // Prefer server-side authorization check when deployed on Vercel
  try {
    const res = await fetch('/api/admin/verify', {
      method: 'GET',
      headers: { Authorization: `Bearer ${session.access_token}` },
    })
    if (res.ok) {
      const json = (await res.json()) as { authorized?: boolean; admin?: AdminProfile }
      if (json.authorized && json.admin) return json.admin
      return null
    }
    if (res.status === 401 || res.status === 403) {
      return null
    }
  } catch {
    // Local Vite dev server without /api serverless function — verify via RLS-protected query below
  }

  const { data: adminRow, error } = await supabase
    .from('admin_users')
    .select('id, user_id, email, display_name, role')
    .eq('user_id', user.id)
    .in('role', ['admin', 'super_admin'])
    .maybeSingle()

  if (error || !adminRow) return null
  return {
    id: adminRow.id || adminRow.user_id,
    userId: adminRow.user_id,
    email: adminRow.email || user.email || '',
    displayName: adminRow.display_name || user.user_metadata?.display_name || 'Administrator',
    role: adminRow.role === 'super_admin' ? 'super_admin' : 'admin',
  }
}

// -----------------------------------------------------------------------------
// Admin CRUD — Products
// -----------------------------------------------------------------------------
export interface ProductInput {
  id?: string
  name: string
  slug?: string
  description: string
  categoryName: string
  subcategory: string
  brandName: string
  audience: 'Men' | 'Women' | 'Unisex'
  price: number
  originalPrice: number | null
  discountVerified: boolean
  rating: number
  reviewCount: number
  sizes: string[]
  colours: string[]
  tags: string[]
  fabric: string
  fit: string
  occasion: string
  images: string[]
  amazonUrl: string
  flipkartUrl: string
  stockStatus: 'in_stock' | 'low_stock' | 'out_of_stock'
  featured: boolean
  isTrending: boolean
  isNewArrival: boolean
  popularityScore: number
  published: boolean
}

export async function saveProduct(input: ProductInput): Promise<string> {
  if (!supabase) throw new Error('Supabase is not configured.')

  // Resolve or create category
  let categoryId: string | null = null
  if (input.categoryName.trim()) {
    const catSlug = slugify(input.categoryName)
    const { data: existingCat } = await supabase
      .from('categories')
      .select('id')
      .eq('slug', catSlug)
      .maybeSingle()
    if (existingCat?.id) {
      categoryId = existingCat.id
    } else {
      const { data: createdCat, error: catErr } = await supabase
        .from('categories')
        .insert({ name: input.categoryName.trim(), slug: catSlug, parent_group: 'General' })
        .select('id')
        .single()
      if (catErr) throw new Error(`Category error: ${catErr.message}`)
      categoryId = createdCat.id
    }
  }

  // Resolve or create brand
  let brandId: string | null = null
  if (input.brandName.trim()) {
    const brandSlug = slugify(input.brandName)
    const { data: existingBrand } = await supabase
      .from('brands')
      .select('id')
      .eq('slug', brandSlug)
      .maybeSingle()
    if (existingBrand?.id) {
      brandId = existingBrand.id
    } else {
      const { data: createdBrand, error: brErr } = await supabase
        .from('brands')
        .insert({ name: input.brandName.trim(), slug: brandSlug })
        .select('id')
        .single()
      if (brErr) throw new Error(`Brand error: ${brErr.message}`)
      brandId = createdBrand.id
    }
  }

  const productPayload = {
    slug: input.slug?.trim() || slugify(input.name) || `item-${Date.now()}`,
    name: input.name.trim(),
    description: input.description.trim(),
    category_id: categoryId,
    brand_id: brandId,
    brand: input.brandName.trim(),
    subcategory: input.subcategory.trim(),
    audience: input.audience,
    price: Math.max(0, Math.round(input.price)),
    original_price: input.originalPrice && input.originalPrice >= input.price ? Math.round(input.originalPrice) : null,
    discount_verified: Boolean(input.discountVerified && input.originalPrice && input.originalPrice > input.price),
    demo_rating: Math.min(5, Math.max(0, Number(input.rating) || 0)),
    review_count: Math.max(0, Math.round(Number(input.reviewCount) || 0)),
    sizes: input.sizes,
    colours: input.colours,
    tags: input.tags,
    fabric: input.fabric.trim(),
    fit: input.fit.trim(),
    occasion: input.occasion.trim(),
    in_stock: input.stockStatus !== 'out_of_stock',
    stock_status: input.stockStatus,
    featured: input.featured,
    is_trending: input.isTrending,
    is_new_arrival: input.isNewArrival,
    popularity_score: Math.max(0, Math.round(Number(input.popularityScore) || 0)),
    published: input.published,
  }

  let productId = input.id && UUID_RE.test(input.id) ? input.id : ''
  if (productId) {
    const { error } = await supabase.from('products').update(productPayload).eq('id', productId)
    if (error) throw new Error(error.message)
  } else {
    const { data, error } = await supabase.from('products').insert(productPayload).select('id').single()
    if (error) throw new Error(error.message)
    productId = data.id
  }

  // Replace product images
  await supabase.from('product_images').delete().eq('product_id', productId)
  const cleanImages = input.images.map((u) => u.trim()).filter(Boolean)
  if (cleanImages.length > 0) {
    const { error: imgErr } = await supabase.from('product_images').insert(
      cleanImages.map((url, idx) => ({
        product_id: productId,
        url,
        alt: `${input.name.trim()} view ${idx + 1}`,
        sort_order: idx,
      })),
    )
    if (imgErr) throw new Error(`Image save failed: ${imgErr.message}`)
  }

  // Upsert affiliate links cleanly
  await supabase.from('affiliate_links').delete().eq('product_id', productId)
  const linksToInsert = []
  if (input.amazonUrl.trim()) {
    linksToInsert.push({
      product_id: productId,
      platform: 'Amazon',
      url: input.amazonUrl.trim(),
      is_verified: true,
      verified_at: new Date().toISOString(),
    })
  }
  if (input.flipkartUrl.trim()) {
    linksToInsert.push({
      product_id: productId,
      platform: 'Flipkart',
      url: input.flipkartUrl.trim(),
      is_verified: true,
      verified_at: new Date().toISOString(),
    })
  }
  if (linksToInsert.length > 0) {
    const { error: lkErr } = await supabase.from('affiliate_links').insert(linksToInsert)
    if (lkErr) throw new Error(`Affiliate link save failed: ${lkErr.message}`)
  }

  return productId
}

export async function deleteProduct(productId: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { error } = await supabase.from('products').delete().eq('id', productId)
  if (error) throw new Error(error.message)
}

export async function toggleProductPublished(productId: string, published: boolean): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { error } = await supabase.from('products').update({ published }).eq('id', productId)
  if (error) throw new Error(error.message)
}

export async function bulkUpdateProductCategory(productIds: string[], categoryName: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const catSlug = slugify(categoryName)
  const { data: cat } = await supabase.from('categories').select('id').eq('slug', catSlug).maybeSingle()
  let categoryId = cat?.id
  if (!categoryId) {
    const { data: created, error: createErr } = await supabase
      .from('categories')
      .insert({ name: categoryName.trim(), slug: catSlug, parent_group: 'General' })
      .select('id')
      .single()
    if (createErr) throw new Error(createErr.message)
    categoryId = created.id
  }
  const { error } = await supabase.from('products').update({ category_id: categoryId }).in('id', productIds)
  if (error) throw new Error(error.message)
}

// -----------------------------------------------------------------------------
// Admin CRUD — Collections & Festive Campaigns
// -----------------------------------------------------------------------------
export interface CollectionInput {
  id?: string
  title: string
  slug?: string
  subtitle: string
  description: string
  bannerUrl: string
  collectionType: 'festive' | 'traditional' | 'editorial' | 'offer'
  verifiedDiscount: number | null
  discountVerified: boolean
  startsAt: string | null
  endsAt: string | null
  isActive: boolean
  featuredOnHome: boolean
  sortOrder: number
  productIds: string[]
}

export async function saveCollection(input: CollectionInput): Promise<string> {
  if (!supabase) throw new Error('Supabase is not configured.')

  const payload = {
    title: input.title.trim(),
    slug: input.slug?.trim() || slugify(input.title) || `col-${Date.now()}`,
    subtitle: input.subtitle.trim(),
    description: input.description.trim(),
    banner_url: input.bannerUrl.trim() || null,
    collection_type: input.collectionType,
    verified_discount: input.verifiedDiscount ? Math.round(input.verifiedDiscount) : null,
    discount_verified: Boolean(input.discountVerified && input.verifiedDiscount),
    starts_at: input.startsAt || null,
    ends_at: input.endsAt || null,
    is_active: input.isActive,
    featured_on_home: input.featuredOnHome,
    sort_order: Math.round(input.sortOrder || 0),
  }

  let colId = input.id && UUID_RE.test(input.id) ? input.id : ''
  if (colId) {
    const { error } = await supabase.from('collections').update(payload).eq('id', colId)
    if (error) throw new Error(error.message)
  } else {
    const { data, error } = await supabase.from('collections').insert(payload).select('id').single()
    if (error) throw new Error(error.message)
    colId = data.id
  }

  await supabase.from('collection_products').delete().eq('collection_id', colId)
  const validProdIds = input.productIds.filter((id) => UUID_RE.test(id))
  if (validProdIds.length > 0) {
    const { error: cpErr } = await supabase.from('collection_products').insert(
      validProdIds.map((pid, idx) => ({ collection_id: colId, product_id: pid, sort_order: idx })),
    )
    if (cpErr) throw new Error(cpErr.message)
  }

  return colId
}

export async function deleteCollection(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { error } = await supabase.from('collections').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

// -----------------------------------------------------------------------------
// Admin — Review Moderation
// -----------------------------------------------------------------------------
export async function moderateReview(reviewId: string, status: ReviewStatus, verifiedPurchase = false): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { error } = await supabase
    .from('reviews')
    .update({ status, verified_purchase: status === 'approved' ? verifiedPurchase : false })
    .eq('id', reviewId)
  if (error) throw new Error(error.message)
}

export async function deleteReview(reviewId: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { error } = await supabase.from('reviews').delete().eq('id', reviewId)
  if (error) throw new Error(error.message)
}

// -----------------------------------------------------------------------------
// Admin — Analytics
// -----------------------------------------------------------------------------
export async function fetchAffiliateClicks(days?: number): Promise<AffiliateClick[]> {
  if (!supabase) return []
  let query = supabase.from('affiliate_clicks').select('*').order('clicked_at', { ascending: false }).limit(5000)
  if (days && days > 0) {
    const since = new Date(Date.now() - days * 86400_000).toISOString()
    query = query.gte('clicked_at', since)
  }
  const { data, error } = await query
  if (error) throw new Error(error.message)
  return (data || []).map((row: any) => ({
    id: row.id,
    productId: row.product_id || null,
    platform: row.platform === 'Flipkart' ? 'Flipkart' : 'Amazon',
    source: row.source || 'product_detail',
    referrer: row.referrer || null,
    clickedAt: row.clicked_at,
  }))
}
