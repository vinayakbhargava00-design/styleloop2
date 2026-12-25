import { supabase } from './supabase'

async function getAccessToken(): Promise<string | null> {
  if (!supabase) return null
  const { data } = await supabase.auth.getSession()
  return data.session?.access_token || null
}

export async function adminApiFetch<T = any>(
  path: string,
  options: { method?: string; body?: unknown } = {},
): Promise<{ ok: boolean; status: number; data: T | null; error: string | null; networkUnavailable?: boolean }> {
  const token = await getAccessToken()
  if (!token) {
    return { ok: false, status: 401, data: null, error: 'You are not signed in.' }
  }

  try {
    const res = await fetch(path, {
      method: options.method || 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    })

    // Vite dev server returns HTML for /api/* when Vercel serverless runtime isn't running
    const contentType = res.headers.get('content-type') || ''
    if (!contentType.includes('application/json')) {
      return {
        ok: false,
        status: res.status,
        data: null,
        error: 'Server API route is unavailable in plain Vite dev mode.',
        networkUnavailable: true,
      }
    }

    const json = (await res.json()) as any
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        data: null,
        error: json?.error || `Request failed (${res.status})`,
      }
    }

    return { ok: true, status: res.status, data: json as T, error: null }
  } catch (err) {
    return {
      ok: false,
      status: 0,
      data: null,
      error: err instanceof Error ? err.message : 'Network error.',
      networkUnavailable: true,
    }
  }
}
