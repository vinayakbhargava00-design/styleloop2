import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Search, Sparkles, X } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { formatRupee } from '../lib/format'
import { getSearchSuggestions, getSuggestedKeywords } from '../lib/search'

interface SearchAutocompleteProps {
  initialValue?: string
  placeholder?: string
  autoFocus?: boolean
  compact?: boolean
  variant?: 'default' | 'pill'
  onNavigate?: () => void
  onQueryChange?: (q: string) => void
}

export function SearchAutocomplete({
  initialValue = '',
  placeholder = 'Search kurtas, sarees, oversized tees, sneakers…',
  autoFocus = false,
  compact = false,
  variant = 'default',
  onNavigate,
  onQueryChange,
}: SearchAutocompleteProps) {
  const { products, categories } = useStore()
  const navigate = useNavigate()
  const inputId = useId()
  const listboxId = useId()
  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const [query, setQuery] = useState(initialValue)
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)

  useEffect(() => {
    setQuery(initialValue)
  }, [initialValue])

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus()
  }, [autoFocus])

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [])

  const categoryNames = useMemo(
    () => Array.from(new Set(categories.map((c) => c.name))),
    [categories],
  )

  const suggestions = useMemo(
    () => getSearchSuggestions(products, query, categoryNames, 6),
    [products, query, categoryNames],
  )

  const popularKeywords = useMemo(() => getSuggestedKeywords(products), [products])

  const submitSearch = (targetQuery?: string) => {
    const finalQ = (targetQuery ?? query).trim()
    setOpen(false)
    onNavigate?.()
    if (finalQ) {
      navigate(`/search?q=${encodeURIComponent(finalQ)}`)
    } else {
      navigate('/search')
    }
  }

  const handleClear = () => {
    setQuery('')
    setActiveIndex(-1)
    onQueryChange?.('')
    inputRef.current?.focus()
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setOpen(false)
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      setActiveIndex((prev) => Math.min(prev + 1, suggestions.products.length - 1))
      return
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((prev) => Math.max(prev - 1, -1))
      return
    }
    if (e.key === 'Enter') {
      // IME-safe Enter check (also catches Safari's keyCode 229)
      if (e.nativeEvent.isComposing || e.keyCode === 229) {
        return
      }
      e.preventDefault()
      if (open && activeIndex >= 0 && suggestions.products[activeIndex]) {
        const chosen = suggestions.products[activeIndex]
        setOpen(false)
        onNavigate?.()
        navigate(`/product/${chosen.slug || chosen.id}`)
      } else {
        submitSearch()
      }
    }
  }

  const hasQuery = query.trim().length > 0

  return (
    <div ref={containerRef} className="relative w-full">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault()
          submitSearch()
        }}
        className={`flex items-center border transition-colors ${
          variant === 'pill'
            ? 'h-12 rounded-full border-ivory/40 bg-ivory/95 pl-4 pr-1.5 shadow-lg backdrop-blur-md focus-within:border-ink'
            : compact
              ? 'border-line bg-ivory focus-within:border-ink px-3 h-10'
              : 'border-ink/25 bg-ivory focus-within:border-ink px-4 h-12'
        }`}
      >
        <label htmlFor={inputId} className="visually-hidden">
          Search products, brands, categories, and styles
        </label>
        <Search size={compact ? 16 : 18} className="shrink-0 text-taupe" aria-hidden="true" />
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          inputMode="search"
          enterKeyHint="search"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            const val = e.target.value
            setQuery(val)
            setActiveIndex(-1)
            setOpen(true)
            onQueryChange?.(val)
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          role="combobox"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-autocomplete="list"
          className={`w-full min-w-0 bg-transparent px-3 text-ink placeholder:text-taupe/75 focus:outline-none ${
            compact ? 'text-[13px]' : 'text-sm'
          }`}
        />
        {hasQuery && (
          <button
            type="button"
            onClick={handleClear}
            className="mr-1 grid h-7 w-7 shrink-0 place-items-center text-taupe hover:text-ink cursor-pointer"
            aria-label="Clear search"
          >
            <X size={15} />
          </button>
        )}
        <button
          type="submit"
          className={
            variant === 'pill'
              ? 'h-9 shrink-0 rounded-full bg-ink px-4 sm:px-5 text-[10px] font-medium uppercase tracking-[0.16em] text-ivory transition hover:bg-burgundy cursor-pointer'
              : `shrink-0 uppercase tracking-[0.14em] text-ink hover:text-champagne-deep cursor-pointer ${
                  compact ? 'text-[10px] font-medium pl-2 border-l border-line' : 'text-[11px] font-medium pl-3 border-l border-line'
                }`
          }
        >
          Search
        </button>
      </form>

      {open && (
        <div
          id={listboxId}
          role="listbox"
          aria-label="Search suggestions"
          className={`absolute left-0 right-0 top-[calc(100%+6px)] z-50 max-h-[60dvh] overflow-y-auto border border-line bg-ivory shadow-[0_18px_45px_rgba(23,23,21,0.12)] ${
            variant === 'pill' ? 'rounded-2xl' : ''
          }`}
        >
          {!hasQuery ? (
            <div className="p-4">
              <p className="mb-2.5 text-[10px] uppercase tracking-[0.2em] text-taupe">
                Popular Categories
              </p>
              <div className="flex flex-wrap gap-2">
                {popularKeywords.map((kw) => (
                  <button
                    key={kw}
                    type="button"
                    onClick={() => {
                      setQuery(kw)
                      submitSearch(kw)
                    }}
                    className="border border-line bg-cream px-3 py-1.5 text-xs text-ink transition hover:border-ink cursor-pointer"
                  >
                    {kw}
                  </button>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-3 text-[11px] text-taupe">
                <span className="inline-flex items-center gap-1">
                  <Sparkles size={12} className="text-champagne-deep" /> Typo-tolerant:
                </span>
                {['tshirt', 'oversizd', 'snekers', 'sare', 'kurt', 'hoodi'].map((ex) => (
                  <button
                    key={ex}
                    type="button"
                    onClick={() => {
                      setQuery(ex)
                      onQueryChange?.(ex)
                      inputRef.current?.focus()
                    }}
                    className="underline decoration-line underline-offset-4 hover:text-ink cursor-pointer"
                  >
                    {ex}
                  </button>
                ))}
              </div>
            </div>
          ) : suggestions.products.length === 0 && suggestions.categories.length === 0 ? (
            <div className="p-5 text-center">
              <p className="font-display text-xl text-ink">No matching styles found</p>
              <p className="mt-1 text-xs text-taupe">
                We don&apos;t show unrelated items. Try a broader term or explore popular categories:
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {popularKeywords.slice(0, 5).map((kw) => (
                  <button
                    key={kw}
                    type="button"
                    onClick={() => submitSearch(kw)}
                    className="border border-line bg-cream px-3 py-1.5 text-xs hover:border-ink cursor-pointer"
                  >
                    {kw}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="max-h-[70dvh] overflow-y-auto">
              {suggestions.didYouMean && (
                <div className="border-b border-line bg-sand/50 px-4 py-2 text-xs text-taupe">
                  Showing matches related to{' '}
                  <button
                    type="button"
                    onClick={() => submitSearch(suggestions.didYouMean!)}
                    className="font-medium text-ink underline underline-offset-2 cursor-pointer"
                  >
                    {suggestions.didYouMean}
                  </button>
                </div>
              )}

              {suggestions.categories.length > 0 && (
                <div className="border-b border-line px-4 py-3">
                  <p className="mb-2 text-[10px] uppercase tracking-[0.2em] text-taupe">
                    Categories
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {suggestions.categories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => submitSearch(cat)}
                        className="border border-line bg-cream px-2.5 py-1 text-xs text-ink hover:border-ink cursor-pointer"
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="divide-y divide-line/70">
                {suggestions.products.map((p, idx) => (
                  <Link
                    key={p.id}
                    to={`/product/${p.slug || p.id}`}
                    role="option"
                    aria-selected={idx === activeIndex}
                    onClick={() => {
                      setOpen(false)
                      onNavigate?.()
                    }}
                    className={`flex items-center gap-3 px-4 py-2.5 transition-colors ${
                      idx === activeIndex ? 'bg-sand' : 'hover:bg-cream'
                    }`}
                  >
                    <img
                      src={p.images[0]}
                      alt={p.name}
                      className="h-14 w-11 shrink-0 object-cover bg-sand"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] uppercase tracking-[0.16em] text-taupe truncate">
                        {p.brand} · {p.category}
                      </p>
                      <p className="font-display text-lg leading-tight text-ink truncate">
                        {p.name}
                      </p>
                      <p className="mt-0.5 text-xs font-medium text-ink">
                        {formatRupee(p.price)}
                      </p>
                    </div>
                    <ArrowRight size={15} className="shrink-0 text-taupe" />
                  </Link>
                ))}
              </div>

              <button
                type="button"
                onClick={() => submitSearch()}
                className="flex w-full items-center justify-center gap-2 border-t border-line bg-cream px-4 py-3 text-[11px] font-medium uppercase tracking-[0.16em] text-ink hover:bg-sand cursor-pointer"
              >
                View all {suggestions.totalMatches} result{suggestions.totalMatches === 1 ? '' : 's'}
                <ArrowRight size={14} />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
