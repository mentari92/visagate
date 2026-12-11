import type { DocumentInput } from './schemas'

export interface SamplePacketPreset {
  id: string
  label: string
  badge: string
  description: string
  userRequest: string
  documents: DocumentInput[]
}

export const SAMPLE_PRESETS: SamplePacketPreset[] = [
  {
    id: 'schengen-red-flags',
    label: 'Sample A: Schengen Trip (3 Red Flags + Blurred Bank)',
    badge: 'Recommended Demo',
    description:
      'Aarav Kumar Sharma (DEL -> AMS/CDG, 8 nights). Triggers 1 gap night, leave letter 3 days short, missing middle name + unbooked Brussels, and blurred bank balance guardrail.',
    userRequest:
      'Audit my 8-night Schengen tourist visa packet for Amsterdam and Paris, check my INR bank balance against the €100/day rule, and draft any fix emails I need.',
    documents: [
      {
        id: 'doc-flight-a',
        type: 'flight',
        filename: 'flight_pnr_LH8K2P.txt',
        mimeType: 'text/plain',
        textContent: `FLIGHT RESERVATION (PNR: LH8K2P)
Passenger Name: AARAV SHARMA
Outbound: DEL (New Delhi) -> AMS (Amsterdam) | Depart: 2027-03-10 | Arrive: 2027-03-10
Return: CDG (Paris) -> DEL (New Delhi) | Depart: 2027-03-18 | Arrive: 2027-03-19
Status: Confirmed`,
      },
      {
        id: 'doc-hotel-a',
        type: 'hotel',
        filename: 'hotel_bookings_eu.txt',
        mimeType: 'text/plain',
        textContent: `HOTEL BOOKING #1
Hotel: Canal View Boutique Hotel, Amsterdam
Guest Name: Aarav Kumar Sharma
Check-in: 2027-03-10 | Check-out: 2027-03-13 (3 nights)

HOTEL BOOKING #2
Hotel: Hotel Lumiere Montmartre, Paris
Guest Name: Aarav Kumar Sharma
Check-in: 2027-03-14 | Check-out: 2027-03-18 (4 nights)`,
      },
      {
        id: 'doc-leave-a',
        type: 'leave_letter',
        filename: 'employer_noc_apex.txt',
        mimeType: 'text/plain',
        textContent: `EMPLOYER NO OBJECTION CERTIFICATE (NOC)
Company: Apex Cloud Systems Pvt. Ltd., Bengaluru
Employee: Aarav Kumar Sharma (Senior Product Analyst)
Approved Leave Dates: 2027-03-10 to 2027-03-16
Return to Office: 2027-03-17`,
      },
      {
        id: 'doc-cover-a',
        type: 'cover_letter',
        filename: 'cover_letter_schengen.txt',
        mimeType: 'text/plain',
        textContent: `SCHENGEN VISA COVER LETTER
Applicant: Aarav Kumar Sharma | Passport: Z4829103
I plan to visit Amsterdam, Brussels, and Paris from 2027-03-10 to 2027-03-18 for tourism and will return to Bengaluru to resume work.`,
      },
      {
        id: 'doc-bank-a',
        type: 'bank_statement',
        filename: 'bank_statement_scan_blur.txt',
        mimeType: 'text/plain',
        textContent: `HDFC BANK STATEMENT (SCANNED COPY)
Account Holder: Aarav Kumar Sharma
Closing Balance: INR 3,██,400 [SCAN BLURRED / UNREADABLE DIGITS]`,
      },
    ],
  },
  {
    id: 'schengen-clean',
    label: 'Sample B: Clean Schengen Packet (Ready to Submit)',
    badge: '0 Red Flags',
    description:
      'Meera Nair (BOM -> ZRH, 7 nights). Fully consistent names, continuous hotel coverage, leave buffer, and verified INR 485,000 balance.',
    userRequest:
      'Verify my 7-night Switzerland Schengen visa packet and confirm whether my INR 485,000 balance meets the daily funds threshold.',
    documents: [
      {
        id: 'doc-flight-b',
        type: 'flight',
        filename: 'flight_pnr_LX155.txt',
        mimeType: 'text/plain',
        textContent: `FLIGHT RESERVATION (PNR: LX155)
Passenger Name: MEERA NAIR
Outbound: BOM (Mumbai) -> ZRH (Zurich) | Depart: 2027-04-05 | Arrive: 2027-04-05
Return: ZRH (Zurich) -> BOM (Mumbai) | Depart: 2027-04-12 | Arrive: 2027-04-12`,
      },
      {
        id: 'doc-hotel-b',
        type: 'hotel',
        filename: 'hotels_switzerland.txt',
        mimeType: 'text/plain',
        textContent: `HOTEL BOOKING #1
Hotel: Alpine Stay Zurich, Zurich
Guest Name: Meera Nair
Check-in: 2027-04-05 | Check-out: 2027-04-09 (4 nights)

HOTEL BOOKING #2
Hotel: Lakeview Hotel Lucerne, Lucerne
Guest Name: Meera Nair
Check-in: 2027-04-09 | Check-out: 2027-04-12 (3 nights)`,
      },
      {
        id: 'doc-leave-b',
        type: 'leave_letter',
        filename: 'employer_noc_meera.txt',
        mimeType: 'text/plain',
        textContent: `EMPLOYER NOC
Company: FinEdge Solutions, Mumbai
Employee: Meera Nair
Approved Leave Dates: 2027-04-04 to 2027-04-13
Return to Office: 2027-04-14`,
      },
      {
        id: 'doc-cover-b',
        type: 'cover_letter',
        filename: 'cover_letter_meera.txt',
        mimeType: 'text/plain',
        textContent: `COVER LETTER
Applicant: Meera Nair | Passport: P9182734
I plan to visit Zurich and Lucerne from 2027-04-05 to 2027-04-12 for tourism.`,
      },
      {
        id: 'doc-bank-b',
        type: 'bank_statement',
        filename: 'icici_bank_meera.txt',
        mimeType: 'text/plain',
        textContent: `ICICI BANK STATEMENT
Account Holder: Meera Nair
Closing Balance: INR 485,000`,
      },
    ],
  },
  {
    id: 'indonesia-low-funds',
    label: 'Sample C: Jakarta -> Paris (Low IDR Funds Check)',
    badge: 'IDR -> EUR FX',
    description:
      'Rina Wijaya (CGK -> CDG, 6 nights). Tests live IDR -> EUR conversion via frankfurter.dev and flags insufficient funds below €600.',
    userRequest:
      'Check my 6-night France Schengen visa packet from Jakarta and verify if IDR 8,500,000 is enough for 6 nights in Paris.',
    documents: [
      {
        id: 'doc-flight-c',
        type: 'flight',
        filename: 'flight_cgk_cdg.txt',
        mimeType: 'text/plain',
        textContent: `FLIGHT RESERVATION (PNR: AF259)
Passenger Name: Rina Wijaya
Outbound: CGK (Jakarta) -> CDG (Paris) | Depart: 2027-05-01 | Arrive: 2027-05-01
Return: CDG (Paris) -> CGK (Jakarta) | Depart: 2027-05-07 | Arrive: 2027-05-08`,
      },
      {
        id: 'doc-hotel-c',
        type: 'hotel',
        filename: 'hotel_paris_rina.txt',
        mimeType: 'text/plain',
        textContent: `HOTEL BOOKING #1
Hotel: Hotel Saint-Germain, Paris
Guest Name: Rina Wijaya
Check-in: 2027-05-01 | Check-out: 2027-05-07 (6 nights)`,
      },
      {
        id: 'doc-leave-c',
        type: 'leave_letter',
        filename: 'leave_rina.txt',
        mimeType: 'text/plain',
        textContent: `SURAT CUTI / LEAVE LETTER
Company: Nusantara Digital Studio, Jakarta
Employee: Rina Wijaya
Approved Leave Dates: 2027-05-01 to 2027-05-09
Return to Office: 2027-05-10`,
      },
      {
        id: 'doc-cover-c',
        type: 'cover_letter',
        filename: 'cover_rina.txt',
        mimeType: 'text/plain',
        textContent: `COVER LETTER
Applicant: Rina Wijaya | Passport: C7729101
I plan to visit Paris from 2027-05-01 to 2027-05-07 for tourism.`,
      },
      {
        id: 'doc-bank-c',
        type: 'bank_statement',
        filename: 'bca_statement_rina.txt',
        mimeType: 'text/plain',
        textContent: `BCA BANK STATEMENT
Account Holder: Rina Wijaya
Closing Balance: IDR 8,500,000`,
      },
    ],
  },
]
