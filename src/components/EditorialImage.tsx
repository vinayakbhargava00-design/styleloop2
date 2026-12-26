import { useState } from 'react'

interface EditorialImageProps {
  src?: string | null
  alt: string
  className?: string
  loading?: 'lazy' | 'eager'
}

const FALLBACK_SVG =
  'data:image/svg+xml;charset=UTF-8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000" viewBox="0 0 800 1000"><rect fill="#18181C" width="800" height="1000"/><text x="400" y="490" text-anchor="middle" fill="#FFFFFF" font-family="sans-serif" font-weight="700" font-size="38" letter-spacing="10">STYLELOOP</text><text x="400" y="535" text-anchor="middle" fill="#CCFF00" font-family="sans-serif" font-size="13" letter-spacing="4">CURATED EDIT</text></svg>',
  )

export function EditorialImage({ src, alt, className = '', loading = 'lazy' }: EditorialImageProps) {
  const [loaded, setLoaded] = useState(false)
  const [errored, setErrored] = useState(false)

  return (
    <div className={`relative overflow-hidden bg-sand ${className}`}>
      {!loaded && !errored && <div className="skeleton-shimmer absolute inset-0" aria-hidden="true" />}
      <img
        src={errored || !src ? FALLBACK_SVG : src}
        alt={alt}
        width={600}
        height={800}
        loading={loading}
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => {
          setErrored(true)
          setLoaded(true)
        }}
        className={`h-full w-full object-cover transition-opacity duration-500 ${loaded ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  )
}
