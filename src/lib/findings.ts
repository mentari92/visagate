import type { AuditFinding, AuditResult, FindingSeverity } from '../core/schemas'

const ORDER: FindingSeverity[] = ['red_flag', 'manual_check', 'warning', 'pass']

export interface Mark {
  n: number
  tone: 'flag' | 'check' | 'ink'
}

export const MARK_TONE: Record<Mark['tone'], string> = {
  flag: 'bg-flag',
  check: 'bg-check',
  ink: 'bg-ink',
}

export interface OrderedFindings {
  sorted: AuditFinding[]
  /** Finding id to its printed number and tone. Passed checks get no mark. */
  marks: Record<string, Mark>
  red: number
  manual: number
  tidy: number
}

export function orderFindings(findings: AuditFinding[]): OrderedFindings {
  const sorted = [...findings].sort((a, b) => ORDER.indexOf(a.severity) - ORDER.indexOf(b.severity))
  const marks: Record<string, Mark> = {}
  let n = 0
  for (const f of sorted) {
    if (f.severity === 'pass') continue
    n += 1
    marks[f.id] = { n, tone: f.severity === 'red_flag' ? 'flag' : f.severity === 'manual_check' ? 'check' : 'ink' }
  }
  return {
    sorted,
    marks,
    red: findings.filter((f) => f.severity === 'red_flag').length,
    manual: findings.filter((f) => f.severity === 'manual_check').length,
    tidy: findings.filter((f) => f.severity === 'warning').length,
  }
}

export function joinCities(result: AuditResult): string {
  const cities = [...new Set(result.packet.hotels.map((h) => h.city).filter(Boolean))]
  if (cities.length <= 1) return cities[0] ?? ''
  return `${cities.slice(0, -1).join(', ')} and ${cities[cities.length - 1]}`
}
