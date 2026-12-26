import { useId } from 'react'

interface BrandLogoMarkProps {
  className?: string
}

/**
 * Official StyleLoop intertwined "SL" monogram.
 * Uses currentColor so it renders obsidian ink on light headers and warm ivory on dark footers/sidebars.
 * Per-instance SVG mask ID prevents collisions when multiple logos render on the same page.
 */
export function BrandLogoMark({ className = 'h-7 w-7' }: BrandLogoMarkProps) {
  const uid = useId().replace(/:/g, '')
  const maskId = `sl-weave-${uid}`

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <mask id={maskId}>
          <rect width="64" height="64" fill="#FFFFFF" />
          <path
            d="M25.8 32C33 34.2 38.8 37.8 38 43.2"
            stroke="#000000"
            strokeWidth="9"
            strokeLinecap="butt"
          />
        </mask>
      </defs>
      <g mask={`url(#${maskId})`} stroke="currentColor" strokeLinecap="butt">
        <path d="M37 12.6V51.5" strokeWidth="4.6" />
        <path d="M34.7 49.4H53.5" strokeWidth="4.2" />
        <path d="M32.2 12.6H41.8" strokeWidth="2.1" />
      </g>
      <path
        d="M30.4 17.8C28 11.2 18.4 10.6 13.8 16.4C9.6 21.7 12.6 28.2 22.2 31C32.8 34 39.6 38.2 37.4 44.8C35 51.2 20.6 52.2 11.6 46.2"
        stroke="currentColor"
        strokeWidth="4.6"
        strokeLinecap="butt"
        strokeLinejoin="round"
      />
    </svg>
  )
}
