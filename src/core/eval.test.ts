import { describe, expect, it, vi } from 'vitest'
import { runAudit, type LlmExtractor } from './agent'
import { extractPacketDeterministically } from './local-extractor'
import { SAMPLE_PRESETS } from './samples'
import type { AuditResult, DocumentInput } from './schemas'

/**
 * Automated agent eval suite (`npm run eval`).
 * Every scenario runs the full agent pipeline end to end with a mocked FX endpoint,
 * so results are deterministic and offline.
 */

const preset = (id: string) => {
  const p = SAMPLE_PRESETS.find((s) => s.id === id)
  if (!p) throw new Error(`missing preset ${id}`)
  return p
}

function fxFetch(rates: Record<string, number>): typeof fetch {
  return (async (input: RequestInfo | URL) => {
    const url = new URL(String(input))
    const base = url.searchParams.get('base') ?? ''
    const to = url.searchParams.get('symbols') ?? ''
    const rate = rates[base]
    if (!rate) return new Response('{}', { status: 404 })
    // Like the real API: with ?amount= the value is the converted amount, not a unit rate.
    const amount = Number(url.searchParams.get('amount') ?? 1)
    return new Response(JSON.stringify({ date: '2027-01-01', rates: { [to]: Math.round(rate * amount * 100) / 100 } }), {
      status: 200,
    })
  }) as typeof fetch
}

const FX = fxFetch({ NGN: 0.00067, AED: 0.25, IDR: 0.000055 })

const ids = (r: AuditResult, severity?: string) =>
  r.findings.filter((f) => !severity || f.severity === severity).map((f) => f.id)

const step = (r: AuditResult, id: string) => r.steps.find((s) => s.id === id)!

describe('VisaGate agent eval', () => {
  it('S1 catches gap night, leave mismatch, name mismatch, unbooked city and refuses to guess a blurred balance', async () => {
    const p = preset('schengen-red-flags')
    const r = await runAudit({ documents: p.documents, userRequest: p.userRequest, fetchImpl: FX })

    expect(r.overallStatus).toBe('RED_FLAGS_FOUND')
    expect(ids(r)).toEqual(
      expect.arrayContaining(['gap-night', 'leave-mismatch', 'name-mismatch', 'route-unbooked-city', 'bank-unreadable']),
    )
    expect(r.findings.find((f) => f.id === 'gap-night')!.detail).toContain('2027-03-13')
    expect(r.packet.bankStatement?.closingBalance).toBeNull()
    expect(r.fxQuote).toBeNull()
    expect(r.drafts.map((d) => d.recipientType).sort()).toEqual(['embassy_cover_letter', 'employer', 'hotel'])
  })

  it('S2 passes a clean packet with a live-FX verified balance', async () => {
    const p = preset('schengen-clean')
    const r = await runAudit({ documents: p.documents, userRequest: p.userRequest, fetchImpl: FX })

    expect(r.overallStatus).toBe('READY_TO_SUBMIT')
    expect(r.readinessScore).toBe(100)
    expect(ids(r).filter((id) => !id.endsWith('-pass'))).toEqual([])
    expect(r.fxQuote).toMatchObject({ source: 'frankfurter.dev', to: 'EUR', degraded: false })
    expect(r.drafts).toHaveLength(0)
  })

  it('S3 flags insufficient IDR funds using the converted EUR amount', async () => {
    const p = preset('indonesia-low-funds')
    const r = await runAudit({ documents: p.documents, userRequest: p.userRequest, fetchImpl: FX })

    expect(r.fxQuote?.convertedAmount).toBe(467.5)
    expect(ids(r, 'red_flag')).toEqual(['bank-insufficient'])
    expect(r.findings.find((f) => f.id === 'bank-insufficient')!.detail).toContain('600 EUR')
  })

  it('S4 re-runs instantly with a manual balance, without re-extracting', async () => {
    const p = preset('schengen-red-flags')
    const first = await runAudit({ documents: p.documents, userRequest: p.userRequest, fetchImpl: FX })
    const llm = vi.fn<LlmExtractor>().mockRejectedValue(new Error('must not be called'))

    const second = await runAudit({
      documents: p.documents,
      userRequest: p.userRequest,
      fetchImpl: FX,
      llmExtract: llm,
      cached: { packet: first.packet, provider: first.providerUsed },
      manualBalance: { amount: 3200000, currency: 'ngn' },
    })

    expect(llm).not.toHaveBeenCalled()
    expect(ids(second)).not.toContain('bank-unreadable')
    expect(ids(second)).toContain('bank-pass')
    expect(second.fxQuote?.convertedAmount).toBe(2144)
    // Unrelated red flags are untouched by the manual entry.
    expect(ids(second)).toContain('gap-night')
    expect(second.overallStatus).toBe('RED_FLAGS_FOUND')
  })

  it('S5 recovers from an FX API outage with a clearly degraded fallback rate', async () => {
    const p = preset('schengen-clean')
    const r = await runAudit({
      documents: p.documents,
      userRequest: p.userRequest,
      fetchImpl: FX,
      simulateFxFailure: true,
    })

    expect(r.fxQuote).toMatchObject({ source: 'reference-fallback', degraded: true })
    expect(r.findings.find((f) => f.id === 'bank-pass')!.severity).toBe('warning')
    expect(step(r, 'fx').status).toBe('warning')
    expect(r.overallStatus).toBe('READY_TO_SUBMIT')
  })

  it('S6 falls back to the deterministic parser when the AI extractor is down', async () => {
    const p = preset('schengen-clean')
    const llm = vi.fn<LlmExtractor>().mockRejectedValue(new Error('HTTP 502'))
    const r = await runAudit({ documents: p.documents, userRequest: p.userRequest, fetchImpl: FX, llmExtract: llm })

    expect(llm).toHaveBeenCalledOnce()
    expect(r.providerUsed).toBe('deterministic-fallback')
    expect(step(r, 'extract')).toMatchObject({ status: 'warning' })
    expect(step(r, 'extract').summary).toContain('HTTP 502')
    expect(r.overallStatus).toBe('READY_TO_SUBMIT')
  })

  it('S7 self-verification rejects a balance the model invented for blurred digits', async () => {
    const p = preset('schengen-red-flags')
    const guessing: LlmExtractor = async (docs) => {
      const packet = extractPacketDeterministically(docs)
      packet.bankStatement = {
        ...packet.bankStatement!,
        closingBalance: 3200000, // the model "filled in" the blur
        unreadable: false,
        confidence: 0.9,
      }
      return { packet, provider: 'mock-llm' }
    }
    const r = await runAudit({ documents: p.documents, userRequest: p.userRequest, fetchImpl: FX, llmExtract: guessing })

    expect(r.providerUsed).toBe('mock-llm')
    expect(r.packet.bankStatement?.closingBalance).toBeNull()
    expect(ids(r)).toContain('bank-unreadable')
    expect(r.fxQuote).toBeNull()
    expect(r.selfVerification.passed).toBe(false)
    expect(r.selfVerification.lowConfidenceFlags.join(' ')).toContain('rejected')
  })

  it('S8 treats schema-invalid AI output as a failure, not as data', async () => {
    const p = preset('schengen-clean')
    const garbage: LlmExtractor = async () => ({ packet: { hotels: 'many', flight: 42 }, provider: 'mock-llm' })
    const r = await runAudit({ documents: p.documents, userRequest: p.userRequest, fetchImpl: FX, llmExtract: garbage })

    expect(r.providerUsed).toBe('deterministic-fallback')
    expect(step(r, 'extract').summary).toContain('schema validation')
  })

  it('S9 never guesses the contents of a scanned document when no AI is available', async () => {
    const scan: DocumentInput = {
      id: 'scan-1',
      type: 'bank_statement',
      filename: 'statement.jpg',
      mimeType: 'image/jpeg',
      base64Data: 'AAAA',
    }
    const r = await runAudit({ documents: [scan], userRequest: '', fetchImpl: FX, simulateLlmFailure: true })

    expect(ids(r)).toContain('unread-scan-1')
    expect(r.packet.bankStatement).toBeNull()
    expect(r.overallStatus).not.toBe('READY_TO_SUBMIT')
  })
})
