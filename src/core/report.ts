import { formatDates } from './format'
import type { AuditResult } from './schemas'

const SEVERITY_WORD = {
  red_flag: 'Red flag',
  manual_check: 'Needs you',
  warning: 'Worth tidying',
  pass: 'Passed',
} as const

export function buildReportMarkdown(result: AuditResult): string {
  const p = result.packet
  const lines: string[] = [
    'VisaGate audit report',
    '',
    `Applicant: ${p.applicantName ?? 'Unknown'}`,
    `Generated: ${result.generatedAt}`,
    `Result: ${result.overallStatus.replace(/_/g, ' ').toLowerCase()}, readiness ${result.readinessScore} out of 100`,
    `Trip length: ${result.tripNights} nights`,
    `Read with: ${result.providerUsed}`,
  ]
  if (result.fxQuote) {
    const q = result.fxQuote
    lines.push(
      `Exchange rate: ${q.originalAmount} ${q.from} is about ${q.convertedAmount} ${q.to} (rate ${q.rate}, ${q.source}, ${formatDates(q.date)})${q.degraded ? '. This is a backup rate, so check it yourself.' : ''}`,
    )
  }

  lines.push('', 'Findings', '')
  result.findings.forEach((f, i) => {
    lines.push(`${i + 1}. ${SEVERITY_WORD[f.severity]}: ${formatDates(f.title)}`, '', formatDates(f.detail), '')
    for (const e of f.evidence) lines.push(`   Found in: ${formatDates(e)}`)
    if (f.severity !== 'pass') lines.push('', `   Do this: ${formatDates(f.suggestedAction)}`)
    lines.push('')
  })

  if (result.selfVerification.lowConfidenceFlags.length > 0) {
    lines.push('Flags from the self check', '')
    for (const flag of result.selfVerification.lowConfidenceFlags) lines.push(`* ${formatDates(flag)}`)
    lines.push('')
  }

  if (result.drafts.length > 0) {
    lines.push('Drafts to send. Read them before you do.', '')
    for (const d of result.drafts) {
      lines.push(`${d.title}, to ${d.recipient}`, `Subject: ${formatDates(d.subject)}`, '', formatDates(d.body), '')
    }
  }

  lines.push('How the agent worked', '')
  for (const s of result.steps) {
    lines.push(`${s.label} (${s.tool}): ${s.status}. ${formatDates(s.summary ?? '')}`)
  }
  return lines.join('\n')
}
