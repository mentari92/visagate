import type {
  AuditFinding,
  DestinationRegion,
  ExtractedPacket,
  FixDraft,
  FxQuote,
  OverallAuditStatus,
  SelfVerificationReport,
} from './schemas'

const DAILY_FUNDS_GUIDELINE: Record<
  DestinationRegion,
  { currency: string; perDay: number; label: string }
> = {
  schengen: { currency: 'EUR', perDay: 100, label: 'Schengen guideline (€100/day)' },
  uk: { currency: 'GBP', perDay: 100, label: 'UK visitor guideline (£100/day)' },
  japan: { currency: 'JPY', perDay: 15000, label: 'Japan visitor guideline (¥15,000/day)' },
  us: { currency: 'USD', perDay: 150, label: 'US visitor guideline ($150/day)' },
  other: { currency: 'EUR', perDay: 100, label: 'Standard international guideline (€100/day)' },
}

export function getRegionGuideline(region: DestinationRegion) {
  return DAILY_FUNDS_GUIDELINE[region] ?? DAILY_FUNDS_GUIDELINE.schengen
}

export function parseIsoDateUtc(dateStr: string | null | undefined): Date | null {
  if (!dateStr) return null
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim())
  if (!m) return null
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])))
  return Number.isNaN(d.getTime()) ? null : d
}

export function formatIsoDateUtc(d: Date): string {
  return d.toISOString().slice(0, 10)
}

export function addDaysUtc(d: Date, days: number): Date {
  const copy = new Date(d.getTime())
  copy.setUTCDate(copy.getUTCDate() + days)
  return copy
}

export function diffDaysUtc(start: Date, end: Date): number {
  return Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))
}

export function normalizeName(name: string | null | undefined): string {
  if (!name) return ''
  return name
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function computeTripNights(packet: ExtractedPacket): number {
  const depart = parseIsoDateUtc(packet.flight?.departDate)
  const ret = parseIsoDateUtc(packet.flight?.returnDate)
  if (!depart || !ret) return 0
  return Math.max(0, diffDaysUtc(depart, ret))
}

export function runSelfVerification(packet: ExtractedPacket): SelfVerificationReport {
  let checkedFields = 0
  let verifiedWithEvidence = 0
  const lowConfidenceFlags: string[] = []

  const checkBlock = (
    name: string,
    block: { evidence: string; confidence: number } | null | undefined,
  ) => {
    if (!block) return
    checkedFields += 1
    if (block.evidence && block.evidence.trim().length > 0) {
      verifiedWithEvidence += 1
    } else {
      lowConfidenceFlags.push(`${name}: missing evidence snippet`)
    }
    if (block.confidence < 0.75) {
      lowConfidenceFlags.push(
        `${name}: low extraction confidence (${Math.round(block.confidence * 100)}%)`,
      )
    }
  }

  checkBlock('Flight PNR', packet.flight)
  packet.hotels.forEach((h, i) => checkBlock(`Hotel #${i + 1} (${h.city})`, h))
  checkBlock('Employer Leave / NOC', packet.leaveLetter)
  checkBlock('Cover Letter', packet.coverLetter)
  checkBlock('Bank Statement', packet.bankStatement)

  return {
    checkedFields,
    verifiedWithEvidence,
    lowConfidenceFlags,
    passed: lowConfidenceFlags.length === 0,
  }
}

export function runDeterministicCrossCheck(
  packet: ExtractedPacket,
  fxQuote: FxQuote | null,
): {
  tripNights: number
  findings: AuditFinding[]
  overallStatus: OverallAuditStatus
  readinessScore: number
  drafts: FixDraft[]
} {
  const findings: AuditFinding[] = []
  const drafts: FixDraft[] = []
  const tripNights = computeTripNights(packet)

  const departDate = parseIsoDateUtc(packet.flight?.departDate)
  const returnDate = parseIsoDateUtc(packet.flight?.returnDate)
  const arrivalHome = parseIsoDateUtc(
    packet.flight?.arrivalDateHome ?? packet.flight?.returnDate,
  )

  // 1. Accommodation Gap Night Check
  if (departDate && returnDate && tripNights > 0) {
    const coveredNights = new Set<string>()
    for (const hotel of packet.hotels) {
      const checkIn = parseIsoDateUtc(hotel.checkIn)
      const checkOut = parseIsoDateUtc(hotel.checkOut)
      if (!checkIn || !checkOut) continue
      const nights = diffDaysUtc(checkIn, checkOut)
      for (let i = 0; i < nights; i += 1) {
        coveredNights.add(formatIsoDateUtc(addDaysUtc(checkIn, i)))
      }
    }

    const gapNights: string[] = []
    for (let i = 0; i < tripNights; i += 1) {
      const nightStr = formatIsoDateUtc(addDaysUtc(departDate, i))
      if (!coveredNights.has(nightStr)) {
        gapNights.push(nightStr)
      }
    }

    if (gapNights.length > 0) {
      const gapRanges = gapNights.map((n) => {
        const d = parseIsoDateUtc(n)!
        return `${n} -> ${formatIsoDateUtc(addDaysUtc(d, 1))}`
      })
      findings.push({
        id: 'gap-night',
        severity: 'red_flag',
        category: 'accommodation',
        title: `Accommodation gap detected (${gapNights.length} uncovered night${gapNights.length > 1 ? 's' : ''})`,
        detail: `Flight itinerary spans ${tripNights} nights (${packet.flight?.departDate} to ${packet.flight?.returnDate}), but hotel bookings do not cover: ${gapRanges.join(', ')}. Consulates routinely reject Schengen/visitor applications with unexplained overnight gaps.`,
        evidence: [
          ...(packet.flight?.evidence ? [`Flight: ${packet.flight.evidence}`] : []),
          ...packet.hotels.map((h) => `Hotel (${h.city}): ${h.evidence}`),
        ],
        suggestedAction:
          'Extend one hotel booking or attach a confirmed overnight train/flight reservation covering the missing night(s).',
      })

      const firstHotel = packet.hotels[0]
      drafts.push({
        id: 'draft-hotel-gap',
        recipientType: 'hotel',
        title: `Hotel Extension Request (${firstHotel?.hotelName ?? 'Accommodation'})`,
        subject: `Booking Modification Request — Add Night ${gapNights[0]} (${packet.applicantName ?? 'Applicant'})`,
        body: `Dear ${firstHotel?.hotelName ?? 'Reservations Team'},\n\nI hold a confirmed reservation under ${packet.applicantName ?? 'my name'} (${firstHotel?.checkIn ?? ''} to ${firstHotel?.checkOut ?? ''}).\n\nTo ensure continuous accommodation coverage for my visa application, could you please extend my booking to cover the night of ${gapNights.join(', ')} and issue an updated confirmation letter showing the full guest name matching my passport (${packet.passportNumber ?? 'on file'})?\n\nThank you for your assistance.\nBest regards,\n${packet.applicantName ?? 'Applicant'}`,
      })
    } else {
      findings.push({
        id: 'accommodation-pass',
        severity: 'pass',
        category: 'accommodation',
        title: `All ${tripNights} trip nights covered by accommodation`,
        detail: `Hotel bookings continuously cover ${packet.flight?.departDate} through ${packet.flight?.returnDate} with 0 gap nights.`,
        evidence: packet.hotels.map((h) => `${h.hotelName} (${h.checkIn} to ${h.checkOut})`),
        suggestedAction: 'No change required.',
      })
    }
  } else {
    findings.push({
      id: 'flight-missing-dates',
      severity: 'manual_check',
      category: 'accommodation',
      title: 'Flight dates incomplete or unreadable',
      detail: 'Could not determine exact departure and return dates from the flight reservation.',
      evidence: packet.flight?.evidence ? [packet.flight.evidence] : [],
      suggestedAction: 'Upload a clearer flight PNR or verify dates manually.',
    })
  }

  // 2. Employer NOC / Leave Letter Coverage Check
  if (packet.leaveLetter && departDate && arrivalHome) {
    const leaveStart = parseIsoDateUtc(packet.leaveLetter.approvedStart)
    const leaveEnd = parseIsoDateUtc(packet.leaveLetter.approvedEnd)
    if (leaveStart && leaveEnd) {
      const startsLate = diffDaysUtc(departDate, leaveStart) > 0
      const endsEarlyDays = diffDaysUtc(leaveEnd, arrivalHome)
      if (startsLate || endsEarlyDays > 0) {
        findings.push({
          id: 'leave-mismatch',
          severity: 'red_flag',
          category: 'leave',
          title: `Employer leave letter does not cover full travel window`,
          detail: `Approved leave is ${packet.leaveLetter.approvedStart} to ${packet.leaveLetter.approvedEnd}, but return travel concludes on ${formatIsoDateUtc(arrivalHome)}${endsEarlyDays > 0 ? ` (${endsEarlyDays} day${endsEarlyDays > 1 ? 's' : ''} past approved leave)` : ''}.`,
          evidence: [
            `Leave Letter: ${packet.leaveLetter.evidence}`,
            ...(packet.flight?.evidence ? [`Flight: ${packet.flight.evidence}`] : []),
          ],
          suggestedAction: `Request an amended NOC / leave letter from ${packet.leaveLetter.companyName ?? 'HR'} covering at least ${packet.flight?.departDate} to ${formatIsoDateUtc(arrivalHome)}.`,
        })

        drafts.push({
          id: 'draft-hr-leave',
          recipientType: 'employer',
          title: `HR Leave / NOC Amendment Request (${packet.leaveLetter.companyName ?? 'Employer'})`,
          subject: `Request for Updated Visa NOC / Leave Dates (${packet.applicantName ?? 'Employee'})`,
          body: `Hi HR Team at ${packet.leaveLetter.companyName ?? 'Company'},\n\nThank you for issuing my No Objection Certificate for my upcoming trip. While reviewing my visa packet before submission, I noticed my return flight arrives on ${formatIsoDateUtc(arrivalHome)}, whereas my current leave letter ends on ${packet.leaveLetter.approvedEnd}.\n\nCould you please issue an updated NOC reflecting approved leave from ${packet.flight?.departDate} through ${formatIsoDateUtc(arrivalHome)} (returning to office on ${formatIsoDateUtc(addDaysUtc(arrivalHome, 1))}) so all embassy documents match exactly?\n\nThank you,\n${packet.applicantName ?? 'Employee'}`,
        })
      } else {
        findings.push({
          id: 'leave-pass',
          severity: 'pass',
          category: 'leave',
          title: 'Employer leave letter fully covers flight window',
          detail: `Approved leave (${packet.leaveLetter.approvedStart} to ${packet.leaveLetter.approvedEnd}) covers departure (${packet.flight?.departDate}) and return (${formatIsoDateUtc(arrivalHome)}).`,
          evidence: [packet.leaveLetter.evidence],
          suggestedAction: 'No change required.',
        })
      }
    }
  }

  // 3. Name Consistency Across Documents
  const canonicalName =
    packet.applicantName ??
    packet.coverLetter?.applicantName ??
    packet.leaveLetter?.employeeName ??
    packet.hotels[0]?.guestName ??
    null

  if (canonicalName) {
    const normCanonical = normalizeName(canonicalName)
    const discrepancies: string[] = []
    const evidence: string[] = []

    const compareName = (label: string, value: string | null | undefined, ev?: string) => {
      if (!value) return
      if (normalizeName(value) !== normCanonical) {
        discrepancies.push(`${label}: "${value}" vs Passport/Primary "${canonicalName}"`)
        if (ev) evidence.push(`${label}: ${ev}`)
      }
    }

    compareName('Flight PNR', packet.flight?.passengerName, packet.flight?.evidence)
    packet.hotels.forEach((h, i) =>
      compareName(`Hotel #${i + 1}`, h.guestName, h.evidence),
    )
    compareName('Leave Letter', packet.leaveLetter?.employeeName, packet.leaveLetter?.evidence)
    compareName('Bank Statement', packet.bankStatement?.accountHolder, packet.bankStatement?.evidence)

    if (discrepancies.length > 0) {
      findings.push({
        id: 'name-mismatch',
        severity: 'warning',
        category: 'identity',
        title: `Applicant name mismatch across ${discrepancies.length} document${discrepancies.length > 1 ? 's' : ''}`,
        detail: `${discrepancies.join('; ')}. Missing middle names or spelling differences can trigger manual consular review.`,
        evidence,
        suggestedAction:
          'Add a brief one-line name clarification in the cover letter or ask the airline/booking agent to match the full passport name.',
      })
    } else {
      findings.push({
        id: 'name-pass',
        severity: 'pass',
        category: 'identity',
        title: 'Applicant name is consistent across all documents',
        detail: `All extracted documents match "${canonicalName}".`,
        evidence: [],
        suggestedAction: 'No change required.',
      })
    }
  }

  // 4. Cover Letter Mentioned Cities vs Bookings
  if (packet.coverLetter && packet.coverLetter.mentionedCities.length > 0) {
    const bookedText = [
      ...packet.hotels.map((h) => h.city.toLowerCase()),
      (packet.flight?.outboundRoute ?? '').toLowerCase(),
      (packet.flight?.returnRoute ?? '').toLowerCase(),
    ].join(' ')

    const unbookedCities = packet.coverLetter.mentionedCities.filter(
      (city) => !bookedText.includes(city.toLowerCase()),
    )

    if (unbookedCities.length > 0) {
      findings.push({
        id: 'route-unbooked-city',
        severity: 'red_flag',
        category: 'itinerary',
        title: `Cover letter mentions unbooked cit${unbookedCities.length > 1 ? 'ies' : 'y'}: ${unbookedCities.join(', ')}`,
        detail: `The cover letter states plans to visit ${unbookedCities.join(', ')}, but no hotel booking or flight segment mentions ${unbookedCities.join(', ')}.`,
        evidence: [
          `Cover Letter: ${packet.coverLetter.evidence}`,
          ...packet.hotels.map((h) => `Booked City: ${h.city} (${h.checkIn} to ${h.checkOut})`),
        ],
        suggestedAction: `Either attach day-trip/transport proof for ${unbookedCities.join(', ')} or update the cover letter to match confirmed bookings.`,
      })

      drafts.push({
        id: 'draft-cover-letter',
        recipientType: 'embassy_cover_letter',
        title: 'Revised Embassy Cover Letter (Aligned Itinerary)',
        subject: `Visa Cover Letter — ${packet.applicantName ?? 'Applicant'} (${packet.passportNumber ?? 'Passport'})`,
        body: `To the Visa Officer,\n\nI, ${packet.applicantName ?? 'Applicant'} (Passport No. ${packet.passportNumber ?? 'N/A'}), am applying for a tourist visa for my trip from ${packet.flight?.departDate ?? ''} to ${packet.flight?.returnDate ?? ''}.\n\nConfirmed Accommodation:\n${packet.hotels.map((h) => `- ${h.city}: ${h.hotelName} (${h.checkIn} to ${h.checkOut})`).join('\n')}\n\nNote on itinerary & documents: All overnight stays match my flight reservations (${packet.flight?.pnr ?? 'PNR attached'}).${unbookedCities.length > 0 ? ` Any visit to ${unbookedCities.join(', ')} is planned strictly as a same-day excursion without overnight stay.` : ''} My employer (${packet.leaveLetter?.companyName ?? 'Employer'}) has approved my leave for the full trip duration.\n\nSincerely,\n${packet.applicantName ?? 'Applicant'}`,
      })
    } else {
      findings.push({
        id: 'route-pass',
        severity: 'pass',
        category: 'itinerary',
        title: 'Cover letter itinerary matches confirmed bookings',
        detail: `All cities mentioned in the cover letter (${packet.coverLetter.mentionedCities.join(', ')}) have matching hotel/flight evidence.`,
        evidence: [packet.coverLetter.evidence],
        suggestedAction: 'No change required.',
      })
    }
  }

  // 5. Financial Sufficiency & Anti-Hallucination Guardrail
  const guideline = getRegionGuideline(packet.destinationRegion)
  if (packet.bankStatement) {
    if (
      packet.bankStatement.unreadable ||
      packet.bankStatement.closingBalance === null ||
      !packet.bankStatement.currency
    ) {
      findings.push({
        id: 'bank-unreadable',
        severity: 'manual_check',
        category: 'finances',
        title: 'Bank closing balance unreadable — Needs Manual Check',
        detail: `Guardrail triggered: the bank statement balance appears blurred or partially masked (${packet.bankStatement.rawBalanceText ?? 'unreadable'}). VisaGate refuses to guess financial figures. Enter the verified closing balance below and click Re-run Cross-Check.`,
        evidence: [packet.bankStatement.evidence],
        suggestedAction:
          'Inspect your original bank statement PDF, type the exact closing balance, and click Re-run Cross-Check.',
        fieldKey: 'bankStatement.closingBalance',
      })
    } else if (fxQuote) {
      const requiredAmount = Math.max(1, tripNights) * guideline.perDay
      const sufficient = fxQuote.convertedAmount >= requiredAmount
      if (!sufficient) {
        findings.push({
          id: 'bank-insufficient',
          severity: 'red_flag',
          category: 'finances',
          title: `Bank balance below recommended ${guideline.label}`,
          detail: `Closing balance ${fxQuote.originalAmount.toLocaleString()} ${fxQuote.from} converts to ${fxQuote.convertedAmount.toLocaleString()} ${fxQuote.to} (rate ${fxQuote.rate} via ${fxQuote.source}, ${fxQuote.date}), below the ${requiredAmount.toLocaleString()} ${guideline.currency} guideline for ${tripNights} nights.`,
          evidence: [packet.bankStatement.evidence],
          suggestedAction:
            'Attach an additional liquid savings statement or sponsorship letter before submitting.',
        })
      } else {
        findings.push({
          id: 'bank-pass',
          severity: fxQuote.degraded ? 'warning' : 'pass',
          category: 'finances',
          title: fxQuote.degraded
            ? 'Bank balance passes (verified via fallback FX rate)'
            : `Bank balance meets ${guideline.label}`,
          detail: `${fxQuote.originalAmount.toLocaleString()} ${fxQuote.from} = ${fxQuote.convertedAmount.toLocaleString()} ${fxQuote.to} (rate ${fxQuote.rate} via ${fxQuote.source}, ${fxQuote.date}) — exceeds minimum ${requiredAmount.toLocaleString()} ${guideline.currency} for ${tripNights} nights.${fxQuote.warning ? ` ${fxQuote.warning}` : ''}`,
          evidence: [packet.bankStatement.evidence],
          suggestedAction: fxQuote.degraded
            ? 'Double-check live FX rate when network recovers.'
            : 'No change required.',
        })
      }
    }
  }

  const { overallStatus, readinessScore } = summarizeFindings(findings)

  return {
    tripNights,
    findings,
    overallStatus,
    readinessScore,
    drafts,
  }
}

export function summarizeFindings(findings: AuditFinding[]): {
  overallStatus: OverallAuditStatus
  readinessScore: number
} {
  const redFlags = findings.filter((f) => f.severity === 'red_flag').length
  const manualChecks = findings.filter((f) => f.severity === 'manual_check').length
  const warnings = findings.filter((f) => f.severity === 'warning').length

  let overallStatus: OverallAuditStatus = 'READY_TO_SUBMIT'
  if (redFlags > 0) {
    overallStatus = 'RED_FLAGS_FOUND'
  } else if (manualChecks > 0) {
    overallStatus = 'NEEDS_MANUAL_CHECK'
  }

  const readinessScore = Math.max(
    0,
    Math.min(100, 100 - redFlags * 25 - manualChecks * 15 - warnings * 8),
  )
  return { overallStatus, readinessScore }
}
