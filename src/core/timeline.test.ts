import { describe, expect, it } from 'vitest'
import { extractPacketDeterministically } from './local-extractor'
import { runDeterministicCrossCheck } from './rule-engine'
import { SAMPLE_PRESETS } from './samples'
import { buildTimeline } from './timeline'
import type { FxQuote } from './schemas'

const sample = (id: string) => SAMPLE_PRESETS.find((p) => p.id === id)!

function build(id: string, fx: FxQuote | null = null) {
  const packet = extractPacketDeterministically(sample(id).documents)
  const { findings } = runDeterministicCrossCheck(packet, fx)
  return { packet, findings, model: buildTimeline(packet, findings, fx)! }
}

const lane = (m: NonNullable<ReturnType<typeof buildTimeline>>, id: string) => m.lanes.find((l) => l.id === id)!

describe('packet timeline', () => {
  it('puts the uncovered night, the short leave letter and the unbooked city on the right columns', () => {
    const { model } = build('schengen-red-flags')

    expect(model.days).toHaveLength(10)
    expect(model.days[0]).toBe('2027-03-10')
    expect(model.days[9]).toBe('2027-03-19')

    const gap = lane(model, 'hotels').bars.find((b) => b.kind === 'bad')
    expect(gap).toMatchObject({ from: 3, to: 4, findingId: 'gap-night' })

    const leave = lane(model, 'leave').bars
    expect(leave[0]).toMatchObject({ kind: 'ok', from: 0, to: 7 })
    expect(leave[1]).toMatchObject({ kind: 'bad', from: 7, to: 10, findingId: 'leave-mismatch', text: 'Not covered, 3 days' })

    expect(lane(model, 'cover').bars[0].findingId).toBe('route-unbooked-city')
    expect(lane(model, 'bank').bars[0]).toMatchObject({ kind: 'man', findingId: 'bank-unreadable' })
    expect(lane(model, 'flight').bars.map((b) => [b.from, b.to])).toEqual([[0, 1], [8, 10]])
  })

  it('shows no problem bars for a clean packet', () => {
    const fx: FxQuote = {
      from: 'INR', to: 'EUR', rate: 0.0105, date: '2027-01-01', source: 'frankfurter.dev',
      originalAmount: 485000, convertedAmount: 5092.5, degraded: false,
    }
    const { model } = build('schengen-clean', fx)

    const kinds = model.lanes.flatMap((l) => l.bars.map((b) => b.kind))
    expect(kinds).not.toContain('bad')
    expect(kinds).not.toContain('man')
    expect(model.lanes.flatMap((l) => l.bars).every((b) => !b.findingId)).toBe(true)
  })

  it('marks the bank lane as a problem when the converted balance is under the guideline', () => {
    const fx: FxQuote = {
      from: 'IDR', to: 'EUR', rate: 0.000055, date: '2027-01-01', source: 'frankfurter.dev',
      originalAmount: 8500000, convertedAmount: 467.5, degraded: false,
    }
    const { model } = build('indonesia-low-funds', fx)

    const bank = lane(model, 'bank').bars[0]
    expect(bank).toMatchObject({ kind: 'bad', findingId: 'bank-insufficient' })
    expect(bank.text).toContain('600 EUR')
  })

  it('returns no timeline when the packet has no dates at all', () => {
    const packet = extractPacketDeterministically([])
    expect(buildTimeline(packet, [], null)).toBeNull()
  })
})
