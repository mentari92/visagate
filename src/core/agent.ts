import { convertCurrency } from './fx-tool'
import { extractPacketDeterministically } from './local-extractor'
import {
  getRegionGuideline,
  runDeterministicCrossCheck,
  runSelfVerification,
  summarizeFindings,
} from './rule-engine'
import {
  ExtractedPacketSchema,
  type AgentStep,
  type AuditFinding,
  type AuditResult,
  type DestinationRegion,
  type DocumentInput,
  type ExtractedPacket,
  type FxQuote,
} from './schemas'
import { verifyExtractionAgainstSources } from './verify'

export type LlmExtractor = (
  documents: DocumentInput[],
  userRequest: string,
) => Promise<{ packet: unknown; provider: string }>

export interface ManualBalance {
  amount: number
  currency: string
}

export interface AuditOptions {
  documents: DocumentInput[]
  userRequest: string
  /** Undefined = infer from the request / documents. */
  region?: DestinationRegion
  llmExtract?: LlmExtractor
  fetchImpl?: typeof fetch
  simulateFxFailure?: boolean
  simulateLlmFailure?: boolean
  /** Applicant-verified balance that replaces an unreadable / rejected one. */
  manualBalance?: ManualBalance
  /** Reuse a previous extraction (instant re-run, no AI call, no re-upload). */
  cached?: { packet: ExtractedPacket; provider: string }
  onStep?: (steps: AgentStep[]) => void
}

const PLAN: Array<Pick<AgentStep, 'id' | 'label' | 'tool' | 'reason'>> = [
  {
    id: 'plan',
    label: 'Plan the audit',
    tool: 'planner',
    reason: 'Decide which documents and checks apply before touching any data.',
  },
  {
    id: 'extract',
    label: 'Extract structured facts with evidence quotes',
    tool: 'AI extractor → deterministic parser fallback',
    reason: 'Turn documents into typed fields, each backed by a quote from the source.',
  },
  {
    id: 'verify',
    label: 'Self-verify extraction against the sources',
    tool: 'evidence verifier',
    reason: 'Reject any claim (especially bank digits) that is not present in the documents.',
  },
  {
    id: 'fx',
    label: 'Convert bank balance to the destination currency',
    tool: 'frankfurter.dev FX API',
    reason: 'Funds must be compared in the currency of the daily-funds guideline.',
  },
  {
    id: 'crosscheck',
    label: 'Cross-check documents and draft fixes',
    tool: 'deterministic rule engine',
    reason: 'Dates, names, cities and funds are compared in code, never by the model.',
  },
]

class Trace {
  readonly steps: AgentStep[] = PLAN.map((p) => ({ ...p, status: 'pending' }))
  private readonly onStep?: (steps: AgentStep[]) => void
  constructor(onStep?: (steps: AgentStep[]) => void) {
    this.onStep = onStep
    this.emit()
  }
  private emit() {
    this.onStep?.(this.steps.map((s) => ({ ...s })))
  }
  start(id: string) {
    this.patch(id, { status: 'running' })
  }
  finish(id: string, status: AgentStep['status'], summary: string, startedAt: number) {
    this.patch(id, { status, summary, durationMs: Date.now() - startedAt })
  }
  private patch(id: string, patch: Partial<AgentStep>) {
    const step = this.steps.find((s) => s.id === id)
    if (step) Object.assign(step, patch)
    this.emit()
  }
}

const REGION_HINTS: Array<[RegExp, DestinationRegion]> = [
  [/\b(schengen|france|paris|amsterdam|netherlands|germany|italy|spain|switzerland|zurich)\b/i, 'schengen'],
  [/\b(uk|united kingdom|britain|london)\b/i, 'uk'],
  [/\b(japan|tokyo|osaka)\b/i, 'japan'],
  [/\b(usa|united states|u\.s\.|new york)\b/i, 'us'],
]

export function inferRegion(text: string): DestinationRegion | null {
  for (const [re, region] of REGION_HINTS) if (re.test(text)) return region
  return null
}

export function applyManualBalance(
  packet: ExtractedPacket,
  manual: ManualBalance,
): ExtractedPacket {
  const next = structuredClone(packet)
  const currency = manual.currency.trim().toUpperCase()
  next.bankStatement = {
    accountHolder: next.bankStatement?.accountHolder ?? null,
    closingBalance: manual.amount,
    currency,
    unreadable: false,
    rawBalanceText: next.bankStatement?.rawBalanceText ?? null,
    evidence: `Balance entered manually by applicant: ${manual.amount} ${currency}`,
    confidence: 1,
  }
  return next
}

export async function runAudit(options: AuditOptions): Promise<AuditResult> {
  const { documents, userRequest } = options
  const trace = new Trace(options.onStep)
  const extraFindings: AuditFinding[] = []

  // 1. Plan
  let t = Date.now()
  trace.start('plan')
  const textDocs = documents.filter((d) => d.textContent?.trim())
  const imageDocs = documents.filter((d) => !d.textContent?.trim() && d.base64Data)
  trace.finish(
    'plan',
    'done',
    `${documents.length} document(s), ${PLAN.length - 1} checks queued: extract → verify → FX → cross-check`,
    t,
  )

  // 2. Extract
  t = Date.now()
  trace.start('extract')
  let packet: ExtractedPacket
  let provider: string

  if (options.cached) {
    packet = structuredClone(options.cached.packet)
    provider = options.cached.provider
    trace.finish('extract', 'done', `Reused cached extraction (${provider}) — no re-upload`, t)
  } else {
    let fallbackReason: string | null = null
    let extracted: ExtractedPacket | null = null
    let llmProvider = ''

    if (options.simulateLlmFailure) {
      fallbackReason = 'Simulated AI extraction outage'
    } else if (!options.llmExtract) {
      fallbackReason = 'No AI provider configured'
    } else {
      try {
        const raw = await options.llmExtract(documents, userRequest)
        const parsed = ExtractedPacketSchema.safeParse(raw.packet)
        if (!parsed.success) {
          const first = parsed.error.issues[0]
          throw new Error(
            `AI output failed schema validation at ${first?.path.join('.') || 'root'}: ${first?.message}`,
          )
        }
        extracted = parsed.data
        llmProvider = raw.provider
      } catch (err) {
        fallbackReason = err instanceof Error ? err.message : String(err)
      }
    }

    if (extracted) {
      packet = extracted
      provider = llmProvider
      trace.finish('extract', 'done', `Extracted with ${provider}`, t)
    } else {
      packet = extractPacketDeterministically(textDocs)
      provider = 'deterministic-fallback'
      for (const doc of imageDocs) {
        extraFindings.push({
          id: `unread-${doc.id}`,
          severity: 'manual_check',
          category: 'verification',
          title: `${doc.filename} could not be read — Needs Manual Check`,
          detail:
            'This is a scanned/PDF/image document and the AI extractor is unavailable. VisaGate will not guess its contents.',
          evidence: [],
          suggestedAction:
            'Retry when the AI extractor is available, or paste the document text into the editor.',
        })
      }
      trace.finish(
        'extract',
        'warning',
        `AI extractor unavailable (${fallbackReason}). Recovered with deterministic parser.`,
        t,
      )
    }
  }

  const hint = options.region ?? inferRegion(`${userRequest}\n${textDocs.map((d) => d.textContent).join('\n')}`)
  if (hint) packet.destinationRegion = hint

  if (options.manualBalance) {
    packet = applyManualBalance(packet, options.manualBalance)
  }

  // 3. Self-verification
  t = Date.now()
  trace.start('verify')
  let verificationFlags: string[] = []
  if (!options.cached && provider !== 'deterministic-fallback') {
    const verified = verifyExtractionAgainstSources(packet, documents)
    packet = verified.packet
    verificationFlags = verified.flags
  }
  const selfVerification = runSelfVerification(packet)
  selfVerification.lowConfidenceFlags.push(...verificationFlags)
  selfVerification.passed = selfVerification.lowConfidenceFlags.length === 0
  trace.finish(
    'verify',
    selfVerification.passed ? 'done' : 'warning',
    `${selfVerification.verifiedWithEvidence}/${selfVerification.checkedFields} blocks evidence-backed, ${selfVerification.lowConfidenceFlags.length} flag(s)`,
    t,
  )

  // 4. FX
  t = Date.now()
  trace.start('fx')
  const guideline = getRegionGuideline(packet.destinationRegion)
  const bank = packet.bankStatement
  let fxQuote: FxQuote | null = null
  if (bank && !bank.unreadable && bank.closingBalance !== null && bank.currency) {
    try {
      fxQuote = await convertCurrency(bank.closingBalance, bank.currency, guideline.currency, {
        simulateFailure: options.simulateFxFailure,
        fetchImpl: options.fetchImpl,
      })
      trace.finish(
        'fx',
        fxQuote.degraded ? 'warning' : 'done',
        `${fxQuote.originalAmount} ${fxQuote.from} → ${fxQuote.convertedAmount} ${fxQuote.to} @ ${fxQuote.rate} (${fxQuote.source}, ${fxQuote.date})${fxQuote.degraded ? ' — DEGRADED' : ''}`,
        t,
      )
    } catch (err) {
      extraFindings.push({
        id: 'fx-unavailable',
        severity: 'manual_check',
        category: 'finances',
        title: 'Currency conversion unavailable — Needs Manual Check',
        detail: err instanceof Error ? err.message : String(err),
        evidence: [],
        suggestedAction: `Convert ${bank.currency} to ${guideline.currency} yourself and compare with the guideline.`,
      })
      trace.finish('fx', 'error', 'FX lookup failed and no fallback rate exists for this pair', t)
    }
  } else {
    trace.finish(
      'fx',
      'warning',
      'Skipped — no verified balance. VisaGate refuses to guess financial figures.',
      t,
    )
  }

  // 5. Cross-check
  t = Date.now()
  trace.start('crosscheck')
  const check = runDeterministicCrossCheck(packet, fxQuote)
  const findings = [...check.findings, ...extraFindings]
  const { overallStatus, readinessScore } = summarizeFindings(findings)
  const issues = findings.filter((f) => f.severity !== 'pass').length
  trace.finish(
    'crosscheck',
    issues > 0 ? 'warning' : 'done',
    `${issues} issue(s), ${check.drafts.length} fix draft(s), ${check.tripNights} trip night(s)`,
    t,
  )

  return {
    id: crypto.randomUUID(),
    packet,
    tripNights: check.tripNights,
    fxQuote,
    findings,
    selfVerification,
    overallStatus,
    readinessScore,
    steps: trace.steps,
    drafts: check.drafts,
    generatedAt: new Date().toISOString(),
    providerUsed: provider,
    userRequest,
  }
}
