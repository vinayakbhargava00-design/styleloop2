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
      className="group relative flex flex-col"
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
            className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.035]"
          />
        </Link>

        {/* Honest Badges */}
        <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-col items-start gap-1.5">
          {verifiedPct !== null && (
            <span className="bg-ink px-2 py-1 text-[9px] font-medium uppercase tracking-[0.14em] text-ivory">
              -{verifiedPct}% Verified
            </span>
          )}
          {!product.inStock && (
            <span className="bg-ivory/95 px-2 py-1 text-[9px] font-medium uppercase tracking-[0.14em] text-[#8c2d2d]">
              Out of Stock
            </span>
          )}
          {product.inStock && product.isNewArrival && (
            <span className="bg-ivory/90 px-2 py-1 text-[9px] font-medium uppercase tracking-[0.14em] text-ink backdrop-blur-sm">
              New
            </span>
          )}
          {product.demoOnly && (
            <span className="bg-champagne/90 px-2 py-0.5 text-[8px] font-medium uppercase tracking-[0.14em] text-ink">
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
            className={`absolute right-2.5 top-2.5 grid h-9 w-9 place-items-center rounded-full bg-ivory/90 backdrop-blur-sm transition hover:scale-105 cursor-pointer ${
              wished ? 'text-[#9b2d2d]' : 'text-ink'
            }`}
          >
            <Heart size={16} fill={wished ? 'currentColor' : 'none'} />
          </button>
        )}

        {/* Subtle Hover Action */}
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
      <div className={`flex flex-1 flex-col ${compact ? 'pt-2.5' : 'pt-3.5'}`}>
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-[10px] uppercase tracking-[0.16em] text-taupe">
            {product.brand || 'StyleLoop'}
          </p>
          {product.rating > 0 && (
            <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-ink">
              <Star size={11} className="fill-champagne-deep text-champagne-deep" />
              {product.rating.toFixed(1)}
            </span>
          )}
        </div>

        <Link
          to={previewOnly ? '#' : `/product/${product.slug || product.id}`}
          onClick={previewOnly ? (e) => e.preventDefault() : undefined}
        >
          <h3 className={`mt-1 font-display leading-snug text-ink transition-colors group-hover:text-champagne-deep ${compact ? 'text-[17px]' : 'text-[19px]'}`}>
            {product.name}
          </h3>
        </Link>

        <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
          <strong className="text-sm font-medium text-ink">
            {product.price > 0 ? formatRupee(product.price) : 'Price TBC'}
          </strong>
          {product.originalPrice && product.originalPrice > product.price && verifiedPct !== null && (
            <s className="text-xs text-taupe">{formatRupee(product.originalPrice)}</s>
          )}
          {verifiedPct !== null && (
            <span className="text-[11px] font-medium text-[#2c5c3f]">({verifiedPct}% off)</span>
          )}
        </div>

        {product.colours.length > 0 && !compact && (
          <div className="mt-2 flex items-center gap-1.5" aria-label={`Available colours: ${product.colours.join(', ')}`}>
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

        {/* Shop Now CTA — redirects directly to affiliate URL when configured */}
        {!compact && (
          <div className="mt-auto pt-3">
            {primaryAffiliateUrl ? (
              <a
                href={primaryAffiliateUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleShopNow}
                className="inline-flex h-9 w-full items-center justify-center gap-1.5 border border-ink bg-ink text-[10px] font-medium uppercase tracking-[0.16em] text-ivory transition hover:bg-espresso"
              >
                Shop Now <ExternalLink size={12} />
              </a>
            ) : (
              <Link
                to={previewOnly ? '#' : `/product/${product.slug || product.id}`}
                onClick={previewOnly ? (e) => e.preventDefault() : undefined}
                className="inline-flex h-9 w-full items-center justify-center gap-1.5 border border-line bg-ivory text-[10px] font-medium uppercase tracking-[0.16em] text-ink transition hover:border-ink"
              >
                Shop Now
              </Link>
            )}
          </div>
        )}
      </div>
    </article>
  )
}
