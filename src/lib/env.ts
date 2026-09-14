/**
 * Frontend environment — all URLs and ports come from `.env.local` / Vercel env vars.
 * Do not hardcode localhost or deployment URLs in application code.
 */

function readEnv(key: string): string | undefined {
  const raw = import.meta.env[key as keyof ImportMetaEnv]
  if (typeof raw !== 'string') return undefined
  const trimmed = raw.trim()
  if (!trimmed || trimmed.includes('your-')) return undefined
  return trimmed
}

function stripTrailingSlash(value: string): string {
  return value.replace(/\/$/, '')
}

/** FastAPI backend base URL (VITE_API_URL). Empty when unset. */
export const API_URL = stripTrailingSlash(readEnv('VITE_API_URL') ?? '')

export const isApiConfigured = Boolean(API_URL)

/** Public frontend origin for auth redirects when `window` is unavailable (VITE_SITE_URL). */
export const SITE_URL = readEnv('VITE_SITE_URL') ? stripTrailingSlash(readEnv('VITE_SITE_URL')!) : undefined
