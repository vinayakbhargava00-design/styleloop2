import { useEffect, useMemo, useRef, useState } from 'react'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import {
  applyFiltersAndSort,
  countActiveFilters,
  extractFilterOptions,
} from '../lib/filterSort'
import { getSuggestedKeywords } from '../lib/search'
import {
  DEFAULT_FILTERS,
  SORT_OPTIONS,
  type Audience,
  type FilterState,
  type Product,
  type SortOption,
} from '../types'
import { ActiveFilterChips, FilterControls, MobileFilterDrawer } from './FilterBar'
import { ProductCard } from './ProductCard'

interface CatalogListingProps {
  title: string
  kicker: string
  description?: string
  bannerImage?: string
  products: Product[]
  initialAudience?: Audience | 'All'
  initialCategory?: string
  initialQuery?: string
  initialSort?: SortOption
  hideAudienceFilter?: boolean
  hideCategoryFilter?: boolean
  showInlineSearch?: boolean
  headerSlot?: React.ReactNode
  onQueryChange?: (q: string) => void
  onResetAll?: () => void
  emptyNote?: string
}

export function CatalogListing({
  title,
  kicker,
  description,
  bannerImage,
  products,
  initialAudience = 'All',
  initialCategory = 'All',
  initialQuery = '',
  initialSort = 'recommended',
  hideAudienceFilter = false,
  hideCategoryFilter = false,
  showInlineSearch = true,
  headerSlot,
  onQueryChange,
  onResetAll,
  emptyNote,
}: CatalogListingProps) {
  const drawerRef = useRef<HTMLDialogElement>(null)
  const [statusMessage, setStatusMessage] = useState('')

  const [filters, setFilters] = useState<FilterState>({
    ...DEFAULT_FILTERS,
    audience: initialAudience,
    category: initialCategory,
    query: initialQuery,
    sort: initialSort,
  })

  useEffect(() => {
    setFilters((prev) => ({ ...prev, audience: initialAudience }))
  }, [initialAudience])

  useEffect(() => {
    setFilters((prev) => ({ ...prev, category: initialCategory }))
  }, [initialCategory])

  useEffect(() => {
    setFilters((prev) => ({ ...prev, query: initialQuery }))
  }, [initialQuery])

  const filterOptions = useMemo(() => extractFilterOptions(products), [products])

  const effectiveFilters = useMemo<FilterState>(
    () =>
      filters.category !== 'All' && !filterOptions.categories.includes(filters.category)
        ? { ...filters, category: 'All', subcategory: 'All' }
        : filters,
    [filters, filterOptions.categories],
  )

  const results = useMemo(() => applyFiltersAndSort(products, effectiveFilters), [products, effectiveFilters])
  const activeCount = useMemo(() => countActiveFilters(effectiveFilters), [effectiveFilters])
  const suggestedKeywords = useMemo(() => getSuggestedKeywords(products), [products])

  const handleSortChange = (nextSort: SortOption) => {
    setFilters((prev) => {
      const updated = { ...prev, sort: nextSort }
      const label = SORT_OPTIONS.find((s) => s.value === nextSort)?.label || nextSort
      const count = applyFiltersAndSort(products, updated).length
      setStatusMessage(`Sorted by ${label}, ${count} item${count === 1 ? '' : 's'}`)
      return updated
    })
  }

  const clearAll = () => {
    setFilters({
      ...DEFAULT_FILTERS,
      audience: hideAudienceFilter ? initialAudience : 'All',
      category: hideCategoryFilter ? initialCategory : 'All',
      query: '',
      sort: filters.sort,
    })
    onQueryChange?.('')
    onResetAll?.()
  }

  return (
    <main className="min-h-[60vh]">
      {/* Section Banner */}
      {bannerImage ? (
        <section className="relative overflow-hidden bg-[#0B0B0D]">
          <img
            src={bannerImage}
            alt={title}
            className="absolute inset-0 h-full w-full object-cover object-center opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D]/90 via-[#0B0B0D]/45 to-[#0B0B0D]/25" />
          <div className="relative mx-auto flex min-h-[260px] max-w-[1360px] flex-col justify-end px-5 py-12 text-white sm:min-h-[300px] sm:px-8 lg:px-10">
            <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#CCFF00]">
              {kicker}
            </p>
            <h1 className="mt-2 font-display text-5xl uppercase tracking-wide text-white sm:text-6xl lg:text-7xl">
              {title}
            </h1>
            {description && (
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-zinc-200 sm:text-base">
                {description}
              </p>
            )}
          </div>
        </section>
      ) : (
        <section className="border-b border-line bg-ivory px-5 py-12 text-center sm:py-16">
          <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#CCFF00]">
            {kicker}
          </p>
          <h1 className="mt-2 font-display text-5xl uppercase tracking-wide text-ink sm:text-6xl lg:text-7xl">
            {title}
          </h1>
          {description && (
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-taupe">
              {description}
            </p>
          )}
        </section>
      )}

      <div className="mx-auto max-w-[1360px] px-4 py-10 sm:px-6 lg:px-10">
        {headerSlot && <div className="mb-10">{headerSlot}</div>}

        {/* Toolbar */}
        <div className="mb-6 flex flex-col gap-3 border-b border-line pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            {showInlineSearch && (
              <label className="relative flex h-10 w-full items-center border border-line bg-ivory px-3 focus-within:border-ink sm:w-72">
                <span className="visually-hidden">Filter within {title}</span>
                <Search size={15} className="shrink-0 text-taupe" aria-hidden="true" />
                <input
                  type="search"
                  value={filters.query}
                  onChange={(e) => {
                    const val = e.target.value
                    setFilters((prev) => ({ ...prev, query: val }))
                    onQueryChange?.(val)
                  }}
                  placeholder="Search name, brand, colour…"
                  className="w-full bg-transparent px-2.5 text-xs text-ink placeholder:text-taupe/70 focus:outline-none"
                />
                {filters.query && (
                  <button
                    type="button"
                    onClick={() => {
                      setFilters((prev) => ({ ...prev, query: '' }))
                      onQueryChange?.('')
                    }}
                    aria-label="Clear search query"
                    className="p-0.5 text-taupe hover:text-ink cursor-pointer"
                  >
                    <X size={14} />
                  </button>
                )}
              </label>
            )}

            <button
              type="button"
              onClick={() => drawerRef.current?.showModal()}
              className="inline-flex h-10 items-center gap-2 border border-ink bg-ivory px-4 text-[11px] uppercase tracking-[0.14em] text-ink lg:hidden cursor-pointer"
            >
              <SlidersHorizontal size={14} />
              Filters{activeCount > 0 ? ` (${activeCount})` : ''}
            </button>

            <p className="text-xs text-taupe">
              <strong className="font-medium text-ink">{results.length}</strong>{' '}
              {results.length === 1 ? 'item' : 'items'}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <label htmlFor={`sort-${title.replace(/\W+/g, '')}`} className="text-[10px] uppercase tracking-[0.16em] text-taupe whitespace-nowrap">
              Sort by
            </label>
            <select
              id={`sort-${title.replace(/\W+/g, '')}`}
              value={filters.sort}
              onChange={(e) => handleSortChange(e.target.value as SortOption)}
              className="h-10 min-w-[210px] border border-line bg-ivory px-3 text-xs text-ink focus:border-ink focus:outline-none cursor-pointer"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Screen reader live announcement for sorting */}
        <p role="status" className="visually-hidden">
          {statusMessage}
        </p>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[240px_1fr]">
          {/* Desktop Filter Sidebar */}
          <aside aria-label="Product filters" className="hidden lg:block lg:border-r lg:border-line lg:pr-7">
            <div className="sticky top-[96px]">
              <FilterControls
                filters={effectiveFilters}
                onChange={setFilters}
                options={filterOptions}
                hideAudience={hideAudienceFilter}
                hideCategory={hideCategoryFilter}
              />
            </div>
          </aside>

          {/* Results Column */}
          <div>
            <ActiveFilterChips
              filters={effectiveFilters}
              onChange={setFilters}
              onClearAll={clearAll}
              hideAudience={hideAudienceFilter}
              hideCategory={hideCategoryFilter}
            />

            {results.length > 0 ? (
              <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-6 sm:gap-y-10">
                {results.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <div className="border border-line bg-ivory px-6 py-16 text-center">
                <p className="text-[10px] uppercase tracking-[0.22em] text-taupe">No Matches</p>
                <h2 className="mt-2 font-display text-3xl text-ink">
                  No products match your selection
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-taupe">
                  {emptyNote ||
                    'We never show unrelated items just to fill results. Try clearing a filter or exploring one of these popular categories.'}
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-2">
                  {suggestedKeywords.slice(0, 6).map((kw) => (
                    <button
                      key={kw}
                      type="button"
                      onClick={() => {
                        setFilters((prev) => ({
                          ...DEFAULT_FILTERS,
                          audience: hideAudienceFilter ? initialAudience : 'All',
                          query: kw,
                          sort: prev.sort,
                        }))
                        onQueryChange?.(kw)
                      }}
                      className="border border-line bg-cream px-3.5 py-2 text-xs text-ink hover:border-ink cursor-pointer"
                    >
                      {kw}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={clearAll}
                  className="mt-7 inline-flex h-11 items-center bg-ink px-6 text-[11px] uppercase tracking-[0.16em] text-ivory hover:bg-espresso cursor-pointer"
                >
                  Clear All Filters
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      <MobileFilterDrawer
        dialogRef={drawerRef}
        filters={effectiveFilters}
        onApply={setFilters}
        options={filterOptions}
        hideAudience={hideAudienceFilter}
        hideCategory={hideCategoryFilter}
      />
    </main>
  )
}
