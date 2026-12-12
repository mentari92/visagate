import type { DocumentInput, ExtractedPacket } from './schemas'

export interface ExtractionVerification {
  packet: ExtractedPacket
  /** Human-readable flags for the self-verification report. */
  flags: string[]
}

const squash = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim()

// "3,80,400" / "485 000" / "485,000" / "8.500.000,00" -> "380400" / "485000" / "485000" / "850000000"
const collapseDigitGroups = (s: string) => s.replace(/(?<=\d)[.,\s](?=\d)/g, '')

/**
 * Self-verification pass for LLM-produced extractions: every claim must be traceable
 * to the uploaded source text. Text sources are checked; image/PDF sources cannot be
 * checked locally and are skipped (never counted as a failure).
 *
 * - Evidence quotes not found verbatim in any source text are flagged.
 * - A bank closing balance whose integer part never appears in the bank statement text
 *   is rejected outright (value nulled, marked unreadable). This is what stops a model
 *   from "filling in" blurred digits.
 */
export function verifyExtractionAgainstSources(
  packet: ExtractedPacket,
  documents: DocumentInput[],
): ExtractionVerification {
  const next: ExtractedPacket = structuredClone(packet)
  const flags: string[] = []

  const textDocs = documents.filter((d) => d.textContent?.trim())
  const unreadableDocs = documents.some((d) => !d.textContent?.trim() && d.base64Data)
  const sourceText = squash(textDocs.map((d) => d.textContent ?? '').join('\n'))

  if (sourceText && !unreadableDocs) {
    const blocks: Array<[string, string | undefined]> = [
      ['Flight', next.flight?.evidence],
      ...next.hotels.map((h, i): [string, string] => [`Hotel #${i + 1}`, h.evidence]),
      ['Leave letter', next.leaveLetter?.evidence],
      ['Cover letter', next.coverLetter?.evidence],
      ['Bank statement', next.bankStatement?.evidence],
    ]
    for (const [name, evidence] of blocks) {
      if (!evidence?.trim()) continue
      if (!sourceText.includes(squash(evidence))) {
        flags.push(`${name}: evidence quote not found verbatim in the uploaded documents`)
      }
    }
  }

  const bank = next.bankStatement
  const bankText = collapseDigitGroups(
    squash(
      textDocs
        .filter((d) => d.type === 'bank_statement')
        .map((d) => d.textContent ?? '')
        .join('\n'),
    ),
  )
  if (bank && bank.closingBalance !== null && bankText) {
    const digits = String(Math.trunc(Math.abs(bank.closingBalance)))
    if (!bankText.includes(digits)) {
      flags.push(
        `Bank statement: extracted balance ${bank.closingBalance} does not appear in the source text, so it was rejected`,
      )
      bank.rawBalanceText = `AI-extracted ${bank.closingBalance} ${bank.currency ?? ''} rejected: digits not present in source`.trim()
      bank.closingBalance = null
      bank.unreadable = true
      bank.confidence = Math.min(bank.confidence, 0.2)
    }
  }

  return { packet: next, flags }
}
