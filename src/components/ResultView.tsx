import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import type { ManualBalance } from '../core/agent'
import { CURRENCY_CODES, currencyName, isCurrencyCode, parseAmount } from '../core/currencies'
import { formatDates } from '../core/format'
import type { Copy } from '../core/i18n'
import type { HistoryEntry } from '../core/memory'
import { buildReportMarkdown } from '../core/report'
import type { AgentStep, AuditFinding, AuditResult, LanguageCode } from '../core/schemas'
import { buildTimeline } from '../core/timeline'
import { joinCities, MARK_TONE, orderFindings, type Mark, type OrderedFindings } from '../lib/findings'
import { TimelineChart } from './TimelineChart'

const DRAFT_FOR_FINDING: Record<string, string> = {
  'draft-hotel-gap': 'gap-night',
  'draft-hr-leave': 'leave-mismatch',
  'draft-cover-letter': 'route-unbooked-city',
}

const TONE_TEXT = { flag: 'text-flag', check: 'text-check', ink: 'text-ink2' } as const

function stepState(step: AgentStep, copy: Copy): { label: string; className: string } {
  const t = copy.traceStates
  if (step.status === 'error') return { label: t.failed, className: 'text-flag' }
  if (step.status === 'pending') return { label: '', className: '' }
  if (step.status === 'running') return { label: copy.running, className: 'text-ink2' }
  if (step.status === 'done') return { label: t.done, className: 'text-pass' }
  if (step.id === 'extract') return { label: t.fallback, className: 'text-check' }
  if (step.id === 'fx') return { label: step.summary?.startsWith('Skipped') ? t.skipped : t.flagged, className: 'text-check' }
  if (step.id === 'crosscheck') return { label: t.done, className: 'text-pass' }
  return { label: t.flagged, className: 'text-check' }
}

export function StepList({ steps, copy }: { steps: AgentStep[]; copy: Copy }) {
  return (
    <ol>
      {steps.map((s, i) => {
        const state = stepState(s, copy)
        return (
          <li key={s.id} className="flex gap-3 border-b border-line py-3">
            <span className="w-[18px] font-display text-xl font-extrabold leading-none text-ink2">{i + 1}</span>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-sm font-bold">{s.label}</span>
                <span className={`shrink-0 text-[12.5px] font-bold ${state.className}`}>{state.label}</span>
              </div>
              <span className="text-xs text-ink2">{s.tool}</span>
              {s.summary && <span className="text-[12.5px] text-ink2">{formatDates(s.summary)}</span>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

function Stamp({ red, manual, status, copy }: { red: number; manual: number; status: AuditResult['overallStatus']; copy: Copy }) {
  const low = copy.stampLow(red, manual, status)
  return (
    <div
      className="flex size-[124px] shrink-0 -rotate-[7deg] flex-col items-center justify-center rounded-full border-4 border-ink bg-amber text-center text-ink md:size-[190px] md:border-[5px]"
      aria-hidden="true"
    >
      <span className="font-display text-sm font-extrabold md:text-[21px]">{copy.stampLabel}</span>
      <span className="font-display text-[50px] font-extrabold leading-[0.95] md:text-[78px]">{red}</span>
      <span className="px-3 text-[10.5px] font-bold leading-tight md:text-[12.5px]">{low}</span>
    </div>
  )
}

function Verdict({ result, copy, counts }: { result: AuditResult; copy: Copy; counts: OrderedFindings }) {
  const p = result.packet
  const headline = copy.verdict(counts.red, counts.manual, counts.tidy, result.overallStatus)
  return (
    <div className="mx-auto grid max-w-[1440px] grid-cols-[auto_1fr] items-center gap-x-6 gap-y-5 px-5 pb-10 pt-3 md:flex md:gap-14 md:px-12 md:pb-12 xl:px-20">
      <Stamp red={counts.red} manual={counts.manual} status={result.overallStatus} copy={copy} />
      <div className="order-3 col-span-2 flex flex-1 flex-col gap-3.5 md:order-none">
        <h1 className="font-display text-[32px] font-extrabold leading-[1.04] md:text-[50px]">{headline}</h1>
        <p className="max-w-[760px] text-[15.5px] text-on-plum/90">
          {copy.summary(
            p.applicantName ?? 'Unnamed applicant',
            result.tripNights,
            joinCities(result),
            result.providerUsed === 'deterministic-fallback',
            result.providerUsed,
          )}
        </p>
      </div>
      <div className="flex flex-col items-end md:w-[200px]">
        <span className="font-display text-[72px] font-extrabold leading-[0.9] text-amber md:text-[104px]">
          {result.readinessScore}
        </span>
        <span className="text-[13px] text-on-plum/90">{copy.readiness}</span>
      </div>
    </div>
  )
}

function MarkDot({ mark, size = 'size-[34px] text-base' }: { mark: Mark; size?: string }) {
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full font-extrabold text-paper ${size} ${MARK_TONE[mark.tone]}`}>
      {mark.n}
    </span>
  )
}

function BalanceForm({
  copy,
  lang,
  defaultCurrency,
  disabled,
  onSubmit,
}: {
  copy: Copy
  lang: LanguageCode
  defaultCurrency: string
  disabled: boolean
  onSubmit: (m: ManualBalance) => void
}) {
  const [amount, setAmount] = useState('')
  const [currency, setCurrency] = useState(defaultCurrency)
  const amountId = useId()
  const currencyId = useId()
  const currencyListId = useId()
  const value = parseAmount(amount)
  const valid = value !== null && value >= 0 && isCurrencyCode(currency)
  return (
    <form
      className="flex flex-wrap items-end gap-3 pt-3"
      onSubmit={(e) => {
        e.preventDefault()
        if (valid && value !== null) onSubmit({ amount: value, currency })
      }}
    >
      <div className="flex min-w-48 flex-1 flex-col gap-1.5">
        <label htmlFor={amountId} className="text-[12.5px] font-bold">
          {copy.balanceLabel}
        </label>
        <input
          id={amountId}
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder={copy.balancePlaceholder}
          className="h-11 rounded-[4px] border-[1.5px] border-check bg-paper px-3 text-sm"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={currencyId} className="text-[12.5px] font-bold">
          {copy.currencyLabel}
        </label>
        <input
          id={currencyId}
          list={currencyListId}
          value={currency}
          onChange={(e) => setCurrency(e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3))}
          autoComplete="off"
          spellCheck={false}
          className="h-11 w-24 rounded-[4px] border-[1.5px] border-check bg-paper px-3 text-center text-sm font-bold"
        />
        <datalist id={currencyListId}>
          {CURRENCY_CODES.map((code) => (
            <option key={code} value={code}>
              {currencyName(code, lang)}
            </option>
          ))}
        </datalist>
      </div>
      <button
        type="submit"
        disabled={!valid || disabled}
        className="h-11 rounded-[4px] bg-ink px-5 text-sm font-bold text-page hover:bg-plum disabled:opacity-50"
      >
        {disabled ? copy.running : copy.rerun}
      </button>
    </form>
  )
}

function FindingRow({
  f,
  mark,
  copy,
  defaultCurrency,
  lang,
  running,
  onRerun,
}: {
  f: AuditFinding
  mark: Mark | undefined
  copy: Copy
  defaultCurrency: string
  lang: LanguageCode
  running: boolean
  onRerun: (m: ManualBalance) => void
}) {
  const tone = mark ? TONE_TEXT[mark.tone] : 'text-pass'
  return (
    <li className="flex gap-5 border-b border-line py-7">
      {mark ? (
        <MarkDot mark={mark} />
      ) : (
        <span aria-hidden="true" className="flex size-[34px] shrink-0 items-center justify-center rounded-full bg-pass text-base font-extrabold text-paper">
          ✓
        </span>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        <span className={`text-[13px] font-extrabold ${tone}`}>{copy.severity[f.severity]}</span>
        <h3 className="font-display text-xl font-bold leading-tight md:text-[23px]">{formatDates(f.title)}</h3>
        <p className="text-[14.5px] leading-relaxed text-ink2">{formatDates(f.detail)}</p>
        {f.evidence.length > 0 && (
          <details className="text-[12.5px] italic text-ink2">
            <summary className="cursor-pointer not-italic font-semibold underline-offset-4 hover:underline">{copy.foundIn}</summary>
            <ul className="mt-1.5 flex flex-col gap-1">
              {f.evidence.map((e, i) => (
                <li key={i}>{formatDates(e)}</li>
              ))}
            </ul>
          </details>
        )}
        {f.severity !== 'pass' && (
          <p className="text-sm leading-relaxed">
            <strong className="font-extrabold">{copy.doThis}</strong> {formatDates(f.suggestedAction)}
          </p>
        )}
        {f.fieldKey === 'bankStatement.closingBalance' && (
          <BalanceForm copy={copy} lang={lang} defaultCurrency={defaultCurrency} disabled={running} onSubmit={onRerun} />
        )}
      </div>
    </li>
  )
}

function Drafts({ result, marks, approved, copy }: { result: AuditResult; marks: Record<string, Mark>; approved: boolean; copy: Copy }) {
  const [active, setActive] = useState(0)
  const [copied, setCopied] = useState<'yes' | 'no' | null>(null)
  const tabs = useRef<Array<HTMLButtonElement | null>>([])
  const base = useId()
  const drafts = result.drafts
  const draft = drafts[Math.min(active, drafts.length - 1)]
  const linked = marks[DRAFT_FOR_FINDING[draft.id] ?? '']

  const onKey = (e: KeyboardEvent, i: number) => {
    const next = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : null
    if (next === null) return
    e.preventDefault()
    const n = (next + drafts.length) % drafts.length
    setActive(n)
    tabs.current[n]?.focus()
  }

  const copyDraft = async () => {
    try {
      await navigator.clipboard.writeText(`${copy.subjectLine} ${formatDates(draft.subject)}\n\n${formatDates(draft.body)}`)
      setCopied('yes')
    } catch {
      setCopied('no')
    }
    setTimeout(() => setCopied(null), 2000)
  }

  return (
    <section className="bg-sand">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-5 py-14 md:px-12 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16 xl:px-20">
        <div>
          <h2 className="font-display text-[28px] font-extrabold md:text-[30px]">{copy.draftsTitle}</h2>
          <p className="mt-1 text-[14px] text-ink2">{copy.draftsHint}</p>
          <div role="tablist" aria-label={copy.draftsTitle} className="mt-4 flex flex-wrap gap-x-7 border-b-[1.5px] border-ink">
            {drafts.map((d, i) => (
              <button
                key={d.id}
                ref={(el) => {
                  tabs.current[i] = el
                }}
                role="tab"
                id={`${base}-tab-${i}`}
                aria-selected={i === active}
                aria-controls={`${base}-panel`}
                tabIndex={i === active ? 0 : -1}
                onClick={() => setActive(i)}
                onKeyDown={(e) => onKey(e, i)}
                className={`-mb-px min-h-11 border-b-[3px] pb-2.5 pt-2 text-[15px] ${
                  i === active ? 'border-flag font-extrabold' : 'border-transparent font-semibold text-ink2 hover:text-ink'
                }`}
              >
                {d.title}
              </button>
            ))}
          </div>
          <div
            role="tabpanel"
            id={`${base}-panel`}
            aria-labelledby={`${base}-tab-${active}`}
            className="flex flex-col gap-4 rounded-b-[4px] border border-line bg-paper p-6 md:px-9 md:py-8"
          >
            <p className="border-b border-line pb-3.5 text-[15px] font-bold">
              <span className="block text-[13.5px] font-normal text-ink2">{copy.toLine} {draft.recipient}</span>
              {copy.subjectLine} {formatDates(draft.subject)}
            </p>
            {formatDates(draft.body)
              .split('\n\n')
              .map((para, i) => (
                <p key={i} className="whitespace-pre-line text-[14.5px] leading-[1.65]">
                  {para}
                </p>
              ))}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                disabled={!approved}
                onClick={() => void copyDraft()}
                className="min-h-11 rounded-[4px] border-[1.5px] border-ink2 px-[18px] text-sm font-bold text-ink2 enabled:text-ink enabled:hover:bg-ink enabled:hover:text-page disabled:opacity-60"
              >
                {copied === 'yes' ? copy.copied : copy.copyDraft}
                {!approved && <span className="ml-2 text-xs font-semibold">{copy.locked}</span>}
              </button>
              {copied === 'no' && <span role="status" className="text-[13px] font-semibold text-flag">{copy.copyFailed}</span>}
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-3 lg:pt-[72px]">
          {linked && (
            <div className="flex items-center gap-2.5">
              <MarkDot mark={linked} size="size-7 text-sm" />
              <h3 className="font-display text-[19px] font-extrabold">{copy.fixesFinding(linked.n)}</h3>
            </div>
          )}
          <p className="text-sm leading-relaxed text-ink2">{copy.draftNote}</p>
        </div>
      </div>
    </section>
  )
}

interface Props {
  copy: Copy
  lang: LanguageCode
  nav: ReactNode
  result: AuditResult
  steps: AgentStep[]
  history: HistoryEntry[]
  approved: boolean
  running: boolean
  onApprove: () => void
  onRerun: (m: ManualBalance) => void
  onClearHistory: () => void
  onNewAudit: () => void
}

export function ResultView({ copy, lang, nav, result, steps, history, approved, running, onApprove, onRerun, onClearHistory, onNewAudit }: Props) {
  const ordered = orderFindings(result.findings)
  const model = buildTimeline(result.packet, result.findings, result.fxQuote)
  const issues = ordered.sorted.filter((f) => ordered.marks[f.id])

  const downloadReport = () => {
    const url = URL.createObjectURL(new Blob([buildReportMarkdown(result)], { type: 'text/markdown' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `visagate-audit-${result.generatedAt.slice(0, 10)}.md`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <>
      <header className="bg-plum text-on-plum" data-surface="plum">
        {nav}
        <Verdict result={result} copy={copy} counts={ordered} />
      </header>

      <section className="bg-sand">
        <div className="mx-auto max-w-[1440px] px-5 py-10 md:px-12 xl:px-20">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <h2 className="font-display text-[22px] font-extrabold md:text-[28px]">{copy.timelineTitle}</h2>
            <p className="text-sm text-ink2">{copy.timelineHint}</p>
          </div>
          <div className="rounded-[4px] border border-line bg-paper px-4 pb-3 pt-5 md:px-7">
            {model ? (
              <TimelineChart model={model} marks={ordered.marks} variant="full" />
            ) : (
              <p className="py-8 text-center text-ink2">{copy.timelineMissing}</p>
            )}
            <ol className="flex flex-col gap-1 pb-3 pt-4 md:hidden">
              {issues.map((f) => (
                <li key={f.id} className="flex items-center gap-2.5 text-xs text-ink2">
                  <MarkDot mark={ordered.marks[f.id]} size="size-[17px] text-[10px]" />
                  {formatDates(f.title)}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-[1440px] items-start gap-12 px-5 py-14 md:px-12 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16 xl:px-20">
        <section>
          <div className="flex flex-wrap items-end justify-between gap-2 border-b-[1.5px] border-ink pb-3.5">
            <h2 className="font-display text-[26px] font-extrabold md:text-[30px]">{copy.findingsTitle}</h2>
            <p className="text-[13.5px] text-ink2">{copy.findingsCounts(ordered.red, ordered.manual, ordered.tidy)}</p>
          </div>
          <ol>
            {ordered.sorted.map((f) => (
              <FindingRow
                key={f.id}
                f={f}
                mark={ordered.marks[f.id]}
                copy={copy}
                lang={lang}
                defaultCurrency={result.packet.bankStatement?.currency ?? ''}
                running={running}
                onRerun={onRerun}
              />
            ))}
          </ol>
        </section>

        <aside className="flex flex-col gap-10">
          <div>
            <h2 className="mb-1 font-display text-[22px] font-extrabold">{copy.traceTitle}</h2>
            <StepList steps={steps} copy={copy} />
          </div>
          <div>
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-display text-lg font-extrabold">{copy.earlierTitle}</h2>
              {history.length > 0 && (
                <button type="button" onClick={onClearHistory} className="text-[13px] font-semibold text-ink2 underline-offset-4 hover:text-flag hover:underline">
                  {copy.clear}
                </button>
              )}
            </div>
            <p className="mt-1 text-[12.5px] text-ink2">{copy.earlierPrivacy}</p>
            {history.length === 0 ? (
              <p className="py-3 text-[13px] text-ink2">{copy.noHistory}</p>
            ) : (
              <ul>
                {history.map((h) => (
                  <li key={h.id} className="flex items-baseline justify-between gap-3 border-b border-line py-2.5 text-[13.5px]">
                    <span className="font-bold">{h.applicant}</span>
                    <span className={`text-[12.5px] font-semibold ${h.status === 'READY_TO_SUBMIT' ? 'text-pass' : 'text-flag'}`}>
                      {h.score} / 100, {copy.statusLabels[h.status]}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>

      <section className="bg-ink text-on-plum" data-surface="ink">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-5 py-11 md:px-12 lg:flex-row lg:items-center lg:justify-between lg:gap-14 xl:px-20">
          <div className="max-w-[640px]">
            <h2 className="font-display text-[26px] font-extrabold leading-tight md:text-[30px]">{copy.gateTitle}</h2>
            <p className="mt-2 text-[15px] text-on-plum/85">
              {result.drafts.length > 0 ? copy.gateBody : copy.gateBodyNoDrafts}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onApprove}
              disabled={approved}
              aria-pressed={approved}
              className="min-h-12 rounded-[4px] bg-on-plum px-6 text-[15px] font-extrabold text-ink disabled:bg-pass disabled:text-paper"
            >
              {approved ? copy.approved : copy.approve}
            </button>
            <button
              type="button"
              disabled={!approved}
              onClick={downloadReport}
              className="min-h-12 rounded-[4px] border-[1.5px] border-on-plum/60 px-5 text-sm font-semibold enabled:hover:bg-on-plum enabled:hover:text-ink disabled:opacity-60"
            >
              {copy.downloadReport}
              {!approved && <span className="ml-2 text-xs">{copy.locked}</span>}
            </button>
          </div>
        </div>
      </section>

      {result.drafts.length > 0 && <Drafts key={result.id} result={result} marks={ordered.marks} approved={approved} copy={copy} />}

      <section className="border-t border-line">
        <div className="mx-auto flex max-w-[1440px] justify-center px-5 py-10 md:px-12 xl:px-20">
          <button
            type="button"
            onClick={onNewAudit}
            className="min-h-12 rounded-[4px] border-[1.5px] border-ink px-6 text-[15px] font-extrabold hover:bg-ink hover:text-page"
          >
            {copy.newAudit}
          </button>
        </div>
      </section>
    </>
  )
}
