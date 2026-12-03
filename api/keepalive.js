/**
 * Vercel Cron / manual keep-alive for the Render backend.
 *
 * Hits GET {BACKEND_URL|/VITE_API_URL}/health so a Free Render service does not
 * idle-spin down. Schedule via vercel.json `crons` (Pro for sub-hourly; Hobby
 * is limited). The SPA also warms the backend on page load (src/lib/backendWake.ts).
 */

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    res.status(405).json({ ok: false, error: 'Method not allowed' })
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
  const timer = setTimeout(() => controller.abort(), 50_000)

  try {
    const upstream = await fetch(healthUrl, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    })
    const bodyText = await upstream.text()
    let body = bodyText
    try {
      body = JSON.parse(bodyText)
    } catch {
      // keep raw text
    }

    res.status(upstream.ok ? 200 : 502).json({
      ok: upstream.ok,
      upstream_status: upstream.status,
      health: body,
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
