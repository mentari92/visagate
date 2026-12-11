import type { FxQuote } from './schemas'

// Conservative fallback reference rates used ONLY if frankfurter.dev is unreachable
// and explicitly flagged as degraded = true so the user sees recovery state.
const FALLBACK_TO_EUR: Record<string, number> = {
  EUR: 1,
  USD: 0.92,
  GBP: 1.17,
  INR: 0.011,
  IDR: 0.000058,
  SGD: 0.69,
  AUD: 0.6,
  JPY: 0.0061,
}

export interface FxLookupOptions {
  simulateFailure?: boolean
  fetchImpl?: typeof fetch
}

export async function convertCurrency(
  amount: number,
  fromCurrency: string,
  toCurrency: string,
  options: FxLookupOptions = {},
): Promise<FxQuote> {
  const from = fromCurrency.trim().toUpperCase()
  const to = toCurrency.trim().toUpperCase()

  if (from === to) {
    return {
      from,
      to,
      rate: 1,
      date: new Date().toISOString().slice(0, 10),
      source: 'same-currency',
      originalAmount: amount,
      convertedAmount: round2(amount),
      degraded: false,
    }
  }

  const doFetch = options.fetchImpl ?? fetch

  try {
    if (options.simulateFailure) {
      throw new Error('Simulated frankfurter.dev network timeout')
    }

    // Ask the API to convert the amount: the quoted unit rate is rounded to ~4 significant
    // digits (INR->EUR comes back as 0.01), which is too coarse to multiply by a balance.
    const url = `https://api.frankfurter.dev/v1/latest?amount=${encodeURIComponent(String(amount))}&base=${encodeURIComponent(from)}&symbols=${encodeURIComponent(to)}`
    const response = await doFetch(url, {
      headers: { Accept: 'application/json' },
    })

    if (!response.ok) {
      throw new Error(`FX API HTTP ${response.status}`)
    }

    const data = (await response.json()) as {
      date?: string
      rates?: Record<string, number>
    }

    const converted = data.rates?.[to]
    if (typeof converted !== 'number' || !Number.isFinite(converted) || converted < 0) {
      throw new Error(`Rate ${from}->${to} missing from FX response`)
    }

    return {
      from,
      to,
      rate: amount > 0 ? Number((converted / amount).toPrecision(6)) : 0,
      date: data.date ?? new Date().toISOString().slice(0, 10),
      source: 'frankfurter.dev',
      originalAmount: amount,
      convertedAmount: round2(converted),
      degraded: false,
    }
  } catch (err) {
    // Graceful recovery: compute approximate conversion via reference table and mark degraded
    const fromInEur = FALLBACK_TO_EUR[from]
    const toInEur = FALLBACK_TO_EUR[to]
    if (fromInEur && toInEur) {
      const rate = fromInEur / toInEur
      return {
        from,
        to,
        rate: Number(rate.toFixed(6)),
        date: new Date().toISOString().slice(0, 10),
        source: 'reference-fallback',
        originalAmount: amount,
        convertedAmount: round2(amount * rate),
        degraded: true,
        warning: `The exchange rate service was unavailable (${err instanceof Error ? err.message : 'network error'}). A backup reference rate was used, so check the live rate before you submit.`,
      }
    }

    throw new Error(
      `Currency conversion failed for ${from}->${to}: ${err instanceof Error ? err.message : String(err)}`,
    )
  }
}

function round2(n: number): number {
  return Math.round(n * 100) / 100
}
