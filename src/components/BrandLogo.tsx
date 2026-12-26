import { useId } from 'react'

interface BrandLogoMarkProps {
  className?: string
}

/**
 * Official Fytlist intertwined "FL" fashion monogram.
 * Renders via currentColor (obsidian on ivory headers, warm ivory on ink footers/sidebars).
 * Per-instance SVG mask ID prevents collisions when multiple instances render together.
 */
export function BrandLogoMark({ className = 'h-7 w-7' }: BrandLogoMarkProps) {
  const uid = useId().replace(/:/g, '')
  const cutMidId = `fl-cut-mid-${uid}`

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <mask id={cutMidId}>
          <rect width="64" height="64" fill="#FFFFFF" />
          <rect x="30.2" y="26.8" width="12" height="9.6" fill="#000000" />
        </mask>
      </defs>
      <g fill="currentColor">
        <rect x="14" y="12.6" width="4.8" height="38.8" />
        <rect x="11.2" y="49.4" width="10.4" height="2" />
        <rect x="14" y="12.6" width="16.8" height="4.4" />
        <g mask={`url(#${cutMidId})`}>
          <rect x="33.8" y="12.6" width="4.8" height="38.8" />
          <rect x="33.8" y="47" width="19" height="4.4" />
          <rect x="31.2" y="12.6" width="10" height="2" />
        </g>
        <rect x="14" y="29.5" width="28.6" height="4.2" />
      </g>
    </svg>
  )
}
