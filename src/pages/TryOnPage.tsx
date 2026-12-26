import { useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Check, Copy, Download, ExternalLink, Lock, Sparkles } from 'lucide-react'
import { EditorialImage } from '../components/EditorialImage'
import { useStore } from '../context/StoreContext'
import { slugify } from '../lib/format'

const AI_TOOLS = [
  { name: 'Google Gemini', note: 'Attach your photo + downloaded outfit reference images and paste the prompt.', url: 'https://gemini.google.com/' },
  { name: 'ChatGPT', note: 'Upload both images in a new chat and ask it to render the look with the exact prompt.', url: 'https://chatgpt.com/' },
  { name: 'Adobe Firefly', note: 'Use reference image guidance for editorial lighting and fabric consistency.', url: 'https://firefly.adobe.com/' },
]

const SCENE_DESCRIPTIONS = {
  studio: 'soft neutral cream studio backdrop with clean diffused fashion lighting',
  editorial: 'minimalist warm architectural daylight setting with natural shadows',
  festive: 'warm golden-hour courtyard ambience suited for Indian festive occasions',
  street: 'refined urban boulevard setting in soft afternoon natural light',
} as const

export function TryOnPage() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const { products, showToast } = useStore()

  const selectedProduct = useMemo(
    () => products.find((p) => p.slug === id || p.id === id) || products[0],
    [products, id],
  )

  const [colour, setColour] = useState(
    searchParams.get('colour') || selectedProduct?.colours[0] || '',
  )
  const [sizeNote, setSizeNote] = useState(
    searchParams.get('size') || selectedProduct?.sizes[0] || '',
  )
  const [sceneStyle, setSceneStyle] = useState<keyof typeof SCENE_DESCRIPTIONS>('editorial')
  const [copied, setCopied] = useState(false)
  const [downloading, setDownloading] = useState(false)

  const generatedPrompt = useMemo(() => {
    if (!selectedProduct) return ''
    const detailBits = [
      colour ? `in ${colour}` : '',
      selectedProduct.fabric ? `made of ${selectedProduct.fabric}` : '',
      selectedProduct.fit ? `with a ${selectedProduct.fit.toLowerCase()} fit` : '',
      sizeNote ? `(reference size: ${sizeNote})` : '',
    ]
      .filter(Boolean)
      .join(' ')

    return [
      `Virtual Outfit Try-On Request:`,
      `Use my uploaded personal photograph as the base identity image and the uploaded product reference image(s) as the exact garment source.`,
      `Dress me in this exact outfit: "${selectedProduct.name}" by ${selectedProduct.brand} (${selectedProduct.category}${selectedProduct.subcategory ? ` — ${selectedProduct.subcategory}` : ''}) ${detailBits}.`,
      `Clothing details to preserve faithfully: ${selectedProduct.description}`,
      `Preserve the exact silhouette, neckline, pattern, texture, colour tone (${colour || selectedProduct.colours.join('/') || 'as shown'}), and stitching details from the reference images.`,
      `Keep my face, hair, skin tone, pose, and body proportions completely consistent with my original photograph.`,
      `Setting & style: ${SCENE_DESCRIPTIONS[sceneStyle]}. Render as a realistic, high-resolution editorial fashion photograph with natural drapery and realistic garment shadows. Do not add watermarks or text.`,
    ].join('\n\n')
  }, [selectedProduct, colour, sizeNote, sceneStyle])

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(generatedPrompt)
      setCopied(true)
      showToast('Try-on prompt copied to clipboard', 'success')
      window.setTimeout(() => setCopied(false), 2200)
    } catch {
      showToast('Could not access clipboard — please select and copy the prompt manually.', 'error')
    }
  }

  const downloadImageViaBlob = async (url: string, filename: string) => {
    const res = await fetch(url, { mode: 'cors' })
    if (!res.ok) throw new Error('Network error')
    const blob = await res.blob()
    const objectUrl = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = objectUrl
    link.download = filename
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(objectUrl)
  }

  const handleDownloadAll = async () => {
    if (!selectedProduct) return
    if (selectedProduct.images.length === 0) {
      showToast('No product image uploaded yet — add one in /admin to download references.', 'info')
      return
    }
    setDownloading(true)
    let successCount = 0
    for (let i = 0; i < selectedProduct.images.length; i++) {
      const url = selectedProduct.images[i]
      const fname = `${slugify(selectedProduct.name)}-${i + 1}.jpg`
      try {
        await downloadImageViaBlob(url, fname)
        successCount++
      } catch {
        // Cross-origin fallback opens image in a new tab so the user can save directly
        window.open(url, '_blank', 'noopener,noreferrer')
      }
    }
    setDownloading(false)
    showToast(
      successCount === selectedProduct.images.length
        ? `Downloaded ${successCount} product reference image${successCount === 1 ? '' : 's'}`
        : 'Opened reference image(s) in a new tab to save',
      successCount > 0 ? 'success' : 'info',
    )
  }

  if (!selectedProduct) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-24 text-center">
        <h1 className="font-display text-4xl">No products available</h1>
        <Link to="/shop" className="mt-6 inline-block bg-ink px-6 py-3 text-xs uppercase tracking-[0.16em] text-ivory">
          Browse Shop
        </Link>
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-[1320px] px-4 py-12 sm:px-6 lg:px-10 lg:py-16">
      <div className="mb-10 max-w-3xl">
        <p className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.28em] text-burgundy">
          <Sparkles size={13} /> STYLELOOP Studio · Prompt-Based Try-On
        </p>
        <h1 className="mt-2 font-display text-4xl text-ink sm:text-6xl">
          Virtual Try-On Guide
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-taupe sm:text-base">
          No AI APIs run inside StyleLoop and your personal photos are never uploaded to our
          servers. Download the garment references below and paste our product-specific prompt into
          your preferred external AI image tool.
        </p>
      </div>

      {/* Product Selector */}
      <div className="mb-8 flex flex-col gap-3 border border-line bg-ivory p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[10px] uppercase tracking-[0.18em] text-taupe">Selected Outfit</p>
          <p className="font-display text-2xl text-ink">{selectedProduct.name}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to={`/product/${selectedProduct.slug || selectedProduct.id}`}
            className="inline-flex h-10 items-center border border-line px-4 text-[11px] uppercase tracking-[0.14em] text-ink hover:border-ink"
          >
            Back to Product
          </Link>
          <Link
            to="/shop"
            className="inline-flex h-10 items-center border border-ink px-4 text-[11px] uppercase tracking-[0.14em] text-ink hover:bg-sand"
          >
            Change Outfit
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.05fr_0.95fr]">
        {/* Left: Reference Images + Steps */}
        <div className="space-y-8">
          <section className="border border-line bg-ivory p-6">
            <h2 className="font-display text-2xl text-ink">1. Download product images</h2>
            <p className="mt-1 text-xs text-taupe">
              Save these reference images to attach alongside your personal photo.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {selectedProduct.images.map((url, idx) => (
                <div key={`${url}-${idx}`} className="group relative aspect-[3/4] overflow-hidden bg-sand">
                  <EditorialImage src={url} alt={`${selectedProduct.name} ref ${idx + 1}`} className="h-full w-full" />
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await downloadImageViaBlob(url, `${slugify(selectedProduct.name)}-${idx + 1}.jpg`)
                        showToast(`Downloaded image ${idx + 1}`, 'success')
                      } catch {
                        window.open(url, '_blank', 'noopener,noreferrer')
                      }
                    }}
                    className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 bg-ivory/95 px-2.5 py-1.5 text-[10px] uppercase tracking-[0.12em] text-ink shadow cursor-pointer"
                  >
                    <Download size={12} /> Save
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={handleDownloadAll}
              disabled={downloading}
              className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 bg-ink text-[11px] uppercase tracking-[0.16em] text-ivory hover:bg-espresso disabled:opacity-60 cursor-pointer"
            >
              <Download size={15} />
              {downloading ? 'Preparing Downloads…' : 'Download All Product Images'}
            </button>
          </section>

          <section className="border border-line bg-ivory p-6">
            <h2 className="font-display text-2xl text-ink">2. Step-by-step instructions</h2>
            <ol className="mt-4 space-y-3 text-sm leading-relaxed text-espresso/85">
              <li className="flex gap-3">
                <span className="grid h-6 w-6 shrink-0 place-items-center bg-sand text-xs font-medium text-ink">1</span>
                <span>Take or choose a well-lit, front-facing personal photo with your upper or full body visible.</span>
              </li>
              <li className="flex gap-3">
                <span className="grid h-6 w-6 shrink-0 place-items-center bg-sand text-xs font-medium text-ink">2</span>
                <span>Download the product reference image(s) above.</span>
              </li>
              <li className="flex gap-3">
                <span className="grid h-6 w-6 shrink-0 place-items-center bg-sand text-xs font-medium text-ink">3</span>
                <span>Open your preferred external AI image tool below and upload both your photo and the outfit images.</span>
              </li>
              <li className="flex gap-3">
                <span className="grid h-6 w-6 shrink-0 place-items-center bg-sand text-xs font-medium text-ink">4</span>
                <span>Paste the ready-made prompt from the right panel and generate your preview.</span>
              </li>
            </ol>

            <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {AI_TOOLS.map((tool) => (
                <a
                  key={tool.name}
                  href={tool.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col justify-between border border-line bg-cream p-3.5 transition hover:border-ink"
                >
                  <div>
                    <p className="flex items-center justify-between text-xs font-medium text-ink">
                      {tool.name}
                      <ExternalLink size={12} className="text-taupe" />
                    </p>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-taupe">{tool.note}</p>
                  </div>
                </a>
              ))}
            </div>
          </section>
        </div>

        {/* Right: Dynamic Prompt Builder */}
        <aside className="h-max border border-line bg-ivory p-6 sm:p-8 lg:sticky lg:top-[96px]">
          <h2 className="font-display text-3xl text-ink">3. Ready-made prompt</h2>
          <p className="mt-1 text-xs text-taupe">
            Customize colour, fit reference, or lighting ambience to update the prompt instantly.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {selectedProduct.colours.length > 0 && (
              <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
                Garment Colour
                <select
                  value={colour}
                  onChange={(e) => setColour(e.target.value)}
                  className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink focus:border-ink focus:outline-none"
                >
                  {selectedProduct.colours.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </label>
            )}
            {selectedProduct.sizes.length > 0 && (
              <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
                Size Reference
                <select
                  value={sizeNote}
                  onChange={(e) => setSizeNote(e.target.value)}
                  className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink focus:border-ink focus:outline-none"
                >
                  {selectedProduct.sizes.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </label>
            )}
          </div>

          <div className="mt-4">
            <span className="mb-2 block text-[10px] uppercase tracking-[0.14em] text-taupe">
              Background &amp; Lighting Preset
            </span>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {(['editorial', 'studio', 'festive', 'street'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setSceneStyle(mode)}
                  aria-pressed={sceneStyle === mode}
                  className={`border py-2 text-[10px] uppercase tracking-[0.14em] cursor-pointer ${
                    sceneStyle === mode
                      ? 'border-ink bg-ink text-ivory'
                      : 'border-line bg-cream text-ink hover:border-ink'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <textarea
            readOnly
            aria-label="Generated try-on prompt"
            value={generatedPrompt}
            rows={12}
            className="mt-5 w-full resize-y border border-line bg-cream p-4 text-xs leading-relaxed text-ink focus:border-ink focus:outline-none"
          />

          <button
            type="button"
            onClick={handleCopy}
            className="mt-3 inline-flex h-12 w-full items-center justify-center gap-2 bg-ink text-[11px] font-medium uppercase tracking-[0.16em] text-ivory transition hover:bg-espresso cursor-pointer"
          >
            {copied ? <Check size={16} /> : <Copy size={16} />}
            {copied ? 'Prompt Copied!' : 'Copy Ready-Made Prompt'}
          </button>

          <p className="mt-4 flex items-center gap-2 text-[11px] text-taupe">
            <Lock size={13} className="shrink-0 text-champagne-deep" />
            Privacy guarantee: Personal photos are never uploaded, processed, or stored by StyleLoop.
          </p>
        </aside>
      </div>
    </main>
  )
}
