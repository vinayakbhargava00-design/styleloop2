import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, Calendar, Heart, Sparkles, Tag, Trash2 } from 'lucide-react'
import { CatalogListing } from '../components/CatalogListing'
import { EditorialImage } from '../components/EditorialImage'
import { ProductCard } from '../components/ProductCard'
import { SearchAutocomplete } from '../components/SearchAutocomplete'
import { useStore } from '../context/StoreContext'
import {
  formatShortDate,
  getDaysRemaining,
  getVerifiedDiscountPercent,
} from '../lib/format'
import {
  isTraditionalProduct,
  matchesAudience,
  MEN_SECTIONS,
  TRADITIONAL_CATEGORIES,
  WOMEN_SECTIONS,
} from '../lib/filterSort'
import { getSuggestedKeywords } from '../lib/search'
import type { Audience } from '../types'

const MEN_TRADITIONAL_SLUGS = new Set([
  'mens-kurta',
  'sherwani',
  'ethnic-jackets',
  'festive-wear',
  'wedding-wear',
])

const WOMEN_TRADITIONAL_SLUGS = new Set([
  'womens-sarees',
  'lehengas',
  'anarkali-suits',
  'salwar-suits',
  'kurtis',
  'festive-wear',
  'wedding-wear',
])

function parseAudienceParam(raw: string | null): Audience | 'All' {
  if (raw === 'Men' || raw === 'Women' || raw === 'Unisex') return raw
  return 'All'
}

export function ShopPage() {
  const { products } = useStore()
  const [searchParams, setSearchParams] = useSearchParams()
  const audienceParam = parseAudienceParam(searchParams.get('audience'))

  const setAudience = (nextAud: Audience | 'All') => {
    const next = new URLSearchParams(searchParams)
    if (nextAud === 'All') next.delete('audience')
    else next.set('audience', nextAud)
    setSearchParams(next, { replace: true })
  }

  return (
    <CatalogListing
      title={audienceParam === 'All' ? 'All Products' : `${audienceParam} Collection`}
      kicker="The Complete Edit"
      description="Explore every curated contemporary piece, traditional silhouette, sneaker, and accessory available on StyleLoop."
      products={products}
      initialAudience={audienceParam}
      headerSlot={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['All', 'All Collections'],
                ['Men', 'Men Only'],
                ['Women', 'Women Only'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setAudience(val)}
                aria-pressed={audienceParam === val}
                className={`border px-4 py-2 text-[11px] uppercase tracking-[0.14em] transition cursor-pointer ${
                  audienceParam === val
                    ? 'border-ink bg-ink text-ivory'
                    : 'border-line bg-ivory text-ink hover:border-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-3 text-[11px] uppercase tracking-[0.14em] text-taupe">
            <Link to="/men" className="underline underline-offset-4 hover:text-ink">
              Men&apos;s Sections →
            </Link>
            <Link to="/women" className="underline underline-offset-4 hover:text-ink">
              Women&apos;s Sections →
            </Link>
          </div>
        </div>
      }
    />
  )
}

export function MenPage() {
  const { products } = useStore()
  const [searchParams, setSearchParams] = useSearchParams()
  const activeSlug = searchParams.get('section') || 'all'

  const activeSection = useMemo(
    () => MEN_SECTIONS.find((s) => s.slug === activeSlug) || MEN_SECTIONS[0],
    [activeSlug],
  )

  const sectionProducts = useMemo(
    () => products.filter((p) => p.published && activeSection.filter(p)),
    [products, activeSection],
  )

  const countsBySlug = useMemo(() => {
    const map = new Map<string, number>()
    for (const sec of MEN_SECTIONS) {
      map.set(sec.slug, products.filter((p) => p.published && sec.filter(p)).length)
    }
    return map
  }, [products])

  const selectSection = (slug: string) => {
    const next = new URLSearchParams(searchParams)
    if (slug === 'all') next.delete('section')
    else next.set('section', slug)
    setSearchParams(next, { replace: true })
  }

  return (
    <CatalogListing
      title={activeSection.slug === 'all' ? 'Men' : `Men · ${activeSection.label}`}
      kicker="Men's Streetwear, Ethnic & Footwear"
      description="Strictly Men's curated wardrobe across Oversized Tees, Casual Shirts, Hoodies, Cargos, Kurtas, Court Sneakers, Watches, and Unisex Eyewear."
      bannerImage={activeSection.image}
      products={sectionProducts}
      initialAudience="All"
      hideAudienceFilter
      headerSlot={
        <div>
          <div className="mb-4 flex items-center justify-between">
            <p className="text-[10px] uppercase tracking-[0.22em] text-taupe">
              Shop Men&apos;s Categories
            </p>
            {activeSection.slug !== 'all' && (
              <button
                type="button"
                onClick={() => selectSection('all')}
                className="text-[11px] uppercase tracking-[0.14em] text-ink underline underline-offset-4 cursor-pointer"
              >
                Show All Men
              </button>
            )}
          </div>

          <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-2">
            {MEN_SECTIONS.map((sec) => {
              const selected = sec.slug === activeSection.slug
              const count = countsBySlug.get(sec.slug) || 0
              return (
                <button
                  key={sec.slug}
                  type="button"
                  onClick={() => selectSection(sec.slug)}
                  aria-pressed={selected}
                  className={`shrink-0 border px-4 py-2.5 text-[11px] uppercase tracking-[0.14em] transition cursor-pointer ${
                    selected
                      ? 'border-ink bg-ink text-ivory'
                      : 'border-line bg-ivory text-ink hover:border-ink'
                  }`}
                >
                  {sec.label}
                  <span className={`ml-2 text-[10px] ${selected ? 'text-champagne' : 'text-taupe'}`}>
                    {count}
                  </span>
                </button>
              )
            })}
          </div>

          {activeSection.slug === 'all' && (
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
              {MEN_SECTIONS.slice(1).map((sec) => (
                <button
                  key={sec.slug}
                  type="button"
                  onClick={() => selectSection(sec.slug)}
                  className="group relative overflow-hidden bg-sand text-left aspect-[4/3] cursor-pointer"
                >
                  <EditorialImage
                    src={sec.image}
                    alt={sec.label}
                    className="h-full w-full transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D]/90 via-[#0B0B0D]/25 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-3 text-white">
                    <p className="font-display text-lg uppercase leading-tight">{sec.label}</p>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#CCFF00]">
                      {countsBySlug.get(sec.slug) || 0} pieces
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      }
    />
  )
}

export function WomenPage() {
  const { products } = useStore()
  const [searchParams, setSearchParams] = useSearchParams()
  const activeSlug = searchParams.get('section') || 'all'

  const activeSection = useMemo(
    () => WOMEN_SECTIONS.find((s) => s.slug === activeSlug) || WOMEN_SECTIONS[0],
    [activeSlug],
  )

  const sectionProducts = useMemo(
    () => products.filter((p) => p.published && activeSection.filter(p)),
    [products, activeSection],
  )

  const countsBySlug = useMemo(() => {
    const map = new Map<string, number>()
    for (const sec of WOMEN_SECTIONS) {
      map.set(sec.slug, products.filter((p) => p.published && sec.filter(p)).length)
    }
    return map
  }, [products])

  const selectSection = (slug: string) => {
    const next = new URLSearchParams(searchParams)
    if (slug === 'all') next.delete('section')
    else next.set('section', slug)
    setSearchParams(next, { replace: true })
  }

  return (
    <CatalogListing
      title={activeSection.slug === 'all' ? 'Women' : `Women · ${activeSection.label}`}
      kicker="Women's Edit · Western & Ethnic"
      description="Strictly Women's curated edit across Western Wear, Dresses, Tops & T-Shirts, Co-ord Sets, Jeans, Kurtis, Sarees, Footwear, and Bags — plus unisex eyewear."
      bannerImage={activeSection.image}
      products={sectionProducts}
      initialAudience="All"
      hideAudienceFilter
      headerSlot={
        <div>
          {/* Dedicated 8-Section Visual Rail */}
          <div className="mb-4 flex items-center justify-between">
            <p className="text-[10px] uppercase tracking-[0.22em] text-taupe">
              Shop Women&apos;s Sections
            </p>
            {activeSection.slug !== 'all' && (
              <button
                type="button"
                onClick={() => selectSection('all')}
                className="text-[11px] uppercase tracking-[0.14em] text-ink underline underline-offset-4 cursor-pointer"
              >
                Show All Women
              </button>
            )}
          </div>

          <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-2">
            {WOMEN_SECTIONS.map((sec) => {
              const selected = sec.slug === activeSection.slug
              const count = countsBySlug.get(sec.slug) || 0
              return (
                <button
                  key={sec.slug}
                  type="button"
                  onClick={() => selectSection(sec.slug)}
                  aria-pressed={selected}
                  className={`shrink-0 border px-4 py-2.5 text-[11px] uppercase tracking-[0.14em] transition cursor-pointer ${
                    selected
                      ? 'border-ink bg-ink text-ivory'
                      : 'border-line bg-ivory text-ink hover:border-ink'
                  }`}
                >
                  {sec.label}
                  <span className={`ml-2 text-[10px] ${selected ? 'text-champagne' : 'text-taupe'}`}>
                    {count}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Editorial Mini-Cards when on All Women */}
          {activeSection.slug === 'all' && (
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {WOMEN_SECTIONS.slice(1).map((sec) => (
                <button
                  key={sec.slug}
                  type="button"
                  onClick={() => selectSection(sec.slug)}
                  className="group relative overflow-hidden bg-sand text-left aspect-[4/3] cursor-pointer"
                >
                  <EditorialImage
                    src={sec.image}
                    alt={sec.label}
                    className="h-full w-full transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D]/90 via-[#0B0B0D]/25 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-3 text-white">
                    <p className="font-display text-xl uppercase leading-tight">{sec.label}</p>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#CCFF00]">
                      {countsBySlug.get(sec.slug) || 0} pieces
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      }
    />
  )
}

export function TraditionalPage() {
  const { products } = useStore()
  const [searchParams, setSearchParams] = useSearchParams()
  const activeSlug = searchParams.get('category') || 'all'
  const audienceParam = parseAudienceParam(searchParams.get('audience'))

  const visibleCategories = useMemo(() => {
    if (audienceParam === 'Men') return TRADITIONAL_CATEGORIES.filter((c) => MEN_TRADITIONAL_SLUGS.has(c.slug))
    if (audienceParam === 'Women') return TRADITIONAL_CATEGORIES.filter((c) => WOMEN_TRADITIONAL_SLUGS.has(c.slug))
    return TRADITIONAL_CATEGORIES
  }, [audienceParam])

  const allTraditional = useMemo(
    () =>
      products.filter(
        (p) => p.published && isTraditionalProduct(p) && matchesAudience(p, audienceParam),
      ),
    [products, audienceParam],
  )

  const activeCategory = useMemo(
    () => visibleCategories.find((c) => c.slug === activeSlug) || null,
    [visibleCategories, activeSlug],
  )

  const displayProducts = useMemo(
    () =>
      activeCategory
        ? products.filter(
            (p) => p.published && activeCategory.filter(p) && matchesAudience(p, audienceParam),
          )
        : allTraditional,
    [products, activeCategory, allTraditional, audienceParam],
  )

  const setCategory = (slug: string) => {
    const next = new URLSearchParams(searchParams)
    if (slug === 'all') next.delete('category')
    else next.set('category', slug)
    setSearchParams(next, { replace: true })
  }

  const setAudience = (nextAud: Audience | 'All') => {
    const next = new URLSearchParams(searchParams)
    if (nextAud === 'All') {
      next.delete('audience')
    } else {
      next.set('audience', nextAud)
      if (
        activeSlug !== 'all' &&
        ((nextAud === 'Men' && !MEN_TRADITIONAL_SLUGS.has(activeSlug)) ||
          (nextAud === 'Women' && !WOMEN_TRADITIONAL_SLUGS.has(activeSlug)))
      ) {
        next.delete('category')
      }
    }
    setSearchParams(next, { replace: true })
  }

  return (
    <CatalogListing
      title={
        activeCategory
          ? activeCategory.label
          : audienceParam === 'All'
            ? 'Traditional Wear'
            : `${audienceParam}'s Traditional`
      }
      kicker="Heritage & Craft"
      description={
        activeCategory
          ? activeCategory.subtitle
          : 'Separated Women’s Heritage (Sarees, Kurtis, Lehengas, Ethnic Sets) and Men’s Festive Tailoring (Kurtas, Sherwanis, Ethnic Jackets).'
      }
      bannerImage={
        activeCategory?.image ||
        'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1600&q=85'
      }
      products={displayProducts}
      hideAudienceFilter
      headerSlot={
        <div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ['All', 'All Traditional'],
                  ['Women', "Women's Heritage"],
                  ['Men', "Men's Ethnic"],
                ] as const
              ).map(([aud, label]) => (
                <button
                  key={aud}
                  type="button"
                  onClick={() => setAudience(aud)}
                  aria-pressed={audienceParam === aud}
                  className={`border px-4 py-2 text-[11px] uppercase tracking-[0.14em] transition cursor-pointer ${
                    audienceParam === aud
                      ? 'border-ink bg-ink text-ivory'
                      : 'border-line bg-ivory text-ink hover:border-ink'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            {activeCategory && (
              <button
                type="button"
                onClick={() => setCategory('all')}
                className="text-[11px] uppercase tracking-[0.14em] text-ink underline underline-offset-4 cursor-pointer"
              >
                View All {audienceParam === 'All' ? 'Traditional' : audienceParam}
              </button>
            )}
          </div>

          <div className="no-scrollbar mb-6 flex gap-2 overflow-x-auto pb-2">
            <button
              type="button"
              onClick={() => setCategory('all')}
              aria-pressed={!activeCategory}
              className={`shrink-0 border px-4 py-2 text-[11px] uppercase tracking-[0.14em] cursor-pointer ${
                !activeCategory ? 'border-ink bg-ink text-ivory' : 'border-line bg-ivory text-ink hover:border-ink'
              }`}
            >
              All ({allTraditional.length})
            </button>
            {visibleCategories.map((cat) => {
              const count = products.filter(
                (p) => p.published && cat.filter(p) && matchesAudience(p, audienceParam),
              ).length
              const active = activeSlug === cat.slug
              return (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => setCategory(cat.slug)}
                  aria-pressed={active}
                  className={`shrink-0 border px-4 py-2 text-[11px] uppercase tracking-[0.14em] cursor-pointer ${
                    active ? 'border-ink bg-ink text-ivory' : 'border-line bg-ivory text-ink hover:border-ink'
                  }`}
                >
                  {cat.label} ({count})
                </button>
              )
            })}
          </div>

          {!activeCategory && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {visibleCategories.map((cat) => (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => setCategory(cat.slug)}
                  className="group relative overflow-hidden bg-sand text-left aspect-[3/4] cursor-pointer"
                >
                  <EditorialImage
                    src={cat.image}
                    alt={cat.label}
                    className="h-full w-full transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D]/90 via-[#0B0B0D]/25 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-3 text-white">
                    <p className="font-display text-xl uppercase leading-tight">{cat.label}</p>
                    <p className="mt-0.5 text-[10px] text-[#CCFF00] line-clamp-1">{cat.subtitle}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      }
    />
  )
}

export function FestivePage() {
  const { activeCollections, products } = useStore()
  const festiveCampaigns = useMemo(
    () =>
      activeCollections.filter(
        (c) => c.collectionType === 'festive' || c.collectionType === 'offer' || c.collectionType === 'traditional',
      ),
    [activeCollections],
  )
  const [selectedSlug, setSelectedSlug] = useState<string>('all')

  const displayed = useMemo(
    () => (selectedSlug === 'all' ? festiveCampaigns : festiveCampaigns.filter((c) => c.slug === selectedSlug)),
    [festiveCampaigns, selectedSlug],
  )

  return (
    <main className="min-h-[60vh]">
      <section className="relative overflow-hidden bg-[#0B0B0D] text-white">
        <img
          src="https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1800&q=85"
          alt="Festive Offers"
          className="absolute inset-0 h-full w-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D]/90 via-[#0B0B0D]/45 to-[#0B0B0D]/25" />
        <div className="relative mx-auto max-w-[1360px] px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
          <p className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#CCFF00]">
            <Sparkles size={13} /> Active Campaigns Only
          </p>
          <h1 className="mt-3 font-display text-5xl uppercase sm:text-6xl lg:text-7xl">
            Festive Offers
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-zinc-200 sm:text-base">
            Curated seasonal edits for Diwali, Wedding Season, Festive Ethnic Wear, Party Wear, and
            Special Occasions. Expired promotions are automatically removed. Discounts are labeled
            only when verified.
          </p>
          <div className="no-scrollbar mt-8 flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedSlug('all')}
              className={`shrink-0 rounded-full border px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] cursor-pointer ${
                selectedSlug === 'all'
                  ? 'border-[#CCFF00] bg-[#CCFF00] text-[#0B0B0D]'
                  : 'border-white/35 bg-transparent text-white hover:border-[#CCFF00]'
              }`}
            >
              All Active ({festiveCampaigns.length})
            </button>
            {festiveCampaigns.map((col) => (
              <button
                key={col.id}
                type="button"
                onClick={() => setSelectedSlug(col.slug)}
                className={`shrink-0 rounded-full border px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] cursor-pointer ${
                  selectedSlug === col.slug
                    ? 'border-[#CCFF00] bg-[#CCFF00] text-[#0B0B0D]'
                    : 'border-white/35 bg-transparent text-white hover:border-[#CCFF00]'
                }`}
              >
                {col.title}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1360px] space-y-20 px-4 py-14 sm:px-6 lg:px-10">
        {displayed.length === 0 ? (
          <div className="border border-line bg-ivory px-6 py-20 text-center">
            <h2 className="font-display text-3xl text-ink">No active festive campaigns</h2>
            <p className="mt-2 text-sm text-taupe">
              Check back soon, or explore our full Traditional &amp; Party collections.
            </p>
            <Link
              to="/traditional"
              className="mt-6 inline-flex h-11 items-center bg-ink px-6 text-[11px] uppercase tracking-[0.16em] text-ivory"
            >
              Browse Traditional Wear
            </Link>
          </div>
        ) : (
          displayed.map((campaign) => {
            const items = campaign.productIds
              .map((pid) => products.find((p) => p.id === pid || p.slug === pid))
              .filter((p): p is NonNullable<typeof p> => Boolean(p && p.published))
            const daysLeft = getDaysRemaining(campaign.endsAt)

            return (
              <section key={campaign.id} id={campaign.slug} className="space-y-8">
                <div className="grid grid-cols-1 overflow-hidden border border-line bg-ivory lg:grid-cols-[1.1fr_0.9fr]">
                  <div className="relative h-[260px] sm:h-[320px] lg:h-[380px]">
                    <EditorialImage
                      src={campaign.bannerUrl}
                      alt={campaign.title}
                      className="h-full w-full"
                    />
                    {campaign.discountVerified && campaign.verifiedDiscount && (
                      <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-[#CCFF00] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#0B0B0D]">
                        <Tag size={12} /> {campaign.verifiedDiscount}% Verified Offer
                      </span>
                    )}
                  </div>
                  <div className="flex flex-col justify-center p-7 sm:p-10">
                    <p className="text-[10px] uppercase tracking-[0.26em] text-champagne-deep">
                      {campaign.subtitle}
                    </p>
                    <h2 className="mt-2 font-display text-4xl text-ink">{campaign.title}</h2>
                    <p className="mt-3 text-sm leading-relaxed text-taupe">{campaign.description}</p>
                    <div className="mt-5 flex flex-wrap gap-2 text-[11px]">
                      <span className="inline-flex items-center gap-1.5 border border-line bg-cream px-3 py-1.5 text-taupe">
                        <Calendar size={13} />
                        {formatShortDate(campaign.startsAt)} – {formatShortDate(campaign.endsAt)}
                      </span>
                      {daysLeft !== null && (
                        <span className="border border-champagne bg-champagne/25 px-3 py-1.5 text-ink">
                          {daysLeft} day{daysLeft === 1 ? '' : 's'} left
                        </span>
                      )}
                      {!campaign.discountVerified && (
                        <span className="border border-line bg-cream px-3 py-1.5 text-taupe">
                          No unverified discounts claimed
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {items.length > 0 && (
                  <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
                    {items.map((product) => (
                      <ProductCard key={product.id} product={product} />
                    ))}
                  </div>
                )}
              </section>
            )
          })
        )}
      </div>
    </main>
  )
}

export function SneakersPage() {
  const { products } = useStore()
  const [searchParams, setSearchParams] = useSearchParams()
  const audienceParam = parseAudienceParam(searchParams.get('audience'))

  const items = useMemo(
    () =>
      products.filter(
        (p) =>
          p.published &&
          ['Sneakers', 'Footwear'].includes(p.category) &&
          matchesAudience(p, audienceParam),
      ),
    [products, audienceParam],
  )

  const setAudience = (nextAud: Audience | 'All') => {
    const next = new URLSearchParams(searchParams)
    if (nextAud === 'All') next.delete('audience')
    else next.set('audience', nextAud)
    setSearchParams(next, { replace: true })
  }

  return (
    <CatalogListing
      title={audienceParam === 'All' ? 'Sneakers & Footwear' : `${audienceParam}'s Footwear`}
      kicker="Footwear Edit"
      description="Separated Men's court runners & sneakers and Women's heels & footwear for clear browsing."
      bannerImage="https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1600&q=85"
      products={items}
      hideAudienceFilter
      hideCategoryFilter
      headerSlot={
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['All', 'All Footwear'],
              ['Men', "Men's Sneakers"],
              ['Women', "Women's Footwear"],
            ] as const
          ).map(([aud, label]) => (
            <button
              key={aud}
              type="button"
              onClick={() => setAudience(aud)}
              aria-pressed={audienceParam === aud}
              className={`border px-4 py-2 text-[11px] uppercase tracking-[0.14em] transition cursor-pointer ${
                audienceParam === aud
                  ? 'border-ink bg-ink text-ivory'
                  : 'border-line bg-ivory text-ink hover:border-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      }
    />
  )
}

export function AccessoriesPage() {
  const { products } = useStore()
  const [searchParams, setSearchParams] = useSearchParams()
  const audienceParam = parseAudienceParam(searchParams.get('audience'))

  const items = useMemo(
    () =>
      products.filter(
        (p) => p.published && p.category === 'Accessories' && matchesAudience(p, audienceParam),
      ),
    [products, audienceParam],
  )

  const setAudience = (nextAud: Audience | 'All') => {
    const next = new URLSearchParams(searchParams)
    if (nextAud === 'All') next.delete('audience')
    else next.set('audience', nextAud)
    setSearchParams(next, { replace: true })
  }

  return (
    <CatalogListing
      title={
        audienceParam === 'Men'
          ? "Men's Accessories"
          : audienceParam === 'Women'
            ? "Women's Accessories"
            : 'Accessories'
      }
      kicker="Refined Finishing Touches"
      description="Men's watches & eyewear separated cleanly from Women's sculpted bags & totes."
      bannerImage="https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=1600&q=85"
      products={items}
      hideAudienceFilter
      hideCategoryFilter
      headerSlot={
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['All', 'All Accessories'],
              ['Men', "Men's Watches & Eyewear"],
              ['Women', "Women's Bags & Eyewear"],
            ] as const
          ).map(([aud, label]) => (
            <button
              key={aud}
              type="button"
              onClick={() => setAudience(aud)}
              aria-pressed={audienceParam === aud}
              className={`border px-4 py-2 text-[11px] uppercase tracking-[0.14em] transition cursor-pointer ${
                audienceParam === aud
                  ? 'border-ink bg-ink text-ivory'
                  : 'border-line bg-ivory text-ink hover:border-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      }
    />
  )
}

export function NewArrivalsPage() {
  const { products } = useStore()
  const [searchParams] = useSearchParams()
  const audienceParam = parseAudienceParam(searchParams.get('audience'))
  const items = useMemo(() => {
    const flagged = products.filter((p) => p.isNewArrival)
    return flagged.length > 0 ? flagged : products
  }, [products])
  return (
    <CatalogListing
      title="New Arrivals"
      kicker="Just Added"
      description="Freshly curated drops across Men's streetwear essentials, Women's seasonal silhouettes, Traditional weaves, and Sneakers."
      bannerImage="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1600&q=85"
      products={items}
      initialAudience={audienceParam}
      initialSort="newest"
    />
  )
}

export function TrendingPage() {
  const { products } = useStore()
  const [searchParams] = useSearchParams()
  const audienceParam = parseAudienceParam(searchParams.get('audience'))
  const items = useMemo(() => {
    const flagged = products.filter((p) => p.isTrending || p.featured)
    return flagged.length > 0 ? flagged : products
  }, [products])
  return (
    <CatalogListing
      title="Trending Products"
      kicker="Most Explored"
      description="Community-favourite pieces across oversized essentials, festive ethnic wear, satin evening dresses, and court sneakers."
      bannerImage="https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1600&q=85"
      products={items}
      initialAudience={audienceParam}
      initialSort="popular"
    />
  )
}

export function BestDealsPage() {
  const { products } = useStore()
  const [searchParams, setSearchParams] = useSearchParams()

  const audienceParam = parseAudienceParam(searchParams.get('audience'))
  const urlMax = searchParams.get('max')
  const urlTier = searchParams.get('tier')
  const tier: 'all' | '299' | '499' | '799' | '999' | 'verified' =
    urlTier === 'verified'
      ? 'verified'
      : urlMax === '299' || urlMax === '499' || urlMax === '799' || urlMax === '999'
        ? urlMax
        : 'all'

  const selectTier = (nextTier: 'all' | '299' | '499' | '799' | '999' | 'verified') => {
    const next = new URLSearchParams(searchParams)
    next.delete('max')
    next.delete('tier')
    if (nextTier === 'verified') next.set('tier', 'verified')
    else if (nextTier !== 'all') next.set('max', nextTier)
    setSearchParams(next, { replace: true })
  }

  const selectAudience = (nextAud: Audience | 'All') => {
    const next = new URLSearchParams(searchParams)
    if (nextAud === 'All') next.delete('audience')
    else next.set('audience', nextAud)
    setSearchParams(next, { replace: true })
  }

  const filtered = useMemo(() => {
    const audienceFiltered = products.filter((p) => p.published && matchesAudience(p, audienceParam))
    if (tier === '299' || tier === '499' || tier === '799' || tier === '999') {
      const cap = Number(tier)
      return audienceFiltered.filter((p) => p.price > 0 && p.price <= cap)
    }
    if (tier === 'verified') {
      return audienceFiltered.filter(
        (p) => getVerifiedDiscountPercent(p.price, p.originalPrice, p.discountVerified) !== null,
      )
    }
    return audienceFiltered
  }, [products, tier, audienceParam])

  const baseTitle =
    tier === '299'
      ? 'Under ₹299'
      : tier === '499'
        ? 'Under ₹499'
        : tier === '799'
          ? 'Under ₹799'
          : tier === '999'
            ? 'Under ₹999'
            : tier === 'verified'
              ? 'Verified Deals'
              : 'Best Deals'

  const title = audienceParam === 'All' ? baseTitle : `${audienceParam} · ${baseTitle}`

  return (
    <CatalogListing
      title={title}
      kicker="Smarter Spends"
      description="Browse budget-friendly finds and retailer-verified savings, separated cleanly by Men and Women collections."
      bannerImage="https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1600&q=85"
      products={filtered}
      hideAudienceFilter
      initialSort="price-asc"
      headerSlot={
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['All', 'All Collections'],
                ['Men', 'Men Only'],
                ['Women', 'Women Only'],
              ] as const
            ).map(([aud, label]) => (
              <button
                key={aud}
                type="button"
                onClick={() => selectAudience(aud)}
                aria-pressed={audienceParam === aud}
                className={`border px-4 py-2 text-[11px] uppercase tracking-[0.14em] transition cursor-pointer ${
                  audienceParam === aud
                    ? 'border-ink bg-ink text-ivory'
                    : 'border-line bg-ivory text-ink hover:border-burgundy'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['all', 'All Value Finds'],
                ['299', 'Under ₹299'],
                ['499', 'Under ₹499'],
                ['799', 'Under ₹799'],
                ['999', 'Under ₹999'],
                ['verified', 'Verified Discounts Only'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => selectTier(id)}
                aria-pressed={tier === id}
                className={`border px-4 py-2 text-[11px] uppercase tracking-[0.14em] transition cursor-pointer ${
                  tier === id ? 'border-ink bg-ink text-ivory' : 'border-line bg-ivory text-ink hover:border-burgundy'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      }
      emptyNote={
        tier === 'verified'
          ? 'No discounts are marked verified yet. Verify live retailer pricing in the Admin Dashboard to feature them here.'
          : undefined
      }
    />
  )
}

export function SearchPage() {
  const { products } = useStore()
  const [searchParams, setSearchParams] = useSearchParams()
  const urlQuery = searchParams.get('q') || ''
  const audienceParam = parseAudienceParam(searchParams.get('audience'))
  const suggestions = useMemo(() => getSuggestedKeywords(products), [products])

  const handleQueryChange = (q: string) => {
    const next = new URLSearchParams(searchParams)
    if (q.trim()) next.set('q', q)
    else next.delete('q')
    setSearchParams(next, { replace: true })
  }

  return (
    <CatalogListing
      title={urlQuery ? `Search: “${urlQuery}”` : 'Search StyleLoop'}
      kicker="Typo-Tolerant Global Search"
      description="Searches product names, brands, categories, clothing types, colours, tags, and descriptions with smart fuzzy matching."
      products={products}
      initialAudience={audienceParam}
      initialQuery={urlQuery}
      showInlineSearch={false}
      onQueryChange={handleQueryChange}
      headerSlot={
        <div className="mx-auto max-w-2xl space-y-3">
          <SearchAutocomplete
            initialValue={urlQuery}
            autoFocus={!urlQuery}
            onQueryChange={handleQueryChange}
          />
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-taupe">
            <span>Try:</span>
            {['tshirt', 't shrt', 'oversizd', 'kurt', 'sare', 'snekers', 'hoodi'].map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => handleQueryChange(term)}
                className="border border-line bg-ivory px-2.5 py-1 text-[11px] text-ink hover:border-ink cursor-pointer"
              >
                {term}
              </button>
            ))}
          </div>
        </div>
      }
      emptyNote={
        urlQuery
          ? `No products matched “${urlQuery}”. We never display unrelated products to fill results. Try one of these categories: ${suggestions.slice(0, 5).join(', ')}.`
          : undefined
      }
    />
  )
}

export function WishlistPage() {
  const { products, wishlist, clearWishlist } = useStore()
  const saved = useMemo(
    () => products.filter((p) => wishlist.includes(p.id) || wishlist.includes(p.slug)),
    [products, wishlist],
  )

  return (
    <main className="min-h-[60vh]">
      <section className="border-b border-line bg-ivory px-5 py-12 text-center sm:py-16">
        <p className="text-[10px] uppercase tracking-[0.26em] text-taupe">Saved Pieces</p>
        <h1 className="mt-2 font-display text-4xl text-ink sm:text-5xl">Wishlist</h1>
        <p className="mt-2 text-sm text-taupe">
          {saved.length} saved {saved.length === 1 ? 'item' : 'items'} — persisted in your browser
          (and synced to Supabase when signed in).
        </p>
      </section>

      <div className="mx-auto max-w-[1360px] px-4 py-12 sm:px-6 lg:px-10">
        {saved.length > 0 ? (
          <>
            <div className="mb-6 flex justify-end">
              <button
                type="button"
                onClick={clearWishlist}
                className="inline-flex items-center gap-1.5 border border-line bg-ivory px-4 py-2 text-[11px] uppercase tracking-[0.14em] text-taupe hover:border-ink hover:text-ink cursor-pointer"
              >
                <Trash2 size={14} /> Clear Wishlist
              </button>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4">
              {saved.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </>
        ) : (
          <div className="border border-line bg-ivory px-6 py-20 text-center">
            <Heart size={32} className="mx-auto text-taupe" />
            <h2 className="mt-4 font-display text-3xl text-ink">Your wishlist is empty</h2>
            <p className="mt-2 text-sm text-taupe">
              Tap the heart icon on any piece to curate your personal loop.
            </p>
            <Link
              to="/women"
              className="mt-7 inline-flex h-11 items-center gap-2 bg-ink px-7 text-[11px] uppercase tracking-[0.16em] text-ivory hover:bg-espresso"
            >
              Explore Collection <ArrowRight size={14} />
            </Link>
          </div>
        )}
      </div>
    </main>
  )
}
