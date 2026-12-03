/**
 * Best-effort cold-start nudge for a sleeping Render free-tier backend.
 *
 * Primary keep-alive is the Vercel Schedule (`render-keepalive` in vercel.json),
 * which pings `/health` about every 15 minutes. This module only fires once when
 * the SPA loads so a visitor can start spin-up immediately if the service slept
 * between schedule runs (Hobby schedules use a 15-minute jitter window).
 */

import { API_URL, isApiConfigured } from './env'

const HEALTH_PATH = '/health'
const PING_TIMEOUT_MS = 25_000

let started = false

/** Fire-and-forget GET /health when the SPA boots. Safe to call multiple times. */
export function startBackendWake(): void {
  if (started || !isApiConfigured || typeof window === 'undefined') return
  started = true

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), PING_TIMEOUT_MS)

  void fetch(`${API_URL}${HEALTH_PATH}`, {
    method: 'GET',
    cache: 'no-store',
    signal: controller.signal,
  }).finally(() => clearTimeout(timer))
}
