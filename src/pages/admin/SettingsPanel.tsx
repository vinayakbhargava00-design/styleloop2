import { useEffect, useState } from 'react'
import { Loader2, Save, Upload } from 'lucide-react'
import { useStore } from '../../context/StoreContext'
import {
  type AdminProfile,
  logAdminActivity,
  saveSiteSettings,
} from '../../lib/catalog'
import { uploadMediaFile } from '../../lib/supabase'
import type { SiteSettings } from '../../types'
import { SecurityPanel } from './SecurityPanel'

interface SettingsPanelProps {
  admin: AdminProfile
  onToast: (msg: string, tone?: 'success' | 'error' | 'info') => void
}

export function SettingsPanel({ admin, onToast }: SettingsPanelProps) {
  const { siteSettings, refreshCatalog } = useStore()
  const [form, setForm] = useState<SiteSettings>(siteSettings)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    setForm(siteSettings)
  }, [siteSettings])

  const handleHeroUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const url = await uploadMediaFile(file, 'banners')
      setForm((prev) => ({ ...prev, heroImageUrl: url }))
      onToast('Hero banner uploaded', 'success')
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Upload failed', 'error')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      await saveSiteSettings(form, admin.userId)
      await logAdminActivity(admin, {
        action: 'settings_updated',
        entityType: 'settings',
        entityId: 'default',
        entityLabel: 'Website Settings',
      })
      await refreshCatalog()
      onToast('Website settings saved live!', 'success')
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to save settings', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-12">
      {/* Website Management Settings */}
      <form onSubmit={handleSaveSettings} className="space-y-5 max-w-3xl">
        <div className="border-b border-line pb-4">
          <h2 className="font-display text-3xl text-ink">Website Settings</h2>
          <p className="text-xs text-taupe">
            Update the announcement bar, homepage hero banner, affiliate disclosure, and default AI
            importer copy tone — live without redeployment.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe sm:col-span-2">
            Top Announcement Bar Text
            <input
              value={form.announcementText}
              onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
              className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink"
            />
          </label>
          <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
            Announcement Link
            <input
              value={form.announcementLink}
              onChange={(e) => setForm({ ...form, announcementLink: e.target.value })}
              placeholder="/festive"
              className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink"
            />
          </label>
          <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
            Default AI Copy Tone
            <select
              value={form.defaultAiTone}
              onChange={(e) =>
                setForm({ ...form, defaultAiTone: e.target.value as SiteSettings['defaultAiTone'] })
              }
              className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink"
            >
              <option value="gen-z">Gen-Z Fashion</option>
              <option value="editorial">Editorial Luxury</option>
              <option value="minimal">Minimalist</option>
            </select>
          </label>
          <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe sm:col-span-2">
            Hero Kicker
            <input
              value={form.heroKicker}
              onChange={(e) => setForm({ ...form, heroKicker: e.target.value })}
              className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink"
            />
          </label>
          <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe sm:col-span-2">
            Hero Title (use Enter for line break)
            <textarea
              rows={2}
              value={form.heroTitle}
              onChange={(e) => setForm({ ...form, heroTitle: e.target.value })}
              className="mt-1 w-full border border-line bg-cream p-3 text-sm text-ink"
            />
          </label>
          <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe sm:col-span-2">
            Hero Description
            <textarea
              rows={3}
              value={form.heroDescription}
              onChange={(e) => setForm({ ...form, heroDescription: e.target.value })}
              className="mt-1 w-full border border-line bg-cream p-3 text-xs text-ink"
            />
          </label>
          <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe sm:col-span-2">
            Hero Background Image URL
            <div className="mt-1 flex gap-2">
              <input
                type="url"
                value={form.heroImageUrl}
                onChange={(e) => setForm({ ...form, heroImageUrl: e.target.value })}
                className="h-10 flex-1 border border-line bg-cream px-3 text-xs text-ink"
              />
              <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 border border-ink bg-ivory px-3 text-[10px] uppercase tracking-[0.12em]">
                <Upload size={12} /> {uploading ? 'Uploading…' : 'Upload'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={handleHeroUpload}
                  className="visually-hidden"
                />
              </label>
            </div>
          </label>
          <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe sm:col-span-2">
            Affiliate Disclosure Notice
            <textarea
              rows={2}
              value={form.affiliateDisclosure}
              onChange={(e) => setForm({ ...form, affiliateDisclosure: e.target.value })}
              className="mt-1 w-full border border-line bg-cream p-3 text-xs text-ink"
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-11 items-center gap-2 bg-ink px-7 text-[11px] font-medium uppercase tracking-[0.16em] text-ivory hover:bg-espresso disabled:opacity-60 cursor-pointer"
        >
          {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
          {saving ? 'Saving…' : 'Save Website Settings'}
        </button>
      </form>

      {/* Personal Account Security (Change Password / Reset Email) */}
      <div className="border-t border-line pt-10">
        <SecurityPanel admin={admin} onToast={onToast} />
      </div>
    </div>
  )
}
