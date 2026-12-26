import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, ChevronRight, ShieldCheck, Sparkles, Tag, Wand2 } from 'lucide-react'
import { EditorialImage } from '../components/EditorialImage'
import { ProductCard } from '../components/ProductCard'
import { SearchAutocomplete } from '../components/SearchAutocomplete'
import { useStore } from '../context/StoreContext'
import { isTraditionalProduct } from '../lib/filterSort'
import { formatShortDate, getDaysRemaining, getVerifiedDiscountPercent } from '../lib/format'
import type { Product } from '../types'

const V3_HERO_IMG =
  'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1800&q=90'
const LEGACY_V2_HERO_IMG =
  'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1800&q=90'

const CATEGORY_CARDS = [
  {
    name: 'Women',
    to: '/women',
    subtitle: 'Western & Ethnic',
    img: 'https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Men',
    to: '/men',
    subtitle: 'Tailored & Street',
    img: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Traditional',
    to: '/traditional',
    subtitle: 'Sarees & Kurtas',
    img: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Sneakers',
    to: '/sneakers',
    subtitle: 'Court & Retro',
    img: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Accessories',
    to: '/accessories',
    subtitle: 'Bags & Timepieces',
    img: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Festive',
    to: '/festive',
    subtitle: 'Seasonal Edits',
    img: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=900&q=85',
  },
]

const BUDGET_TIERS = [
  { max: 299, label: 'Under ₹299', eyebrow: 'Smart Basics', note: 'Everyday tees, kurtis & staples' },
  { max: 499, label: 'Under ₹499', eyebrow: 'High Value', note: 'Trending fits without the markup' },
  { max: 799, label: 'Under ₹799', eyebrow: 'Curated Picks', note: 'Statement shirts, sarees & co-ords' },
  { max: 999, label: 'Under ₹999', eyebrow: 'Complete Edit', note: 'Dresses, sets, bags & sneakers' },
] as const

const STYLE_EDITS = [
  {
    title: 'Everyday Streetwear',
    tag: 'Oversized & Graphic',
    description: 'Drop-shoulder tees, washed cargos, and clean court trainers.',
    to: '/search?q=streetwear',
    img: 'https://images.unsplash.com/photo-1523398002811-999ca8dec234?auto=format&fit=crop&w=900&q=85',
  },
  {
    title: 'Minimal Aesthetic',
    tag: 'Tonal & Tailored',
    description: 'Ivory shirts, sleek crepe shifts, and understated silhouettes.',
    to: '/search?q=minimal',
    img: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=900&q=85',
  },
  {
    title: 'College Fits',
    tag: 'Campus Rotation',
    description: 'Layerable hoodies, breathable polos, and daily canvas totes.',
    to: '/search?q=college',
    img: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=85',
  },
  {
    title: 'Traditional Looks',
    tag: 'Occasion Ready',
    description: 'Chikankari kurtis, woven sarees, and crisp festive kurtas.',
    to: '/traditional',
    img: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=900&q=85',
  },
  {
    title: 'Weekend Outfits',
    tag: 'Relaxed Drape',
    description: 'Effortless co-ord sets, textured knits, and travel silhouettes.',
    to: '/search?q=relaxed',
    img: 'https://images.unsplash.com/photo-1485968579580-b6d095142e6e?auto=format&fit=crop&w=900&q=85',
  },
]

const TRADITIONAL_EDITORIAL_CARDS = [
  {
    label: 'Kurtas',
    subtitle: 'Smart cotton & festive tailoring',
    to: '/traditional?category=mens-kurta',
    img: 'https://tvovirdccgjdaqjfjqoi.supabase.co/storage/v1/object/public/styleloop-media/products/csv-b0cg23g9p6.jpg',
  },
  {
    label: 'Sarees',
    subtitle: 'Mulmul cotton & zari drapes',
    to: '/traditional?category=womens-sarees',
    img: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=900&q=85',
  },
  {
    label: 'Ethnic Sets',
    subtitle: 'Palazzo, salwar & kurta pairs',
    to: '/traditional?category=salwar-suits',
    img: 'https://tvovirdccgjdaqjfjqoi.supabase.co/storage/v1/object/public/styleloop-media/products/csv-b0hsm8xpgs.jpg',
  },
  {
    label: 'Festive Wear',
    subtitle: 'Diwali, puja & celebratory looks',
    to: '/traditional?category=festive-wear',
    img: 'https://tvovirdccgjdaqjfjqoi.supabase.co/storage/v1/object/public/styleloop-media/products/chikankari-embroidered-short-kurti-purple.jpg',
  },
  {
    label: 'Indo-Western',
    subtitle: 'Fusion sets & tailored vests',
    to: '/traditional?category=ethnic-jackets',
    img: 'https://tvovirdccgjdaqjfjqoi.supabase.co/storage/v1/object/public/styleloop-media/products/1798179047452-zut3xy4.png',
  },
]

export function HomePage() {
  const { products, activeCollections, loading, siteSettings } = useStore()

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

  // Deduplicate products across homepage showcase bands so shoppers see distinct pieces as they scroll.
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

  // 1. What's Trending: balanced Women + Men/Unisex real picks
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

  // 2. New Drops
  const newDrops = pickUnique(
    [...showcaseReady]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 14),
    4,
  )

  // 3. Traditional Heritage Showcase (strictly ethnic / traditional silhouettes)
  const traditionalHighlights = pickUnique(
    showcaseReady.filter((p) => isTraditionalProduct(p)),
    4,
  )

  const featuredCampaign =
    activeCollections.find((c) => c.featuredOnHome && c.collectionType === 'festive') ||
    activeCollections.find((c) => c.collectionType === 'festive') ||
    null
  const daysLeft = featuredCampaign ? getDaysRemaining(featuredCampaign.endsAt) : null

  const heroSrc =
    siteSettings.heroImageUrl && siteSettings.heroImageUrl !== LEGACY_V2_HERO_IMG
      ? siteSettings.heroImageUrl
      : V3_HERO_IMG
  const heroTitle =
    siteSettings.heroTitle && siteSettings.heroTitle !== 'Your Style.\nYour Budget.'
      ? siteSettings.heroTitle
      : 'Style that speaks.\nPrices that make sense.'
  const heroDescription =
    siteSettings.heroDescription && !siteSettings.heroDescription.includes('Editorial contemporary')
      ? siteSettings.heroDescription
      : 'Discover handpicked fashion, trending outfits and everyday essentials without overspending.'
  const heroKicker =
    siteSettings.heroKicker && !siteSettings.heroKicker.includes('V2')
      ? siteSettings.heroKicker
      : 'STYLELOOP EDITION · CURATED DISCOVERY'

  return (
    <main>
      {/* Editorial Fashion Magazine Hero */}
      <section className="relative overflow-hidden bg-ink text-ivory">
        <img
          src={heroSrc}
          alt="STYLELOOP editorial fashion cover"
          fetchPriority="high"
          decoding="sync"
          className="absolute inset-0 h-full w-full object-cover object-[62%_20%] sm:object-[58%_22%]"
        />
        <div className="hero-scrim absolute inset-0 bg-gradient-to-r from-[#171717]/90 via-[#171717]/55 to-[#171717]/15" />
        <div className="relative mx-auto flex min-h-[600px] max-w-[1440px] flex-col justify-end px-5 pb-16 pt-24 sm:px-8 lg:min-h-[760px] lg:justify-center lg:px-12 lg:py-24">
          <div className="max-w-2xl animate-fade-up">
            <p className="inline-flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.3em] text-champagne">
              <span className="h-[1px] w-6 bg-burgundy inline-block" aria-hidden="true" />
              {heroKicker}
            </p>
            <h1 className="mt-5 whitespace-pre-line font-display text-[46px] leading-[0.94] tracking-tight text-ivory sm:text-[68px] lg:text-[84px]">
              {heroTitle}
            </h1>
            <p className="mt-6 max-w-lg text-sm leading-relaxed text-cream/85 sm:text-base">
              {heroDescription}
            </p>

            <div className="mt-7 max-w-lg text-ink">
              <SearchAutocomplete
                variant="pill"
                placeholder="Try 'oversized tee', 'saree', 'sneakers', 'kurta'..."
              />
              <div className="mt-3 flex flex-wrap gap-2">
                {[
                  { label: 'Sarees', q: 'sarees' },
                  { label: 'Kurtas', q: 'kurtas' },
                  { label: 'Sneakers', q: 'sneakers' },
                  { label: 'Oversized Tees', q: 'oversized' },
                ].map((chip) => (
                  <Link
                    key={chip.label}
                    to={`/search?q=${encodeURIComponent(chip.q)}`}
                    className="rounded-full border border-ivory/35 bg-ivory/15 px-3.5 py-1 text-[11px] text-ivory backdrop-blur-sm transition hover:bg-ivory hover:text-ink"
                  >
                    {chip.label}
                  </Link>
                ))}
              </div>
            </div>

            <div className="mt-7 flex flex-wrap gap-3.5">
              <Link
                to="/shop"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-ivory px-7 text-[11px] font-medium uppercase tracking-[0.16em] text-ink transition hover:bg-burgundy hover:text-ivory"
              >
                Explore Collection <ArrowRight size={15} />
              </Link>
              <Link
                to="/trending"
                className="inline-flex h-12 items-center gap-2 rounded-full border border-ivory/75 bg-ink/25 px-7 text-[11px] font-medium uppercase tracking-[0.16em] text-ivory backdrop-blur-sm transition hover:bg-ivory hover:text-ink"
              >
                Discover Trends
              </Link>
            </div>
          </div>

          <div className="mt-10 hidden items-center gap-6 text-[10px] uppercase tracking-[0.22em] text-cream/65 lg:flex">
            <span>Verified Affiliate Links</span>
            <span aria-hidden="true">·</span>
            <span>Smart Prices From ₹249</span>
            <span aria-hidden="true">·</span>
            <span>Zero Fake Reviews</span>
          </div>
        </div>
      </section>

      {/* Rounded Value Proposition Cards */}
      <section className="border-b border-line bg-cream/70 px-4 py-6 sm:px-6 lg:px-10">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-3 sm:grid-cols-3 lg:gap-4">
          {[
            {
              icon: ShieldCheck,
              title: 'Verified Pricing Only',
              text: 'Discounts and original MRPs are labeled verified only after live retailer confirmation.',
            },
            {
              icon: Sparkles,
              title: 'Smart Typo-Tolerant Search',
              text: 'Find kurtas, sarees, oversized tees, and sneakers across Amazon, Myntra & AJIO.',
            },
            {
              icon: Wand2,
              title: 'Prompt-Based Try-On',
              text: 'Download clean garment references and copy tailored styling prompts with zero photo uploads.',
            },
          ].map(({ icon: Icon, title, text }) => (
            <div
              key={title}
              className="flex items-start gap-3.5 rounded-xl border border-line bg-ivory px-5 py-4 shadow-[0_2px_10px_rgba(23,23,23,0.03)]"
            >
              <Icon size={18} className="mt-0.5 shrink-0 text-burgundy" />
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.15em] text-ink">{title}</p>
                <p className="mt-1 text-xs leading-relaxed text-taupe">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Shop By Category — Tall Editorial Cards + Mobile Horizontal Scroll */}
      <section className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6 lg:px-10 lg:py-22">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.26em] text-burgundy">Curated Index</p>
            <h2 className="mt-1.5 font-display text-4xl text-ink sm:text-5xl">
              Shop By Category
            </h2>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 border-b border-ink pb-1 text-[11px] uppercase tracking-[0.16em] text-ink transition hover:border-burgundy hover:text-burgundy"
          >
            View All Categories <ArrowRight size={14} />
          </Link>
        </div>

        <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-2 lg:mx-0 lg:grid lg:grid-cols-6 lg:gap-4 lg:overflow-visible lg:px-0">
          {CATEGORY_CARDS.map((card) => (
            <Link
              key={card.name}
              to={card.to}
              className="group relative aspect-[3/4] w-[62vw] shrink-0 snap-start overflow-hidden rounded-xl bg-sand sm:w-[36vw] lg:aspect-[2/3] lg:w-auto"
            >
              <EditorialImage
                src={card.img}
                alt={card.name}
                className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#171717]/80 via-[#171717]/15 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4 text-ivory">
                <p className="text-[9px] uppercase tracking-[0.18em] text-champagne">
                  {card.subtitle}
                </p>
                <span className="mt-1 flex items-center justify-between font-display text-2xl leading-tight">
                  {card.name}
                  <ChevronRight size={16} className="transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* What's Trending */}
      <section className="border-y border-line bg-ivory py-16 lg:py-22">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-[0.26em] text-burgundy">
                Most Explored
              </p>
              <h2 className="mt-1.5 font-display text-4xl text-ink sm:text-5xl">
                What&apos;s Trending
              </h2>
              <p className="mt-2 text-sm text-taupe">
                Pieces worth adding to your rotation.
              </p>
            </div>
            <Link
              to="/trending"
              className="inline-flex items-center gap-1.5 border-b border-ink pb-1 text-[11px] uppercase tracking-[0.16em] text-ink transition hover:border-burgundy hover:text-burgundy"
            >
              View All Trending <ArrowRight size={14} />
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

      {/* Active Festive Campaign Banner (auto-hidden when expired) */}
      {featuredCampaign && (
        <section className="bg-sand/70 py-14 lg:py-18">
          <div className="mx-auto grid max-w-[1440px] grid-cols-1 overflow-hidden border border-line bg-ivory lg:grid-cols-[1.08fr_0.92fr]">
            <div className="relative h-[300px] sm:h-[360px] lg:h-[440px]">
              <EditorialImage
                src={featuredCampaign.bannerUrl}
                alt={featuredCampaign.title}
                className="h-full w-full"
              />
              {featuredCampaign.discountVerified && featuredCampaign.verifiedDiscount && (
                <span className="absolute left-5 top-5 inline-flex items-center gap-1.5 bg-burgundy px-3.5 py-2 text-[10px] font-medium uppercase tracking-[0.18em] text-ivory">
                  <Tag size={12} /> Up to {featuredCampaign.verifiedDiscount}% Verified Off
                </span>
              )}
            </div>
            <div className="flex flex-col justify-center px-7 py-12 sm:px-12 lg:px-14">
              <p className="text-[10px] uppercase tracking-[0.26em] text-burgundy">
                {featuredCampaign.subtitle || 'FESTIVE CAMPAIGN'}
              </p>
              <h2 className="mt-3 font-display text-4xl leading-tight text-ink sm:text-5xl">
                {featuredCampaign.title}
              </h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-taupe">
                {featuredCampaign.description}
              </p>
              {(featuredCampaign.endsAt || daysLeft !== null) && (
                <div className="mt-5 flex flex-wrap items-center gap-3 text-[11px] text-taupe">
                  {featuredCampaign.endsAt && (
                    <span className="border border-line bg-cream px-3 py-1.5">
                      Active until {formatShortDate(featuredCampaign.endsAt)}
                    </span>
                  )}
                  {daysLeft !== null && (
                    <span className="border border-burgundy/30 bg-burgundy/10 px-3 py-1.5 text-burgundy">
                      {daysLeft} day{daysLeft === 1 ? '' : 's'} remaining
                    </span>
                  )}
                </div>
              )}
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to="/festive"
                  className="inline-flex h-12 items-center gap-2 bg-ink px-7 text-[11px] uppercase tracking-[0.16em] text-ivory transition hover:bg-burgundy"
                >
                  Explore Festive Offers <ArrowRight size={15} />
                </Link>
                <Link
                  to="/traditional"
                  className="inline-flex h-12 items-center border border-ink px-6 text-[11px] uppercase tracking-[0.16em] text-ink transition hover:bg-sand"
                >
                  Traditional Wear
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* New Drops — Image-Led Editorial Section */}
      <section className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6 lg:px-10 lg:py-20">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.26em] text-burgundy">Just Landed</p>
            <h2 className="mt-1.5 font-display text-4xl text-ink sm:text-5xl">New Drops</h2>
            <p className="mt-2 text-sm text-taupe">
              Recently curated western staples, street separates, and occasion pieces.
            </p>
          </div>
          <Link
            to="/new-arrivals"
            className="inline-flex items-center gap-1.5 border-b border-ink pb-1 text-[11px] uppercase tracking-[0.16em] text-ink transition hover:border-burgundy hover:text-burgundy"
          >
            View All New Arrivals <ArrowRight size={14} />
          </Link>
        </div>

        <Link
          to="/new-arrivals"
          className="group relative mb-8 grid overflow-hidden border border-line bg-ink text-ivory lg:grid-cols-[1.15fr_0.85fr]"
        >
          <div className="relative h-[260px] sm:h-[320px] lg:h-[340px]">
            <EditorialImage
              src="https://images.unsplash.com/photo-1617127365659-c47fa864d8bc?auto=format&fit=crop&w=1200&q=85"
              alt="New seasonal arrivals editorial spotlight"
              className="h-full w-full transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#171717]/55 via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:to-[#171717]/35" />
          </div>
          <div className="flex flex-col justify-center p-6 sm:p-10 lg:p-12">
            <p className="text-[10px] uppercase tracking-[0.26em] text-champagne">Fresh Capsule</p>
            <h3 className="mt-2 font-display text-3xl leading-tight sm:text-4xl">
              Latest Drops in Stock
            </h3>
            <p className="mt-3 max-w-md text-xs leading-relaxed text-cream/80 sm:text-sm">
              Handpicked additions added straight to our live catalog across tees, kurtis,
              dresses, and footwear.
            </p>
            <span className="mt-6 inline-flex w-fit items-center gap-2 border border-ivory/75 px-5 py-2.5 text-[10px] font-medium uppercase tracking-[0.16em] text-ivory transition group-hover:bg-ivory group-hover:text-ink">
              View All New Arrivals <ArrowRight size={13} />
            </span>
          </div>
        </Link>

        <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {newDrops.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Shop By Budget */}
      <section className="border-y border-line bg-ivory py-16 lg:py-20">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-[0.26em] text-burgundy">Smart Prices</p>
              <h2 className="mt-1.5 font-display text-4xl text-ink sm:text-5xl">
                Shop By Budget
              </h2>
              <p className="mt-2 text-sm text-taupe">
                Filtered live pricing tiers showing only pieces within your target spend.
              </p>
            </div>
            <Link
              to="/deals"
              className="inline-flex items-center gap-1.5 border-b border-ink pb-1 text-[11px] uppercase tracking-[0.16em] text-ink transition hover:border-burgundy hover:text-burgundy"
            >
              All Budget Deals <ArrowRight size={14} />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
            {BUDGET_TIERS.map((tier) => {
              const count = published.filter((p) => p.price > 0 && p.price <= tier.max).length
              return (
                <Link
                  key={tier.max}
                  to={`/deals?max=${tier.max}`}
                  className="group relative flex flex-col justify-between rounded-xl border border-line bg-cream p-5 transition duration-300 hover:border-burgundy hover:bg-ivory sm:p-7"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-burgundy">
                      {tier.eyebrow}
                    </span>
                    <ArrowUpRight
                      size={16}
                      className="text-taupe transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-burgundy"
                    />
                  </div>
                  <div className="mt-5">
                    <h3 className="font-display text-3xl text-ink sm:text-4xl">{tier.label}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-taupe">{tier.note}</p>
                  </div>
                  <p className="mt-6 border-t border-line pt-3 text-[11px] font-medium uppercase tracking-[0.14em] text-ink">
                    {count} {count === 1 ? 'Piece' : 'Pieces'} Available
                  </p>
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      {/* The Style Edit — Outfit Inspiration */}
      <section className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6 lg:px-10 lg:py-22">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.26em] text-burgundy">Moodboards</p>
            <h2 className="mt-1.5 font-display text-4xl text-ink sm:text-5xl">
              The Style Edit
            </h2>
            <p className="mt-2 text-sm text-taupe">
              Curated outfit directions built from live catalog pieces across platforms.
            </p>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 border-b border-ink pb-1 text-[11px] uppercase tracking-[0.16em] text-ink transition hover:border-burgundy hover:text-burgundy"
          >
            Browse Full Catalog <ArrowRight size={14} />
          </Link>
        </div>

        <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-2 lg:mx-0 lg:grid lg:grid-cols-5 lg:gap-4 lg:overflow-visible lg:px-0">
          {STYLE_EDITS.map((edit) => (
            <Link
              key={edit.title}
              to={edit.to}
              className="group relative flex aspect-[3/4] w-[66vw] shrink-0 snap-start flex-col justify-end overflow-hidden rounded-xl bg-sand sm:w-[38vw] lg:w-auto"
            >
              <EditorialImage
                src={edit.img}
                alt={edit.title}
                className="absolute inset-0 h-full w-full transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#171717]/88 via-[#171717]/25 to-transparent" />
              <div className="relative p-4 text-ivory sm:p-5">
                <p className="text-[9px] uppercase tracking-[0.18em] text-champagne">
                  {edit.tag}
                </p>
                <h3 className="mt-1 font-display text-2xl leading-tight">{edit.title}</h3>
                <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-cream/80">
                  {edit.description}
                </p>
                <span className="mt-3 inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-[0.16em] text-ivory">
                  Shop Edit <ArrowRight size={12} className="transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Traditional Collection — Indian Heritage Editorial Section */}
      <section className="border-y border-line bg-sand/65 py-16 lg:py-22">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-[0.26em] text-burgundy">
                Indian Heritage
              </p>
              <h2 className="mt-1.5 font-display text-4xl text-ink sm:text-5xl">
                Traditional Collection
              </h2>
              <p className="mt-2 text-sm text-taupe">
                Handpicked kurtas, chikankari kurtis, woven sarees, ethnic sets, and festive wear.
              </p>
            </div>
            <Link
              to="/traditional"
              className="inline-flex items-center gap-1.5 border-b border-ink pb-1 text-[11px] uppercase tracking-[0.16em] text-ink transition hover:border-burgundy hover:text-burgundy"
            >
              Explore Traditional <ArrowRight size={14} />
            </Link>
          </div>

          <div className="no-scrollbar -mx-4 mb-10 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 lg:mx-0 lg:grid lg:grid-cols-5 lg:gap-4 lg:overflow-visible lg:px-0">
            {TRADITIONAL_EDITORIAL_CARDS.map((card) => (
              <Link
                key={card.label}
                to={card.to}
                className="group relative aspect-[4/5] w-[58vw] shrink-0 snap-start overflow-hidden rounded-xl bg-sand sm:w-[34vw] lg:w-auto"
              >
                <EditorialImage
                  src={card.img}
                  alt={card.label}
                  className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#171717]/82 via-[#171717]/20 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-4 text-ivory">
                  <p className="font-display text-2xl">{card.label}</p>
                  <p className="mt-0.5 text-[10px] text-champagne">{card.subtitle}</p>
                </div>
              </Link>
            ))}
          </div>

          {traditionalHighlights.length > 0 && (
            <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
              {traditionalHighlights.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Prompt-Based Try-On Studio Split */}
      <section className="bg-ivory">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 lg:grid-cols-2">
          <div className="flex flex-col justify-center px-6 py-16 sm:px-12 lg:px-20">
            <p className="text-[10px] uppercase tracking-[0.28em] text-burgundy">
              STYLELOOP Studio · Privacy First
            </p>
            <h2 className="mt-3 font-display text-5xl leading-tight text-ink sm:text-6xl">
              Try it before you buy.
            </h2>
            <p className="mt-5 max-w-md text-sm leading-relaxed text-espresso/80">
              Download clean reference photos for any garment and copy our bespoke styling prompt
              directly into your preferred external AI tool — your photos stay entirely on your device.
            </p>
            <div className="mt-8">
              <Link
                to="/try-on"
                className="inline-flex h-12 items-center gap-2 bg-ink px-7 text-[11px] uppercase tracking-[0.16em] text-ivory transition hover:bg-burgundy"
              >
                Open Try-On Studio <ArrowRight size={15} />
              </Link>
            </div>
          </div>
          <div className="h-[320px] sm:h-[380px] lg:h-[460px]">
            <EditorialImage
              src="https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=1200&q=85"
              alt="STYLELOOP editorial fashion lookbook styling"
              className="h-full w-full"
            />
          </div>
        </div>
      </section>
    </main>
  )
}
