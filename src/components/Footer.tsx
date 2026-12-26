import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle2 } from 'lucide-react'
import { BrandLogoMark } from './BrandLogo'

const CURRENT_YEAR = new Date().getFullYear()

export function Footer() {
  const [email, setEmail] = useState('')
  const [subscribed, setSubscribed] = useState(false)

  const handleSubscribe = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!email.trim()) return
    try {
      const existing = JSON.parse(localStorage.getItem('styleloop_newsletter_v1') || '[]') as string[]
      if (!existing.includes(email.trim().toLowerCase())) {
        localStorage.setItem(
          'styleloop_newsletter_v1',
          JSON.stringify([...existing, email.trim().toLowerCase()]),
        )
      }
    } catch {
      // ignore storage failure in private windows
    }
    setSubscribed(true)
    setEmail('')
  }

  return (
    <footer className="bg-ink text-cream">
      {/* Editorial Newsletter Band */}
      <section className="border-b border-cream/10">
        <div className="mx-auto flex max-w-[1360px] flex-col justify-between gap-8 px-6 py-12 lg:flex-row lg:items-center lg:px-10 lg:py-14">
          <div className="max-w-lg">
            <p className="text-[10px] uppercase tracking-[0.26em] text-champagne">
              The Weekly Dispatch
            </p>
            <h2 className="mt-2 font-display text-3xl text-ivory sm:text-4xl">
              Fresh edits, zero noise.
            </h2>
            <p className="mt-2 text-sm text-cream/70">
              Get curated weekly outfit edits, festive drops, and under-₹999 wardrobe finds delivered straight to your rotation.
            </p>
          </div>

          <div className="w-full max-w-md">
            {subscribed ? (
              <div
                role="status"
                className="flex items-center gap-3 border border-champagne/40 bg-burgundy/40 px-4 py-3.5 text-sm text-ivory"
              >
                <CheckCircle2 size={18} className="shrink-0 text-champagne" />
                <span>
                  Subscribed locally. You&apos;re in for weekly StyleLoop curations and new drops.
                </span>
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="flex flex-col gap-2.5 sm:flex-row">
                <label htmlFor="newsletter-email" className="visually-hidden">
                  Email address for StyleLoop newsletter
                </label>
                <input
                  id="newsletter-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="sl-input h-12 flex-1 border border-cream/25 bg-transparent px-4 text-sm text-ivory placeholder:text-taupe focus:border-champagne focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex h-12 shrink-0 items-center justify-center gap-2 bg-burgundy px-7 text-[11px] font-medium uppercase tracking-[0.16em] text-ivory transition hover:bg-burgundy-deep cursor-pointer"
                >
                  Subscribe <ArrowRight size={14} />
                </button>
              </form>
            )}
            <p className="mt-2 text-[11px] text-taupe">
              No spam. Unsubscribe anytime. Preferences stored privately in this browser.
            </p>
          </div>
        </div>
      </section>

      {/* Main Footer Grid */}
      <div className="mx-auto grid max-w-[1360px] grid-cols-1 gap-10 px-6 py-14 sm:grid-cols-2 lg:grid-cols-4 lg:px-10">
        <div>
          <Link to="/" className="group inline-flex items-center gap-2.5 leading-none">
            <BrandLogoMark className="h-8 w-8 text-ivory transition-transform duration-300 group-hover:scale-105" />
            <span>
              <span className="block font-display text-3xl tracking-[0.14em] text-ivory">
                STYLELOOP
              </span>
              <span className="mt-1.5 block text-[8px] uppercase tracking-[0.28em] text-champagne/90">
                Style that speaks.
              </span>
            </span>
          </Link>
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-cream/65">
            An editorial fashion discovery platform curating modern western wear, Indian ethnic
            silhouettes, sneakers, and daily essentials across trusted retailers.
          </p>
        </div>

        <div>
          <h3 className="text-[10px] font-medium uppercase tracking-[0.22em] text-champagne">
            Shop Sections
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-cream/75">
            <li><Link to="/men" className="transition hover:text-ivory">Men</Link></li>
            <li><Link to="/women" className="transition hover:text-ivory">Women</Link></li>
            <li><Link to="/traditional" className="transition hover:text-ivory">Traditional Wear</Link></li>
            <li><Link to="/sneakers" className="transition hover:text-ivory">Sneakers</Link></li>
            <li><Link to="/accessories" className="transition hover:text-ivory">Accessories</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-[10px] font-medium uppercase tracking-[0.22em] text-champagne">
            Curated Edits
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-cream/75">
            <li><Link to="/festive" className="transition hover:text-ivory">Festive Collection</Link></li>
            <li><Link to="/new-arrivals" className="transition hover:text-ivory">New Arrivals</Link></li>
            <li><Link to="/trending" className="transition hover:text-ivory">Trending Products</Link></li>
            <li><Link to="/deals" className="transition hover:text-ivory">Best Deals</Link></li>
            <li><Link to="/try-on" className="transition hover:text-ivory">Prompt Try-On Studio</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-[10px] font-medium uppercase tracking-[0.22em] text-champagne">
            StyleLoop &amp; Support
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-cream/75">
            <li><Link to="/about" className="transition hover:text-ivory">About Styleloop</Link></li>
            <li><Link to="/contact" className="transition hover:text-ivory">Contact</Link></li>
            <li><Link to="/privacy" className="transition hover:text-ivory">Privacy Policy</Link></li>
            <li><Link to="/terms" className="transition hover:text-ivory">Terms &amp; Conditions</Link></li>
            <li><Link to="/affiliate" className="transition hover:text-ivory">Affiliate Disclosure</Link></li>
            <li>
              <a
                href="https://www.instagram.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="transition hover:text-ivory"
              >
                Instagram
              </a>
            </li>
            <li><Link to="/support" className="transition hover:text-ivory">Help &amp; Support</Link></li>
            <li><Link to="/admin" className="text-champagne transition hover:text-ivory">Admin Console</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-cream/10 px-6 pt-5 pb-24 lg:px-10 lg:pb-5">
        <div className="mx-auto flex max-w-[1360px] flex-col items-start justify-between gap-2 text-[11px] text-taupe sm:flex-row sm:items-center">
          <p>© {CURRENT_YEAR} STYLELOOP · Fashion Discovery &amp; Editorial Curation</p>
          <p>Verified pricing reflects live retailer confirmations only. Zero fabricated reviews.</p>
        </div>
      </div>
    </footer>
  )
}
