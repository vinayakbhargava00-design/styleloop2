import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) as string | undefined

export const isSupabaseConfigured = Boolean(
  url &&
  anonKey &&
  /^https?:\/\//i.test(url) &&
  !url.includes('YOUR_PROJECT_REF'),
)

const REMEMBER_KEY = 'styleloop-remember-session'

export function setRememberSession(remember: boolean): void {
  try {
    if (remember) {
      localStorage.setItem(REMEMBER_KEY, '1')
    } else {
      localStorage.setItem(REMEMBER_KEY, '0')
    }
  } catch {
    // Ignore storage issues
  }
}

export function getRememberSession(): boolean {
  try {
    const val = localStorage.getItem(REMEMBER_KEY)
    return val !== '0'
  } catch {
    return true
  }
}

// Dynamic auth storage adapter: uses localStorage when "Remember session" is checked,
// otherwise sessionStorage so closing the browser expires the admin session automatically.
const dynamicAuthStorage = {
  getItem: (key: string): string | null => {
    try {
      return localStorage.getItem(key) ?? sessionStorage.getItem(key)
    } catch {
      return null
    }
  },
  setItem: (key: string, value: string): void => {
    try {
      if (getRememberSession()) {
        sessionStorage.removeItem(key)
        localStorage.setItem(key, value)
      } else {
        localStorage.removeItem(key)
        sessionStorage.setItem(key, value)
      }
    } catch {
      // Ignore storage quota issues
    }
  },
  removeItem: (key: string): void => {
    try {
      localStorage.removeItem(key)
      sessionStorage.removeItem(key)
    } catch {
      // Ignore storage issues
    }
  },
}

export const supabase = isSupabaseConfigured
  ? createClient(url!, anonKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storage: dynamicAuthStorage,
      },
    })
  : null

export const MEDIA_BUCKET = 'styleloop-media'
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024 // 5 MB

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_MIME.has(file.type)) {
    return 'Only JPG, PNG, WebP, or AVIF images are allowed.'
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return 'Image must be 5 MB or smaller.'
  }
  return null
}

export async function uploadMediaFile(
  file: File,
  folder: 'products' | 'banners' | 'categories' = 'products',
): Promise<string> {
  if (!supabase) {
    throw new Error('Supabase Storage is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.')
  }
  const validationError = validateImageFile(file)
  if (validationError) {
    throw new Error(validationError)
  }

  const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg'
  const uniqueName = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 9)}.${ext}`

  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(uniqueName, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type,
  })
  if (error) {
    throw new Error(error.message || 'Image upload failed.')
  }

  const { data } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(uniqueName)
  return data.publicUrl
}
