import { z } from 'zod'

export const DocumentTypeSchema = z.enum([
  'flight',
  'hotel',
  'leave_letter',
  'cover_letter',
  'bank_statement',
  'other',
])

export type DocumentType = z.infer<typeof DocumentTypeSchema>

export const DocumentInputSchema = z.object({
  id: z.string(),
  type: DocumentTypeSchema,
  filename: z.string(),
  mimeType: z.string().default('text/plain'),
  textContent: z.string().optional(),
  base64Data: z.string().optional(),
})

export type DocumentInput = z.infer<typeof DocumentInputSchema>

export const DestinationRegionSchema = z.enum([
  'schengen',
  'uk',
  'japan',
  'us',
  'other',
])

export type DestinationRegion = z.infer<typeof DestinationRegionSchema>

export const ExtractedHotelSchema = z.object({
  hotelName: z.string(),
  city: z.string(),
  guestName: z.string(),
  checkIn: z.string(), // YYYY-MM-DD
  checkOut: z.string(), // YYYY-MM-DD
  evidence: z.string(),
  confidence: z.number().min(0).max(1),
})

export const ExtractedPacketSchema = z.object({
  applicantName: z.string().nullable(),
  passportNumber: z.string().nullable(),
  destinationRegion: DestinationRegionSchema.default('schengen'),
  targetCurrency: z.string().default('EUR'),
  flight: z
    .object({
      pnr: z.string().nullable(),
      passengerName: z.string().nullable(),
      departDate: z.string().nullable(), // YYYY-MM-DD
      returnDate: z.string().nullable(), // YYYY-MM-DD
      arrivalDateHome: z.string().nullable(), // YYYY-MM-DD
      outboundRoute: z.string().nullable(),
      returnRoute: z.string().nullable(),
      evidence: z.string(),
      confidence: z.number().min(0).max(1),
    })
    .nullable(),
  hotels: z.array(ExtractedHotelSchema).default([]),
  leaveLetter: z
    .object({
      employeeName: z.string().nullable(),
      companyName: z.string().nullable(),
      approvedStart: z.string().nullable(),
      approvedEnd: z.string().nullable(),
      returnToOffice: z.string().nullable(),
      evidence: z.string(),
      confidence: z.number().min(0).max(1),
    })
    .nullable(),
  coverLetter: z
    .object({
      applicantName: z.string().nullable(),
      statedStart: z.string().nullable(),
      statedEnd: z.string().nullable(),
      mentionedCities: z.array(z.string()).default([]),
      evidence: z.string(),
      confidence: z.number().min(0).max(1),
    })
    .nullable(),
  bankStatement: z
    .object({
      accountHolder: z.string().nullable(),
      closingBalance: z.number().nullable(),
      currency: z.string().nullable(),
      unreadable: z.boolean().default(false),
      rawBalanceText: z.string().nullable().optional(),
      evidence: z.string(),
      confidence: z.number().min(0).max(1),
    })
    .nullable(),
})

export type ExtractedPacket = z.infer<typeof ExtractedPacketSchema>

export interface FxQuote {
  from: string
  to: string
  rate: number
  date: string
  source: 'frankfurter.dev' | 'currency-api' | 'reference-fallback' | 'same-currency'
  originalAmount: number
  convertedAmount: number
  degraded: boolean
  warning?: string
}

export type FindingSeverity = 'red_flag' | 'warning' | 'manual_check' | 'pass'

export type FindingCategory =
  | 'accommodation'
  | 'leave'
  | 'identity'
  | 'itinerary'
  | 'finances'
  | 'verification'

export interface AuditFinding {
  id: string
  severity: FindingSeverity
  category: FindingCategory
  title: string
  detail: string
  evidence: string[]
  suggestedAction: string
  fieldKey?: string
}

export interface AgentStep {
  id: string
  label: string
  tool: string
  reason: string
  status: 'pending' | 'running' | 'done' | 'warning' | 'error'
  durationMs?: number
  summary?: string
}

export interface FixDraft {
  id: string
  recipientType: 'hotel' | 'employer' | 'embassy_cover_letter'
  /** Short name for a tab, such as "Hotel". */
  title: string
  /** Who the draft is addressed to, such as the hotel's name. */
  recipient: string
  subject: string
  body: string
}

export interface SelfVerificationReport {
  checkedFields: number
  verifiedWithEvidence: number
  lowConfidenceFlags: string[]
  passed: boolean
}

export type OverallAuditStatus =
  | 'READY_TO_SUBMIT'
  | 'NEEDS_MANUAL_CHECK'
  | 'RED_FLAGS_FOUND'

export interface AuditResult {
  id: string
  packet: ExtractedPacket
  tripNights: number
  fxQuote: FxQuote | null
  findings: AuditFinding[]
  selfVerification: SelfVerificationReport
  overallStatus: OverallAuditStatus
  readinessScore: number
  steps: AgentStep[]
  drafts: FixDraft[]
  generatedAt: string
  providerUsed: string
  userRequest: string
}

export type LanguageCode = 'en' | 'id' | 'hi'
