import { useId } from 'react'

interface BrandLogoMarkProps {
  className?: string
}

/**
 * Official STYLELOOP intertwined "SL" fashion monogram.
 * Renders via currentColor (obsidian #171717 on ivory headers, crisp white/ivory on ink footers/sidebars).
 * Per-instance SVG mask ID prevents collisions when multiple instances render together.
 */
export function BrandLogoMark({ className = 'h-7 w-7' }: BrandLogoMarkProps) {
  const uid = useId().replace(/:/g, '')
  const weaveMaskId = `sl-weave-${uid}`

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <mask id={weaveMaskId}>
          <rect width="64" height="64" fill="#FFFFFF" />
          <path
            d="M 25.8 32 C 33 34.2 38.8 37.8 38 43.2"
            stroke="#000000"
            strokeWidth="9"
            strokeLinecap="butt"
          />
        </mask>
      </defs>
      <g stroke="currentColor" strokeLinecap="butt" fill="none">
        <g mask={`url(#${weaveMaskId})`}>
          <path d="M 37 12.6 V 51.5" strokeWidth="4.6" />
          <path d="M 34.7 49.4 H 53.5" strokeWidth="4.2" />
          <path d="M 32.2 12.6 H 41.8" strokeWidth="2.1" />
        </g>
        <path
          d="M 30.4 17.8 C 28 11.2 18.4 10.6 13.8 16.4 C 9.6 21.7 12.6 28.2 22.2 31 C 32.8 34 39.6 38.2 37.4 44.8 C 35 51.2 20.6 52.2 11.6 46.2"
          strokeWidth="4.6"
        />
      </g>
    </svg>
  )
}
