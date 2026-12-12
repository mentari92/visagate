import { describe, expect, it } from 'vitest'
import { detectCurrency, isCurrencyCode, parseAmount } from './currencies'

describe('parseAmount', () => {
  it.each([
    ['IDR 8,500,000', 8_500_000],
    ['Rp 8.500.000,00', 8_500_000],
    ['USD 5,800.00', 5800],
    ['INR 3,80,400', 380_400],
    ['NGN 1 250 000.50', 1_250_000.5],
    ['EUR 1.500', 1500],
    ['JPY 450000', 450_000],
  ])('reads %s as %d', (text, expected) => {
    expect(parseAmount(text)).toBe(expected)
  })

  it('returns null when there is no number', () => {
    expect(parseAmount('SCAN BLURRED')).toBeNull()
  })
})

describe('detectCurrency', () => {
  it.each([
    ['IDR 6█,420,000 [SCAN BLURRED]', 'IDR'],
    ['5,800.00 USD', 'USD'],
    ['Rp 8.500.000,00', 'IDR'],
    ['₦ 2,400,000', 'NGN'],
    ['AED 91,000', 'AED'],
  ])('finds the currency in %s', (text, expected) => {
    expect(detectCurrency(text)).toBe(expected)
  })

  it('does not take a plain word such as ALL for a currency when a code sits next to the amount', () => {
    expect(detectCurrency('Balance for ALL accounts: PKR 4,200,000')).toBe('PKR')
  })

  it('returns null for an ambiguous dollar sign', () => {
    expect(detectCurrency('$ 5,800')).toBeNull()
  })
})

describe('isCurrencyCode', () => {
  it('accepts codes from any country and rejects made up ones', () => {
    expect(['NGN', 'vnd', 'AED', 'BDT', 'KES'].every(isCurrencyCode)).toBe(true)
    expect(isCurrencyCode('ABC')).toBe(false)
    expect(isCurrencyCode('')).toBe(false)
  })
})
