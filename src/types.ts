export type Audience = 'Men' | 'Women' | 'Unisex'

export type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock'

export type SortOption =
  | 'recommended'
  | 'price-asc'
  | 'price-desc'
  | 'rating-desc'
  | 'reviews-desc'
  | 'discount-desc'
  | 'newest'
  | 'popular'

export type ReviewStatus = 'pending' | 'approved' | 'rejected'

export type CollectionType = 'festive' | 'traditional' | 'editorial' | 'offer'

export interface Category {
  id: string
  name: string
  slug: string
  parentGroup: string
  description: string
  bannerUrl?: string | null
  sortOrder: number
  isActive: boolean
}

export interface Brand {
  id: string
  name: string
  slug: string
  description?: string
  logoUrl?: string | null
  isActive: boolean
}

export interface Product {
  id: string
  slug: string
  name: string
  description: string
  categoryId?: string | null
  category: string
  subcategory: string
  brandId?: string | null
  brand: string
  audience: Audience
  price: number
  originalPrice?: number | null
  discountVerified: boolean
  rating: number
  reviewCount: number
  images: string[]
  sizes: string[]
  colours: string[]
  tags: string[]
  fabric?: string
  fit?: string
  occasion?: string
  inStock: boolean
  stockStatus: StockStatus
  featured: boolean
  isTrending: boolean
  isNewArrival: boolean
  popularityScore: number
  published: boolean
  amazonUrl?: string | null
  flipkartUrl?: string | null
  myntraUrl?: string | null
  ajioUrl?: string | null
  affiliateVerified?: boolean
  createdAt: string
  updatedAt?: string
  demoOnly?: boolean
  shortDescription?: string
  sourceUrl?: string | null
  sourcePlatform?: 'Amazon' | 'Flipkart' | 'Myntra' | 'AJIO' | 'Other' | null
  specifications?: Record<string, string>
}

export interface AdminMember {
  id: string
  userId: string
  email: string
  displayName: string
  role: 'admin' | 'super_admin'
  status: 'active' | 'invited' | 'suspended'
  invitedBy?: string | null
  createdAt: string
  lastLoginAt?: string | null
  emailConfirmed?: boolean
}

export interface AdminActivityLog {
  id: string
  adminUserId?: string | null
  adminName: string
  adminEmail: string
  action: string
  entityType: string
  entityId?: string | null
  entityLabel: string
  details: Record<string, unknown>
  createdAt: string
}

export interface SiteSettings {
  id: string
  announcementText: string
  announcementLink: string
  heroKicker: string
  heroTitle: string
  heroDescription: string
  heroImageUrl: string
  affiliateDisclosure: string
  defaultAiTone: 'gen-z' | 'editorial' | 'minimal'
  updatedAt?: string
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  id: 'default',
  announcementText: 'Festive Season Edit Now Live — Curated Diwali, Wedding & Occasion Wear',
  announcementLink: '/festive',
  heroKicker: 'Curated Fashion Discovery · V2',
  heroTitle: 'Your Style.\nYour Budget.',
  heroDescription:
    'Editorial contemporary fashion, heritage Indian ethnic wear, and refined daily essentials curated from trusted retailers with transparent pricing.',
  heroImageUrl:
    'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1800&q=90',
  affiliateDisclosure:
    'Qualifying purchases made through affiliate links may earn StyleLoop a commission at no extra cost to you.',
  defaultAiTone: 'gen-z',
}

export interface DuplicateMatch {
  id: string
  name: string
  slug: string
  reason: string
  published: boolean
}

export interface ImportedProductResult {
  extracted: {
    title: string
    images: string[]
    price: number | null
    originalPrice: number | null
    discountVerified: boolean
    category: string
    subcategory: string
    description: string
    shortDescription: string
    specifications: Record<string, string>
    sizes: string[]
    colours: string[]
    tags: string[]
    brand: string
    audience: Audience
    platform: 'Amazon' | 'Flipkart' | 'Myntra' | 'AJIO' | 'Other'
  }
  seoTitle: string
  affiliateUrl: string
  productUrl: string
  sourceMethod: 'public_metadata' | 'manual_fallback'
  aiSource: 'gemini' | 'openai' | 'template'
  missingFields: string[]
  warnings: string[]
  duplicates: DuplicateMatch[]
}

export interface Collection {
  id: string
  slug: string
  title: string
  subtitle: string
  description: string
  bannerUrl: string
  collectionType: CollectionType
  verifiedDiscount?: number | null
  discountVerified: boolean
  startsAt?: string | null
  endsAt?: string | null
  isActive: boolean
  featuredOnHome: boolean
  sortOrder: number
  productIds: string[]
}

export interface Review {
  id: string
  productId: string
  authorName: string
  rating: number
  title: string
  body: string
  verifiedPurchase: boolean
  status: ReviewStatus
  createdAt: string
}

export interface AffiliateClick {
  id: string
  productId: string | null
  platform: 'Amazon' | 'Flipkart' | 'Myntra' | 'AJIO'
  source: string
  referrer?: string | null
  clickedAt: string
}

export interface FilterState {
  query: string
  audience: Audience | 'All'
  category: string
  subcategory: string
  brand: string
  minPrice: number | null
  maxPrice: number | null
  minRating: number | null
  colour: string
  size: string
  availability: 'all' | 'in_stock' | 'out_of_stock'
  verifiedDiscountOnly: boolean
  sort: SortOption
}

export const DEFAULT_FILTERS: FilterState = {
  query: '',
  audience: 'All',
  category: 'All',
  subcategory: 'All',
  brand: 'All',
  minPrice: null,
  maxPrice: null,
  minRating: null,
  colour: 'All',
  size: 'All',
  availability: 'all',
  verifiedDiscountOnly: false,
  sort: 'recommended',
}

export const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'rating-desc', label: 'Highest Rated' },
  { value: 'reviews-desc', label: 'Most Reviewed' },
  { value: 'discount-desc', label: 'Biggest Verified Discount' },
  { value: 'newest', label: 'Newest Arrivals' },
  { value: 'popular', label: 'Most Popular' },
]

export const PRICE_PRESETS: { label: string; min: number | null; max: number | null }[] = [
  { label: 'Under ₹499', min: null, max: 499 },
  { label: 'Under ₹999', min: null, max: 999 },
  { label: '₹1,000 – ₹2,499', min: 1000, max: 2499 },
  { label: '₹2,500 – ₹4,999', min: 2500, max: 4999 },
  { label: '₹5,000+', min: 5000, max: null },
]
