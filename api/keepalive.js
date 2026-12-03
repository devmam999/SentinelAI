/**
 * Vercel Schedule target: ping the Render backend so a Free service stays awake.
 *
 * Invoked by the static schedule in vercel.json (`render-keepalive`).
 * Hobby Schedules may run every 15 minutes (15-minute jitter window).
 *
 * Env (Vercel project settings):
 *   BACKEND_URL or VITE_API_URL — Render base URL, no trailing slash
 *   CRON_SECRET (optional) — if set, require Authorization: Bearer <secret>
 */

function unauthorized(res) {
  res.status(401).json({ ok: false, error: 'Unauthorized' })
}

function authorize(req) {
  const secret = process.env.CRON_SECRET
  if (!secret) return true
  const header = req.headers.authorization || ''
  return header === `Bearer ${secret}`
}

module.exports = async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST')
    res.status(405).json({ ok: false, error: 'Method not allowed' })
    return
  }

  if (!authorize(req)) {
    unauthorized(res)
    return
  }

  const backend = (process.env.BACKEND_URL || process.env.VITE_API_URL || '').replace(/\/$/, '')
  if (!backend) {
    res.status(500).json({
      ok: false,
      error: 'Set BACKEND_URL or VITE_API_URL in Vercel environment variables.',
    })
    return
  }

  const healthUrl = `${backend}/health`
  const controller = new AbortController()
  // Render free cold start can take ~60s; leave headroom under Vercel function limits.
  const timer = setTimeout(() => controller.abort(), 50_000)

  try {
    const upstream = await fetch(healthUrl, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    })
    const bodyText = await upstream.text()
    let health = bodyText
    try {
      health = JSON.parse(bodyText)
    } catch {
      // keep raw text
    }

    res.status(upstream.ok ? 200 : 502).json({
      ok: upstream.ok,
      upstream_status: upstream.status,
      health,
    })
  } catch (err) {
    res.status(502).json({
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    })
  } finally {
    clearTimeout(timer)
  }
}
