/**
 * Wake a sleeping Render free-tier backend and keep it warm while this tab is open.
 *
 * Render spins Free web services down after ~15 minutes with no inbound traffic.
 * Spin-up takes about a minute. Navigations show Render's loading page, but
 * `fetch()` from the SPA does not — so we ping `/health` with a cold-start budget
 * as soon as the frontend loads, and again before API calls if needed.
 */

import { API_URL, isApiConfigured } from './env'

const HEALTH_PATH = '/health'
/** How long to keep retrying while Render spins up (~60s typical). */
const COLD_START_BUDGET_MS = 90_000
/** Per-attempt fetch timeout (Render can sit on the connection while waking). */
const PING_TIMEOUT_MS = 25_000
/** Must stay under Render's 15-minute idle spindown. */
const KEEP_ALIVE_INTERVAL_MS = 10 * 60 * 1000
const RETRY_GAP_MS = 2_000

let ready = false
let inFlight: Promise<boolean> | null = null
let keepAliveTimer: ReturnType<typeof setInterval> | null = null

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function pingOnce(): Promise<boolean> {
  if (!isApiConfigured) return false

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), PING_TIMEOUT_MS)

  try {
    const res = await fetch(`${API_URL}${HEALTH_PATH}`, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    })
    return res.ok
  } catch {
    return false
  } finally {
    clearTimeout(timer)
  }
}

async function wakeUntilReady(): Promise<boolean> {
  const deadline = Date.now() + COLD_START_BUDGET_MS

  while (Date.now() < deadline) {
    if (await pingOnce()) {
      ready = true
      startSessionKeepAlive()
      return true
    }
    await sleep(RETRY_GAP_MS)
  }

  ready = false
  return false
}

function startSessionKeepAlive(): void {
  if (keepAliveTimer || typeof window === 'undefined') return

  keepAliveTimer = setInterval(() => {
    if (document.visibilityState === 'hidden') return
    void pingOnce().then((ok) => {
      if (!ok) {
        ready = false
        inFlight = null
      }
    })
  }, KEEP_ALIVE_INTERVAL_MS)

  document.addEventListener('visibilitychange', onVisibilityChange)
}

function onVisibilityChange(): void {
  if (document.visibilityState !== 'visible' || !isApiConfigured) return
  // Tab came back — nudge Render in case it slept while we were away.
  ready = false
  inFlight = null
  void ensureBackendReady()
}

/**
 * Fire-and-forget wake as soon as the SPA boots.
 * Safe to call multiple times; concurrent callers share one in-flight attempt.
 */
export function startBackendWake(): void {
  void ensureBackendReady()
}

/**
 * Resolve once `/health` succeeds, or after the cold-start budget expires.
 * Call before user-facing backend work if you need the service up first.
 */
export async function ensureBackendReady(): Promise<boolean> {
  if (!isApiConfigured) return false
  if (ready) return true
  if (inFlight) return inFlight

  inFlight = wakeUntilReady().finally(() => {
    // Allow a later retry if this attempt failed.
    if (!ready) inFlight = null
  })

  return inFlight
}

/** True after a successful health ping in this page session. */
export function isBackendReady(): boolean {
  return ready
}
