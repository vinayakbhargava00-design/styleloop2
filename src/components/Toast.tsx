import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react'
import { useStore } from '../context/StoreContext'

export function ToastRegion() {
  const { toasts, dismissToast } = useStore()
  if (toasts.length === 0) return null

  return (
    <div
      className="pointer-events-none fixed bottom-20 right-4 z-[100] flex max-w-sm flex-col gap-2 lg:bottom-5 lg:right-5"
      aria-live="polite"
      aria-atomic="true"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.tone === 'success'
            ? CheckCircle2
            : toast.tone === 'error'
              ? AlertCircle
              : Info
        const border =
          toast.tone === 'success'
            ? 'border-champagne-deep'
            : toast.tone === 'error'
              ? 'border-[#9b2d2d]'
              : 'border-ink/20'

        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-center gap-3 border ${border} bg-ivory px-4 py-3 text-sm text-ink shadow-lg animate-fade-up`}
          >
            <Icon size={16} className={toast.tone === 'error' ? 'text-[#9b2d2d]' : 'text-champagne-deep'} />
            <span className="flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="p-1 text-taupe hover:text-ink"
              aria-label="Dismiss notification"
            >
              <X size={14} />
            </button>
          </div>
        )
      })}
    </div>
  )
}
