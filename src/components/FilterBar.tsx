import { useState } from 'react'
import { Star, X } from 'lucide-react'
import { formatRupee, getSwatchColor } from '../lib/format'
import { DEFAULT_FILTERS, PRICE_PRESETS, type FilterState } from '../types'

interface FilterControlsProps {
  filters: FilterState
  onChange: (next: FilterState) => void
  options: {
    categories: string[]
    brands: string[]
    colours: string[]
    sizes: string[]
  }
  hideAudience?: boolean
  hideCategory?: boolean
  compactHeading?: boolean
}

export function FilterControls({
  filters,
  onChange,
  options,
  hideAudience = false,
  hideCategory = false,
  compactHeading = false,
}: FilterControlsProps) {
  const update = (patch: Partial<FilterState>) => onChange({ ...filters, ...patch })

  return (
    <div className="space-y-6">
      {!compactHeading && (
        <div className="flex items-center justify-between border-b border-line pb-3">
          <h2 className="font-display text-2xl text-ink">Filters</h2>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...DEFAULT_FILTERS,
                query: filters.query,
                audience: hideAudience ? filters.audience : 'All',
                category: hideCategory ? filters.category : 'All',
                sort: filters.sort,
              })
            }
            className="text-[10px] uppercase tracking-[0.16em] text-taupe underline underline-offset-4 hover:text-ink cursor-pointer"
          >
            Reset
          </button>
        </div>
      )}

      {/* Audience */}
      {!hideAudience && (
        <fieldset>
          <legend className="mb-2.5 text-[10px] font-medium uppercase tracking-[0.18em] text-ink">
            Collection
          </legend>
          <div className="flex flex-wrap gap-1.5">
            {(['All', 'Men', 'Women', 'Unisex'] as const).map((aud) => (
              <button
                key={aud}
                type="button"
                onClick={() => update({ audience: aud })}
                aria-pressed={filters.audience === aud}
                className={`border px-3 py-1.5 text-xs transition cursor-pointer ${
                  filters.audience === aud
                    ? 'border-ink bg-ink text-ivory'
                    : 'border-line bg-ivory text-ink hover:border-ink'
                }`}
              >
                {aud}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      {/* Price Presets + Min/Max */}
      <fieldset>
        <legend className="mb-2.5 text-[10px] font-medium uppercase tracking-[0.18em] text-ink">
          Price Range
        </legend>
        <div className="mb-3 flex flex-wrap gap-1.5">
          {PRICE_PRESETS.map((preset) => {
            const active = filters.minPrice === preset.min && filters.maxPrice === preset.max
            return (
              <button
                key={preset.label}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  update({
                    minPrice: active ? null : preset.min,
                    maxPrice: active ? null : preset.max,
                  })
                }
                className={`border px-2.5 py-1 text-[11px] transition cursor-pointer ${
                  active
                    ? 'border-ink bg-ink text-ivory'
                    : 'border-line bg-ivory text-ink hover:border-ink'
                }`}
              >
                {preset.label}
              </button>
            )
          })}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className="block text-[10px] uppercase tracking-[0.12em] text-taupe">
            Min (₹)
            <input
              type="number"
              min={0}
              placeholder="0"
              value={filters.minPrice ?? ''}
              onChange={(e) =>
                update({ minPrice: e.target.value === '' ? null : Math.max(0, Number(e.target.value)) })
              }
              className="mt-1 h-9 w-full border border-line bg-ivory px-2.5 text-xs text-ink focus:border-ink focus:outline-none"
            />
          </label>
          <label className="block text-[10px] uppercase tracking-[0.12em] text-taupe">
            Max (₹)
            <input
              type="number"
              min={0}
              placeholder="Any"
              value={filters.maxPrice ?? ''}
              onChange={(e) =>
                update({ maxPrice: e.target.value === '' ? null : Math.max(0, Number(e.target.value)) })
              }
              className="mt-1 h-9 w-full border border-line bg-ivory px-2.5 text-xs text-ink focus:border-ink focus:outline-none"
            />
          </label>
        </div>
      </fieldset>

      {/* Category */}
      {!hideCategory && options.categories.length > 0 && (
        <label className="block">
          <span className="mb-2 block text-[10px] font-medium uppercase tracking-[0.18em] text-ink">
            Category
          </span>
          <select
            value={filters.category}
            onChange={(e) => update({ category: e.target.value })}
            className="h-10 w-full border border-line bg-ivory px-3 text-xs text-ink focus:border-ink focus:outline-none"
          >
            <option value="All">All Categories</option>
            {options.categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </label>
      )}

      {/* Brand */}
      {options.brands.length > 0 && (
        <label className="block">
          <span className="mb-2 block text-[10px] font-medium uppercase tracking-[0.18em] text-ink">
            Brand
          </span>
          <select
            value={filters.brand}
            onChange={(e) => update({ brand: e.target.value })}
            className="h-10 w-full border border-line bg-ivory px-3 text-xs text-ink focus:border-ink focus:outline-none"
          >
            <option value="All">All Brands</option>
            {options.brands.map((brand) => (
              <option key={brand} value={brand}>
                {brand}
              </option>
            ))}
          </select>
        </label>
      )}

      {/* Rating */}
      <fieldset>
        <legend className="mb-2.5 text-[10px] font-medium uppercase tracking-[0.18em] text-ink">
          Minimum Rating
        </legend>
        <div className="flex flex-wrap gap-1.5">
          {[4.5, 4, 3.5].map((rating) => {
            const active = filters.minRating === rating
            return (
              <button
                key={rating}
                type="button"
                aria-pressed={active}
                onClick={() => update({ minRating: active ? null : rating })}
                className={`inline-flex items-center gap-1 border px-2.5 py-1.5 text-xs transition cursor-pointer ${
                  active
                    ? 'border-ink bg-ink text-ivory'
                    : 'border-line bg-ivory text-ink hover:border-ink'
                }`}
              >
                {rating}+ <Star size={11} className={active ? 'fill-ivory' : 'fill-champagne-deep text-champagne-deep'} />
              </button>
            )
          })}
        </div>
      </fieldset>

      {/* Colours */}
      {options.colours.length > 0 && (
        <fieldset>
          <legend className="mb-2.5 text-[10px] font-medium uppercase tracking-[0.18em] text-ink">
            Colour
          </legend>
          <div className="flex flex-wrap gap-1.5">
            {options.colours.slice(0, 18).map((colour) => {
              const active = filters.colour.toLowerCase() === colour.toLowerCase()
              return (
                <button
                  key={colour}
                  type="button"
                  aria-pressed={active}
                  onClick={() => update({ colour: active ? 'All' : colour })}
                  className={`inline-flex items-center gap-1.5 border px-2.5 py-1 text-[11px] transition cursor-pointer ${
                    active
                      ? 'border-ink bg-ink text-ivory'
                      : 'border-line bg-ivory text-ink hover:border-ink'
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full border border-ink/25"
                    style={{ backgroundColor: getSwatchColor(colour) }}
                  />
                  {colour}
                </button>
              )
            })}
          </div>
        </fieldset>
      )}

      {/* Sizes */}
      {options.sizes.length > 0 && (
        <fieldset>
          <legend className="mb-2.5 text-[10px] font-medium uppercase tracking-[0.18em] text-ink">
            Size
          </legend>
          <div className="flex flex-wrap gap-1.5">
            {options.sizes.slice(0, 18).map((size) => {
              const active = filters.size.toLowerCase() === size.toLowerCase()
              return (
                <button
                  key={size}
                  type="button"
                  aria-pressed={active}
                  onClick={() => update({ size: active ? 'All' : size })}
                  className={`min-w-[40px] border px-2 py-1.5 text-[11px] transition cursor-pointer ${
                    active
                      ? 'border-ink bg-ink text-ivory'
                      : 'border-line bg-ivory text-ink hover:border-ink'
                  }`}
                >
                  {size}
                </button>
              )
            })}
          </div>
        </fieldset>
      )}

      {/* Availability */}
      <fieldset>
        <legend className="mb-2.5 text-[10px] font-medium uppercase tracking-[0.18em] text-ink">
          Availability
        </legend>
        <div className="flex flex-col gap-2 text-xs text-ink">
          {(
            [
              ['all', 'All Items'],
              ['in_stock', 'In Stock Only'],
              ['out_of_stock', 'Out of Stock'],
            ] as const
          ).map(([val, label]) => (
            <label key={val} className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="radio"
                name={`availability-${compactHeading ? 'm' : 'd'}`}
                checked={filters.availability === val}
                onChange={() => update({ availability: val })}
                className="accent-[#CCFF00]"
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {/* Verified Discount Toggle */}
      <label className="flex cursor-pointer items-start gap-2.5 border-t border-line pt-4 text-xs text-ink">
        <input
          type="checkbox"
          checked={filters.verifiedDiscountOnly}
          onChange={(e) => update({ verifiedDiscountOnly: e.target.checked })}
          className="mt-0.5 accent-[#CCFF00]"
        />
        <span>
          <strong className="font-medium">Verified discounts only</strong>
          <span className="mt-0.5 block text-[11px] text-taupe">
            Only show items with retailer-confirmed savings.
          </span>
        </span>
      </label>
    </div>
  )
}

interface ActiveFilterChipsProps {
  filters: FilterState
  onChange: (next: FilterState) => void
  onClearAll: () => void
  hideAudience?: boolean
  hideCategory?: boolean
}

export function ActiveFilterChips({
  filters,
  onChange,
  onClearAll,
  hideAudience,
  hideCategory,
}: ActiveFilterChipsProps) {
  const chips: { key: string; label: string; remove: () => void }[] = []

  if (!hideAudience && filters.audience !== 'All') {
    chips.push({
      key: 'aud',
      label: filters.audience,
      remove: () => onChange({ ...filters, audience: 'All' }),
    })
  }
  if (!hideCategory && filters.category !== 'All') {
    chips.push({
      key: 'cat',
      label: filters.category,
      remove: () => onChange({ ...filters, category: 'All' }),
    })
  }
  if (filters.brand !== 'All') {
    chips.push({
      key: 'brand',
      label: filters.brand,
      remove: () => onChange({ ...filters, brand: 'All' }),
    })
  }
  if (filters.minPrice !== null || filters.maxPrice !== null) {
    const label =
      filters.minPrice !== null && filters.maxPrice !== null
        ? `${formatRupee(filters.minPrice)} – ${formatRupee(filters.maxPrice)}`
        : filters.maxPrice !== null
          ? `Up to ${formatRupee(filters.maxPrice)}`
          : `From ${formatRupee(filters.minPrice!)}`
    chips.push({
      key: 'price',
      label,
      remove: () => onChange({ ...filters, minPrice: null, maxPrice: null }),
    })
  }
  if (filters.minRating !== null) {
    chips.push({
      key: 'rating',
      label: `${filters.minRating}+ Stars`,
      remove: () => onChange({ ...filters, minRating: null }),
    })
  }
  if (filters.colour !== 'All') {
    chips.push({
      key: 'colour',
      label: `Colour: ${filters.colour}`,
      remove: () => onChange({ ...filters, colour: 'All' }),
    })
  }
  if (filters.size !== 'All') {
    chips.push({
      key: 'size',
      label: `Size: ${filters.size}`,
      remove: () => onChange({ ...filters, size: 'All' }),
    })
  }
  if (filters.availability !== 'all') {
    chips.push({
      key: 'avail',
      label: filters.availability === 'in_stock' ? 'In Stock' : 'Out of Stock',
      remove: () => onChange({ ...filters, availability: 'all' }),
    })
  }
  if (filters.verifiedDiscountOnly) {
    chips.push({
      key: 'verified',
      label: 'Verified Discounts',
      remove: () => onChange({ ...filters, verifiedDiscountOnly: false }),
    })
  }

  if (chips.length === 0) return null

  return (
    <div className="mb-5 flex flex-wrap items-center gap-2">
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={chip.remove}
          className="inline-flex items-center gap-1.5 border border-ink/25 bg-sand/70 px-2.5 py-1 text-[11px] text-ink transition hover:border-ink cursor-pointer"
        >
          <span>{chip.label}</span>
          <X size={12} aria-hidden="true" />
          <span className="visually-hidden">Remove filter</span>
        </button>
      ))}
      <button
        type="button"
        onClick={onClearAll}
        className="ml-1 text-[11px] uppercase tracking-[0.14em] text-taupe underline underline-offset-4 hover:text-ink cursor-pointer"
      >
        Clear All
      </button>
    </div>
  )
}

export function MobileFilterDrawer({
  dialogRef,
  filters,
  onApply,
  options,
  hideAudience,
  hideCategory,
}: {
  dialogRef: React.RefObject<HTMLDialogElement | null>
  filters: FilterState
  onApply: (next: FilterState) => void
  options: FilterControlsProps['options']
  hideAudience?: boolean
  hideCategory?: boolean
}) {
  const [draft, setDraft] = useState<FilterState>(filters)

  const syncOpen = () => setDraft(filters)

  return (
    <dialog
      ref={dialogRef}
      aria-label="Filters"
      className="sl-drawer"
      onClick={(e) => {
        if (e.target === dialogRef.current) dialogRef.current?.close()
      }}
      onFocus={syncOpen}
    >
      <div className="sl-drawer-panel flex h-full w-[min(92dvw,380px)] flex-col bg-ivory shadow-2xl ml-auto">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="font-display text-2xl text-ink">Filter &amp; Refine</h2>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close filters"
            className="grid h-9 w-9 place-items-center text-ink hover:bg-sand cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          <FilterControls
            filters={draft}
            onChange={setDraft}
            options={options}
            hideAudience={hideAudience}
            hideCategory={hideCategory}
            compactHeading
          />
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-line bg-cream px-5 py-4">
          <button
            type="button"
            onClick={() => {
              const reset: FilterState = {
                ...DEFAULT_FILTERS,
                query: filters.query,
                audience: hideAudience ? filters.audience : 'All',
                category: hideCategory ? filters.category : 'All',
                sort: filters.sort,
              }
              setDraft(reset)
              onApply(reset)
              dialogRef.current?.close()
            }}
            className="h-11 border border-ink bg-transparent text-[11px] uppercase tracking-[0.15em] text-ink cursor-pointer"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={() => {
              onApply(draft)
              dialogRef.current?.close()
            }}
            className="h-11 bg-ink text-[11px] uppercase tracking-[0.15em] text-ivory cursor-pointer"
          >
            Apply Filters
          </button>
        </div>
      </div>
    </dialog>
  )
}
