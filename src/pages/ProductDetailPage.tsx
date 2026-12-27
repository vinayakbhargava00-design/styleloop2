import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  Check,
  ChevronRight,
  ExternalLink,
  Heart,
  Maximize2,
  ShieldCheck,
  Star,
  Wand2,
  X,
} from 'lucide-react'
import { EditorialImage } from '../components/EditorialImage'
import { ProductCard } from '../components/ProductCard'
import { useStore } from '../context/StoreContext'
import { recordAffiliateClick, submitReview } from '../lib/catalog'
import { getScopedCategoryUrl } from '../lib/filterSort'
import {
  formatRupee,
  formatShortDate,
  getRetailerSearchUrl,
  getSwatchColor,
  getVerifiedDiscountPercent,
} from '../lib/format'

export function ProductDetailPage() {
  const { id } = useParams()
  const { products, reviews, isWishlisted, toggleWishlist, showToast, catalogSource } = useStore()
  const lightboxRef = useRef<HTMLDialogElement>(null)

  const product = useMemo(
    () => products.find((p) => p.slug === id || p.id === id),
    [products, id],
  )

  const [activeImage, setActiveImage] = useState(0)
  const [selectedColour, setSelectedColour] = useState('')
  const [selectedSize, setSelectedSize] = useState('')

  // Review submission state
  const [authorName, setAuthorName] = useState('')
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewTitle, setReviewTitle] = useState('')
  const [reviewBody, setReviewBody] = useState('')
  const [reviewSubmitting, setReviewSubmitting] = useState(false)
  const [reviewNotice, setReviewNotice] = useState<{ ok: boolean; text: string } | null>(null)

  useEffect(() => {
    setActiveImage(0)
    setSelectedColour(product?.colours[0] || '')
    setSelectedSize(product?.sizes[0] || '')
    setReviewNotice(null)
  }, [product?.id])

  if (!product) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-28 text-center">
        <p className="text-[10px] uppercase tracking-[0.26em] text-taupe">Not Found</p>
        <h1 className="mt-2 font-display text-5xl text-ink">Product not found</h1>
        <p className="mt-3 text-sm text-taupe">
          This piece may have been archived or moved. Explore our full catalog instead.
        </p>
        <Link
          to="/shop"
          className="mt-7 inline-flex h-11 items-center bg-ink px-7 text-[11px] uppercase tracking-[0.16em] text-ivory"
        >
          Browse All Products
        </Link>
      </main>
    )
  }

  const wished = isWishlisted(product.id)
  const verifiedPct = getVerifiedDiscountPercent(
    product.price,
    product.originalPrice,
    product.discountVerified,
  )

  const approvedReviews = reviews.filter(
    (r) => r.productId === product.id && r.status === 'approved',
  )

  const similarProducts = products
    .filter((p) => p.id !== product.id && p.published)
    .sort((a, b) => {
      const score = (x: typeof a) =>
        (x.category === product.category ? 4 : 0) +
        (x.audience === product.audience ? 2 : 0) +
        (x.subcategory && x.subcategory === product.subcategory ? 2 : 0)
      return score(b) - score(a)
    })
    .slice(0, 4)

  const tryOnQuery = new URLSearchParams()
  if (selectedColour) tryOnQuery.set('colour', selectedColour)
  if (selectedSize) tryOnQuery.set('size', selectedSize)
  const tryOnPath = `/try-on/${product.slug || product.id}${tryOnQuery.toString() ? `?${tryOnQuery}` : ''}`

  const hasAmazonDirectSource =
    !product.amazonUrl && product.sourcePlatform === 'Amazon' && Boolean(product.sourceUrl)

  const handleAffiliateClick = (platform: 'Amazon' | 'Flipkart' | 'Myntra' | 'AJIO') => {
    void recordAffiliateClick(product.id, platform, 'product_detail')
    const urlMap = {
      Amazon: product.amazonUrl,
      Flipkart: product.flipkartUrl,
      Myntra: product.myntraUrl,
      AJIO: product.ajioUrl,
    }
    const directSourceFallback =
      platform === 'Amazon' && hasAmazonDirectSource ? product.sourceUrl : null
    const url = urlMap[platform] || directSourceFallback || getRetailerSearchUrl(product, platform)
    window.open(url, '_blank', 'noopener,noreferrer')
    showToast(
      urlMap[platform]
        ? `Opening ${platform} affiliate link…`
        : directSourceFallback
          ? `Opening ${platform} product page…`
          : `Opening ${platform} search results`,
    )
  }

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!reviewBody.trim()) return
    setReviewSubmitting(true)
    const res = await submitReview({
      productId: product.id,
      authorName,
      rating: reviewRating,
      title: reviewTitle,
      body: reviewBody,
    })
    setReviewSubmitting(false)
    setReviewNotice({ ok: res.ok, text: res.message })
    if (res.ok) {
      setAuthorName('')
      setReviewTitle('')
      setReviewBody('')
      setReviewRating(5)
    }
  }

  const hasAmazonAffiliate = Boolean(product.amazonUrl)
  const hasFlipkartAffiliate = Boolean(product.flipkartUrl)
  const hasMyntraAffiliate = Boolean(product.myntraUrl)
  const hasAjioAffiliate = Boolean(product.ajioUrl)

  return (
    <main className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-7 flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-taupe">
        <Link to="/" className="hover:text-ink">Home</Link>
        <ChevronRight size={12} />
        <Link to={product.audience === 'Women' ? '/women' : product.audience === 'Men' ? '/men' : '/shop'} className="hover:text-ink">
          {product.audience}
        </Link>
        <ChevronRight size={12} />
        <Link to={getScopedCategoryUrl(product.audience, product.category)} className="hover:text-ink">
          {product.category}
        </Link>
        <ChevronRight size={12} />
        <span className="text-ink">{product.name}</span>
      </nav>

      {/* Main Product Layout */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
        {/* Image Gallery */}
        <div className="space-y-3">
          <div className="group relative aspect-[3/4] overflow-hidden bg-sand">
            <EditorialImage
              src={product.images[activeImage] || product.images[0]}
              alt={`${product.name} view ${activeImage + 1}`}
              loading="eager"
              className="h-full w-full"
            />
            <button
              type="button"
              onClick={() => lightboxRef.current?.showModal()}
              aria-label="Enlarge product image"
              className="absolute bottom-4 right-4 grid h-10 w-10 place-items-center bg-ivory/90 text-ink shadow-sm backdrop-blur-sm transition hover:bg-ivory cursor-pointer"
            >
              <Maximize2 size={16} />
            </button>
          </div>

          {product.images.length > 1 && (
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {product.images.map((url, idx) => (
                <button
                  key={`${url}-${idx}`}
                  type="button"
                  onClick={() => setActiveImage(idx)}
                  aria-label={`View image ${idx + 1}`}
                  aria-pressed={activeImage === idx}
                  className={`h-24 w-20 shrink-0 overflow-hidden border-2 transition cursor-pointer ${
                    activeImage === idx ? 'border-ink' : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <img src={url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details Panel */}
        <div className="lg:sticky lg:top-[96px] lg:self-start">
          <div className="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-taupe">
            <span>{product.brand}</span>
            <span>·</span>
            <span>{product.category}</span>
            {product.demoOnly && (
              <span className="border border-champagne bg-champagne/30 px-2 py-0.5 text-[9px] text-ink">
                Demo Product
              </span>
            )}
          </div>

          <h1 className="mt-3 font-display text-4xl leading-tight text-ink sm:text-5xl">
            {product.name}
          </h1>

          {/* Pricing */}
          <div className="mt-5 flex flex-wrap items-baseline gap-3">
            <span className="font-display text-3xl text-ink">
              {product.price > 0 ? formatRupee(product.price) : 'Price TBC'}
            </span>
            {product.price > 0 && product.originalPrice && product.originalPrice > product.price && (
              <s className="text-lg text-taupe">{formatRupee(product.originalPrice)}</s>
            )}
            {verifiedPct !== null ? (
              <span className="rounded bg-[#CCFF00]/15 border border-[#CCFF00]/50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#CCFF00]">
                {verifiedPct}% Verified Discount
              </span>
            ) : (
              product.price > 0 &&
              product.originalPrice &&
              product.originalPrice > product.price && (
                <span className="border border-line bg-cream px-2 py-0.5 text-[10px] text-taupe">
                  Reference MRP (unverified)
                </span>
              )
            )}
          </div>

          {/* Rating & Availability */}
          <div className="mt-4 flex flex-wrap items-center gap-4 border-b border-line pb-5 text-xs">
            <span className="inline-flex items-center gap-1.5 text-ink">
              <Star size={14} className={product.rating > 0 ? 'fill-champagne-deep text-champagne-deep' : 'text-taupe'} />
              {product.rating > 0 ? (
                <>
                  <strong>{product.rating.toFixed(1)}</strong>
                  <span className="text-taupe">
                    ({approvedReviews.length > 0 ? `${approvedReviews.length} approved` : `${product.reviewCount} catalog rating`})
                  </span>
                </>
              ) : (
                <span className="text-taupe">Not rated yet</span>
              )}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] ${
                product.inStock
                  ? product.stockStatus === 'low_stock'
                    ? 'border border-amber-500/35 bg-amber-950/60 text-amber-300'
                    : 'border border-emerald-500/35 bg-emerald-950/60 text-emerald-300'
                  : 'border border-red-500/35 bg-red-950/60 text-red-300'
              }`}
            >
              {product.inStock
                ? product.stockStatus === 'low_stock'
                  ? 'Low Stock'
                  : 'In Stock'
                : 'Out of Stock'}
            </span>
          </div>

          <p className="mt-5 text-sm leading-relaxed text-espresso/85">{product.description}</p>

          {/* Spec Metadata */}
          {(product.fabric || product.fit || product.occasion) && (
            <dl className="mt-5 grid grid-cols-2 gap-3 border border-line bg-ivory p-4 text-xs sm:grid-cols-3">
              {product.fabric && (
                <div>
                  <dt className="text-[9px] uppercase tracking-[0.16em] text-taupe">Fabric</dt>
                  <dd className="mt-0.5 font-medium text-ink">{product.fabric}</dd>
                </div>
              )}
              {product.fit && (
                <div>
                  <dt className="text-[9px] uppercase tracking-[0.16em] text-taupe">Fit / Drape</dt>
                  <dd className="mt-0.5 font-medium text-ink">{product.fit}</dd>
                </div>
              )}
              {product.occasion && (
                <div>
                  <dt className="text-[9px] uppercase tracking-[0.16em] text-taupe">Occasion</dt>
                  <dd className="mt-0.5 font-medium text-ink">{product.occasion}</dd>
                </div>
              )}
            </dl>
          )}

          {/* Colour Selector */}
          {product.colours.length > 0 && (
            <div className="mt-6">
              <p className="mb-2.5 text-[10px] font-medium uppercase tracking-[0.18em] text-ink">
                Colour: <span className="text-taupe">{selectedColour}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {product.colours.map((colour) => {
                  const active = selectedColour === colour
                  return (
                    <button
                      key={colour}
                      type="button"
                      onClick={() => setSelectedColour(colour)}
                      aria-pressed={active}
                      className={`inline-flex items-center gap-2 border px-3.5 py-2 text-xs transition cursor-pointer ${
                        active
                          ? 'border-ink bg-ink text-ivory'
                          : 'border-line bg-ivory text-ink hover:border-ink'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-ink/25"
                        style={{ backgroundColor: getSwatchColor(colour) }}
                      />
                      {colour}
                      {active && <Check size={12} />}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Size Selector */}
          {product.sizes.length > 0 && (
            <div className="mt-6">
              <p className="mb-2.5 text-[10px] font-medium uppercase tracking-[0.18em] text-ink">
                Size: <span className="text-taupe">{selectedSize}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((size) => {
                  const active = selectedSize === size
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      aria-pressed={active}
                      className={`min-w-[52px] border px-3.5 py-2 text-xs transition cursor-pointer ${
                        active
                          ? 'border-ink bg-ink text-ivory'
                          : 'border-line bg-ivory text-ink hover:border-ink'
                      }`}
                    >
                      {size}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Primary Actions */}
          <div className="mt-7 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <Link
              to={tryOnPath}
              className="inline-flex h-12 items-center justify-center gap-2 bg-ink px-5 text-[11px] font-medium uppercase tracking-[0.16em] text-ivory transition hover:bg-espresso"
            >
              <Wand2 size={15} /> Try This Outfit
            </Link>
            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              aria-pressed={wished}
              className={`inline-flex h-12 items-center justify-center gap-2 rounded-lg border px-5 text-[11px] font-medium uppercase tracking-[0.16em] transition cursor-pointer ${
                wished
                  ? 'border-[#CCFF00] bg-[#CCFF00]/15 text-[#CCFF00]'
                  : 'border-ink bg-transparent text-ink hover:bg-sand'
              }`}
            >
              <Heart size={15} fill={wished ? 'currentColor' : 'none'} />
              {wished ? 'Saved to Wishlist' : 'Add to Wishlist'}
            </button>
          </div>

          {/* Affiliate Buy Buttons */}
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {hasMyntraAffiliate && (
              <button
                type="button"
                onClick={() => handleAffiliateClick('Myntra')}
                className="inline-flex h-12 items-center justify-center gap-2 bg-[#ff3f6c] px-5 text-[11px] font-medium uppercase tracking-[0.15em] text-white transition hover:bg-[#e12e59] cursor-pointer sm:col-span-2"
              >
                Buy on Myntra
                <ExternalLink size={14} />
              </button>
            )}
            {hasAjioAffiliate && (
              <button
                type="button"
                onClick={() => handleAffiliateClick('AJIO')}
                className="inline-flex h-12 items-center justify-center gap-2 bg-[#2c4152] px-5 text-[11px] font-medium uppercase tracking-[0.15em] text-white transition hover:bg-[#1e2d39] cursor-pointer sm:col-span-2"
              >
                Buy on AJIO
                <ExternalLink size={14} />
              </button>
            )}
            <button
              type="button"
              onClick={() => handleAffiliateClick('Amazon')}
              className="inline-flex h-12 items-center justify-center gap-2 bg-[#232f3e] px-5 text-[11px] font-medium uppercase tracking-[0.15em] text-white transition hover:bg-[#1a2430] cursor-pointer"
            >
              {hasAmazonAffiliate
                ? 'Buy on Amazon'
                : hasAmazonDirectSource
                  ? 'View on Amazon'
                  : 'Find on Amazon'}
              <ExternalLink size={14} />
            </button>
            <button
              type="button"
              onClick={() => handleAffiliateClick('Flipkart')}
              className="inline-flex h-12 items-center justify-center gap-2 bg-[#2874f0] px-5 text-[11px] font-medium uppercase tracking-[0.15em] text-white transition hover:bg-[#1e5cc4] cursor-pointer"
            >
              {hasFlipkartAffiliate ? 'Buy on Flipkart' : 'Find on Flipkart'}
              <ExternalLink size={14} />
            </button>
          </div>

          <p className="mt-3 flex items-start gap-2 text-[11px] leading-relaxed text-taupe">
            <ShieldCheck size={14} className="mt-0.5 shrink-0 text-champagne-deep" />
              {hasAmazonAffiliate || hasFlipkartAffiliate || hasMyntraAffiliate || hasAjioAffiliate
              ? 'Affiliate links are loaded directly from StyleLoop’s database. Qualifying purchases may earn a commission at no extra cost to you.'
              : hasAmazonDirectSource
                ? 'Direct Amazon product link — add your SiteStripe/EarnKaro affiliate URL in /admin to track commissions.'
                : 'Retailer search links only — no affiliate URL is configured for this item yet. Add live Amazon/Flipkart/Myntra/AJIO URLs in /admin.'}
          </p>

          {/* Tags */}
          {product.tags.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-1.5 border-t border-line pt-5">
              {product.tags.map((tag) => (
                <Link
                  key={tag}
                  to={`/search?q=${encodeURIComponent(tag)}`}
                  className="border border-line bg-cream px-2.5 py-1 text-[10px] uppercase tracking-[0.1em] text-taupe hover:border-ink hover:text-ink"
                >
                  #{tag}
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Reviews Section (Zero Fake Reviews!) */}
      <section className="mt-20 border-t border-line pt-14">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <p className="text-[10px] uppercase tracking-[0.26em] text-taupe">Verified Voices</p>
            <h2 className="mt-1.5 font-display text-3xl text-ink sm:text-4xl">
              Customer Reviews
            </h2>

            {approvedReviews.length > 0 ? (
              <div className="mt-6 space-y-4">
                {approvedReviews.map((r) => (
                  <article key={r.id} className="border border-line bg-ivory p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-ink">
                          <Star size={13} className="fill-champagne-deep text-champagne-deep" />
                          {r.rating}/5
                        </span>
                        <span className="text-xs font-medium text-ink">{r.authorName}</span>
                        {r.verifiedPurchase && (
                          <span className="border border-emerald-500/35 bg-emerald-950/60 px-2 py-0.5 text-[9px] uppercase tracking-[0.12em] text-emerald-300">
                            Verified
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-taupe">{formatShortDate(r.createdAt)}</span>
                    </div>
                    {r.title && <h3 className="mt-2 text-sm font-medium text-ink">{r.title}</h3>}
                    <p className="mt-1.5 text-sm leading-relaxed text-taupe">{r.body}</p>
                  </article>
                ))}
              </div>
            ) : (
              <div className="mt-6 border border-line bg-ivory p-8">
                <p className="font-display text-2xl text-ink">No moderated reviews yet</p>
                <p className="mt-2 text-sm text-taupe">
                  StyleLoop never fabricates customer reviews. Real shopper reviews appear here
                  only after submission and admin approval.
                </p>
              </div>
            )}
          </div>

          <form onSubmit={handleReviewSubmit} className="border border-line bg-ivory p-6 sm:p-8 space-y-4">
            <h3 className="font-display text-2xl text-ink">Share your review</h3>
            <p className="text-xs text-taupe">
              {catalogSource === 'supabase'
                ? 'Submissions enter moderation before appearing publicly.'
                : 'Connect Supabase to persist real reviews. Demo mode does not fabricate saved reviews.'}
            </p>
            <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
              Your Name
              <input
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="e.g., Ananya"
                className="mt-1 h-10 w-full border border-line bg-cream px-3 text-sm text-ink focus:border-ink focus:outline-none"
              />
            </label>
            <div>
              <span className="mb-1.5 block text-[10px] uppercase tracking-[0.14em] text-taupe">
                Rating
              </span>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    aria-label={`${star} star${star === 1 ? '' : 's'}`}
                    className="p-1 cursor-pointer"
                  >
                    <Star
                      size={20}
                      className={
                        star <= reviewRating
                          ? 'fill-champagne-deep text-champagne-deep'
                          : 'text-line'
                      }
                    />
                  </button>
                ))}
              </div>
            </div>
            <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
              Headline
              <input
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="Brief summary"
                className="mt-1 h-10 w-full border border-line bg-cream px-3 text-sm text-ink focus:border-ink focus:outline-none"
              />
            </label>
            <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
              Review
              <textarea
                required
                rows={4}
                value={reviewBody}
                onChange={(e) => setReviewBody(e.target.value)}
                placeholder="Share fit, fabric feel, and styling notes…"
                className="mt-1 w-full border border-line bg-cream p-3 text-sm text-ink focus:border-ink focus:outline-none"
              />
            </label>
            {reviewNotice && (
              <p
                role="status"
                className={`border p-3 text-xs ${
                  reviewNotice.ok
                    ? 'border-emerald-500/40 bg-emerald-950/60 text-emerald-300'
                    : 'border-red-500/40 bg-red-950/60 text-red-300'
                }`}
              >
                {reviewNotice.text}
              </p>
            )}
            <button
              type="submit"
              disabled={reviewSubmitting}
              className="h-11 w-full bg-ink text-[11px] uppercase tracking-[0.16em] text-ivory hover:bg-espresso disabled:opacity-60 cursor-pointer"
            >
              {reviewSubmitting ? 'Submitting…' : 'Submit for Moderation'}
            </button>
          </form>
        </div>
      </section>

      {/* Similar Products */}
      {similarProducts.length > 0 && (
        <section className="mt-20 border-t border-line pt-14">
          <div className="mb-8">
            <p className="text-[10px] uppercase tracking-[0.26em] text-taupe">You May Also Like</p>
            <h2 className="mt-1.5 font-display text-3xl text-ink sm:text-4xl">Similar Pieces</h2>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {similarProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Lightbox Modal (<dialog>) */}
      <dialog
        ref={lightboxRef}
        aria-label="Product image viewer"
        className="sl-dialog m-auto w-[min(94dvw,820px)]"
        onClick={(e) => {
          if (e.target === lightboxRef.current) lightboxRef.current?.close()
        }}
      >
        <div className="relative bg-ivory p-3 shadow-2xl">
          <button
            type="button"
            onClick={() => lightboxRef.current?.close()}
            aria-label="Close image viewer"
            className="absolute right-5 top-5 z-10 grid h-10 w-10 place-items-center bg-ivory/95 text-ink shadow cursor-pointer"
          >
            <X size={20} />
          </button>
          <img
            src={product.images[activeImage] || product.images[0]}
            alt={product.name}
            className="max-h-[82dvh] w-full object-contain bg-sand"
          />
        </div>
      </dialog>
    </main>
  )
}
