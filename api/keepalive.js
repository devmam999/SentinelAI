/**
 * Vercel Schedule target: ping the Render backend so a Free service stays awake.
 *
 * Invoked by the static schedule in vercel.json (`render-keepalive`).
 * Hobby Schedules may run every 15 minutes (15-minute jitter window).
 *
 * Must use ESM exports — root package.json has `"type": "module"`.
 *
 * Env (Vercel project settings):
 *   BACKEND_URL or VITE_API_URL — Render base URL, no trailing slash
 *   CRON_SECRET (optional) — if set, require Authorization: Bearer <secret>
 */

function authorize(request) {
  const secret = process.env.CRON_SECRET
  if (!secret) return true
  const header = request.headers.get('authorization') || ''
  return header === `Bearer ${secret}`
}

async function handle(request) {
  if (!authorize(request)) {
    return Response.json({ ok: false, error: 'Unauthorized' }, { status: 401 })
  }

  const backend = (process.env.BACKEND_URL || process.env.VITE_API_URL || '').replace(/\/$/, '')
  if (!backend) {
    return Response.json(
      {
        ok: false,
        error: 'Set BACKEND_URL or VITE_API_URL in Vercel environment variables.',
      },
      { status: 500 },
    )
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

    return Response.json(
      {
        ok: upstream.ok,
        upstream_status: upstream.status,
        health,
      },
      { status: upstream.ok ? 200 : 502 },
    )
  } catch (err) {
    return Response.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      },
      { status: 502 },
    )
  } finally {
    clearTimeout(timer)
  }
}

export function GET(request) {
  return handle(request)
}

export function POST(request) {
  return handle(request)
}
