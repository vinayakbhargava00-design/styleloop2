import type { Audience, FilterState, Product, SortOption } from '../types'
import { getVerifiedDiscountPercent } from './format'
import { fuzzySearchProducts } from './search'

export const MEN_SECTIONS: { label: string; slug: string; filter: (p: Product) => boolean; image: string }[] = [
  {
    label: 'All Men',
    slug: 'all',
    filter: (p) => p.audience === 'Men' || (p.audience === 'Unisex' && p.category === 'Accessories'),
    image: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1600&q=85',
  },
  {
    label: 'T-Shirts & Polos',
    slug: 't-shirts',
    filter: (p) => p.audience === 'Men' && p.category === 'T-Shirts',
    image: 'https://tvovirdccgjdaqjfjqoi.supabase.co/storage/v1/object/public/styleloop-media/products/nobero-mens-cotton-oversized-fit-t-shirt-olive-green-pdmh-g1.jpg',
  },
  {
    label: 'Casual Shirts',
    slug: 'shirts',
    filter: (p) => p.audience === 'Men' && p.category === 'Shirts',
    image: 'https://tvovirdccgjdaqjfjqoi.supabase.co/storage/v1/object/public/styleloop-media/products/greciilooks-mens-crinkled-beige-casual-shirt.jpg',
  },
  {
    label: 'Hoodies & Layers',
    slug: 'hoodies',
    filter: (p) => p.audience === 'Men' && p.category === 'Hoodies',
    image: 'https://tvovirdccgjdaqjfjqoi.supabase.co/storage/v1/object/public/styleloop-media/products/leriya-fashion-textured-knit-oversized-zip-hoodi.jpg',
  },
  {
    label: 'Cargos & Bottoms',
    slug: 'bottoms',
    filter: (p) => p.audience === 'Men' && p.category === 'Bottoms',
    image: 'https://tvovirdccgjdaqjfjqoi.supabase.co/storage/v1/object/public/styleloop-media/products/rawlane-baggy-y2k-cargo-jeans-espresso.jpg',
  },
  {
    label: "Kurtas & Ethnic",
    slug: 'ethnic',
    filter: (p) => p.audience === 'Men' && ["Men's Kurta", 'Sherwani', 'Ethnic Jackets'].includes(p.category),
    image: 'https://tvovirdccgjdaqjfjqoi.supabase.co/storage/v1/object/public/styleloop-media/products/csv-b0cg23g9p6.jpg',
  },
  {
    label: 'Sneakers',
    slug: 'sneakers',
    filter: (p) => (p.audience === 'Men' || p.audience === 'Unisex') && ['Sneakers', 'Footwear'].includes(p.category),
    image: 'https://tvovirdccgjdaqjfjqoi.supabase.co/storage/v1/object/public/styleloop-media/products/chk-retro-suede-sneakers-beige.jpg',
  },
  {
    label: 'Watches & Eyewear',
    slug: 'accessories',
    filter: (p) => (p.audience === 'Men' || p.audience === 'Unisex') && p.category === 'Accessories',
    image: 'https://tvovirdccgjdaqjfjqoi.supabase.co/storage/v1/object/public/styleloop-media/products/csv-b00ecwg1nc.jpg',
  },
]

export const WOMEN_SECTIONS: { label: string; slug: string; filter: (p: Product) => boolean; image: string }[] = [
  {
    label: 'All Women',
    slug: 'all',
    filter: (p) => p.audience === 'Women' || (p.audience === 'Unisex' && p.category === 'Accessories'),
    image: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=85',
  },
  {
    label: "Women's Western Wear",
    slug: 'western',
    filter: (p) =>
      p.audience === 'Women' &&
      !isTraditionalProduct(p) &&
      ['Dresses', 'Tops', 'Co-ord Sets', 'T-Shirts', 'Hoodies', 'Shirts', 'Bottoms'].includes(p.category),
    image: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=85',
  },
  {
    label: "Women's Ethnic Wear",
    slug: 'ethnic',
    filter: (p) => p.audience === 'Women' && isTraditionalProduct(p),
    image: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=900&q=85',
  },
  {
    label: 'Dresses',
    slug: 'dresses',
    filter: (p) => p.audience === 'Women' && p.category === 'Dresses',
    image: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=900&q=85',
  },
  {
    label: 'Tops & T-Shirts',
    slug: 'tops',
    filter: (p) => p.audience === 'Women' && ['Tops', 'T-Shirts'].includes(p.category),
    image: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=900&q=85',
  },
  {
    label: 'Co-ord Sets',
    slug: 'co-ord-sets',
    filter: (p) => p.audience === 'Women' && p.category === 'Co-ord Sets',
    image: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=900&q=85',
  },
  {
    label: 'Jeans & Bottoms',
    slug: 'bottoms',
    filter: (p) => p.audience === 'Women' && p.category === 'Bottoms',
    image: 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=900&q=85',
  },
  {
    label: 'Kurtis',
    slug: 'kurtis',
    filter: (p) => p.audience === 'Women' && p.category === 'Kurtis',
    image: 'https://tvovirdccgjdaqjfjqoi.supabase.co/storage/v1/object/public/styleloop-media/products/chikankari-embroidered-short-kurti-purple.jpg',
  },
  {
    label: 'Sarees',
    slug: 'sarees',
    filter: (p) => p.audience === 'Women' && p.category === 'Sarees',
    image: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=900&q=85',
  },
  {
    label: 'Footwear',
    slug: 'footwear',
    filter: (p) =>
      (p.audience === 'Women' || p.audience === 'Unisex') &&
      ['Footwear', 'Sneakers'].includes(p.category),
    image: 'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?auto=format&fit=crop&w=900&q=85',
  },
  {
    label: 'Bags & Accessories',
    slug: 'accessories',
    filter: (p) => (p.audience === 'Women' || p.audience === 'Unisex') && p.category === 'Accessories',
    image: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=900&q=85',
  },
]

export function getScopedCategoryUrl(audience: Audience, category: string): string {
  const cat = category.trim()
  if (audience === 'Men') {
    if (cat === 'T-Shirts') return '/men?section=t-shirts'
    if (cat === 'Shirts') return '/men?section=shirts'
    if (cat === 'Hoodies') return '/men?section=hoodies'
    if (cat === 'Bottoms') return '/men?section=bottoms'
    if (cat === "Men's Kurta" || cat === 'Sherwani' || cat === 'Ethnic Jackets') return '/men?section=ethnic'
    if (cat === 'Sneakers' || cat === 'Footwear') return '/men?section=sneakers'
    if (cat === 'Accessories') return '/men?section=accessories'
    return '/men'
  }
  if (audience === 'Women') {
    if (cat === 'Dresses') return '/women?section=dresses'
    if (cat === 'Tops' || cat === 'T-Shirts') return '/women?section=tops'
    if (cat === 'Co-ord Sets') return '/women?section=co-ord-sets'
    if (cat === 'Bottoms') return '/women?section=bottoms'
    if (cat === 'Kurtis') return '/women?section=kurtis'
    if (cat === 'Sarees') return '/women?section=sarees'
    if (cat === 'Footwear' || cat === 'Sneakers') return '/women?section=footwear'
    if (cat === 'Accessories') return '/women?section=accessories'
    if (cat === 'Lehengas') return '/traditional?category=lehengas&audience=Women'
    if (cat === 'Anarkali Suits') return '/traditional?category=anarkali-suits&audience=Women'
    if (cat === 'Salwar Suits') return '/traditional?category=salwar-suits&audience=Women'
    return '/women'
  }
  if (cat === 'Accessories') return '/accessories'
  if (cat === 'Sneakers' || cat === 'Footwear') return '/sneakers'
  return `/search?q=${encodeURIComponent(cat)}`
}

export const TRADITIONAL_CATEGORIES: { label: string; slug: string; filter: (p: Product) => boolean; image: string; subtitle: string }[] = [
  {
    label: "Men's Kurta",
    slug: 'mens-kurta',
    subtitle: 'Handloom cotton & festive kurtas',
    filter: (p) => p.category === "Men's Kurta" || (p.audience === 'Men' && p.subcategory === "Men's Kurta"),
    image: 'https://tvovirdccgjdaqjfjqoi.supabase.co/storage/v1/object/public/styleloop-media/products/csv-b0cg23g9p6.jpg',
  },
  {
    label: 'Sherwani',
    slug: 'sherwani',
    subtitle: 'Ceremonial silk & zari tailoring',
    filter: (p) => p.category === 'Sherwani' || p.subcategory === 'Sherwani',
    image: 'https://tvovirdccgjdaqjfjqoi.supabase.co/storage/v1/object/public/styleloop-media/products/1798179047452-zut3xy4.png',
  },
  {
    label: 'Ethnic Jackets',
    slug: 'ethnic-jackets',
    subtitle: 'Nehru jackets & layered ethnic sets',
    filter: (p) => p.category === 'Ethnic Jackets' || p.subcategory === 'Ethnic Jackets',
    image: 'https://tvovirdccgjdaqjfjqoi.supabase.co/storage/v1/object/public/styleloop-media/products/1798174570771-vjsa7f3.png',
  },
  {
    label: "Women's Sarees",
    slug: 'womens-sarees',
    subtitle: 'Mulmul cotton, organza & zari drapes',
    filter: (p) => p.category === 'Sarees',
    image: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=900&q=85',
  },
  {
    label: 'Lehengas',
    slug: 'lehengas',
    subtitle: 'Bridal & sangeet lehenga ensembles',
    filter: (p) => p.category === 'Lehengas',
    image: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=900&q=85',
  },
  {
    label: 'Anarkali Suits',
    slug: 'anarkali-suits',
    subtitle: 'Flared festive floor-length silhouettes',
    filter: (p) => p.category === 'Anarkali Suits',
    image: 'https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=900&q=85',
  },
  {
    label: 'Salwar Suits',
    slug: 'salwar-suits',
    subtitle: 'Palazzo, kurta & sharara sets',
    filter: (p) =>
      p.category === 'Salwar Suits' ||
      (p.category === 'Co-ord Sets' && /kurta|palazzo|ethnic/i.test(`${p.name} ${p.subcategory}`)),
    image: 'https://tvovirdccgjdaqjfjqoi.supabase.co/storage/v1/object/public/styleloop-media/products/csv-b0hsm8xpgs.jpg',
  },
  {
    label: 'Kurtis',
    slug: 'kurtis',
    subtitle: 'Chikankari & everyday cotton kurtis',
    filter: (p) => p.category === 'Kurtis',
    image: 'https://tvovirdccgjdaqjfjqoi.supabase.co/storage/v1/object/public/styleloop-media/products/chikankari-embroidered-short-kurti-purple.jpg',
  },
  {
    label: 'Festive Wear',
    slug: 'festive-wear',
    subtitle: 'Diwali, puja & celebration edits',
    filter: (p) => isTraditionalProduct(p),
    image: 'https://tvovirdccgjdaqjfjqoi.supabase.co/storage/v1/object/public/styleloop-media/products/csv-b096ycdpqk.jpg',
  },
  {
    label: 'Wedding Wear',
    slug: 'wedding-wear',
    subtitle: 'Reception, sangeet & bridal attire',
    filter: (p) =>
      isTraditionalProduct(p) &&
      (p.tags.some((t) => ['wedding', 'bridal', 'groom', 'sangeet', 'ceremony', 'festive'].includes(t.toLowerCase())) ||
        /wedding|festive/i.test(p.occasion || '')),
    image: 'https://tvovirdccgjdaqjfjqoi.supabase.co/storage/v1/object/public/styleloop-media/products/kashi-house-chikankari-kurti-plum.jpg',
  },
]

export const TRADITIONAL_CATEGORY_NAMES = new Set([
  "Men's Kurta",
  'Sherwani',
  'Ethnic Jackets',
  'Sarees',
  'Lehengas',
  'Anarkali Suits',
  'Salwar Suits',
  'Kurtis',
])

const WESTERN_EXCLUDE_FOR_TRADITIONAL = new Set([
  'Dresses',
  'Tops',
  'T-Shirts',
  'Shirts',
  'Hoodies',
  'Bottoms',
  'Sneakers',
  'Accessories',
  'Footwear',
])

export function isTraditionalProduct(p: Product): boolean {
  if (TRADITIONAL_CATEGORY_NAMES.has(p.category)) return true
  if (p.category === 'Co-ord Sets' && /kurta|palazzo|ethnic|salwar/i.test(`${p.name} ${p.subcategory}`)) {
    return true
  }
  if (WESTERN_EXCLUDE_FOR_TRADITIONAL.has(p.category)) return false
  return p.tags.some((t) => ['traditional', 'ethnic', 'wedding', 'kurta', 'saree', 'kurti'].includes(t.toLowerCase()))
}

export function matchesAudience(product: Product, audience: FilterState['audience']): boolean {
  if (audience === 'All') return true
  if (audience === 'Women') return product.audience === 'Women' || product.audience === 'Unisex'
  if (audience === 'Men') return product.audience === 'Men' || product.audience === 'Unisex'
  return product.audience === 'Unisex'
}

export function sortProducts(list: Product[], sort: SortOption, searchScoreMap?: Map<string, number>): Product[] {
  const copy = [...list]
  switch (sort) {
    case 'price-asc':
      return copy.sort((a, b) => a.price - b.price || b.popularityScore - a.popularityScore)
    case 'price-desc':
      return copy.sort((a, b) => b.price - a.price || b.popularityScore - a.popularityScore)
    case 'rating-desc':
      return copy.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount)
    case 'reviews-desc':
      return copy.sort((a, b) => b.reviewCount - a.reviewCount || b.rating - a.rating)
    case 'discount-desc':
      return copy.sort((a, b) => {
        const da = getVerifiedDiscountPercent(a.price, a.originalPrice, a.discountVerified) ?? -1
        const db = getVerifiedDiscountPercent(b.price, b.originalPrice, b.discountVerified) ?? -1
        if (db !== da) return db - da
        return b.popularityScore - a.popularityScore
      })
    case 'newest':
      return copy.sort((a, b) => {
        const ta = new Date(a.createdAt).getTime() || 0
        const tb = new Date(b.createdAt).getTime() || 0
        if (tb !== ta) return tb - ta
        return Number(b.isNewArrival) - Number(a.isNewArrival)
      })
    case 'popular':
      return copy.sort((a, b) => b.popularityScore - a.popularityScore || b.reviewCount - a.reviewCount)
    case 'recommended':
    default:
      if (searchScoreMap && searchScoreMap.size > 0) {
        return copy.sort((a, b) => {
          const sa = searchScoreMap.get(a.id) ?? 0
          const sb = searchScoreMap.get(b.id) ?? 0
          if (sb !== sa) return sb - sa
          return Number(b.featured) - Number(a.featured) || b.popularityScore - a.popularityScore
        })
      }
      return copy.sort(
        (a, b) =>
          Number(b.featured) - Number(a.featured) ||
          b.popularityScore - a.popularityScore ||
          b.rating - a.rating,
      )
  }
}

export function applyFiltersAndSort(products: Product[], filters: FilterState): Product[] {
  let working = products.filter((p) => p.published)
  let scoreMap: Map<string, number> | undefined

  if (filters.query.trim()) {
    const hits = fuzzySearchProducts(working, filters.query)
    scoreMap = new Map(hits.map((h) => [h.product.id, h.score]))
    working = hits.map((h) => h.product)
  }

  working = working.filter((p) => {
    if (!matchesAudience(p, filters.audience)) return false
    if (filters.category !== 'All' && p.category !== filters.category) return false
    if (filters.subcategory !== 'All' && p.subcategory !== filters.subcategory) return false
    if (filters.brand !== 'All' && p.brand !== filters.brand) return false
    if (filters.minPrice !== null && p.price < filters.minPrice) return false
    if (filters.maxPrice !== null && p.price > filters.maxPrice) return false
    if (filters.minRating !== null && p.rating < filters.minRating) return false
    if (
      filters.colour !== 'All' &&
      !p.colours.some((c) => c.toLowerCase() === filters.colour.toLowerCase())
    ) {
      return false
    }
    if (
      filters.size !== 'All' &&
      !p.sizes.some((s) => s.toLowerCase() === filters.size.toLowerCase())
    ) {
      return false
    }
    if (filters.availability === 'in_stock' && !p.inStock) return false
    if (filters.availability === 'out_of_stock' && p.inStock) return false
    if (
      filters.verifiedDiscountOnly &&
      getVerifiedDiscountPercent(p.price, p.originalPrice, p.discountVerified) === null
    ) {
      return false
    }
    return true
  })

  return sortProducts(working, filters.sort, scoreMap)
}

export function extractFilterOptions(products: Product[]) {
  const categories = new Set<string>()
  const brands = new Set<string>()
  const colours = new Set<string>()
  const sizes = new Set<string>()

  for (const p of products) {
    if (p.category) categories.add(p.category)
    if (p.brand) brands.add(p.brand)
    for (const c of p.colours) colours.add(c)
    for (const s of p.sizes) sizes.add(s)
  }

  const sizeOrder = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Free Size', 'One size', '28', '30', '32', '34', '36', 'UK 5', 'UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10']
  const sortedSizes = Array.from(sizes).sort((a, b) => {
    const ia = sizeOrder.indexOf(a)
    const ib = sizeOrder.indexOf(b)
    if (ia !== -1 && ib !== -1) return ia - ib
    if (ia !== -1) return -1
    if (ib !== -1) return 1
    return a.localeCompare(b)
  })

  return {
    categories: Array.from(categories).sort(),
    brands: Array.from(brands).sort(),
    colours: Array.from(colours).sort(),
    sizes: sortedSizes,
  }
}

export function countActiveFilters(filters: FilterState): number {
  let count = 0
  if (filters.category !== 'All') count++
  if (filters.subcategory !== 'All') count++
  if (filters.brand !== 'All') count++
  if (filters.minPrice !== null) count++
  if (filters.maxPrice !== null) count++
  if (filters.minRating !== null) count++
  if (filters.colour !== 'All') count++
  if (filters.size !== 'All') count++
  if (filters.availability !== 'all') count++
  if (filters.verifiedDiscountOnly) count++
  return count
}
