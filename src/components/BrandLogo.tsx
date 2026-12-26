import { useId } from 'react'

interface BrandLogoMarkProps {
  className?: string
}

/**
 * Official StyleLoop lightning bolt mark (purple #8B35FF -> electric blue #315BFF).
 * Uses a per-instance SVG gradient ID so multiple instances render cleanly on the same page.
 */
export function BrandLogoMark({ className = 'h-7 w-7' }: BrandLogoMarkProps) {
  const uid = useId().replace(/:/g, '')
  const gradId = `sl-bolt-grad-${uid}`
  const sheenId = `sl-bolt-sheen-${uid}`

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient id={gradId} x1="8" y1="2" x2="40" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8B35FF" />
          <stop offset="52%" stopColor="#6048FF" />
          <stop offset="100%" stopColor="#315BFF" />
        </linearGradient>
        <linearGradient id={sheenId} x1="14" y1="1" x2="34" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g transform="translate(0 1)">
        <path
          d="M25.946 44.938c-.664.845-2.021.375-2.021-.698V33.937a2.26 2.26 0 0 0-2.262-2.262H10.287c-.92 0-1.456-1.04-.92-1.788l7.48-10.471c1.07-1.497 0-3.578-1.842-3.578H1.237c-.92 0-1.456-1.04-.92-1.788L10.013.474c.214-.297.556-.474.92-.474h28.894c.92 0 1.456 1.04.92 1.788l-7.48 10.471c-1.07 1.498 0 3.579 1.842 3.579h11.377c.943 0 1.473 1.088.89 1.83L25.947 44.94z"
          fill={`url(#${gradId})`}
        />
        <path
          d="M25.946 44.938c-.664.845-2.021.375-2.021-.698V33.937a2.26 2.26 0 0 0-2.262-2.262H10.287c-.92 0-1.456-1.04-.92-1.788l7.48-10.471c1.07-1.497 0-3.578-1.842-3.578H1.237c-.92 0-1.456-1.04-.92-1.788L10.013.474c.214-.297.556-.474.92-.474h28.894c.92 0 1.456 1.04.92 1.788l-7.48 10.471c-1.07 1.498 0 3.579 1.842 3.579h11.377c.943 0 1.473 1.088.89 1.83L25.947 44.94z"
          fill={`url(#${sheenId})`}
        />
      </g>
    </svg>
  )
}
