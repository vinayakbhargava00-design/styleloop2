import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Star } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { formatShortDate } from '../lib/format'

function EditorialShell({
  kicker,
  title,
  children,
}: {
  kicker: string
  title: string
  children: React.ReactNode
}) {
  return (
    <main className="mx-auto max-w-4xl px-5 py-16 sm:px-8 lg:py-24">
      <div className="mb-10 border-b border-line pb-8 text-center">
        <p className="text-[10px] uppercase tracking-[0.26em] text-taupe">{kicker}</p>
        <h1 className="mt-2 font-display text-4xl text-ink sm:text-6xl">{title}</h1>
      </div>
      <div className="space-y-5 text-base leading-relaxed text-espresso/85">{children}</div>
    </main>
  )
}

export function ReviewsHubPage() {
  const { reviews, products } = useStore()
  const approved = reviews.filter((r) => r.status === 'approved')
  const avg =
    approved.length > 0
      ? (approved.reduce((sum, r) => sum + r.rating, 0) / approved.length).toFixed(1)
      : '—'

  return (
    <EditorialShell kicker="Customer Voices" title="Reviews Policy">
      <div className="grid grid-cols-1 gap-6 border border-line bg-ivory p-8 sm:grid-cols-[180px_1fr]">
        <div className="flex flex-col items-center justify-center border-b border-line pb-6 sm:border-b-0 sm:border-r sm:pb-0 sm:pr-6">
          <span className="font-display text-6xl text-ink">{avg}</span>
          <span className="mt-1 text-[10px] uppercase tracking-[0.18em] text-taupe">
            {approved.length} Approved
          </span>
        </div>
        <div className="space-y-2 text-sm text-taupe">
          <p className="font-medium text-ink">Zero Fabricated Reviews</p>
          <p>
            Fytlist never publishes generated or unmoderated reviews. Every review submitted on a
            product page enters our moderation queue in the Admin Dashboard before going live.
          </p>
        </div>
      </div>

      {approved.length > 0 ? (
        <div className="space-y-4 pt-4">
          {approved.map((r) => {
            const p = products.find((x) => x.id === r.productId)
            return (
              <article key={r.id} className="border border-line bg-ivory p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                    <Star size={13} className="fill-champagne-deep text-champagne-deep" />
                    {r.rating}/5 · {r.authorName}
                  </span>
                  <span className="text-taupe">{formatShortDate(r.createdAt)}</span>
                </div>
                {p && (
                  <Link
                    to={`/product/${p.slug || p.id}`}
                    className="mt-1 inline-block text-xs uppercase tracking-[0.14em] text-champagne-deep underline underline-offset-4"
                  >
                    {p.name}
                  </Link>
                )}
                {r.title && <h2 className="mt-2 text-sm font-medium text-ink">{r.title}</h2>}
                <p className="mt-1 text-sm text-taupe">{r.body}</p>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="border border-line bg-ivory p-12 text-center text-sm text-taupe">
          No moderated reviews published yet. Visit any live product page to submit one.
        </div>
      )}
    </EditorialShell>
  )
}

export function AboutPage() {
  return (
    <EditorialShell kicker="Our Story" title="About Fytlist">
      <p>
        Fytlist is an independent fashion discovery platform designed around a quiet conviction:
        great style should feel editorial, intentional, and accessible across budgets.
      </p>
      <p>
        We curate contemporary western essentials, heritage Indian traditional clothing, sneakers,
        accessories, and seasonal festive edits across trusted online retailers. Fytlist does not
        process payments — purchases happen directly on Amazon, Flipkart, Myntra, or AJIO.
      </p>
      <p>
        Our platform prioritizes honesty: discounts are only marked verified when confirmed by an
        administrator, reviews are moderated rather than fabricated, and virtual try-on keeps your
        personal photos entirely on your device.
      </p>
    </EditorialShell>
  )
}

export function ContactPage() {
  const [sent, setSent] = useState(false)
  return (
    <EditorialShell kicker="Get In Touch" title="Contact Us">
      {sent ? (
        <div className="border border-line bg-ivory p-10 text-center">
          <h2 className="font-display text-3xl text-ink">Message noted</h2>
          <p className="mt-2 text-sm text-taupe">
            Connect an email or serverless contact endpoint (e.g., Resend) in Vercel to deliver
            messages directly to your inbox.
          </p>
        </div>
      ) : (
        <form
          className="space-y-5 border border-line bg-ivory p-7 sm:p-10"
          onSubmit={(e) => {
            e.preventDefault()
            setSent(true)
          }}
        >
          <label className="block text-[10px] uppercase tracking-[0.16em] text-taupe">
            Name
            <input
              required
              className="mt-1.5 h-11 w-full border border-line bg-cream px-3 text-sm text-ink focus:border-ink focus:outline-none"
            />
          </label>
          <label className="block text-[10px] uppercase tracking-[0.16em] text-taupe">
            Email
            <input
              type="email"
              required
              className="mt-1.5 h-11 w-full border border-line bg-cream px-3 text-sm text-ink focus:border-ink focus:outline-none"
            />
          </label>
          <label className="block text-[10px] uppercase tracking-[0.16em] text-taupe">
            Message
            <textarea
              required
              rows={5}
              className="mt-1.5 w-full border border-line bg-cream p-3 text-sm text-ink focus:border-ink focus:outline-none"
            />
          </label>
          <button
            type="submit"
            className="h-12 bg-ink px-8 text-[11px] uppercase tracking-[0.16em] text-ivory hover:bg-espresso cursor-pointer"
          >
            Send Message
          </button>
        </form>
      )}
    </EditorialShell>
  )
}

export function PrivacyPage() {
  return (
    <EditorialShell kicker="Your Data" title="Privacy Policy">
      <p>
        Wishlist selections are saved locally in your browser via `localStorage`. If you sign in
        with Supabase Auth, wishlist items sync securely under Row Level Security policies scoped
        to your account.
      </p>
      <p>
        Fytlist&apos;s prompt-based Virtual Try-On never uploads, processes, or stores personal
        photographs on our servers. Outbound affiliate click tracking records anonymous product ID,
        retailer platform, and timestamp metadata for aggregate analytics.
      </p>
    </EditorialShell>
  )
}

export function AffiliateDisclosurePage() {
  return (
    <EditorialShell kicker="Transparency" title="Affiliate Disclosure">
      <p>
        Fytlist participates in affiliate discovery programs including Amazon Associates, Flipkart,
        Myntra, and AJIO. When you click an affiliate link and complete a qualifying purchase,
        Fytlist may earn a small commission at no additional cost to you.
      </p>
      <p>
        Demo preview products and retailer search links do not carry affiliate tracking URLs.
        Discounts labeled &ldquo;Verified&rdquo; reflect admin-confirmed pricing only.
      </p>
    </EditorialShell>
  )
}
