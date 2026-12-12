import { describe, expect, it } from 'vitest'
import { convertCurrency } from './fx-tool'

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

/** Routes each request to a handler by URL, and records which hosts were called. */
function router(routes: Record<string, () => Response>) {
  const calls: string[] = []
  const impl = (async (input: RequestInfo | URL) => {
    const url = String(input)
    calls.push(new URL(url).host)
    const key = Object.keys(routes).find((k) => url.includes(k))
    return key ? routes[key]() : new Response('not found', { status: 404 })
  }) as typeof fetch
  return { impl, calls }
}

describe('convertCurrency', () => {
  it('uses frankfurter.dev first and never touches the second source when it answers', async () => {
    const { impl, calls } = router({ 'api.frankfurter.dev': () => json({ date: '2027-01-02', rates: { EUR: 467.5 } }) })

    const quote = await convertCurrency(8_500_000, 'idr', 'eur', { fetchImpl: impl })

    expect(quote).toMatchObject({ source: 'frankfurter.dev', convertedAmount: 467.5, degraded: false })
    expect(calls).toEqual(['api.frankfurter.dev'])
  })

  it('asks a second live source for a currency frankfurter.dev does not list', async () => {
    const { impl, calls } = router({
      'api.frankfurter.dev': () => json({ message: 'not found' }, 404),
      '/currencies/ngn.json': () => json({ date: '2027-01-02', ngn: { eur: 0.00067479458 } }),
    })

    const quote = await convertCurrency(2_400_000, 'NGN', 'EUR', { fetchImpl: impl })

    expect(quote).toMatchObject({ source: 'currency-api', from: 'NGN', to: 'EUR', date: '2027-01-02', degraded: false })
    expect(quote.convertedAmount).toBe(1619.51)
    expect(calls[0]).toBe('api.frankfurter.dev')
  })

  it('tries the mirror when the first host of the second source is down', async () => {
    const { impl, calls } = router({
      'api.frankfurter.dev': () => json({}, 404),
      'cdn.jsdelivr.net': () => json({}, 503),
      'currency-api.pages.dev': () => json({ date: '2027-01-02', aed: { eur: 0.25 } }),
    })

    const quote = await convertCurrency(91_000, 'AED', 'EUR', { fetchImpl: impl })

    expect(quote).toMatchObject({ source: 'currency-api', convertedAmount: 22750 })
    expect(calls).toEqual(['api.frankfurter.dev', 'cdn.jsdelivr.net', 'latest.currency-api.pages.dev'])
  })

  it('fails loudly for a currency no source and no backup table knows', async () => {
    const { impl } = router({})

    await expect(convertCurrency(1000, 'KES', 'EUR', { fetchImpl: impl })).rejects.toThrow(/Currency conversion failed for KES->EUR/)
  })

  it('skips every live source when the outage is simulated', async () => {
    const { impl, calls } = router({ 'api.frankfurter.dev': () => json({ rates: { EUR: 1 } }) })

    const quote = await convertCurrency(100, 'USD', 'EUR', { fetchImpl: impl, simulateFailure: true })

    expect(quote).toMatchObject({ source: 'reference-fallback', degraded: true })
    expect(calls).toEqual([])
  })
})
