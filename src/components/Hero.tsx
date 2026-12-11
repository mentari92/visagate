import type { Copy } from '../core/i18n'
import { buildTimeline } from '../core/timeline'
import { SAMPLE_PRESETS } from '../core/samples'
import { joinCities, MARK_TONE, orderFindings } from '../lib/findings'
import type { SamplesState } from '../hooks/useSamples'
import { TimelineChart } from './TimelineChart'

interface Props {
  copy: Copy
  samples: SamplesState
  onRunSampleA: () => void
}

export function Hero({ copy, samples, onRunSampleA }: Props) {
  const sampleA = samples.status === 'ready' ? samples.results[SAMPLE_PRESETS[0].id] : null
  const model = sampleA ? buildTimeline(sampleA.packet, sampleA.findings, sampleA.fxQuote) : null
  const ordered = sampleA ? orderFindings(sampleA.findings) : null

  return (
    <div className="mx-auto grid max-w-[1440px] items-center gap-10 px-5 pb-14 pt-6 md:px-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,720px)] lg:gap-14 lg:pb-16 xl:px-20">
      <div className="flex flex-col gap-6">
        <h1 className="font-display text-[44px] font-extrabold leading-none sm:text-[56px] lg:text-[64px]">
          {copy.heroTitle}
        </h1>
        <p className="max-w-[560px] text-[17px] leading-relaxed text-on-plum/90">{copy.heroLead}</p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onRunSampleA}
            className="min-h-12 rounded-[4px] bg-amber px-6 text-[15px] font-bold text-ink hover:brightness-95"
          >
            {copy.runSampleA}
          </button>
          <a
            href="#workbench"
            className="inline-flex min-h-12 items-center rounded-[4px] border-[1.5px] border-on-plum px-5 text-[15px] font-bold hover:bg-on-plum/10"
          >
            {copy.uploadDocs}
          </a>
        </div>
      </div>

      <div className="rounded-[4px] border border-line bg-paper p-5 text-ink md:p-6">
        {samples.status === 'loading' && <p className="py-16 text-center text-ink2">{copy.loadingSamples}</p>}
        {samples.status === 'error' && <p className="py-16 text-center text-ink2">{copy.sampleError}</p>}
        {sampleA && model && ordered && (
          <>
            <div className="mb-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
              <h2 className="font-display text-lg font-bold">{copy.sampleHeading(sampleA.packet.applicantName ?? '')}</h2>
              <p className="text-[12.5px] text-ink2">{copy.sheetMeta(sampleA.tripNights, joinCities(sampleA))}</p>
            </div>
            <TimelineChart model={model} marks={ordered.marks} variant="hero" />
            <ol className="mt-4 flex flex-col gap-1">
              {ordered.sorted
                .filter((f) => ordered.marks[f.id])
                .map((f) => (
                  <li key={f.id} className="flex items-center gap-2.5 text-[12.5px] text-ink2">
                    <span
                      className={`flex size-[18px] shrink-0 items-center justify-center rounded-full text-[10.5px] font-extrabold text-paper ${MARK_TONE[ordered.marks[f.id].tone]}`}
                    >
                      {ordered.marks[f.id].n}
                    </span>
                    {f.title}
                  </li>
                ))}
            </ol>
          </>
        )}
      </div>
    </div>
  )
}
