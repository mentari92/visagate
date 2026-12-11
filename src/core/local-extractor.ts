import type { DocumentInput, ExtractedPacket } from './schemas'

/**
 * Deterministic fallback extractor for plain-text visa documents.
 * Used when no LLM API key is configured or when upstream LLM APIs fail/rate-limit,
 * ensuring safe failure & graceful recovery without hallucinating blurred numbers.
 */
export function extractPacketDeterministically(
  documents: DocumentInput[],
): ExtractedPacket {
  const byType = (t: DocumentInput['type']) =>
    documents
      .filter((d) => d.type === t)
      .map((d) => d.textContent ?? '')
      .join('\n\n')
  const allText = documents.map((d) => d.textContent ?? '').join('\n\n')

  const flightText = byType('flight') || allText
  const hotelText = byType('hotel') || allText
  const leaveText = byType('leave_letter') || allText
  const coverText = byType('cover_letter') || allText
  const bankText = byType('bank_statement') || allText

  const pnr = matchGroup(flightText, /PNR[:\s#]+([A-Z0-9]{5,8})/i)
  const passengerName = matchGroup(flightText, /Passenger Name:\s*([^\n|]+)/i)
  const outboundLine = matchGroup(flightText, /Outbound:\s*([^\n]+)/i)
  const returnLine = matchGroup(flightText, /Return:\s*([^\n]+)/i)
  const departDate =
    matchGroup(outboundLine ?? '', /Depart:\s*(\d{4}-\d{2}-\d{2})/i) ??
    matchGroup(flightText, /Depart:\s*(\d{4}-\d{2}-\d{2})/i)
  const returnDate = matchGroup(returnLine ?? '', /Depart:\s*(\d{4}-\d{2}-\d{2})/i)
  const arrivalDateHome =
    matchGroup(returnLine ?? '', /Arrive:\s*(\d{4}-\d{2}-\d{2})/i) ?? returnDate

  // Parse multiple hotel blocks
  const hotels: ExtractedPacket['hotels'] = []
  const hotelBlocks = hotelText.split(/HOTEL BOOKING #\d+/i).filter((b) => b.trim())
  for (const block of hotelBlocks) {
    const hotelLine = matchGroup(block, /Hotel:\s*([^\n]+)/i)
    const guestName = matchGroup(block, /Guest(?: Name)?:\s*([^\n]+)/i)
    const checkIn = matchGroup(block, /Check-in:\s*(\d{4}-\d{2}-\d{2})/i)
    const checkOut = matchGroup(block, /Check-out:\s*(\d{4}-\d{2}-\d{2})/i)
    if (hotelLine && checkIn && checkOut) {
      const parts = hotelLine.split(',').map((s) => s.trim())
      const city = parts.length > 1 ? parts[parts.length - 1] : hotelLine.trim()
      hotels.push({
        hotelName: parts[0],
        city,
        guestName: guestName ?? passengerName ?? 'Unknown',
        checkIn,
        checkOut,
        evidence: `${hotelLine} | Check-in: ${checkIn}, Check-out: ${checkOut}`,
        confidence: 0.92,
      })
    }
  }

  const companyName = matchGroup(leaveText, /Company:\s*([^\n]+)/i)
  const employeeName = matchGroup(leaveText, /Employee:\s*([^\n(]+)/i)
  const leaveDatesMatch = /Approved Leave Dates:\s*(\d{4}-\d{2}-\d{2})\s*to\s*(\d{4}-\d{2}-\d{2})/i.exec(
    leaveText,
  )
  const returnToOffice = matchGroup(leaveText, /Return to Office:\s*(\d{4}-\d{2}-\d{2})/i)

  const coverApplicant = matchGroup(coverText, /Applicant:\s*([^\n|]+)/i)
  const passportNumber = matchGroup(coverText, /Passport:\s*([A-Z0-9]+)/i)
  const visitMatch = /visit\s+([A-Za-z,\s]+?)\s+from\s+(\d{4}-\d{2}-\d{2})\s+to\s+(\d{4}-\d{2}-\d{2})/i.exec(
    coverText,
  )
  const mentionedCities = visitMatch
    ? visitMatch[1]
        .split(/,|\band\b/i)
        .map((c) => c.trim())
        .filter((c) => c.length > 1)
    : []

  const accountHolder = matchGroup(bankText, /Account Holder:\s*([^\n]+)/i)
  const rawBalanceLine = matchGroup(bankText, /Closing Balance:\s*([^\n]+)/i)
  const isBlurred =
    !rawBalanceLine ||
    /BLUR|UNREADABLE|█|\*|\[SCAN/i.test(rawBalanceLine) ||
    !/\d/.test(rawBalanceLine)

  let closingBalance: number | null = null
  let currency: string | null = null
  if (rawBalanceLine) {
    const curMatch = /\b(INR|IDR|EUR|USD|GBP|SGD|AUD|JPY)\b/i.exec(rawBalanceLine)
    currency = curMatch ? curMatch[1].toUpperCase() : null
    if (!isBlurred) {
      const numMatch = rawBalanceLine.match(/[\d,]+(?:\.\d+)?/)
      if (numMatch) {
        const parsed = Number(numMatch[0].replace(/,/g, ''))
        if (Number.isFinite(parsed)) closingBalance = parsed
      }
    }
  }

  const applicantName =
    coverApplicant ?? employeeName ?? hotels[0]?.guestName ?? passengerName ?? null

  return {
    applicantName,
    passportNumber,
    destinationRegion: 'schengen',
    targetCurrency: 'EUR',
    flight:
      departDate || passengerName
        ? {
            pnr,
            passengerName,
            departDate,
            returnDate,
            arrivalDateHome,
            outboundRoute: outboundLine,
            returnRoute: returnLine,
            evidence: [passengerName ? `Passenger: ${passengerName}` : '', outboundLine ?? '', returnLine ?? '']
              .filter(Boolean)
              .join(' | '),
            confidence: 0.94,
          }
        : null,
    hotels,
    leaveLetter: leaveDatesMatch
      ? {
          employeeName: employeeName?.trim() ?? null,
          companyName,
          approvedStart: leaveDatesMatch[1],
          approvedEnd: leaveDatesMatch[2],
          returnToOffice,
          evidence: `Approved Leave: ${leaveDatesMatch[1]} to ${leaveDatesMatch[2]}${returnToOffice ? `, Return: ${returnToOffice}` : ''}`,
          confidence: 0.95,
        }
      : null,
    coverLetter:
      coverApplicant || mentionedCities.length > 0
        ? {
            applicantName: coverApplicant,
            statedStart: visitMatch?.[2] ?? null,
            statedEnd: visitMatch?.[3] ?? null,
            mentionedCities,
            evidence: visitMatch ? visitMatch[0] : coverText.slice(0, 140),
            confidence: 0.91,
          }
        : null,
    bankStatement: rawBalanceLine
      ? {
          accountHolder,
          closingBalance,
          currency,
          unreadable: isBlurred,
          rawBalanceText: rawBalanceLine,
          evidence: `Closing Balance: ${rawBalanceLine}`,
          confidence: isBlurred ? 0.25 : 0.93,
        }
      : null,
  }
}

function matchGroup(text: string, regex: RegExp): string | null {
  const m = regex.exec(text)
  return m?.[1]?.trim() ?? null
}
