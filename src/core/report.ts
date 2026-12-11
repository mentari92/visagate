import type { AuditResult } from './schemas'

const ICON = { red_flag: '🔴', warning: '🟡', manual_check: '🟠', pass: '🟢' } as const

export function buildReportMarkdown(result: AuditResult): string {
  const p = result.packet
  const lines: string[] = [
    `# VisaGate Audit Report`,
    '',
    `- Applicant: ${p.applicantName ?? 'Unknown'}`,
    `- Generated: ${result.generatedAt}`,
    `- Status: **${result.overallStatus.replace(/_/g, ' ')}** (readiness ${result.readinessScore}/100)`,
    `- Trip length: ${result.tripNights} night(s)`,
    `- Extraction: ${result.providerUsed}`,
  ]
  if (result.fxQuote) {
    const q = result.fxQuote
    lines.push(
      `- FX: ${q.originalAmount} ${q.from} = ${q.convertedAmount} ${q.to} @ ${q.rate} (${q.source}, ${q.date})${q.degraded ? ' — DEGRADED, verify manually' : ''}`,
    )
  }

  lines.push('', '## Findings', '')
  for (const f of result.findings) {
    lines.push(`### ${ICON[f.severity]} ${f.title}`, '', f.detail, '')
    for (const e of f.evidence) lines.push(`> ${e}`)
    if (f.severity !== 'pass') lines.push('', `**Action:** ${f.suggestedAction}`)
    lines.push('')
  }

  if (result.selfVerification.lowConfidenceFlags.length > 0) {
    lines.push('## Self-verification flags', '')
    for (const flag of result.selfVerification.lowConfidenceFlags) lines.push(`- ${flag}`)
    lines.push('')
  }

  if (result.drafts.length > 0) {
    lines.push('## Drafts (review before sending)', '')
    for (const d of result.drafts) {
      lines.push(`### ${d.title}`, '', `**Subject:** ${d.subject}`, '', '```', d.body, '```', '')
    }
  }

  lines.push('## Agent trace', '', '| Step | Tool | Result |', '|---|---|---|')
  for (const s of result.steps) {
    lines.push(`| ${s.label} | ${s.tool} | ${s.status}: ${s.summary ?? ''} |`)
  }
  return lines.join('\n')
}
