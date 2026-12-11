import { shortDate } from './format'
import {
  addDaysUtc,
  diffDaysUtc,
  formatIsoDateUtc,
  getRegionGuideline,
  parseIsoDateUtc,
} from './rule-engine'
import type { AuditFinding, ExtractedPacket, FxQuote } from './schemas'

export type BarKind = 'ok' | 'ink' | 'sand' | 'bad' | 'man'

export interface TimelineBar {
  /** Column index, inclusive. */
  from: number
  /** Column index, exclusive. */
  to: number
  kind: BarKind
  text?: string
  /** A shorter label for charts where the bar is only a column or two wide. */
  short?: string
  /** Id of the finding this bar explains, so the UI can number it. */
  findingId?: string
}

export interface TimelineLane {
  id: 'flight' | 'hotels' | 'leave' | 'cover' | 'bank'
  label: string
  bars: TimelineBar[]
}

export interface TimelineModel {
  /** One ISO date per column. */
  days: string[]
  lanes: TimelineLane[]
}

const MAX_DAYS = 60

/**
 * Lays every document of the packet on one shared date axis. All the geometry comes from
 * the extracted packet; a bar only points at a finding that really exists.
 */
export function buildTimeline(
  packet: ExtractedPacket,
  findings: AuditFinding[],
  fxQuote: FxQuote | null,
): TimelineModel | null {
  const flight = packet.flight
  const depart = parseIsoDateUtc(flight?.departDate)
  const ret = parseIsoDateUtc(flight?.returnDate)
  const home = parseIsoDateUtc(flight?.arrivalDateHome) ?? ret
  const leaveStart = parseIsoDateUtc(packet.leaveLetter?.approvedStart)
  const leaveEnd = parseIsoDateUtc(packet.leaveLetter?.approvedEnd)
  const coverStart = parseIsoDateUtc(packet.coverLetter?.statedStart) ?? depart
  const coverEnd = parseIsoDateUtc(packet.coverLetter?.statedEnd) ?? ret

  const dates = [depart, ret, home, leaveStart, leaveEnd, coverStart, coverEnd].filter(
    (d): d is Date => d !== null,
  )
  for (const h of packet.hotels) {
    for (const d of [parseIsoDateUtc(h.checkIn), parseIsoDateUtc(h.checkOut)]) if (d) dates.push(d)
  }
  if (dates.length === 0) return null

  const start = new Date(Math.min(...dates.map((d) => d.getTime())))
  const end = new Date(Math.max(...dates.map((d) => d.getTime())))
  const count = diffDaysUtc(start, end) + 1
  if (count > MAX_DAYS) return null

  const days = Array.from({ length: count }, (_, i) => formatIsoDateUtc(addDaysUtc(start, i)))
  const idx = (d: Date) => diffDaysUtc(start, d)
  const has = (id: string) => findings.some((f) => f.id === id)
  const link = (id: string) => (has(id) ? id : undefined)
  const lanes: TimelineLane[] = []

  if (depart || ret) {
    const bars: TimelineBar[] = []
    if (depart) {
      bars.push({
        from: idx(depart),
        to: idx(depart) + 1,
        kind: 'ink',
        text: 'Flies out',
        short: 'Out',
        findingId: link('name-mismatch'),
      })
    }
    if (ret && home) {
      bars.push({
        from: idx(ret),
        to: idx(home) + 1,
        kind: 'ink',
        text: home.getTime() === ret.getTime() ? 'Flies back' : `Back, lands ${shortDate(formatIsoDateUtc(home))}`,
        short: `Lands ${shortDate(formatIsoDateUtc(home))}`,
      })
    }
    lanes.push({ id: 'flight', label: 'Flight', bars })
  }

  if (packet.hotels.length > 0) {
    const bars: TimelineBar[] = []
    const covered = new Set<string>()
    for (const h of packet.hotels) {
      const checkIn = parseIsoDateUtc(h.checkIn)
      const checkOut = parseIsoDateUtc(h.checkOut)
      if (!checkIn || !checkOut || checkOut <= checkIn) continue
      bars.push({ from: idx(checkIn), to: idx(checkOut), kind: 'ok', text: h.city || h.hotelName })
      for (let i = 0; i < diffDaysUtc(checkIn, checkOut); i += 1) {
        covered.add(formatIsoDateUtc(addDaysUtc(checkIn, i)))
      }
    }
    if (depart && ret) {
      let runStart = -1
      const nights = diffDaysUtc(depart, ret)
      for (let i = 0; i <= nights; i += 1) {
        const missing = i < nights && !covered.has(formatIsoDateUtc(addDaysUtc(depart, i)))
        if (missing && runStart < 0) runStart = i
        if (!missing && runStart >= 0) {
          bars.push({
            from: idx(depart) + runStart,
            to: idx(depart) + i,
            kind: 'bad',
            text: 'No hotel',
            short: 'Gap',
            findingId: link('gap-night'),
          })
          runStart = -1
        }
      }
    }
    bars.sort((a, b) => a.from - b.from)
    lanes.push({ id: 'hotels', label: 'Hotels', bars })
  }

  if (leaveStart && leaveEnd) {
    const bars: TimelineBar[] = []
    const startShort = shortDate(formatIsoDateUtc(leaveStart))
    const endShort = shortDate(formatIsoDateUtc(leaveEnd))
    if (depart && depart < leaveStart) {
      bars.push({
        from: idx(depart),
        to: idx(leaveStart),
        kind: 'bad',
        text: 'Not covered',
        findingId: link('leave-mismatch'),
      })
    }
    bars.push({
      from: idx(leaveStart),
      to: idx(leaveEnd) + 1,
      kind: 'ok',
      text: `Approved ${startShort} to ${endShort}`,
    })
    if (home && home > leaveEnd) {
      const short = diffDaysUtc(leaveEnd, home)
      bars.push({
        from: idx(leaveEnd) + 1,
        to: idx(home) + 1,
        kind: 'bad',
        text: `Not covered, ${short} ${short === 1 ? 'day' : 'days'}`,
        findingId: link('leave-mismatch'),
      })
    }
    lanes.push({ id: 'leave', label: 'Leave letter', bars })
  }

  if (packet.coverLetter && coverStart && coverEnd) {
    const cities = packet.coverLetter.mentionedCities
    lanes.push({
      id: 'cover',
      label: 'Cover letter',
      bars: [
        {
          from: idx(coverStart),
          to: idx(coverEnd) + 1,
          kind: 'sand',
          text:
            `Says ${shortDate(formatIsoDateUtc(coverStart))} to ${shortDate(formatIsoDateUtc(coverEnd))}` +
            (cities.length > 0 ? `: ${cities.join(', ')}` : ''),
          findingId: link('route-unbooked-city'),
        },
      ],
    })
  }

  const bank = packet.bankStatement
  if (bank) {
    let bar: TimelineBar
    if (bank.unreadable || bank.closingBalance === null || !bank.currency) {
      bar = {
        from: 0,
        to: count,
        kind: 'man',
        text: 'The balance is unreadable, so nothing is converted',
        findingId: link('bank-unreadable'),
      }
    } else if (fxQuote) {
      const guideline = getRegionGuideline(packet.destinationRegion)
      const need = Math.max(1, nightsOf(packet)) * guideline.perDay
      const short = has('bank-insufficient')
      const currency = guideline.currency
      bar = {
        from: 0,
        to: count,
        kind: short ? 'bad' : 'ok',
        text:
          `${fxQuote.originalAmount.toLocaleString()} ${fxQuote.from} is about ${fxQuote.convertedAmount.toLocaleString()} ${fxQuote.to}` +
          (short ? `, the guideline needs ${need.toLocaleString()} ${currency}` : ''),
        findingId: link('bank-insufficient'),
      }
    } else {
      bar = {
        from: 0,
        to: count,
        kind: 'man',
        text: 'The balance could not be converted',
        findingId: link('fx-unavailable'),
      }
    }
    lanes.push({ id: 'bank', label: 'Bank balance', bars: [bar] })
  }

  return { days, lanes }
}

function nightsOf(packet: ExtractedPacket): number {
  const d = parseIsoDateUtc(packet.flight?.departDate)
  const r = parseIsoDateUtc(packet.flight?.returnDate)
  return d && r ? Math.max(0, diffDaysUtc(d, r)) : 0
}
