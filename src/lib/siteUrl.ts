/**
 * Public site origin for Supabase auth email links.
 *
 * Prefer the live browser origin so confirmation links match where the user signed up.
 * Falls back to VITE_SITE_URL from `.env.local` when `window` is unavailable.
 */
import { SITE_URL } from './env'

export function getSiteUrl(): string {
  if (typeof window !== 'undefined' && window.location.origin) {
    return window.location.origin
  }

  return SITE_URL ?? ''
}

/** Full URL Supabase should redirect to after email confirmation / auth links. */
export function getAuthRedirectUrl(path = '/auth/callback'): string {
  const base = getSiteUrl()
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  return base ? `${base}${normalizedPath}` : normalizedPath
}
