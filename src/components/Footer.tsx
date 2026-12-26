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
    <footer className="border-t border-white/10 bg-[#08080A] text-zinc-200">
      {/* Editorial Newsletter Band */}
      <section className="border-b border-white/10">
        <div className="mx-auto flex max-w-[1360px] flex-col justify-between gap-8 px-6 py-12 lg:flex-row lg:items-center lg:px-10 lg:py-14">
          <div className="max-w-lg">
            <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#CCFF00]">
              The Weekly Dispatch
            </p>
            <h2 className="mt-2 font-display text-4xl uppercase tracking-wide text-white sm:text-5xl">
              Fresh Edits, Zero Noise.
            </h2>
            <p className="mt-2 text-sm text-zinc-400">
              Get curated weekly streetwear drops, festive edits, and under-₹999 finds straight to your rotation.
            </p>
          </div>

          <div className="w-full max-w-md">
            {subscribed ? (
              <div
                role="status"
                className="flex items-center gap-3 rounded-xl border border-[#CCFF00]/40 bg-[#CCFF00]/10 px-4 py-3.5 text-sm text-white"
              >
                <CheckCircle2 size={18} className="shrink-0 text-[#CCFF00]" />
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
                  className="sl-input h-12 flex-1 rounded-full border border-white/15 bg-[#161619] px-5 text-sm text-white placeholder:text-zinc-500 focus:border-[#CCFF00] focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-[#CCFF00] px-7 text-[11px] font-bold uppercase tracking-[0.16em] text-[#0B0B0D] transition hover:bg-[#d8ff3b] cursor-pointer"
                >
                  Subscribe <ArrowRight size={14} />
                </button>
              </form>
            )}
            <p className="mt-2 text-[11px] text-zinc-500">
              No spam. Unsubscribe anytime. Preferences stored privately in this browser.
            </p>
          </div>
        </div>
      </section>

      {/* Main Footer Grid */}
      <div className="mx-auto grid max-w-[1360px] grid-cols-1 gap-10 px-6 py-14 sm:grid-cols-2 lg:grid-cols-4 lg:px-10">
        <div>
          <Link to="/" className="group inline-flex items-center gap-2.5 leading-none">
            <BrandLogoMark className="h-8 w-8 text-white transition-transform duration-300 group-hover:scale-105" />
            <span>
              <span className="block font-display text-3xl tracking-[0.08em] text-white">
                STYLELOOP
              </span>
              <span className="mt-1 block text-[8px] uppercase tracking-[0.26em] text-[#CCFF00]">
                Your Style. Your Budget.
              </span>
            </span>
          </Link>
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-zinc-400">
            An editorial fashion discovery platform curating streetwear drops, Indian ethnic
            silhouettes, sneakers, and daily essentials across trusted retailers.
          </p>
        </div>

        <div>
          <h3 className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#CCFF00]">
            Shop Sections
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-zinc-300">
            <li><Link to="/men" className="transition hover:text-white">Men</Link></li>
            <li><Link to="/women" className="transition hover:text-white">Women</Link></li>
            <li><Link to="/traditional" className="transition hover:text-white">Traditional Wear</Link></li>
            <li><Link to="/sneakers" className="transition hover:text-white">Sneakers</Link></li>
            <li><Link to="/accessories" className="transition hover:text-white">Accessories</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#CCFF00]">
            Curated Edits
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-zinc-300">
            <li><Link to="/festive" className="transition hover:text-white">Festive Collection</Link></li>
            <li><Link to="/new-arrivals" className="transition hover:text-white">New Arrivals</Link></li>
            <li><Link to="/trending" className="transition hover:text-white">Trending Products</Link></li>
            <li><Link to="/deals" className="transition hover:text-white">Best Deals</Link></li>
            <li><Link to="/try-on" className="transition hover:text-white">Prompt Try-On Studio</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#CCFF00]">
            StyleLoop &amp; Support
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-zinc-300">
            <li><Link to="/about" className="transition hover:text-white">About Styleloop</Link></li>
            <li><Link to="/contact" className="transition hover:text-white">Contact</Link></li>
            <li><Link to="/privacy" className="transition hover:text-white">Privacy Policy</Link></li>
            <li><Link to="/terms" className="transition hover:text-white">Terms &amp; Conditions</Link></li>
            <li><Link to="/affiliate" className="transition hover:text-white">Affiliate Disclosure</Link></li>
            <li>
              <a
                href="https://www.instagram.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="transition hover:text-white"
              >
                Instagram
              </a>
            </li>
            <li><Link to="/support" className="transition hover:text-white">Help &amp; Support</Link></li>
            <li><Link to="/admin" className="text-[#CCFF00] transition hover:text-white">Admin Console</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 px-6 pt-5 pb-24 lg:px-10 lg:pb-5">
        <div className="mx-auto flex max-w-[1360px] flex-col items-start justify-between gap-2 text-[11px] text-zinc-500 sm:flex-row sm:items-center">
          <p>© {CURRENT_YEAR} STYLELOOP · Fashion Discovery &amp; Editorial Curation</p>
          <p>Verified pricing reflects live retailer confirmations only. Zero fabricated reviews.</p>
        </div>
      </div>
    </footer>
  )
}
