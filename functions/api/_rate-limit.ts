const WINDOW_SECONDS = 600
export const MAX_READS_PER_WINDOW = 12

/**
 * Fixed window counter per client IP, kept in the Cloudflare edge cache of the data centre that
 * serves the request. It is approximate by design (no cross region sync) but needs no extra
 * service, has no daily write quota, and is enough to stop one client from draining the AI budget.
 */
export async function takeRead(request: Request, cache: Cache, now = Date.now()) {
  const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown'
  const seconds = Math.floor(now / 1000)
  const window = Math.floor(seconds / WINDOW_SECONDS)
  const key = new Request(`https://rate-limit.invalid/${encodeURIComponent(ip)}/${window}`)

  const hit = await cache.match(key)
  const used = hit ? Number(await hit.text()) : 0
  if (used >= MAX_READS_PER_WINDOW) {
    return { allowed: false, retryAfterSeconds: (window + 1) * WINDOW_SECONDS - seconds }
  }

  await cache.put(
    key,
    new Response(String(used + 1), { headers: { 'Cache-Control': `max-age=${WINDOW_SECONDS}` } }),
  )
  return { allowed: true, retryAfterSeconds: 0 }
}
