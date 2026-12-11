import type { CSSProperties } from 'react'
import { shortDate } from '../core/format'
import type { BarKind, TimelineBar, TimelineModel } from '../core/timeline'
import { MARK_TONE, type Mark } from '../lib/findings'

export type TimelineVariant = 'hero' | 'full' | 'mini'

const BAR_STYLE: Record<BarKind, string> = {
  ok: 'bg-pass text-paper',
  ink: 'bg-ink text-page',
  sand: 'bg-sand text-ink border border-line',
  bad: 'border-2 border-flag text-flag bg-paper',
  man: 'bg-check-soft text-check border border-check',
}

const LANE = {
  hero: { lane: 'sm:h-11', label: 'sm:w-28', bar: 'sm:top-2 sm:h-7', mark: 'sm:-top-0.5', text: 'text-xs' },
  full: { lane: 'sm:h-[58px]', label: 'sm:w-44', bar: 'sm:top-[11px] sm:h-9', mark: 'sm:top-px', text: 'text-[13.5px]' },
  mini: { lane: 'h-5', label: '', bar: 'top-1 h-3', mark: '', text: '' },
} as const

function dayLabel(iso: string, index: number, previous: string | null): string {
  const day = Number(iso.slice(8, 10))
  if (index === 0 || (previous && previous.slice(5, 7) !== iso.slice(5, 7))) return shortDate(iso)
  return String(day)
}

interface Props {
  model: TimelineModel
  marks: Record<string, Mark>
  variant: TimelineVariant
}

export function TimelineChart({ model, marks, variant }: Props) {
  const n = model.days.length
  const size = LANE[variant]
  const mini = variant === 'mini'
  const step = n > 16 ? Math.ceil(n / 16) : 1
  const pct = (i: number) => `${(i / n) * 100}%`

  const renderBar = (bar: TimelineBar, key: string) => {
    const mark = bar.findingId ? marks[bar.findingId] : undefined
    return (
      <div key={key}>
        <div
          title={bar.text}
          className={`absolute flex items-center overflow-hidden rounded-[3px] ${mini ? size.bar : `top-[7px] h-5 ${size.bar}`} ${BAR_STYLE[bar.kind]}`}
          style={{ left: `calc(${pct(bar.from)} + 1px)`, width: `calc(${((bar.to - bar.from) / n) * 100}% - 2px)` }}
        >
          {!mini && bar.text && (
            <span className={`hidden truncate px-2.5 font-semibold leading-none sm:block ${size.text}`}>
              {variant === 'hero' ? (bar.short ?? bar.text) : bar.text}
            </span>
          )}
        </div>
        {!mini && mark && (
          <span
            className={`absolute -top-[3px] flex size-[22px] items-center justify-center rounded-full text-xs font-extrabold text-paper ${size.mark} ${MARK_TONE[mark.tone]}`}
            style={{ left: `calc(${pct(bar.to)} - 24px)` }}
          >
            {mark.n}
          </span>
        )}
      </div>
    )
  }

  return (
    <div className={mini ? 'w-full max-w-[300px]' : 'w-full'}>
      {!mini && (
        <div className="flex border-b-[1.5px] border-ink pb-1.5">
          <div className={`hidden shrink-0 ${size.label} sm:block`} />
          <div className="relative h-4 flex-1">
            {model.days.map((d, i) => {
              const first = i === 0
              const last = i === n - 1 && !first
              if (!first && !last && i % step !== 0) return null
              const position = first ? 'left-0' : last ? 'right-0 sm:left-[var(--l)] sm:right-auto' : 'hidden sm:block sm:left-[var(--l)]'
              return (
                <span
                  key={d}
                  className={`absolute whitespace-nowrap text-xs text-ink2 ${first ? 'font-bold' : 'font-medium'} ${position}`}
                  style={{ '--l': pct(i) } as CSSProperties}
                >
                  {dayLabel(d, i, i > 0 ? model.days[i - 1] : null)}
                </span>
              )
            })}
          </div>
        </div>
      )}
      {model.lanes.map((lane) => (
        <div
          key={lane.id}
          className={mini ? '' : `flex flex-col border-b border-line py-1.5 sm:flex-row sm:items-center sm:py-0 ${size.lane}`}
        >
          {!mini && (
            <div className={`shrink-0 ${size.label} text-[12.5px] font-bold sm:text-[13px]`}>{lane.label}</div>
          )}
          <div className={`relative w-full ${mini ? size.lane : 'h-[34px] sm:h-full sm:w-auto sm:flex-1'}`}>
            {lane.bars.map((bar, i) => renderBar(bar, `${lane.id}-${i}`))}
          </div>
        </div>
      ))}
    </div>
  )
}
