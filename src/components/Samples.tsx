import type { Copy } from '../core/i18n'
import { buildTimeline } from '../core/timeline'
import { SAMPLE_PRESETS } from '../core/samples'
import { joinCities, orderFindings } from '../lib/findings'
import type { SamplesState } from '../hooks/useSamples'
import { TimelineChart } from './TimelineChart'

const LETTERS = ['A', 'B', 'C'] as const

interface Props {
  copy: Copy
  samples: SamplesState
  disabled: boolean
  onRun: (id: string) => void
}

export function Samples({ copy, samples, disabled, onRun }: Props) {
  return (
    <section id="samples" className="mx-auto max-w-[1440px] scroll-mt-4 px-5 py-14 md:px-12 xl:px-20">
      <h2 className="font-display text-[32px] font-extrabold md:text-4xl">{copy.samplesTitle}</h2>
      <p className="mt-2 max-w-[640px] text-[15px] text-ink2">{copy.samplesIntro}</p>
      <ul className="mt-6 border-b border-line">
        {SAMPLE_PRESETS.map((preset, i) => {
          const letter = LETTERS[i]
          const result = samples.status === 'ready' ? samples.results[preset.id] : null
          const ordered = result ? orderFindings(result.findings) : null
          const model = result ? buildTimeline(result.packet, result.findings, result.fxQuote) : null
          const cities = result ? joinCities(result) : ''
          const ready = result?.overallStatus === 'READY_TO_SUBMIT'
          return (
            <li
              key={preset.id}
              className="grid items-center gap-x-8 gap-y-4 border-t border-line py-6 md:grid-cols-[48px_minmax(0,340px)_300px_minmax(0,1fr)]"
            >
              <span className="font-display text-[54px] font-extrabold leading-none max-md:hidden">{letter}</span>
              <div className="flex flex-col gap-1">
                <h3 className="font-display text-[21px] font-bold leading-tight">
                  <span className="mr-2 font-extrabold md:hidden">{letter}</span>
                  {copy.sampleTitles[letter]}
                </h3>
                {result && (
                  <p className="text-[13.5px] text-ink2">{copy.sheetMeta(result.tripNights, cities)}</p>
                )}
              </div>
              <div>
                {model && ordered ? (
                  <TimelineChart model={model} marks={ordered.marks} variant="mini" />
                ) : (
                  <p className="text-[13px] text-ink2">{samples.status === 'error' ? '' : copy.loadingSamples}</p>
                )}
              </div>
              <div className="flex flex-col items-start gap-3">
                {ordered && (
                  <p className={`text-[15px] font-semibold ${ready ? 'text-pass' : 'text-flag'}`}>
                    {ready ? copy.outcomeReady : copy.outcomeIssues(ordered.red, ordered.manual)}
                  </p>
                )}
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onRun(preset.id)}
                  className="min-h-11 rounded-[4px] border-[1.5px] border-ink px-4 text-[13.5px] font-bold hover:bg-ink hover:text-page disabled:opacity-50"
                >
                  {copy.runSample} {letter}
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
