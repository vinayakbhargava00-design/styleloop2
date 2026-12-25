import { useCallback, useEffect, useMemo, useState } from 'react'
import { Download, RefreshCw, Search } from 'lucide-react'
import { fetchActivityLogs } from '../../lib/catalog'
import { downloadCsv } from '../../lib/format'
import type { AdminActivityLog } from '../../types'

const ACTION_LABELS: Record<string, string> = {
  product_imported: 'Product Imported',
  product_published: 'Product Published',
  product_draft_saved: 'Draft Saved',
  product_edited: 'Product Edited',
  product_deleted: 'Product Deleted',
  affiliate_url_updated: 'Affiliate URL Changed',
  category_updated: 'Category Updated',
  banner_updated: 'Banner / Campaign Updated',
  admin_invited: 'Admin Invited',
  admin_edited: 'Admin Edited',
  admin_suspended: 'Admin Suspended',
  admin_reactivated: 'Admin Reactivated',
  admin_removed: 'Admin Removed',
  settings_updated: 'Settings Updated',
}

export function ActivityLogsPanel() {
  const [logs, setLogs] = useState<AdminActivityLog[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionFilter, setActionFilter] = useState('all')
  const [search, setSearch] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await fetchActivityLogs(250)
      setLogs(data)
    } catch (err) {
      setError(
        err instanceof Error
          ? `${err.message} (Run supabase/migrations/005_automation_and_team.sql if not applied yet.)`
          : 'Could not load activity logs.',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return logs.filter((log) => {
      if (actionFilter !== 'all' && log.action !== actionFilter) return false
      if (!q) return true
      return (
        log.adminName.toLowerCase().includes(q) ||
        log.adminEmail.toLowerCase().includes(q) ||
        log.entityLabel.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q)
      )
    })
  }, [logs, actionFilter, search])

  const handleExport = () => {
    downloadCsv('styleloop-activity-logs.csv', [
      ['Timestamp', 'Admin Name', 'Admin Email', 'Action', 'Entity Type', 'Target'],
      ...filtered.map((l) => [
        l.createdAt,
        l.adminName,
        l.adminEmail,
        l.action,
        l.entityType,
        l.entityLabel,
      ]),
    ])
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <div>
          <h2 className="font-display text-3xl text-ink">Activity Logs</h2>
          <p className="text-xs text-taupe">
            Append-only audit trail recording imports, publishes, edits, affiliate changes, and
            team management actions.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={load}
            className="inline-flex h-9 items-center gap-1.5 border border-line bg-cream px-3 text-[10px] uppercase tracking-[0.14em] text-ink hover:border-ink cursor-pointer"
          >
            <RefreshCw size={12} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={handleExport}
            className="inline-flex h-9 items-center gap-1.5 border border-ink bg-ivory px-3 text-[10px] uppercase tracking-[0.14em] text-ink disabled:opacity-40 cursor-pointer"
          >
            <Download size={12} /> Export CSV
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <label className="relative flex h-10 flex-1 min-w-[200px] items-center border border-line bg-cream px-3">
          <Search size={14} className="text-taupe" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search admin, product, or action…"
            className="w-full bg-transparent px-2.5 text-xs focus:outline-none"
          />
        </label>
        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="h-10 border border-line bg-cream px-3 text-xs text-ink"
        >
          <option value="all">All Actions ({logs.length})</option>
          {Object.entries(ACTION_LABELS).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
      </div>

      {error && (
        <div role="alert" className="border border-[#9b2d2d] bg-[#f8ecec] p-4 text-xs text-[#7c2727]">
          {error}
        </div>
      )}

      <div tabIndex={0} role="region" aria-label="Activity audit log table" className="sl-table-region border border-line bg-ivory">
        <table className="sl-table sl-table-stack text-xs">
          <thead>
            <tr className="border-b border-line bg-cream text-[10px] uppercase tracking-[0.14em] text-taupe">
              <th className="px-4 py-3 text-left">Timestamp</th>
              <th className="px-4 py-3 text-left">Administrator</th>
              <th className="px-4 py-3 text-left">Action</th>
              <th className="px-4 py-3 text-left">Target</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line/70">
            {loading ? (
              <tr>
                <td colSpan={4} className="px-4 py-10 text-center text-taupe">
                  Loading audit logs…
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-10 text-center text-taupe">
                  No activity recorded yet. Imports, product publishes, edits, and team actions will
                  appear here automatically.
                </td>
              </tr>
            ) : (
              filtered.map((log) => (
                <tr key={log.id}>
                  <td className="whitespace-nowrap px-4 py-3 text-taupe" data-label="Time">
                    {new Date(log.createdAt).toLocaleString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>
                  <th className="px-4 py-3 text-ink">
                    {log.adminName}
                    <p className="text-[10px] font-normal text-taupe">{log.adminEmail}</p>
                  </th>
                  <td className="px-4 py-3" data-label="Action">
                    <span className="border border-line bg-cream px-2 py-0.5 text-[10px] uppercase tracking-[0.12em] text-ink">
                      {ACTION_LABELS[log.action] || log.action}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-espresso" data-label="Target">
                    {log.entityLabel || log.entityType}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
