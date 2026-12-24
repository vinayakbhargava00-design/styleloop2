import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { downloadCsv } from '../../lib/format'
import type { AffiliateClick, Product } from '../../types'

interface AnalyticsPanelProps {
  clicks: AffiliateClick[]
  products: Product[]
  loading: boolean
  dateRange: number
  onDateRangeChange: (days: number) => void
}

export function AnalyticsPanel({
  clicks,
  products,
  loading,
  dateRange,
  onDateRangeChange,
}: AnalyticsPanelProps) {
  const [hoveredBucket, setHoveredBucket] = useState<string | null>(null)

  const summary = useMemo(() => {
    const amazon = clicks.filter((c) => c.platform === 'Amazon').length
    const flipkart = clicks.filter((c) => c.platform === 'Flipkart').length

    // Daily buckets (max 14 points for crisp readability)
    const bucketMap = new Map<string, { label: string; amazon: number; flipkart: number }>()
    for (const c of clicks) {
      const d = new Date(c.clickedAt)
      if (Number.isNaN(d.getTime())) continue
      const key = d.toISOString().slice(0, 10)
      const label = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
      const curr = bucketMap.get(key) || { label, amazon: 0, flipkart: 0 }
      if (c.platform === 'Amazon') curr.amazon++
      else curr.flipkart++
      bucketMap.set(key, curr)
    }
    const timeline = Array.from(bucketMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-14)
      .map(([key, v]) => ({ key, ...v }))

    // By product
    const byProduct = new Map<string, { amazon: number; flipkart: number; total: number }>()
    for (const c of clicks) {
      if (!c.productId) continue
      const curr = byProduct.get(c.productId) || { amazon: 0, flipkart: 0, total: 0 }
      if (c.platform === 'Amazon') curr.amazon++
      else curr.flipkart++
      curr.total++
      byProduct.set(c.productId, curr)
    }
    const topProducts = Array.from(byProduct.entries())
      .map(([pid, stats]) => ({
        productId: pid,
        product: products.find((p) => p.id === pid) || null,
        ...stats,
      }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 10)

    // By category
    const byCategory = new Map<string, number>()
    for (const c of clicks) {
      const prod = products.find((p) => p.id === c.productId)
      const cat = prod?.category || 'Uncategorized'
      byCategory.set(cat, (byCategory.get(cat) || 0) + 1)
    }
    const categories = Array.from(byCategory.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)

    return { total: clicks.length, amazon, flipkart, timeline, topProducts, categories }
  }, [clicks, products])

  const maxTimelineVal = Math.max(
    1,
    ...summary.timeline.map((t) => Math.max(t.amazon, t.flipkart, t.amazon + t.flipkart)),
  )
  const maxCatVal = Math.max(1, ...summary.categories.map((c) => c.count))

  const handleExport = () => {
    downloadCsv(`styleloop-affiliate-clicks-${dateRange || 'all'}d.csv`, [
      ['Clicked At', 'Platform', 'Product Name', 'Category', 'Source'],
      ...clicks.map((c) => {
        const prod = products.find((p) => p.id === c.productId)
        return [c.clickedAt, c.platform, prod?.name || c.productId || 'Unknown', prod?.category || '', c.source]
      }),
    ])
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl text-ink">Affiliate Analytics</h2>
          <p className="text-xs text-taupe">
            Real click tracking recorded from Amazon &amp; Flipkart buttons across the site.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {([
            [7, '7 Days'],
            [30, '30 Days'],
            [90, '90 Days'],
            [0, 'All Time'],
          ] as const).map(([days, label]) => (
            <button
              key={days}
              type="button"
              onClick={() => onDateRangeChange(days)}
              aria-pressed={dateRange === days}
              className={`border px-3 py-1.5 text-[11px] uppercase tracking-[0.12em] cursor-pointer ${
                dateRange === days
                  ? 'border-ink bg-ink text-ivory'
                  : 'border-line bg-cream text-ink hover:border-ink'
              }`}
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            onClick={handleExport}
            disabled={clicks.length === 0}
            className="inline-flex items-center gap-1.5 border border-ink px-3 py-1.5 text-[11px] uppercase tracking-[0.12em] text-ink hover:bg-sand disabled:opacity-40 cursor-pointer"
          >
            <Download size={13} /> CSV
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="border border-line bg-cream p-5">
          <p className="text-[10px] uppercase tracking-[0.18em] text-taupe">Total Clicks</p>
          <p className="mt-1 font-display text-4xl text-ink">{loading ? '—' : summary.total}</p>
        </div>
        <div className="border border-line bg-cream p-5">
          <p className="text-[10px] uppercase tracking-[0.18em] text-taupe">Amazon Clicks</p>
          <p className="mt-1 font-display text-4xl text-[#232f3e]">
            {loading ? '—' : summary.amazon}
          </p>
          <p className="mt-1 text-[11px] text-taupe">
            {summary.total > 0 ? `${Math.round((summary.amazon / summary.total) * 100)}% share` : 'No clicks yet'}
          </p>
        </div>
        <div className="border border-line bg-cream p-5">
          <p className="text-[10px] uppercase tracking-[0.18em] text-taupe">Flipkart Clicks</p>
          <p className="mt-1 font-display text-4xl text-[#2874f0]">
            {loading ? '—' : summary.flipkart}
          </p>
          <p className="mt-1 text-[11px] text-taupe">
            {summary.total > 0 ? `${Math.round((summary.flipkart / summary.total) * 100)}% share` : 'No clicks yet'}
          </p>
        </div>
      </div>

      {/* Amazon vs Flipkart SVG Bar Chart */}
      <section className="border border-line bg-cream p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-2xl text-ink">Amazon vs Flipkart Activity</h3>
          <div className="flex items-center gap-4 text-[11px] text-taupe">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 bg-[#232f3e]" /> Amazon
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 bg-[#2874f0]" /> Flipkart
            </span>
          </div>
        </div>

        {summary.timeline.length === 0 ? (
          <div className="py-12 text-center text-sm text-taupe">
            No affiliate clicks recorded in this period yet. Clicks are logged automatically when
            shoppers press Buy on Amazon / Flipkart.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <svg
              viewBox={`0 0 ${Math.max(480, summary.timeline.length * 52)} 220`}
              className="h-56 w-full min-w-[440px]"
              role="img"
              aria-label="Bar chart comparing Amazon and Flipkart affiliate clicks over time"
            >
              {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                const y = 20 + frac * 155
                return (
                  <line
                    key={frac}
                    x1={28}
                    x2={Math.max(480, summary.timeline.length * 52) - 10}
                    y1={y}
                    y2={y}
                    stroke="#ddd8cc"
                    strokeWidth="1"
                  />
                )
              })}
              {summary.timeline.map((bucket, idx) => {
                const x = 40 + idx * 48
                const amazonH = (bucket.amazon / maxTimelineVal) * 150
                const flipkartH = (bucket.flipkart / maxTimelineVal) * 150
                const hovered = hoveredBucket === bucket.key
                return (
                  <g
                    key={bucket.key}
                    onMouseEnter={() => setHoveredBucket(bucket.key)}
                    onMouseLeave={() => setHoveredBucket(null)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={x}
                      y={175 - amazonH}
                      width={16}
                      height={Math.max(amazonH, bucket.amazon > 0 ? 3 : 0)}
                      fill={hovered ? '#101820' : '#232f3e'}
                    />
                    <rect
                      x={x + 18}
                      y={175 - flipkartH}
                      width={16}
                      height={Math.max(flipkartH, bucket.flipkart > 0 ? 3 : 0)}
                      fill={hovered ? '#1854b8' : '#2874f0'}
                    />
                    <text
                      x={x + 17}
                      y={195}
                      textAnchor="middle"
                      fontSize="9"
                      fill="#6d685f"
                    >
                      {bucket.label}
                    </text>
                    {hovered && (
                      <text
                        x={x + 17}
                        y={Math.max(12, 168 - Math.max(amazonH, flipkartH))}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="600"
                        fill="#171715"
                      >
                        A:{bucket.amazon} F:{bucket.flipkart}
                      </text>
                    )}
                  </g>
                )
              })}
            </svg>
          </div>
        )}
      </section>

      {/* Category Performance & Most Clicked Products */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="border border-line bg-cream p-6">
          <h3 className="mb-4 font-display text-2xl text-ink">Category Performance</h3>
          {summary.categories.length === 0 ? (
            <p className="text-sm text-taupe">No category click data yet.</p>
          ) : (
            <ul className="space-y-3">
              {summary.categories.map((cat) => (
                <li key={cat.name}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-ink">{cat.name}</span>
                    <span className="font-medium text-taupe">{cat.count}</span>
                  </div>
                  <div className="h-2.5 w-full bg-sand">
                    <div
                      className="h-full bg-champagne-deep transition-all duration-500"
                      style={{ width: `${(cat.count / maxCatVal) * 100}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="border border-line bg-cream p-6">
          <h3 className="mb-4 font-display text-2xl text-ink">Most Clicked Products</h3>
          {summary.topProducts.length === 0 ? (
            <p className="text-sm text-taupe">No product click data yet.</p>
          ) : (
            <div tabIndex={0} role="region" aria-label="Top clicked products" className="sl-table-region">
              <table className="sl-table text-xs">
                <thead>
                  <tr className="border-b border-line text-[10px] uppercase tracking-[0.14em] text-taupe">
                    <th className="py-2 pr-3 text-left">Product</th>
                    <th className="px-2 py-2 text-right">Amazon</th>
                    <th className="px-2 py-2 text-right">Flipkart</th>
                    <th className="py-2 pl-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/60">
                  {summary.topProducts.map((row) => (
                    <tr key={row.productId}>
                      <th className="py-2.5 pr-3 text-ink">{row.product?.name || row.productId.slice(0, 8)}</th>
                      <td className="px-2 py-2.5 text-right text-taupe">{row.amazon}</td>
                      <td className="px-2 py-2.5 text-right text-taupe">{row.flipkart}</td>
                      <td className="py-2.5 pl-2 text-right font-medium text-ink">{row.total}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
