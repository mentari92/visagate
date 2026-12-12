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
  schengen: { currency: 'EUR', perDay: 100, label: 'Schengen guideline (€100 a day)' },
  uk: { currency: 'GBP', perDay: 100, label: 'UK visitor guideline (£100 a day)' },
  japan: { currency: 'JPY', perDay: 15000, label: 'Japan visitor guideline (¥15,000 a day)' },
  us: { currency: 'USD', perDay: 150, label: 'US visitor guideline ($150 a day)' },
  other: { currency: 'EUR', perDay: 100, label: 'standard international guideline (€100 a day)' },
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

  checkBlock('Flight', packet.flight)
  packet.hotels.forEach((h, i) => checkBlock(`Hotel ${i + 1} (${h.city})`, h))
  checkBlock('Employer leave letter', packet.leaveLetter)
  checkBlock('Cover letter', packet.coverLetter)
  checkBlock('Bank statement', packet.bankStatement)

  return {
    checkedFields,
    verifiedWithEvidence,
    lowConfidenceFlags,
    passed: lowConfidenceFlags.length === 0,
  }
}

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many)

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

  // 1. Accommodation: every night between departure and return needs a bed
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
      const n = gapNights.length
      findings.push({
        id: 'gap-night',
        severity: 'red_flag',
        category: 'accommodation',
        title: n === 1 ? 'One night has no hotel' : `${n} nights have no hotel`,
        detail: `Your flights cover ${packet.flight?.departDate} to ${packet.flight?.returnDate} (${tripNights} nights), but no hotel is booked for the ${plural(n, 'night', 'nights')} of ${gapNights.join(', ')}. Consulates often refuse applications with an unexplained night.`,
        evidence: [
          ...(packet.flight?.evidence ? [`Flight: ${packet.flight.evidence}`] : []),
          ...packet.hotels.map((h) => `Hotel (${h.city}): ${h.evidence}`),
        ],
        suggestedAction: `Extend one booking, or attach a confirmed overnight train or flight for ${plural(n, 'that night', 'those nights')}.`,
      })

      const firstHotel = packet.hotels[0]
      drafts.push({
        id: 'draft-hotel-gap',
        recipientType: 'hotel',
        title: 'Hotel',
        recipient: firstHotel?.hotelName ?? 'Reservations team',
        subject: `Please add the ${plural(n, 'night', 'nights')} of ${gapNights.join(', ')} to my booking`,
        body: `Dear ${firstHotel?.hotelName ?? 'Reservations Team'},\n\nI hold a confirmed reservation under the name ${packet.applicantName ?? 'on file'}, from ${firstHotel?.checkIn ?? ''} to ${firstHotel?.checkOut ?? ''}.\n\nFor my visa application I need accommodation that covers every night of my trip. Could you extend my booking to include the ${plural(n, 'night', 'nights')} of ${gapNights.join(', ')}, and send me an updated confirmation letter with my name exactly as it appears on my passport (${packet.passportNumber ?? 'number on file'})?\n\nThank you for your help.\n\n${packet.applicantName ?? 'Applicant'}`,
      })
    } else {
      findings.push({
        id: 'accommodation-pass',
        severity: 'pass',
        category: 'accommodation',
        title: 'Every night has a hotel',
        detail: `Your hotel bookings cover all ${tripNights} nights from ${packet.flight?.departDate} to ${packet.flight?.returnDate}.`,
        evidence: packet.hotels.map((h) => `${h.hotelName} (${h.checkIn} to ${h.checkOut})`),
        suggestedAction: 'Nothing to change.',
      })
    }
  } else {
    findings.push({
      id: 'flight-missing-dates',
      severity: 'manual_check',
      category: 'accommodation',
      title: 'The flight dates are missing or unreadable',
      detail: 'VisaGate could not find the departure and return dates in the flight reservation.',
      evidence: packet.flight?.evidence ? [packet.flight.evidence] : [],
      suggestedAction: 'Upload a clearer flight reservation, or check the dates yourself.',
    })
  }

  // 2. Employer leave letter must cover departure through landing back home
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
          title:
            endsEarlyDays > 0
              ? `Your leave letter stops ${endsEarlyDays} ${plural(endsEarlyDays, 'day', 'days')} early`
              : 'Your leave letter starts after you leave',
          detail: `Leave is approved from ${packet.leaveLetter.approvedStart} to ${packet.leaveLetter.approvedEnd}. You fly out on ${packet.flight?.departDate} and land back on ${formatIsoDateUtc(arrivalHome)}.`,
          evidence: [
            `Leave letter: ${packet.leaveLetter.evidence}`,
            ...(packet.flight?.evidence ? [`Flight: ${packet.flight.evidence}`] : []),
          ],
          suggestedAction: `Ask ${packet.leaveLetter.companyName ?? 'your employer'} for a new letter covering ${packet.flight?.departDate} to ${formatIsoDateUtc(arrivalHome)}.`,
        })

        drafts.push({
          id: 'draft-hr-leave',
          recipientType: 'employer',
          title: 'Employer HR',
          recipient: packet.leaveLetter.companyName ?? 'Your employer',
          subject: 'Please issue an updated leave letter for my visa application',
          body: `Hi ${packet.leaveLetter.companyName ?? 'HR'} team,\n\nThank you for the no objection letter for my trip. While checking my visa packet I noticed my return flight lands on ${formatIsoDateUtc(arrivalHome)}, but the letter ends on ${packet.leaveLetter.approvedEnd}.\n\nCould you issue an updated letter that approves my leave from ${packet.flight?.departDate} through ${formatIsoDateUtc(arrivalHome)}, with my return to the office on ${formatIsoDateUtc(addDaysUtc(arrivalHome, 1))}? The dates need to match the rest of my embassy documents exactly.\n\nThank you,\n\n${packet.applicantName ?? 'Employee'}`,
        })
      } else {
        findings.push({
          id: 'leave-pass',
          severity: 'pass',
          category: 'leave',
          title: 'Your leave letter covers the whole trip',
          detail: `Approved leave (${packet.leaveLetter.approvedStart} to ${packet.leaveLetter.approvedEnd}) covers the day you leave (${packet.flight?.departDate}) and the day you land back (${formatIsoDateUtc(arrivalHome)}).`,
          evidence: [packet.leaveLetter.evidence],
          suggestedAction: 'Nothing to change.',
        })
      }
    }
  }

  // 3. The applicant's name should read the same on every document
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
        discrepancies.push(`The ${label} says "${value}"`)
        if (ev) evidence.push(`${label}: ${ev}`)
      }
    }

    compareName('flight ticket', packet.flight?.passengerName, packet.flight?.evidence)
    packet.hotels.forEach((h, i) =>
      compareName(`hotel booking ${i + 1}`, h.guestName, h.evidence),
    )
    compareName('leave letter', packet.leaveLetter?.employeeName, packet.leaveLetter?.evidence)
    compareName('bank statement', packet.bankStatement?.accountHolder, packet.bankStatement?.evidence)

    if (discrepancies.length > 0) {
      const n = discrepancies.length
      findings.push({
        id: 'name-mismatch',
        severity: 'warning',
        category: 'identity',
        title: `Your name differs on ${n} ${plural(n, 'document', 'documents')}`,
        detail: `${discrepancies.join('. ')}. Your passport and cover letter say "${canonicalName}". A different spelling or a missing name can trigger a manual review.`,
        evidence,
        suggestedAction:
          'Add one line to the cover letter explaining the name, or ask the airline to match your passport.',
      })
    } else {
      findings.push({
        id: 'name-pass',
        severity: 'pass',
        category: 'identity',
        title: 'Your name matches on every document',
        detail: `Every document reads "${canonicalName}".`,
        evidence: [],
        suggestedAction: 'Nothing to change.',
      })
    }
  }

  // 4. Every city in the cover letter needs a hotel or a flight behind it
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
      const list = unbookedCities.join(', ')
      const many = unbookedCities.length > 1
      findings.push({
        id: 'route-unbooked-city',
        severity: 'red_flag',
        category: 'itinerary',
        title: `${list} ${many ? 'are' : 'is'} in the cover letter but not in your bookings`,
        detail: `You say you will visit ${list}. No hotel or flight mentions ${many ? 'them' : 'it'}.`,
        evidence: [
          `Cover letter: ${packet.coverLetter.evidence}`,
          ...packet.hotels.map((h) => `Booked city: ${h.city} (${h.checkIn} to ${h.checkOut})`),
        ],
        suggestedAction: `Add proof of a day trip, or take ${list} out of the cover letter.`,
      })

      drafts.push({
        id: 'draft-cover-letter',
        recipientType: 'embassy_cover_letter',
        title: 'Embassy cover letter',
        recipient: 'The visa officer',
        subject: `Visa cover letter for ${packet.applicantName ?? 'the applicant'} (${packet.passportNumber ?? 'passport number'})`,
        body: `To the Visa Officer,\n\nI, ${packet.applicantName ?? 'the applicant'} (passport number ${packet.passportNumber ?? 'on file'}), am applying for a tourist visa for my trip from ${packet.flight?.departDate ?? ''} to ${packet.flight?.returnDate ?? ''}.\n\nConfirmed accommodation:\n${packet.hotels.map((h) => `${h.city}: ${h.hotelName} (${h.checkIn} to ${h.checkOut})`).join('\n')}\n\nEvery night of my stay matches my flight reservation (${packet.flight?.pnr ?? 'attached'}). Any visit to ${list} is planned as a same day excursion with no overnight stay. My employer (${packet.leaveLetter?.companyName ?? 'employer'}) has approved my leave for the full length of the trip.\n\nSincerely,\n\n${packet.applicantName ?? 'Applicant'}`,
      })
    } else {
      findings.push({
        id: 'route-pass',
        severity: 'pass',
        category: 'itinerary',
        title: 'Your cover letter matches your bookings',
        detail: `Every city in the cover letter (${packet.coverLetter.mentionedCities.join(', ')}) has a hotel or flight behind it.`,
        evidence: [packet.coverLetter.evidence],
        suggestedAction: 'Nothing to change.',
      })
    }
  }

  // 5. Funds, with a guardrail: a blurred balance is never guessed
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
        title: 'The bank balance could not be read',
        detail: `The balance on the statement is blurred or masked (${packet.bankStatement.rawBalanceText ?? 'unreadable'}). VisaGate will not guess money.`,
        evidence: [packet.bankStatement.evidence],
        suggestedAction:
          'Read the exact figure off your original statement and enter it here.',
        fieldKey: 'bankStatement.closingBalance',
      })
    } else if (fxQuote) {
      const requiredAmount = Math.max(1, tripNights) * guideline.perDay
      const sufficient = fxQuote.convertedAmount >= requiredAmount
      const conversion = `${fxQuote.originalAmount.toLocaleString()} ${fxQuote.from} is about ${fxQuote.convertedAmount.toLocaleString()} ${fxQuote.to} (rate ${fxQuote.rate} from ${fxQuote.source}, ${fxQuote.date})`
      if (!sufficient) {
        findings.push({
          id: 'bank-insufficient',
          severity: 'red_flag',
          category: 'finances',
          title: 'Your balance is below the daily funds guideline',
          detail: `${conversion}. The ${guideline.label} asks for ${requiredAmount.toLocaleString()} ${guideline.currency} for ${tripNights} nights.`,
          evidence: [packet.bankStatement.evidence],
          suggestedAction:
            'Attach another savings statement or a sponsorship letter before you submit.',
        })
      } else {
        findings.push({
          id: 'bank-pass',
          severity: fxQuote.degraded ? 'warning' : 'pass',
          category: 'finances',
          title: fxQuote.degraded
            ? 'Your balance passes, using a backup exchange rate'
            : 'Your balance meets the daily funds guideline',
          detail: `${conversion}. The ${guideline.label} asks for ${requiredAmount.toLocaleString()} ${guideline.currency} for ${tripNights} nights.${fxQuote.warning ? ` ${fxQuote.warning}` : ''}`,
          evidence: [packet.bankStatement.evidence],
          suggestedAction: fxQuote.degraded
            ? 'Check the live rate again when the exchange rate service is back.'
            : 'Nothing to change.',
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
