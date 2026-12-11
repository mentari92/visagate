import type { Copy } from '../core/i18n'
import type { DestinationRegion, DocumentInput } from '../core/schemas'
import { DocumentEditor } from './DocumentEditor'

const REGIONS: Array<[DestinationRegion, string]> = [
  ['schengen', 'Schengen'],
  ['uk', 'United Kingdom'],
  ['japan', 'Japan'],
  ['us', 'United States'],
  ['other', 'Other'],
]

interface Props {
  copy: Copy
  documents: DocumentInput[]
  onDocuments: (docs: DocumentInput[]) => void
  request: string
  onRequest: (v: string) => void
  region: DestinationRegion | 'auto'
  onRegion: (v: DestinationRegion | 'auto') => void
  simulateFx: boolean
  onSimulateFx: (v: boolean) => void
  simulateLlm: boolean
  onSimulateLlm: (v: boolean) => void
  running: boolean
  error: string | null
  onRun: () => void
}

export function Workbench(p: Props) {
  const { copy } = p
  const checkbox = 'size-[18px] shrink-0 rounded-[3px] border-[1.5px] border-ink2 bg-paper accent-ink'
  return (
    <section id="workbench" className="scroll-mt-4 bg-sand">
      <div className="mx-auto grid max-w-[1440px] gap-12 px-5 py-14 md:px-12 lg:grid-cols-[420px_minmax(0,1fr)] lg:gap-16 xl:px-20">
        <div className="flex flex-col gap-5">
          <h2 className="font-display text-[26px] font-extrabold">{copy.requestTitle}</h2>
          <textarea
            aria-label={copy.requestTitle}
            value={p.request}
            onChange={(e) => p.onRequest(e.target.value)}
            placeholder={copy.requestPlaceholder}
            rows={4}
            className="w-full rounded-[4px] border-[1.5px] border-ink2 bg-paper p-4 text-[14.5px] leading-relaxed"
          />
          <label className="flex items-center justify-between gap-4 text-sm text-ink2">
            {copy.regionLabel}
            <select
              value={p.region}
              onChange={(e) => p.onRegion(e.target.value as DestinationRegion | 'auto')}
              className="h-10 rounded-[4px] border-[1.5px] border-ink2 bg-paper px-3 text-[13.5px] font-semibold text-ink"
            >
              <option value="auto">{copy.regionAuto}</option>
              {REGIONS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2.5 text-[13.5px] text-ink2">
            <input type="checkbox" className={checkbox} checked={p.simulateFx} onChange={(e) => p.onSimulateFx(e.target.checked)} />
            {copy.simulateFx}
          </label>
          <label className="flex items-center gap-2.5 text-[13.5px] text-ink2">
            <input type="checkbox" className={checkbox} checked={p.simulateLlm} onChange={(e) => p.onSimulateLlm(e.target.checked)} />
            {copy.simulateLlm}
          </label>
          <button
            type="button"
            disabled={p.running || p.documents.length === 0}
            onClick={p.onRun}
            className="min-h-[52px] rounded-[4px] bg-ink px-6 text-[15.5px] font-bold text-page hover:bg-plum disabled:opacity-50"
          >
            {p.running ? copy.running : copy.runAgent}
          </button>
          {p.documents.length === 0 && <p className="text-[13px] text-ink2">{copy.needDocuments}</p>}
          {p.error && (
            <div role="alert" className="rounded-[4px] border-[1.5px] border-flag bg-paper p-3.5">
              <p className="text-[13.5px] font-bold text-flag">{copy.errorTitle}</p>
              <p className="mt-1 text-[13.5px] text-ink2">{p.error}</p>
            </div>
          )}
        </div>
        <DocumentEditor documents={p.documents} onChange={p.onDocuments} copy={copy} />
      </div>
    </section>
  )
}
