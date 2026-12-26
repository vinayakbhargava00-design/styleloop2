import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ExternalLink, Eye, Heart, Star } from 'lucide-react'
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
      className="group relative flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#161619] shadow-[0_6px_22px_rgba(0,0,0,0.45)] transition duration-300 hover:border-[#CCFF00]/45"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="p-2 pb-0 sm:p-2.5 sm:pb-0">
        <div className="relative overflow-hidden rounded-lg bg-[#F4F4F6]">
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

          {/* Left Verified / Status Pill */}
          <div className="pointer-events-none absolute left-2 top-2 flex flex-col items-start gap-1">
            {verifiedPct !== null && (
              <span className="rounded bg-[#111114]/92 border border-[#CCFF00]/60 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-[#CCFF00]">
                -{verifiedPct}% Verified
              </span>
            )}
            {!product.inStock && (
              <span className="rounded bg-[#111114]/92 border border-red-400/40 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-red-300">
                Out of Stock
              </span>
            )}
            {product.demoOnly && (
              <span className="rounded bg-[#111114]/90 px-2 py-0.5 text-[8px] font-medium uppercase tracking-[0.12em] text-zinc-300">
                Demo
              </span>
            )}
          </div>

          {/* Right Status Tag */}
          {product.inStock && (product.isNewArrival || product.isTrending) && (
            <span className="pointer-events-none absolute right-2 top-2 rounded border border-white/15 bg-[#111114]/88 px-2 py-0.5 text-[9px] font-medium uppercase tracking-[0.1em] text-white backdrop-blur-sm">
              {product.isNewArrival ? 'New' : 'Trending'}
            </span>
          )}

          {/* Wishlist Toggle */}
          {!previewOnly && (
            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              aria-pressed={wished}
              aria-label={wished ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
              className={`absolute bottom-2 right-2 grid h-8 w-8 place-items-center rounded-full border backdrop-blur-md transition hover:scale-105 cursor-pointer ${
                wished
                  ? 'border-[#CCFF00] bg-[#111114]/95 text-[#CCFF00]'
                  : 'border-white/20 bg-[#111114]/80 text-white hover:border-[#CCFF00]'
              }`}
            >
              <Heart size={14} fill={wished ? 'currentColor' : 'none'} />
            </button>
          )}
        </div>
      </div>

      {/* Product Meta */}
      <div className={`flex flex-1 flex-col ${compact ? 'p-3' : 'p-3.5 sm:p-4'}`}>
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-[10px] font-medium uppercase tracking-[0.14em] text-zinc-400">
            {product.brand || 'StyleLoop'}
            {storeLabel ? ` · ${storeLabel}` : ''}
          </p>
          {product.rating > 0 && (
            <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-white">
              <Star size={11} className="fill-amber-400 text-amber-400" />
              {product.rating.toFixed(1)}
            </span>
          )}
        </div>

        <Link
          to={previewOnly ? '#' : `/product/${product.slug || product.id}`}
          onClick={previewOnly ? (e) => e.preventDefault() : undefined}
        >
          <h3
            className={`mt-1.5 line-clamp-2 font-editorial font-semibold leading-snug text-white transition-colors group-hover:text-[#CCFF00] ${
              compact ? 'text-[14px]' : 'text-[15px]'
            }`}
          >
            {product.name}
          </h3>
        </Link>

        <div className="mt-2 flex flex-wrap items-baseline gap-1.5">
          <strong className="text-sm font-bold text-white">
            {product.price > 0 ? formatRupee(product.price) : 'Price TBC'}
          </strong>
          {product.originalPrice && product.originalPrice > product.price && verifiedPct !== null && (
            <s className="text-xs text-zinc-500">{formatRupee(product.originalPrice)}</s>
          )}
          {verifiedPct !== null && (
            <span className="text-[11px] font-semibold text-[#CCFF00]">({verifiedPct}% OFF)</span>
          )}
        </div>

        {product.colours.length > 0 && !compact && (
          <div className="mt-2 flex items-center gap-1.5" aria-label={`Available colours: ${product.colours.join(', ')}`}>
            {product.colours.slice(0, 4).map((colour) => (
              <span
                key={colour}
                title={colour}
                className="h-3 w-3 rounded-full border border-white/25"
                style={{ backgroundColor: getSwatchColor(colour) }}
              />
            ))}
            {product.colours.length > 4 && (
              <span className="text-[10px] text-zinc-400">+{product.colours.length - 4}</span>
            )}
          </div>
        )}

        {/* CTAs — Crisp White SHOP NOW matching reference + quick View Product button */}
        {!compact && (
          <div className={`mt-auto pt-3 ${primaryAffiliateUrl ? 'flex items-center gap-1.5' : ''}`}>
            {primaryAffiliateUrl ? (
              <>
                <Link
                  to={previewOnly ? '#' : `/product/${product.slug || product.id}`}
                  onClick={previewOnly ? (e) => e.preventDefault() : undefined}
                  aria-label={`View details for ${product.name}`}
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/15 bg-[#1F1F24] text-zinc-300 transition hover:border-[#CCFF00] hover:text-[#CCFF00]"
                >
                  <Eye size={14} />
                </Link>
                <a
                  href={primaryAffiliateUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleShopNow}
                  className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-white px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-[#0B0B0D] transition hover:bg-[#CCFF00]"
                >
                  Shop Now <ExternalLink size={11} />
                </a>
              </>
            ) : (
              <Link
                to={previewOnly ? '#' : `/product/${product.slug || product.id}`}
                onClick={previewOnly ? (e) => e.preventDefault() : undefined}
                className="inline-flex h-9 w-full items-center justify-center rounded-lg border border-white/15 bg-[#1F1F24] text-[10px] font-semibold uppercase tracking-[0.14em] text-white transition hover:border-[#CCFF00] hover:text-[#CCFF00]"
              >
                View Product
              </Link>
            )}
          </div>
        )}
      </div>
    </article>
  )
}
