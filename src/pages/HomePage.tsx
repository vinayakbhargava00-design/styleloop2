import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, CheckCircle2, ChevronRight, Sparkles, Tag, Wand2, Zap } from 'lucide-react'
import { EditorialImage } from '../components/EditorialImage'
import { ProductCard } from '../components/ProductCard'
import { SearchAutocomplete } from '../components/SearchAutocomplete'
import { useStore } from '../context/StoreContext'
import { isTraditionalProduct } from '../lib/filterSort'
import { formatShortDate, getDaysRemaining, getVerifiedDiscountPercent } from '../lib/format'
import type { Product } from '../types'

const DARK_HERO_IMG =
  'https://images.unsplash.com/photo-1523398002811-999ca8dec234?auto=format&fit=crop&w=1800&q=90'
const LEGACY_V2_HERO_IMG =
  'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1800&q=90'
const LEGACY_V3_HERO_IMG =
  'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1800&q=90'

const BENTO_TOP = [
  {
    name: 'Women',
    to: '/women',
    subtitle: 'WESTERN & ETHNIC',
    img: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Men',
    to: '/men',
    subtitle: 'STREETWEAR & ESSENTIALS',
    img: 'https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?auto=format&fit=crop&w=900&q=85',
  },
]

const BENTO_BOTTOM = [
  {
    name: 'Ethnic',
    to: '/traditional',
    subtitle: 'SAREES, KURTAS & BRIDAL',
    img: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Sneakers',
    to: '/sneakers',
    subtitle: 'COURT & RETRO RUNNERS',
    img: 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Accessories',
    to: '/accessories',
    subtitle: 'BAGS & STREETWEAR GEAR',
    img: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=900&q=85',
  },
]

const BUDGET_TIERS = [
  { max: 299, label: 'Under ₹299', eyebrow: 'Smart Basics', note: 'Everyday tees, kurtis & staples' },
  { max: 499, label: 'Under ₹499', eyebrow: 'High Value', note: 'Trending fits without the markup' },
  { max: 799, label: 'Under ₹799', eyebrow: 'Curated Picks', note: 'Statement shirts, sarees & kurtis' },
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
    img: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=900&q=85',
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
    description: 'Effortless summer dresses, textured knits, and travel silhouettes.',
    to: '/search?q=relaxed',
    img: 'https://images.unsplash.com/photo-1485968579580-b6d095142e6e?auto=format&fit=crop&w=900&q=85',
  },
]

const TRADITIONAL_EDITORIAL_CARDS = [
  {
    label: 'Kurtas',
    subtitle: 'Smart cotton & festive tailoring',
    to: '/traditional?category=mens-kurta&audience=Men',
    img: 'https://tvovirdccgjdaqjfjqoi.supabase.co/storage/v1/object/public/styleloop-media/products/csv-b0cg23g9p6.jpg',
  },
  {
    label: 'Sarees',
    subtitle: 'Mulmul cotton & zari drapes',
    to: '/traditional?category=womens-sarees&audience=Women',
    img: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=900&q=85',
  },
  {
    label: 'Ethnic Sets',
    subtitle: 'Palazzo, salwar & kurta pairs',
    to: '/traditional?category=salwar-suits&audience=Women',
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
    to: '/traditional?category=ethnic-jackets&audience=Men',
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

  // 1. Trending Now: real high-converting picks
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

  // 3. Traditional Collection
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
    siteSettings.heroImageUrl &&
    siteSettings.heroImageUrl !== LEGACY_V2_HERO_IMG &&
    siteSettings.heroImageUrl !== LEGACY_V3_HERO_IMG
      ? siteSettings.heroImageUrl
      : DARK_HERO_IMG

  return (
    <main>
      {/* Dark Streetwear Editorial Hero */}
      <section className="relative overflow-hidden bg-[#0B0B0D] text-white">
        <img
          src={heroSrc}
          alt="STYLELOOP streetwear & ethnic fashion editorial hero"
          fetchPriority="high"
          decoding="sync"
          className="absolute inset-0 h-full w-full object-cover object-[68%_18%] sm:object-[64%_20%]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B0B0D]/95 via-[#0B0B0D]/75 to-[#0B0B0D]/25" />
        <div className="relative mx-auto flex min-h-[580px] max-w-[1440px] flex-col justify-center px-5 py-14 sm:px-8 lg:min-h-[690px] lg:px-12 lg:py-20">
          <div className="max-w-2xl animate-fade-up">
            <p className="text-[10px] font-medium uppercase tracking-[0.26em] text-zinc-400">
              CURATED FASHION DISCOVERY · V3
            </p>
            <h1 className="mt-3 font-display text-[60px] uppercase leading-[0.88] tracking-[0.02em] text-white sm:text-[78px] lg:text-[94px]">
              Your Style.
              <br />
              Your Budget.
            </h1>
            <p className="mt-5 max-w-lg text-sm leading-relaxed text-zinc-300 sm:text-base">
              Editorial contemporary fashion, heritage Indian ethnic wear, and daily streetwear
              curated from trusted retailers with verified transparent pricing.
            </p>

            {/* Dark Pill Search + Quick-Tag Chips */}
            <div className="mt-6 max-w-lg">
              <SearchAutocomplete
                variant="pill"
                placeholder="Try 'oversized tee', 'saree', 'sneakers', 'kurta'..."
              />
              <div className="mt-3 flex flex-wrap gap-2">
                {[
                  { label: 'Oversized Tees', q: 'oversized' },
                  { label: 'Sneakers', q: 'sneakers' },
                  { label: 'Sarees', q: 'sarees' },
                  { label: 'Cargoes', q: 'cargo' },
                ].map((chip) => (
                  <Link
                    key={chip.label}
                    to={`/search?q=${encodeURIComponent(chip.q)}`}
                    className="rounded-full border border-white/15 bg-[#18181B]/90 px-3.5 py-1 text-[11px] text-zinc-200 backdrop-blur-sm transition hover:border-[#CCFF00] hover:text-[#CCFF00]"
                  >
                    {chip.label}
                  </Link>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/shop"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[#CCFF00] px-6 text-[11px] font-bold uppercase tracking-[0.14em] text-[#0B0B0D] transition hover:bg-[#d8ff3b]"
              >
                Explore Drops <ArrowRight size={15} />
              </Link>
              <Link
                to="/traditional"
                className="inline-flex h-11 items-center gap-2 rounded-full border border-white/35 bg-black/45 px-6 text-[11px] font-semibold uppercase tracking-[0.14em] text-white backdrop-blur-sm transition hover:border-[#CCFF00] hover:text-[#CCFF00]"
              >
                Traditional Edit <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Value Proposition Strip */}
      <section className="border-y border-white/10 bg-[#121215] px-4 py-4 sm:px-6 lg:px-10">
        <div className="no-scrollbar mx-auto flex max-w-[1440px] gap-2.5 overflow-x-auto sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible">
          {[
            { icon: CheckCircle2, label: 'VERIFIED DISCOUNTS ONLY' },
            { icon: Zap, label: 'SMART TYPO-TOLERANT SEARCH' },
            { icon: Sparkles, label: 'PROMPT-BASED TRY-ON' },
          ].map(({ icon: Icon, label }) => (
            <div
              key={label}
              className="flex shrink-0 items-center justify-center gap-2 rounded-lg border border-white/10 bg-[#19191D] px-4 py-2.5 text-[10px] font-medium uppercase tracking-[0.14em] text-zinc-200"
            >
              <Icon size={14} className="shrink-0 text-[#CCFF00]" />
              <span>{label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* THE EDIT — SHOP BY CATEGORY (2-on-top + 3-below Bento Grid) */}
      <section className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-10 lg:py-18">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#CCFF00]">
              THE EDIT
            </p>
            <h2 className="mt-1 font-display text-4xl uppercase tracking-wide text-white sm:text-5xl">
              Shop By Category
            </h2>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-zinc-300 transition hover:text-[#CCFF00]"
          >
            View All <ArrowRight size={14} />
          </Link>
        </div>

        {/* Row 1: 2 Wide Cards (Women, Men) */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          {BENTO_TOP.map((card) => (
            <Link
              key={card.name}
              to={card.to}
              className="group relative h-[175px] overflow-hidden rounded-xl border border-white/10 bg-[#161619] sm:h-[250px] lg:h-[280px]"
            >
              <EditorialImage
                src={card.img}
                alt={card.name}
                className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D]/90 via-[#0B0B0D]/30 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-4 sm:p-6">
                <div>
                  <h3 className="font-display text-2xl uppercase tracking-wide text-white sm:text-4xl">
                    {card.name}
                  </h3>
                  <p className="text-[9px] font-medium uppercase tracking-[0.16em] text-zinc-300 sm:text-[10px]">
                    {card.subtitle}
                  </p>
                </div>
                <ChevronRight
                  size={18}
                  className="text-zinc-300 transition-transform group-hover:translate-x-1 group-hover:text-[#CCFF00]"
                />
              </div>
            </Link>
          ))}
        </div>

        {/* Row 2: 3 Square/Portrait Cards (Ethnic, Sneakers, Accessories) */}
        <div className="mt-3 grid grid-cols-3 gap-2.5 sm:mt-4 sm:gap-4">
          {BENTO_BOTTOM.map((card) => (
            <Link
              key={card.name}
              to={card.to}
              className="group relative h-[155px] overflow-hidden rounded-xl border border-white/10 bg-[#161619] sm:h-[230px] lg:h-[260px]"
            >
              <EditorialImage
                src={card.img}
                alt={card.name}
                className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D]/92 via-[#0B0B0D]/30 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-3 sm:p-5">
                <h3 className="font-display text-xl uppercase leading-none tracking-wide text-white sm:text-3xl">
                  {card.name}
                </h3>
                <p className="mt-1 line-clamp-1 text-[8px] uppercase tracking-[0.14em] text-zinc-300 sm:text-[10px]">
                  {card.subtitle}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* STYLELOOP PICKS — TRENDING NOW */}
      <section className="border-y border-white/10 bg-[#0E0E11] py-14 lg:py-18">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#CCFF00]">
                STYLELOOP PICKS
              </p>
              <h2 className="mt-1 font-display text-4xl uppercase tracking-wide text-white sm:text-5xl">
                Trending Now
              </h2>
              <p className="mt-1.5 text-sm text-zinc-400">
                Pieces worth adding to your rotation.
              </p>
            </div>
            <Link
              to="/trending"
              className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-zinc-300 transition hover:text-[#CCFF00]"
            >
              View Drops <ArrowRight size={14} />
            </Link>
          </div>

          {loading && published.length === 0 ? (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="skeleton-shimmer aspect-[3/4] rounded-xl" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
              {trending.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Active Festive Campaign Banner */}
      {featuredCampaign && (
        <section className="bg-[#0B0B0D] px-4 py-14 sm:px-6 lg:px-10">
          <div className="mx-auto grid max-w-[1440px] grid-cols-1 overflow-hidden rounded-2xl border border-white/10 bg-[#161619] lg:grid-cols-[1.08fr_0.92fr]">
            <div className="relative h-[290px] sm:h-[360px] lg:h-[430px]">
              <EditorialImage
                src={featuredCampaign.bannerUrl}
                alt={featuredCampaign.title}
                className="h-full w-full"
              />
              {featuredCampaign.discountVerified && featuredCampaign.verifiedDiscount && (
                <span className="absolute left-5 top-5 inline-flex items-center gap-1.5 rounded-full bg-[#CCFF00] px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#0B0B0D]">
                  <Tag size={12} /> Up to {featuredCampaign.verifiedDiscount}% Verified Off
                </span>
              )}
            </div>
            <div className="flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-14">
              <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#CCFF00]">
                {featuredCampaign.subtitle || 'FESTIVE CAMPAIGN'}
              </p>
              <h2 className="mt-2 font-display text-4xl uppercase tracking-wide text-white sm:text-5xl">
                {featuredCampaign.title}
              </h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-zinc-400">
                {featuredCampaign.description}
              </p>
              {(featuredCampaign.endsAt || daysLeft !== null) && (
                <div className="mt-5 flex flex-wrap items-center gap-2.5 text-[11px] text-zinc-300">
                  {featuredCampaign.endsAt && (
                    <span className="rounded-lg border border-white/10 bg-[#1F1F24] px-3 py-1.5">
                      Active until {formatShortDate(featuredCampaign.endsAt)}
                    </span>
                  )}
                  {daysLeft !== null && (
                    <span className="rounded-lg border border-[#CCFF00]/40 bg-[#CCFF00]/10 px-3 py-1.5 text-[#CCFF00]">
                      {daysLeft} day{daysLeft === 1 ? '' : 's'} remaining
                    </span>
                  )}
                </div>
              )}
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  to="/festive"
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-[#CCFF00] px-6 text-[11px] font-bold uppercase tracking-[0.15em] text-[#0B0B0D] transition hover:bg-[#d8ff3b]"
                >
                  Explore Festive Offers <ArrowRight size={15} />
                </Link>
                <Link
                  to="/traditional"
                  className="inline-flex h-11 items-center rounded-full border border-white/25 px-6 text-[11px] font-semibold uppercase tracking-[0.15em] text-white transition hover:border-[#CCFF00] hover:text-[#CCFF00]"
                >
                  Traditional Wear
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* New Drops */}
      <section className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-10 lg:py-18">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#CCFF00]">
              Just Landed
            </p>
            <h2 className="mt-1 font-display text-4xl uppercase tracking-wide text-white sm:text-5xl">
              New Drops
            </h2>
          </div>
          <Link
            to="/new-arrivals"
            className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-zinc-300 transition hover:text-[#CCFF00]"
          >
            View All New Arrivals <ArrowRight size={14} />
          </Link>
        </div>

        <Link
          to="/new-arrivals"
          className="group relative mb-7 grid overflow-hidden rounded-2xl border border-white/10 bg-[#161619] text-white lg:grid-cols-[1.15fr_0.85fr]"
        >
          <div className="relative h-[250px] sm:h-[310px] lg:h-[340px]">
            <EditorialImage
              src="https://images.unsplash.com/photo-1617127365659-c47fa864d8bc?auto=format&fit=crop&w=1200&q=85"
              alt="New seasonal arrivals editorial spotlight"
              className="h-full w-full transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#161619] via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:to-[#161619]/75" />
          </div>
          <div className="flex flex-col justify-center p-6 sm:p-10">
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#CCFF00]">
              Fresh Capsule
            </p>
            <h3 className="mt-2 font-display text-4xl uppercase leading-none text-white sm:text-5xl">
              Latest Drops In Stock
            </h3>
            <p className="mt-3 max-w-md text-xs leading-relaxed text-zinc-400 sm:text-sm">
              Handpicked drops added straight to the live catalog across oversized tees, kurtis,
              dresses, and court runners.
            </p>
            <span className="mt-6 inline-flex w-fit items-center gap-2 rounded-full border border-white/25 px-5 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-white transition group-hover:border-[#CCFF00] group-hover:bg-[#CCFF00] group-hover:text-[#0B0B0D]">
              View All New Arrivals <ArrowRight size={13} />
            </span>
          </div>
        </Link>

        <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
          {newDrops.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Shop By Budget */}
      <section className="border-y border-white/10 bg-[#0E0E11] py-14 lg:py-18">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#CCFF00]">
                Smart Prices
              </p>
              <h2 className="mt-1 font-display text-4xl uppercase tracking-wide text-white sm:text-5xl">
                Shop By Budget
              </h2>
            </div>
            <Link
              to="/deals"
              className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-zinc-300 transition hover:text-[#CCFF00]"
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
                  className="group relative flex flex-col justify-between rounded-xl border border-white/10 bg-[#161619] p-5 transition duration-300 hover:border-[#CCFF00] sm:p-7"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#CCFF00]">
                      {tier.eyebrow}
                    </span>
                    <ArrowUpRight
                      size={16}
                      className="text-zinc-500 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#CCFF00]"
                    />
                  </div>
                  <div className="mt-5">
                    <h3 className="font-display text-4xl uppercase text-white sm:text-5xl">
                      {tier.label}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-400">{tier.note}</p>
                  </div>
                  <p className="mt-5 border-t border-white/10 pt-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-200">
                    {count} {count === 1 ? 'Piece' : 'Pieces'} Available
                  </p>
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      {/* The Style Edit */}
      <section className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-10 lg:py-18">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#CCFF00]">
              Moodboards
            </p>
            <h2 className="mt-1 font-display text-4xl uppercase tracking-wide text-white sm:text-5xl">
              The Style Edit
            </h2>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-zinc-300 transition hover:text-[#CCFF00]"
          >
            Browse Catalog <ArrowRight size={14} />
          </Link>
        </div>

        <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-2 lg:mx-0 lg:grid lg:grid-cols-5 lg:gap-4 lg:overflow-visible lg:px-0">
          {STYLE_EDITS.map((edit) => (
            <Link
              key={edit.title}
              to={edit.to}
              className="group relative flex aspect-[3/4] w-[62vw] shrink-0 snap-start flex-col justify-end overflow-hidden rounded-xl border border-white/10 bg-[#161619] sm:w-[36vw] lg:w-auto"
            >
              <EditorialImage
                src={edit.img}
                alt={edit.title}
                className="absolute inset-0 h-full w-full transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D]/92 via-[#0B0B0D]/30 to-transparent" />
              <div className="relative p-4 sm:p-5">
                <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-[#CCFF00]">
                  {edit.tag}
                </p>
                <h3 className="mt-1 font-display text-2xl uppercase tracking-wide text-white">
                  {edit.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-zinc-300">
                  {edit.description}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Traditional Collection */}
      <section className="border-y border-white/10 bg-[#0E0E11] py-14 lg:py-18">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#CCFF00]">
                Indian Heritage
              </p>
              <h2 className="mt-1 font-display text-4xl uppercase tracking-wide text-white sm:text-5xl">
                Traditional Collection
              </h2>
            </div>
            <Link
              to="/traditional"
              className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-zinc-300 transition hover:text-[#CCFF00]"
            >
              Explore Traditional <ArrowRight size={14} />
            </Link>
          </div>

          <div className="no-scrollbar -mx-4 mb-9 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 lg:mx-0 lg:grid lg:grid-cols-5 lg:gap-4 lg:overflow-visible lg:px-0">
            {TRADITIONAL_EDITORIAL_CARDS.map((card) => (
              <Link
                key={card.label}
                to={card.to}
                className="group relative aspect-[4/5] w-[54vw] shrink-0 snap-start overflow-hidden rounded-xl border border-white/10 bg-[#161619] sm:w-[32vw] lg:w-auto"
              >
                <EditorialImage
                  src={card.img}
                  alt={card.label}
                  className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D]/90 via-[#0B0B0D]/25 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-4">
                  <p className="font-display text-2xl uppercase tracking-wide text-white">
                    {card.label}
                  </p>
                  <p className="mt-0.5 text-[10px] text-[#CCFF00]">{card.subtitle}</p>
                </div>
              </Link>
            ))}
          </div>

          {traditionalHighlights.length > 0 && (
            <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
              {traditionalHighlights.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Prompt-Based Try-On Studio Split */}
      <section className="bg-[#0B0B0D] px-4 py-14 sm:px-6 lg:px-10">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 overflow-hidden rounded-2xl border border-white/10 bg-[#161619] lg:grid-cols-2">
          <div className="flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-16">
            <p className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.26em] text-[#CCFF00]">
              <Wand2 size={13} /> STYLELOOP STUDIO · PRIVACY FIRST
            </p>
            <h2 className="mt-3 font-display text-5xl uppercase leading-none text-white sm:text-6xl">
              Try It Before You Buy.
            </h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-zinc-400">
              Download clean reference photos for any garment and copy our bespoke styling prompt
              directly into your preferred external AI tool — your photos stay completely on your
              device.
            </p>
            <div className="mt-7">
              <Link
                to="/try-on"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[#CCFF00] px-7 text-[11px] font-bold uppercase tracking-[0.16em] text-[#0B0B0D] transition hover:bg-[#d8ff3b]"
              >
                Open Try-On Studio <ArrowRight size={15} />
              </Link>
            </div>
          </div>
          <div className="h-[300px] sm:h-[360px] lg:h-[420px]">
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
