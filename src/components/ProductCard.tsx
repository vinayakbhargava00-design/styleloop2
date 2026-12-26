import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ExternalLink, Heart, Star } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { recordAffiliateClick } from '../lib/catalog'
import { formatRupee, getSwatchColor, getVerifiedDiscountPercent } from '../lib/format'
import type { Product } from '../types'
import { EditorialImage } from './EditorialImage'

interface ProductCardProps {
  product: Product
  compact?: boolean
  previewOnly?: boolean
}

export function ProductCard({ product, compact = false, previewOnly = false }: ProductCardProps) {
  const { isWishlisted, toggleWishlist } = useStore()
  const wished = isWishlisted(product.id)
  const [hovered, setHovered] = useState(false)

  const verifiedPct = getVerifiedDiscountPercent(
    product.price,
    product.originalPrice,
    product.discountVerified,
  )
  const activeImg =
    hovered && product.images.length > 1 ? product.images[1] : product.images[0]

  const primaryAffiliateUrl =
    product.amazonUrl || product.myntraUrl || product.ajioUrl || product.flipkartUrl || null
  const primaryPlatform: 'Amazon' | 'Flipkart' | 'Myntra' | 'AJIO' = product.amazonUrl
    ? 'Amazon'
    : product.myntraUrl
      ? 'Myntra'
      : product.ajioUrl
        ? 'AJIO'
        : 'Flipkart'

  const storeLabel = primaryAffiliateUrl
    ? primaryPlatform
    : product.sourcePlatform && product.sourcePlatform !== 'Other'
      ? product.sourcePlatform
      : null

  const handleShopNow = (e: React.MouseEvent) => {
    if (previewOnly) {
      e.preventDefault()
      return
    }
    if (primaryAffiliateUrl) {
      void recordAffiliateClick(product.id, primaryPlatform, 'product_card')
    }
  }

  return (
    <article
      className="group relative flex flex-col overflow-hidden rounded-xl border border-line/80 bg-ivory shadow-[0_2px_12px_rgba(23,23,23,0.03)] transition-colors duration-300 hover:border-ink/30"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="relative overflow-hidden bg-sand">
        <Link
          to={previewOnly ? '#' : `/product/${product.slug || product.id}`}
          onClick={previewOnly ? (e) => e.preventDefault() : undefined}
          className="block aspect-[3/4] overflow-hidden"
        >
          <EditorialImage
            src={activeImg}
            alt={product.name}
            className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          />
        </Link>

        {/* Honest Badges */}
        <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-col items-start gap-1.5">
          {verifiedPct !== null && (
            <span className="rounded-full bg-burgundy px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.12em] text-ivory">
              -{verifiedPct}% Verified
            </span>
          )}
          {!product.inStock && (
            <span className="rounded-full bg-ivory/95 px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.12em] text-burgundy">
              Out of Stock
            </span>
          )}
          {product.inStock && product.isNewArrival && (
            <span className="rounded-full bg-ivory/95 px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.12em] text-ink backdrop-blur-sm">
              New
            </span>
          )}
          {product.inStock && product.isTrending && !product.isNewArrival && (
            <span className="rounded-full bg-ink/85 px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.12em] text-ivory backdrop-blur-sm">
              Trending
            </span>
          )}
          {product.demoOnly && (
            <span className="rounded-full bg-champagne/90 px-2.5 py-0.5 text-[8px] font-medium uppercase tracking-[0.12em] text-ink">
              Demo
            </span>
          )}
        </div>

        {/* Wishlist Toggle */}
        {!previewOnly && (
          <button
            type="button"
            onClick={() => toggleWishlist(product.id)}
            aria-pressed={wished}
            aria-label={wished ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
            className={`absolute right-2.5 top-2.5 grid h-9 w-9 place-items-center rounded-full bg-ivory/95 shadow-sm backdrop-blur-sm transition hover:scale-105 cursor-pointer ${
              wished ? 'text-burgundy' : 'text-ink'
            }`}
          >
            <Heart size={16} fill={wished ? 'currentColor' : 'none'} />
          </button>
        )}

        {/* Quick Hover Action */}
        {!previewOnly && (
          <Link
            to={`/try-on/${product.slug || product.id}`}
            className="absolute inset-x-2.5 bottom-2.5 hidden translate-y-2 bg-ivory/95 py-2 text-center text-[10px] font-medium uppercase tracking-[0.16em] text-ink opacity-0 backdrop-blur-sm transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 md:block"
          >
            Try This Outfit
          </Link>
        )}
      </div>

      {/* Product Meta */}
      <div className={`flex flex-1 flex-col ${compact ? 'p-3' : 'p-3.5 sm:p-4'}`}>
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-[10px] uppercase tracking-[0.16em] text-taupe">
            {product.brand || 'StyleLoop'}
            {storeLabel ? ` · ${storeLabel}` : ''}
          </p>
          {product.rating > 0 && (
            <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-ink">
              <Star size={11} className="fill-burgundy text-burgundy" />
              {product.rating.toFixed(1)}
            </span>
          )}
        </div>

        <Link
          to={previewOnly ? '#' : `/product/${product.slug || product.id}`}
          onClick={previewOnly ? (e) => e.preventDefault() : undefined}
        >
          <h3
            className={`mt-1.5 line-clamp-2 font-display leading-snug text-ink transition-colors group-hover:text-burgundy ${
              compact ? 'text-[17px]' : 'text-[19px]'
            }`}
          >
            {product.name}
          </h3>
        </Link>

        <div className="mt-2 flex flex-wrap items-baseline gap-2">
          <strong className="text-sm font-semibold text-ink">
            {product.price > 0 ? formatRupee(product.price) : 'Price TBC'}
          </strong>
          {product.originalPrice && product.originalPrice > product.price && verifiedPct !== null && (
            <s className="text-xs text-taupe">{formatRupee(product.originalPrice)}</s>
          )}
          {verifiedPct !== null && (
            <span className="text-[11px] font-medium text-burgundy">({verifiedPct}% off)</span>
          )}
        </div>

        {product.colours.length > 0 && !compact && (
          <div className="mt-2.5 flex items-center gap-1.5" aria-label={`Available colours: ${product.colours.join(', ')}`}>
            {product.colours.slice(0, 4).map((colour) => (
              <span
                key={colour}
                title={colour}
                className="h-3 w-3 rounded-full border border-ink/20"
                style={{ backgroundColor: getSwatchColor(colour) }}
              />
            ))}
            {product.colours.length > 4 && (
              <span className="text-[10px] text-taupe">+{product.colours.length - 4}</span>
            )}
          </div>
        )}

        {/* CTAs — View Product + Verified Shop Now affiliate redirect */}
        {!compact && (
          <div className={`mt-auto pt-3.5 ${primaryAffiliateUrl ? 'grid grid-cols-2 gap-2' : ''}`}>
            <Link
              to={previewOnly ? '#' : `/product/${product.slug || product.id}`}
              onClick={previewOnly ? (e) => e.preventDefault() : undefined}
              className="inline-flex h-9 w-full items-center justify-center rounded-lg border border-line bg-cream text-[10px] font-medium uppercase tracking-[0.14em] text-ink transition hover:border-ink hover:bg-sand"
            >
              View Product
            </Link>
            {primaryAffiliateUrl && (
              <a
                href={primaryAffiliateUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleShopNow}
                className="inline-flex h-9 w-full items-center justify-center gap-1 rounded-lg bg-ink text-[10px] font-medium uppercase tracking-[0.14em] text-ivory transition hover:bg-burgundy"
              >
                Shop <ExternalLink size={11} />
              </a>
            )}
          </div>
        )}
      </div>
    </article>
  )
}
