/** Active ISO 4217 currency codes: every country's currency, not only the ones a rate service lists. */
export const CURRENCY_CODES = [
  'AED', 'AFN', 'ALL', 'AMD', 'ANG', 'AOA', 'ARS', 'AUD', 'AWG', 'AZN', 'BAM', 'BBD', 'BDT', 'BGN', 'BHD', 'BIF',
  'BMD', 'BND', 'BOB', 'BRL', 'BSD', 'BTN', 'BWP', 'BYN', 'BZD', 'CAD', 'CDF', 'CHF', 'CLP', 'CNY', 'COP', 'CRC',
  'CUP', 'CVE', 'CZK', 'DJF', 'DKK', 'DOP', 'DZD', 'EGP', 'ERN', 'ETB', 'EUR', 'FJD', 'FKP', 'GBP', 'GEL', 'GHS',
  'GIP', 'GMD', 'GNF', 'GTQ', 'GYD', 'HKD', 'HNL', 'HTG', 'HUF', 'IDR', 'ILS', 'INR', 'IQD', 'IRR', 'ISK', 'JMD',
  'JOD', 'JPY', 'KES', 'KGS', 'KHR', 'KMF', 'KPW', 'KRW', 'KWD', 'KYD', 'KZT', 'LAK', 'LBP', 'LKR', 'LRD', 'LSL',
  'LYD', 'MAD', 'MDL', 'MGA', 'MKD', 'MMK', 'MNT', 'MOP', 'MRU', 'MUR', 'MVR', 'MWK', 'MXN', 'MYR', 'MZN', 'NAD',
  'NGN', 'NIO', 'NOK', 'NPR', 'NZD', 'OMR', 'PAB', 'PEN', 'PGK', 'PHP', 'PKR', 'PLN', 'PYG', 'QAR', 'RON', 'RSD',
  'RUB', 'RWF', 'SAR', 'SBD', 'SCR', 'SDG', 'SEK', 'SGD', 'SHP', 'SLE', 'SOS', 'SRD', 'SSP', 'STN', 'SYP', 'SZL',
  'THB', 'TJS', 'TMT', 'TND', 'TOP', 'TRY', 'TTD', 'TWD', 'TZS', 'UAH', 'UGX', 'USD', 'UYU', 'UZS', 'VES', 'VND',
  'VUV', 'WST', 'XAF', 'XCD', 'XOF', 'XPF', 'YER', 'ZAR', 'ZMW', 'ZWG',
] as const

const CODE_SET: ReadonlySet<string> = new Set(CURRENCY_CODES)

export function isCurrencyCode(value: string | null | undefined): value is string {
  return !!value && CODE_SET.has(value.toUpperCase())
}

/** Symbols that name exactly one currency. "$" and "¥" are left out on purpose: they are ambiguous. */
const UNAMBIGUOUS_SYMBOLS: Array<[RegExp, string]> = [
  [/\bRp\.?/, 'IDR'],
  [/₹/, 'INR'],
  [/€/, 'EUR'],
  [/£/, 'GBP'],
  [/₩/, 'KRW'],
  [/₫/, 'VND'],
  [/฿/, 'THB'],
  [/₱/, 'PHP'],
  [/₦/, 'NGN'],
  [/₺/, 'TRY'],
]

/** Finds a currency in a line such as "IDR 65,420,000", "65,420,000 IDR", "Rp 65.420.000" or "₹ 3,80,400". */
export function detectCurrency(text: string): string | null {
  const upper = text.toUpperCase()
  // A code written right next to the amount is the strongest signal ("ALL" or "TRY" can also be plain words).
  for (const match of upper.matchAll(/\b([A-Z]{3})\s*[\d█*]|[\d█*]\s*([A-Z]{3})\b/g)) {
    const code = match[1] ?? match[2]
    if (CODE_SET.has(code)) return code
  }
  for (const [pattern, code] of UNAMBIGUOUS_SYMBOLS) {
    if (pattern.test(text)) return code
  }
  for (const token of upper.match(/\b[A-Z]{3}\b/g) ?? []) {
    if (CODE_SET.has(token)) return token
  }
  return null
}

const nameCache = new Map<string, Intl.DisplayNames>()

export function currencyName(code: string, locale: string): string {
  let names = nameCache.get(locale)
  if (!names) {
    names = new Intl.DisplayNames([locale], { type: 'currency' })
    nameCache.set(locale, names)
  }
  return names.of(code) ?? code
}

/**
 * Reads the first amount in a text, whatever the local grouping: "65,420,000", "65.420.000,50",
 * "3,80,400" or "1 500.25". A separator followed by one or two digits at the end is the decimal
 * point; every other separator is a thousands mark.
 */
export function parseAmount(text: string): number | null {
  const token = /\d[\d.,\s]*/.exec(text)?.[0].replace(/\s/g, '').replace(/[.,]+$/, '')
  if (!token) return null
  const lastSeparator = Math.max(token.lastIndexOf('.'), token.lastIndexOf(','))
  const tail = lastSeparator >= 0 ? token.slice(lastSeparator + 1) : ''
  const decimal = lastSeparator >= 0 && tail.length <= 2
  const whole = (decimal ? token.slice(0, lastSeparator) : token).replace(/[.,]/g, '')
  const value = Number(decimal ? `${whole}.${tail}` : whole)
  return Number.isFinite(value) ? value : null
}
