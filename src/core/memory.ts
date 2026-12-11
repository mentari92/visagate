import type { AuditResult, DestinationRegion, LanguageCode, OverallAuditStatus } from './schemas'

const KEY = 'visagate.memory.v1'
const MAX_HISTORY = 10

export interface HistoryEntry {
  id: string
  at: string
  applicant: string
  status: OverallAuditStatus
  score: number
  redFlags: number
  provider: string
}

export interface Memory {
  language: LanguageCode
  region: DestinationRegion | 'auto'
  history: HistoryEntry[]
}

const DEFAULT_MEMORY: Memory = { language: 'en', region: 'auto', history: [] }

function storage(): Storage | null {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

export function loadMemory(): Memory {
  try {
    const raw = storage()?.getItem(KEY)
    if (!raw) return { ...DEFAULT_MEMORY }
    const parsed = JSON.parse(raw) as Partial<Memory>
    return {
      language: parsed.language ?? DEFAULT_MEMORY.language,
      region: parsed.region ?? DEFAULT_MEMORY.region,
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, MAX_HISTORY) : [],
    }
  } catch {
    return { ...DEFAULT_MEMORY }
  }
}

export function saveMemory(memory: Memory): void {
  try {
    storage()?.setItem(KEY, JSON.stringify(memory))
  } catch {
    // Storage full or blocked: memory is a convenience, never fatal.
  }
}

/** Only a non-sensitive summary is persisted (no passport number, no balances, no documents). */
export function toHistoryEntry(result: AuditResult): HistoryEntry {
  return {
    id: result.id,
    at: result.generatedAt,
    applicant: result.packet.applicantName ?? 'Unnamed applicant',
    status: result.overallStatus,
    score: result.readinessScore,
    redFlags: result.findings.filter((f) => f.severity === 'red_flag').length,
    provider: result.providerUsed,
  }
}
