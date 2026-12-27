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
  placeholder = "Try 'oversized tee', 'saree', 'sneakers', 'kurta'...",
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
    () => Array.from(new Set(categories.filter((c) => c.isActive).map((c) => c.name))),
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
            ? 'h-12 rounded-full border-white/15 bg-[#18181B]/95 pl-4 pr-1.5 shadow-xl backdrop-blur-md focus-within:border-[#CCFF00]'
            : compact
              ? 'h-10 rounded-lg border-white/15 bg-[#161619] px-3 focus-within:border-[#CCFF00]'
              : 'h-12 rounded-lg border-white/20 bg-[#161619] px-4 focus-within:border-[#CCFF00]'
        }`}
      >
        <label htmlFor={inputId} className="visually-hidden">
          Search products, brands, categories, and styles
        </label>
        <Search size={compact ? 16 : 18} className="shrink-0 text-zinc-400" aria-hidden="true" />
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
          className={`w-full min-w-0 bg-transparent px-3 text-white placeholder:text-zinc-400 focus:outline-none ${
            compact ? 'text-[13px]' : 'text-sm'
          }`}
        />
        {hasQuery && (
          <button
            type="button"
            onClick={handleClear}
            className="mr-1 grid h-7 w-7 shrink-0 place-items-center text-zinc-400 hover:text-white cursor-pointer"
            aria-label="Clear search"
          >
            <X size={15} />
          </button>
        )}
        <button
          type="submit"
          className={
            variant === 'pill'
              ? 'h-9 shrink-0 rounded-full bg-[#CCFF00] px-4 text-[10px] font-bold uppercase tracking-[0.14em] text-[#0B0B0D] transition hover:bg-[#d8ff3b] cursor-pointer sm:px-5'
              : `shrink-0 uppercase tracking-[0.14em] text-[#CCFF00] hover:text-white cursor-pointer ${
                  compact ? 'border-l border-white/15 pl-2 text-[10px] font-semibold' : 'border-l border-white/15 pl-3 text-[11px] font-semibold'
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
          className={`absolute left-0 right-0 top-[calc(100%+6px)] z-50 max-h-[60dvh] overflow-y-auto border border-white/15 bg-[#161619] text-white shadow-[0_24px_60px_rgba(0,0,0,0.65)] ${
            variant === 'pill' ? 'rounded-2xl' : 'rounded-xl'
          }`}
        >
          {!hasQuery ? (
            <div className="p-4">
              <p className="mb-2.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#CCFF00]">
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
                    className="rounded-full border border-white/15 bg-[#1F1F24] px-3 py-1.5 text-xs text-zinc-200 transition hover:border-[#CCFF00] hover:text-[#CCFF00] cursor-pointer"
                  >
                    {kw}
                  </button>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-white/10 pt-3 text-[11px] text-zinc-400">
                <span className="inline-flex items-center gap-1">
                  <Sparkles size={12} className="text-[#CCFF00]" /> Smart typo-tolerant search:
                </span>
                {['t shrt', 'oversizd', 'kurt', 'sare', 'snekers', 'hoodi'].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => {
                      setQuery(sample)
                      submitSearch(sample)
                    }}
                    className="underline decoration-white/25 underline-offset-4 hover:text-[#CCFF00] cursor-pointer"
                  >
                    “{sample}”
                  </button>
                ))}
              </div>
            </div>
          ) : suggestions.totalMatches === 0 ? (
            <div className="p-5 text-center">
              <p className="text-sm font-medium text-white">No matching items for “{query}”</p>
              <p className="mt-1 text-xs text-zinc-400">
                Try broader fashion terms or tap a category below.
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {['T-Shirts', 'Kurtis', 'Sarees', 'Sneakers', 'Accessories'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setQuery(cat)
                      submitSearch(cat)
                    }}
                    className="rounded-full border border-white/15 bg-[#1F1F24] px-3 py-1 text-xs text-white hover:border-[#CCFF00] hover:text-[#CCFF00] cursor-pointer"
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="divide-y divide-white/10">
              {suggestions.didYouMean && (
                <div className="flex items-center gap-2 bg-[#1F1F24] px-4 py-2 text-xs text-zinc-300">
                  <Sparkles size={13} className="text-[#CCFF00]" />
                  <span>
                    Showing matches related to <strong className="font-medium text-white">{suggestions.didYouMean}</strong>
                  </span>
                </div>
              )}

              {suggestions.categories.length > 0 && (
                <div className="px-4 py-3">
                  <p className="mb-2 text-[10px] uppercase tracking-[0.2em] text-zinc-400">
                    Matching Categories
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {suggestions.categories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => submitSearch(cat)}
                        className="inline-flex items-center gap-1 rounded-full bg-[#CCFF00] px-3 py-1 text-xs font-semibold text-[#0B0B0D] transition hover:bg-[#d8ff3b] cursor-pointer"
                      >
                        {cat}
                        <ArrowRight size={12} />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="py-1">
                {suggestions.products.map((product, idx) => (
                  <Link
                    key={product.id}
                    role="option"
                    aria-selected={idx === activeIndex}
                    to={`/product/${product.slug || product.id}`}
                    onClick={() => {
                      setOpen(false)
                      onNavigate?.()
                    }}
                    className={`flex items-center gap-3 px-4 py-2.5 transition ${
                      idx === activeIndex ? 'bg-white/10' : 'hover:bg-white/5'
                    }`}
                  >
                    <img
                      src={product.images[0]}
                      alt=""
                      className="h-12 w-10 shrink-0 rounded bg-[#1F1F24] object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-white">{product.name}</p>
                      <p className="truncate text-[11px] uppercase tracking-[0.12em] text-zinc-400">
                        {product.brand} · {product.category}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-semibold text-[#CCFF00]">
                      {formatRupee(product.price)}
                    </span>
                  </Link>
                ))}
              </div>

              <button
                type="button"
                onClick={() => submitSearch()}
                className="flex w-full items-center justify-center gap-2 bg-[#1F1F24] py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#CCFF00] transition hover:bg-white/10 cursor-pointer"
              >
                View all {suggestions.totalMatches} results <ArrowRight size={14} />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
