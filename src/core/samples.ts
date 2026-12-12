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
      'Amara Okafor (LOS -> AMS/CDG, 8 nights). Triggers 1 gap night, leave letter 3 days short, a misspelled name on the ticket + unbooked Brussels, and blurred bank balance guardrail.',
    userRequest:
      'Audit my 8-night Schengen tourist visa packet for Amsterdam and Paris, check my NGN bank balance against the €100/day rule, and draft any fix emails I need.',
    documents: [
      {
        id: 'doc-flight-a',
        type: 'flight',
        filename: 'flight_pnr_KL5N8Q.txt',
        mimeType: 'text/plain',
        textContent: `FLIGHT RESERVATION (PNR: KL5N8Q)
Passenger Name: AMARA OKAFFOR
Outbound: LOS (Lagos) -> AMS (Amsterdam) | Depart: 2027-03-10 | Arrive: 2027-03-10
Return: CDG (Paris) -> LOS (Lagos) | Depart: 2027-03-18 | Arrive: 2027-03-19
Status: Confirmed`,
      },
      {
        id: 'doc-hotel-a',
        type: 'hotel',
        filename: 'hotel_bookings_eu.txt',
        mimeType: 'text/plain',
        textContent: `HOTEL BOOKING #1
Hotel: Canal View Boutique Hotel, Amsterdam
Guest Name: Amara Okafor
Check-in: 2027-03-10 | Check-out: 2027-03-13 (3 nights)

HOTEL BOOKING #2
Hotel: Hotel Lumiere Montmartre, Paris
Guest Name: Amara Okafor
Check-in: 2027-03-14 | Check-out: 2027-03-18 (4 nights)`,
      },
      {
        id: 'doc-leave-a',
        type: 'leave_letter',
        filename: 'employer_noc_eko.txt',
        mimeType: 'text/plain',
        textContent: `EMPLOYER NO OBJECTION LETTER
Company: Eko Digital Services Ltd., Lagos
Employee: Amara Okafor (Senior Product Analyst)
Approved Leave Dates: 2027-03-10 to 2027-03-16
Return to Office: 2027-03-17`,
      },
      {
        id: 'doc-cover-a',
        type: 'cover_letter',
        filename: 'cover_letter_schengen.txt',
        mimeType: 'text/plain',
        textContent: `SCHENGEN VISA COVER LETTER
Applicant: Amara Okafor | Passport: A08217344
I plan to visit Amsterdam, Brussels, and Paris from 2027-03-10 to 2027-03-18 for tourism and will return to Lagos to resume work.`,
      },
      {
        id: 'doc-bank-a',
        type: 'bank_statement',
        filename: 'bank_statement_scan_blur.txt',
        mimeType: 'text/plain',
        textContent: `GTBANK STATEMENT (SCANNED COPY)
Account Holder: Amara Okafor
Closing Balance: NGN 3,█00,000 [SCAN BLURRED / UNREADABLE DIGITS]`,
      },
    ],
  },
  {
    id: 'schengen-clean',
    label: 'Sample B: Clean Schengen Packet (Ready to Submit)',
    badge: '0 Red Flags',
    description:
      'Karim Haddad (DXB -> ZRH, 7 nights). Fully consistent names, continuous hotel coverage, leave buffer, and a verified AED 21,500 balance.',
    userRequest:
      'Verify my 7-night Switzerland Schengen visa packet and confirm whether my AED 21,500 balance meets the daily funds threshold.',
    documents: [
      {
        id: 'doc-flight-b',
        type: 'flight',
        filename: 'flight_pnr_EK85ZK.txt',
        mimeType: 'text/plain',
        textContent: `FLIGHT RESERVATION (PNR: EK85ZK)
Passenger Name: KARIM HADDAD
Outbound: DXB (Dubai) -> ZRH (Zurich) | Depart: 2027-04-05 | Arrive: 2027-04-05
Return: ZRH (Zurich) -> DXB (Dubai) | Depart: 2027-04-12 | Arrive: 2027-04-12`,
      },
      {
        id: 'doc-hotel-b',
        type: 'hotel',
        filename: 'hotels_switzerland.txt',
        mimeType: 'text/plain',
        textContent: `HOTEL BOOKING #1
Hotel: Alpine Stay Zurich, Zurich
Guest Name: Karim Haddad
Check-in: 2027-04-05 | Check-out: 2027-04-09 (4 nights)

HOTEL BOOKING #2
Hotel: Lakeview Hotel Lucerne, Lucerne
Guest Name: Karim Haddad
Check-in: 2027-04-09 | Check-out: 2027-04-12 (3 nights)`,
      },
      {
        id: 'doc-leave-b',
        type: 'leave_letter',
        filename: 'employer_noc_gulf.txt',
        mimeType: 'text/plain',
        textContent: `EMPLOYER NOC
Company: Gulf Logistics Solutions LLC, Dubai
Employee: Karim Haddad
Approved Leave Dates: 2027-04-04 to 2027-04-13
Return to Office: 2027-04-14`,
      },
      {
        id: 'doc-cover-b',
        type: 'cover_letter',
        filename: 'cover_letter_switzerland.txt',
        mimeType: 'text/plain',
        textContent: `COVER LETTER
Applicant: Karim Haddad | Passport: R7421186
I plan to visit Zurich and Lucerne from 2027-04-05 to 2027-04-12 for tourism.`,
      },
      {
        id: 'doc-bank-b',
        type: 'bank_statement',
        filename: 'emirates_nbd_statement.txt',
        mimeType: 'text/plain',
        textContent: `EMIRATES NBD STATEMENT
Account Holder: Karim Haddad
Closing Balance: AED 21,500.00`,
      },
    ],
  },
  {
    id: 'indonesia-low-funds',
    label: 'Sample C: Jakarta -> Paris (Low IDR Funds Check)',
    badge: 'IDR -> EUR FX',
    description:
      'Mentari Rahman (CGK -> CDG, 6 nights). Tests live IDR -> EUR conversion via frankfurter.dev and flags insufficient funds below €600.',
    userRequest:
      'Check my 6-night France Schengen visa packet from Jakarta and verify if IDR 8,500,000 is enough for 6 nights in Paris.',
    documents: [
      {
        id: 'doc-flight-c',
        type: 'flight',
        filename: 'flight_cgk_cdg.txt',
        mimeType: 'text/plain',
        textContent: `FLIGHT RESERVATION (PNR: AF259)
Passenger Name: Mentari Rahman
Outbound: CGK (Jakarta) -> CDG (Paris) | Depart: 2027-05-01 | Arrive: 2027-05-01
Return: CDG (Paris) -> CGK (Jakarta) | Depart: 2027-05-07 | Arrive: 2027-05-08`,
      },
      {
        id: 'doc-hotel-c',
        type: 'hotel',
        filename: 'hotel_paris_mentari.txt',
        mimeType: 'text/plain',
        textContent: `HOTEL BOOKING #1
Hotel: Hotel Saint-Germain, Paris
Guest Name: Mentari Rahman
Check-in: 2027-05-01 | Check-out: 2027-05-07 (6 nights)`,
      },
      {
        id: 'doc-leave-c',
        type: 'leave_letter',
        filename: 'leave_mentari.txt',
        mimeType: 'text/plain',
        textContent: `SURAT CUTI / LEAVE LETTER
Company: PT Kreasi Nusantara Teknologi, Jakarta
Employee: Mentari Rahman
Approved Leave Dates: 2027-05-01 to 2027-05-09
Return to Office: 2027-05-10`,
      },
      {
        id: 'doc-cover-c',
        type: 'cover_letter',
        filename: 'cover_mentari.txt',
        mimeType: 'text/plain',
        textContent: `COVER LETTER
Applicant: Mentari Rahman | Passport: C7729101
I plan to visit Paris from 2027-05-01 to 2027-05-07 for tourism.`,
      },
      {
        id: 'doc-bank-c',
        type: 'bank_statement',
        filename: 'bca_statement_mentari.txt',
        mimeType: 'text/plain',
        textContent: `BCA BANK STATEMENT
Account Holder: Mentari Rahman
Closing Balance: Rp 8.500.000,00`,
      },
    ],
  },
]
