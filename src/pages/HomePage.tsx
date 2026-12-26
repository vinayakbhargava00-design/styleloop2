import { Link } from 'react-router-dom'
import { ArrowRight, ChevronRight, ShieldCheck, Sparkles, Tag, Wand2 } from 'lucide-react'
import { EditorialImage } from '../components/EditorialImage'
import { ProductCard } from '../components/ProductCard'
import { SearchAutocomplete } from '../components/SearchAutocomplete'
import { useStore } from '../context/StoreContext'
import { formatShortDate, getDaysRemaining, getVerifiedDiscountPercent } from '../lib/format'
import { TRADITIONAL_CATEGORY_NAMES } from '../lib/filterSort'
import type { Product } from '../types'

const HERO_IMG =
  'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1800&q=90'

const CATEGORY_CARDS = [
  { name: 'Women', to: '/women', subtitle: 'Western & Ethnic', img: 'https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=900&q=85' },
  { name: 'Men', to: '/men', subtitle: 'Modern Essentials', img: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=900&q=85' },
  { name: 'Traditional', to: '/traditional', subtitle: 'Sarees, Kurtas & Bridal', img: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=900&q=85' },
  { name: 'Sneakers', to: '/sneakers', subtitle: 'Court & Retro Runners', img: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=85' },
  { name: 'Accessories', to: '/accessories', subtitle: 'Bags, Watches & Eyewear', img: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=900&q=85' },
  { name: 'Festive Offers', to: '/festive', subtitle: 'Seasonal Campaigns', img: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=900&q=85' },
]

export function HomePage() {
  const { products, activeCollections, loading, siteSettings } = useStore()

  // Strictly showcase in-stock, priced, photo-ready items on the homepage;
  // prioritize verified affiliate links first so prime slots actually convert.
  const published = products.filter((p) => p.published)
  const showcaseReady = published.filter(
    (p) => p.inStock && p.price > 0 && p.images.length > 0,
  )

  const rankShowcase = (a: Product, b: Product) => {
    const aVer = a.affiliateVerified ? 1 : 0
    const bVer = b.affiliateVerified ? 1 : 0
    if (aVer !== bVer) return bVer - aVer
    if (b.popularityScore !== a.popularityScore) return b.popularityScore - a.popularityScore
    const aDisc = getVerifiedDiscountPercent(a.price, a.originalPrice, a.discountVerified) || 0
    const bDisc = getVerifiedDiscountPercent(b.price, b.originalPrice, b.discountVerified) || 0
    if (bDisc !== aDisc) return bDisc - aDisc
    return b.rating - a.rating
  }

  // Deduplicate across homepage rows so shoppers discover 24 distinct pieces as they scroll.
  const usedIds = new Set<string>()
  const pickUnique = (pool: Product[], count: number): Product[] => {
    const sorted = [...pool].sort(rankShowcase)
    const fresh = sorted.filter((p) => !usedIds.has(p.id))
    const chosen = fresh.slice(0, count)
    if (chosen.length < count) {
      for (const p of sorted) {
        if (chosen.length >= count) break
        if (!chosen.some((x) => x.id === p.id)) chosen.push(p)
      }
    }
    chosen.forEach((p) => usedIds.add(p.id))
    return chosen
  }

  // 1. Trending Now: balanced 2 Women + 2 Men/Unisex Gen-Z hero picks
  const trendingPool = showcaseReady.filter((p) => p.isTrending || p.featured)
  const trendingWomen = pickUnique(
    trendingPool.filter((p) => p.audience === 'Women'),
    2,
  )
  const trendingMen = pickUnique(
    trendingPool.filter((p) => p.audience === 'Men' || p.audience === 'Unisex'),
    2,
  )
  const trending = [
    ...(trendingWomen[0] ? [trendingWomen[0]] : []),
    ...(trendingMen[0] ? [trendingMen[0]] : []),
    ...(trendingWomen[1] ? [trendingWomen[1]] : []),
    ...(trendingMen[1] ? [trendingMen[1]] : []),
  ]
  if (trending.length < 4) {
    trending.push(...pickUnique(showcaseReady, 4 - trending.length))
  }

  // 2. Just Added / New Arrivals: newest verified in-stock drops not already shown
  const newArrivals = pickUnique(
    [...showcaseReady]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 14),
    4,
  )

  // 3. Budget steals (verified affiliate links first, never repeated)
  const under499 = pickUnique(
    showcaseReady.filter((p) => p.price <= 499),
    4,
  )
  const under999 = pickUnique(
    showcaseReady.filter((p) => p.price > 499 && p.price <= 999),
    4,
  )

  // 4. Dedicated Women's Wardrobe (mix of western, dresses, tops, ethnic)
  const womenHighlights = pickUnique(
    showcaseReady.filter((p) => p.audience === 'Women'),
    4,
  )

  // 5. Traditional Heritage Wear (strictly in-stock ethnic pieces, zero duplicate kurtas)
  const traditionalHighlights = pickUnique(
    showcaseReady.filter((p) => TRADITIONAL_CATEGORY_NAMES.has(p.category)),
    4,
  )

  const featuredCampaign =
    activeCollections.find((c) => c.featuredOnHome && c.collectionType === 'festive') ||
    activeCollections.find((c) => c.collectionType === 'festive') ||
    null

  const daysLeft = featuredCampaign ? getDaysRemaining(featuredCampaign.endsAt) : null

  return (
    <main>
      {/* Editorial Hero */}
      <section className="relative overflow-hidden bg-ink text-ivory">
        <img
          src={siteSettings.heroImageUrl || HERO_IMG}
          alt="Fytlist editorial fashion campaign"
          className="absolute inset-0 h-full w-full object-cover object-[50%_28%] opacity-75"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-ink/80 via-ink/40 to-ink/10" />
        <div className="relative mx-auto flex min-h-[600px] max-w-[1360px] flex-col justify-center px-5 py-20 sm:px-8 lg:min-h-[680px] lg:px-10">
          <div className="max-w-2xl animate-fade-up">
            <p className="text-[10px] uppercase tracking-[0.32em] text-champagne">
              {siteSettings.heroKicker}
            </p>
            <h1 className="mt-4 whitespace-pre-line font-display text-[52px] leading-[0.95] tracking-wide sm:text-[72px] lg:text-[86px]">
              {siteSettings.heroTitle}
            </h1>
            <p className="mt-6 max-w-lg text-sm leading-relaxed text-ivory/85 sm:text-base">
              {siteSettings.heroDescription}
            </p>

            {/* Hero Global Fuzzy Search */}
            <div className="mt-8 max-w-xl text-ink">
              <SearchAutocomplete placeholder="Try “oversizd tee”, “saree”, “snekers”, “kurt”…" />
            </div>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/women"
                className="inline-flex h-12 items-center gap-2 bg-ivory px-7 text-[11px] font-medium uppercase tracking-[0.16em] text-ink transition hover:bg-champagne"
              >
                Explore Women <ChevronRight size={15} />
              </Link>
              <Link
                to="/traditional"
                className="inline-flex h-12 items-center gap-2 border border-ivory/70 px-7 text-[11px] font-medium uppercase tracking-[0.16em] text-ivory transition hover:bg-ivory hover:text-ink"
              >
                Traditional Edit
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Value Pillars */}
      <section className="border-b border-line bg-ivory">
        <div className="mx-auto grid max-w-[1360px] grid-cols-1 divide-y divide-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {[
            { icon: ShieldCheck, title: 'Verified Discounts Only', text: 'Original prices & discount tags are marked verified only when confirmed.' },
            { icon: Sparkles, title: 'Smart Typo-Tolerant Search', text: 'Find kurtas, sarees, oversized tees, and sneakers even with quick typos.' },
            { icon: Wand2, title: 'Prompt-Based Try-On', text: 'Download garment references and copy tailored prompts for external AI tools.' },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex items-start gap-3.5 px-6 py-5 sm:py-6">
              <Icon size={18} className="mt-0.5 shrink-0 text-champagne-deep" />
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-ink">{title}</p>
                <p className="mt-1 text-xs leading-relaxed text-taupe">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Shop by Category */}
      <section className="mx-auto max-w-[1360px] px-4 py-16 sm:px-6 lg:px-10 lg:py-22">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.26em] text-taupe">The Edit</p>
            <h2 className="mt-1.5 font-display text-4xl text-ink sm:text-5xl">
              Shop by Category
            </h2>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 border-b border-ink pb-1 text-[11px] uppercase tracking-[0.16em] text-ink hover:text-champagne-deep hover:border-champagne-deep"
          >
            View All Products <ArrowRight size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {CATEGORY_CARDS.map((card) => (
            <Link
              key={card.name}
              to={card.to}
              className="group relative overflow-hidden bg-sand aspect-[3/4]"
            >
              <EditorialImage
                src={card.img}
                alt={card.name}
                className="h-full w-full transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/75 via-ink/10 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4 text-ivory">
                <p className="text-[9px] uppercase tracking-[0.18em] text-champagne">
                  {card.subtitle}
                </p>
                <span className="mt-1 flex items-center justify-between font-display text-xl sm:text-2xl">
                  {card.name}
                  <ChevronRight size={16} className="transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Trending Now — First high-converting product grid (2 Women + 2 Men/Streetwear, 100% in-stock) */}
      <section className="border-y border-line bg-ivory py-16 lg:py-22">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-10">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-[0.26em] text-taupe">Fytlist Picks</p>
              <h2 className="mt-1.5 font-display text-4xl text-ink sm:text-5xl">Trending Now</h2>
            </div>
            <Link
              to="/trending"
              className="inline-flex items-center gap-1.5 border-b border-ink pb-1 text-[11px] uppercase tracking-[0.16em] text-ink hover:text-champagne-deep hover:border-champagne-deep"
            >
              View Trending <ArrowRight size={14} />
            </Link>
          </div>
          {loading && published.length === 0 ? (
            <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="skeleton-shimmer aspect-[3/4]" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
              {trending.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Festive Offers Promotional Banner (auto-hidden when expired!) */}
      {featuredCampaign && (
        <section className="bg-sand/80 py-14 lg:py-20">
          <div className="mx-auto grid max-w-[1360px] grid-cols-1 overflow-hidden bg-ivory shadow-sm lg:grid-cols-[1.1fr_0.9fr]">
            <div className="relative min-h-[300px] lg:min-h-[440px]">
              <EditorialImage
                src={featuredCampaign.bannerUrl}
                alt={featuredCampaign.title}
                className="h-full w-full"
              />
              {featuredCampaign.discountVerified && featuredCampaign.verifiedDiscount && (
                <span className="absolute left-5 top-5 inline-flex items-center gap-1.5 bg-ink px-3.5 py-2 text-[10px] font-medium uppercase tracking-[0.18em] text-ivory">
                  <Tag size={12} /> Up to {featuredCampaign.verifiedDiscount}% Verified Off
                </span>
              )}
            </div>
            <div className="flex flex-col justify-center px-7 py-12 sm:px-12 lg:px-14">
              <p className="text-[10px] uppercase tracking-[0.26em] text-champagne-deep">
                {featuredCampaign.subtitle || 'FESTIVE CAMPAIGN'}
              </p>
              <h2 className="mt-3 font-display text-4xl leading-tight text-ink sm:text-5xl">
                {featuredCampaign.title}
              </h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-taupe">
                {featuredCampaign.description}
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3 text-[11px] text-taupe">
                {featuredCampaign.endsAt && (
                  <span className="border border-line bg-cream px-3 py-1.5">
                    Active until {formatShortDate(featuredCampaign.endsAt)}
                  </span>
                )}
                {daysLeft !== null && (
                  <span className="border border-champagne bg-champagne/25 px-3 py-1.5 text-ink">
                    {daysLeft} day{daysLeft === 1 ? '' : 's'} remaining
                  </span>
                )}
              </div>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to="/festive"
                  className="inline-flex h-12 items-center gap-2 bg-ink px-7 text-[11px] uppercase tracking-[0.16em] text-ivory hover:bg-espresso"
                >
                  Explore Festive Offers <ArrowRight size={15} />
                </Link>
                <Link
                  to="/traditional"
                  className="inline-flex h-12 items-center border border-ink px-6 text-[11px] uppercase tracking-[0.16em] text-ink hover:bg-sand"
                >
                  Traditional Wear
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Women's Curated Edit */}
      <section className="mx-auto max-w-[1360px] px-4 py-16 sm:px-6 lg:px-10 lg:py-22">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.26em] text-taupe">Dedicated Edit</p>
            <h2 className="mt-1.5 font-display text-4xl text-ink sm:text-5xl">
              The Women&apos;s Wardrobe
            </h2>
          </div>
          <Link
            to="/women"
            className="inline-flex items-center gap-1.5 border-b border-ink pb-1 text-[11px] uppercase tracking-[0.16em] text-ink hover:text-champagne-deep hover:border-champagne-deep"
          >
            Shop All Women <ArrowRight size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {womenHighlights.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Traditional Heritage Showcase */}
      <section className="mx-auto max-w-[1360px] px-4 py-16 sm:px-6 lg:px-10 lg:py-22">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.26em] text-taupe">Heritage Craft</p>
            <h2 className="mt-1.5 font-display text-4xl text-ink sm:text-5xl">
              Traditional Wear
            </h2>
          </div>
          <Link
            to="/traditional"
            className="inline-flex items-center gap-1.5 border-b border-ink pb-1 text-[11px] uppercase tracking-[0.16em] text-ink hover:text-champagne-deep hover:border-champagne-deep"
          >
            Explore Traditional <ArrowRight size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {traditionalHighlights.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Best Deals Under ₹499 & ₹999 */}
      <section className="bg-sand/55 py-16 lg:py-22">
        <div className="mx-auto max-w-[1360px] space-y-16 px-4 sm:px-6 lg:px-10">
          {under499.length > 0 && (
            <div>
              <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.26em] text-taupe">Smarter Spends</p>
                  <h2 className="mt-1.5 font-display text-3xl text-ink sm:text-4xl">
                    Curated Under ₹499
                  </h2>
                </div>
                <Link
                  to="/deals"
                  className="inline-flex items-center gap-1.5 border-b border-ink pb-1 text-[11px] uppercase tracking-[0.16em] text-ink"
                >
                  All Deals <ArrowRight size={14} />
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
                {under499.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </div>
          )}

          {under999.length > 0 && (
            <div>
              <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.26em] text-taupe">Everyday Finds</p>
                  <h2 className="mt-1.5 font-display text-3xl text-ink sm:text-4xl">
                    Standouts Under ₹999
                  </h2>
                </div>
                <Link
                  to="/new-arrivals"
                  className="inline-flex items-center gap-1.5 border-b border-ink pb-1 text-[11px] uppercase tracking-[0.16em] text-ink"
                >
                  New Arrivals <ArrowRight size={14} />
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
                {under999.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* New Arrivals */}
      <section className="mx-auto max-w-[1360px] px-4 py-16 sm:px-6 lg:px-10 lg:py-22">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.26em] text-taupe">Just Added</p>
            <h2 className="mt-1.5 font-display text-4xl text-ink sm:text-5xl">New Arrivals</h2>
          </div>
          <Link
            to="/new-arrivals"
            className="inline-flex items-center gap-1.5 border-b border-ink pb-1 text-[11px] uppercase tracking-[0.16em] text-ink"
          >
            View All New <ArrowRight size={14} />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {newArrivals.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Prompt-Based Try-On Feature Split */}
      <section className="bg-champagne/45">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 lg:grid-cols-2">
          <div className="flex flex-col justify-center px-6 py-16 sm:px-12 lg:px-20">
            <p className="text-[10px] uppercase tracking-[0.28em] text-ink/70">
              Fytlist Studio · Zero AI Uploads
            </p>
            <h2 className="mt-3 font-display text-5xl leading-tight text-ink sm:text-6xl">
              See it on you.
            </h2>
            <p className="mt-5 max-w-md text-sm leading-relaxed text-espresso/80">
              Privacy-first prompt-based virtual try-on. Download reference photos for any
              garment and copy our tailored, product-specific prompt into your favourite
              external AI image tool.
            </p>
            <div className="mt-8">
              <Link
                to="/try-on"
                className="inline-flex h-12 items-center gap-2 bg-ink px-7 text-[11px] uppercase tracking-[0.16em] text-ivory hover:bg-espresso"
              >
                Open Try-On Guide <ArrowRight size={15} />
              </Link>
            </div>
          </div>
          <div className="min-h-[340px] lg:min-h-[480px]">
            <EditorialImage
              src="https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=1200&q=85"
              alt="Editorial fashion styling inspiration"
              className="h-full w-full"
            />
          </div>
        </div>
      </section>
    </main>
  )
}
