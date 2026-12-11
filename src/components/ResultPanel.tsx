import { Copy, Download, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import type { COPY } from '../core/i18n'
import { buildReportMarkdown } from '../core/report'
import type { ManualBalance } from '../core/agent'
import type { AuditFinding, AuditResult, FindingSeverity } from '../core/schemas'

type Copy = (typeof COPY)['en']

const SEVERITY_STYLE: Record<FindingSeverity, { badge: string; label: string }> = {
  red_flag: { badge: 'bg-rose-100 text-rose-800', label: 'RED FLAG' },
  warning: { badge: 'bg-amber-100 text-amber-800', label: 'WARNING' },
  manual_check: { badge: 'bg-orange-100 text-orange-800', label: 'NEEDS MANUAL CHECK' },
  pass: { badge: 'bg-emerald-100 text-emerald-800', label: 'PASS' },
}

const SEVERITY_ORDER: FindingSeverity[] = ['red_flag', 'manual_check', 'warning', 'pass']

function statusStyle(status: AuditResult['overallStatus']) {
  if (status === 'READY_TO_SUBMIT') return 'bg-emerald-600'
  if (status === 'NEEDS_MANUAL_CHECK') return 'bg-orange-500'
  return 'bg-rose-600'
}

function ManualBalanceForm({
  finding,
  defaultCurrency,
  copy,
  disabled,
  onSubmit,
}: {
  finding: AuditFinding
  defaultCurrency: string
  copy: Copy
  disabled: boolean
  onSubmit: (manual: ManualBalance) => void
}) {
  const [amount, setAmount] = useState('')
  const [currency, setCurrency] = useState(defaultCurrency)
  const value = Number(amount.replace(/[,\s]/g, ''))
  const valid = amount.trim() !== '' && Number.isFinite(value) && value >= 0

  return (
    <form
      className="mt-3 flex flex-wrap items-end gap-2 rounded-lg border border-orange-200 bg-orange-50 p-3"
      onSubmit={(e) => {
        e.preventDefault()
        if (valid) onSubmit({ amount: value, currency })
      }}
      data-field={finding.fieldKey}
    >
      <p className="w-full text-xs font-semibold text-orange-900">{copy.manualCheckTitle}</p>
      <input
        inputMode="decimal"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        placeholder={copy.manualBalancePlaceholder}
        aria-label="Verified closing balance"
        className="min-w-48 flex-1 rounded border border-orange-300 bg-white px-2 py-1.5 text-sm"
      />
      <input
        value={currency}
        onChange={(e) => setCurrency(e.target.value.toUpperCase().slice(0, 3))}
        aria-label={copy.currencyLabel}
        className="w-16 rounded border border-orange-300 bg-white px-2 py-1.5 text-center font-mono text-sm"
      />
      <button
        type="submit"
        disabled={!valid || currency.length !== 3 || disabled}
        className="rounded-lg bg-orange-600 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-40"
      >
        {copy.rerunCheck}
      </button>
    </form>
  )
}

interface Props {
  result: AuditResult
  copy: Copy
  statusLabel: string
  approved: boolean
  running: boolean
  onApprove: () => void
  onRerun: (manual: ManualBalance) => void
}

export function ResultPanel({ result, copy, statusLabel, approved, running, onApprove, onRerun }: Props) {
  const [copied, setCopied] = useState<string | null>(null)
  const sorted = [...result.findings].sort(
    (a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity),
  )

  const downloadReport = () => {
    const url = URL.createObjectURL(new Blob([buildReportMarkdown(result)], { type: 'text/markdown' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `visagate-audit-${result.generatedAt.slice(0, 10)}.md`
    a.click()
    URL.revokeObjectURL(url)
  }

  const copyDraft = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text)
    setCopied(id)
    setTimeout(() => setCopied(null), 1500)
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-white p-5">
        <span
          data-testid="overall-status"
          className={`rounded-lg px-3 py-1.5 text-sm font-bold text-white ${statusStyle(result.overallStatus)}`}
        >
          {statusLabel}
        </span>
        <div>
          <p className="text-xs text-slate-500">{copy.readinessLabel}</p>
          <p className="text-2xl font-bold">{result.readinessScore}/100</p>
        </div>
        <div className="text-xs text-slate-500">
          <p>
            {copy.providerLabel}: <span className="font-mono text-slate-700">{result.providerUsed}</span>
          </p>
          <p>{result.packet.applicantName ?? '—'} · {result.tripNights} nights</p>
          {result.fxQuote && (
            <p>
              {result.fxQuote.originalAmount.toLocaleString()} {result.fxQuote.from} →{' '}
              {result.fxQuote.convertedAmount.toLocaleString()} {result.fxQuote.to} ({result.fxQuote.source},{' '}
              {result.fxQuote.date})
            </p>
          )}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500">{copy.findingsTitle}</h2>
        <ul className="space-y-3">
          {sorted.map((f) => (
            <li key={f.id} className="rounded-lg border border-slate-200 p-3">
              <div className="flex items-start gap-2">
                <span className={`mt-0.5 shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${SEVERITY_STYLE[f.severity].badge}`}>
                  {SEVERITY_STYLE[f.severity].label}
                </span>
                <p className="text-sm font-medium">{f.title}</p>
              </div>
              <p className="mt-1.5 text-xs text-slate-600">{f.detail}</p>
              {f.evidence.length > 0 && (
                <details className="mt-1.5">
                  <summary className="cursor-pointer text-xs text-slate-400">{copy.evidenceLabel}</summary>
                  <ul className="mt-1 space-y-1">
                    {f.evidence.map((e, i) => (
                      <li key={i} className="border-l-2 border-slate-200 pl-2 font-mono text-[11px] text-slate-500">
                        {e}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
              {f.severity !== 'pass' && (
                <p className="mt-1.5 text-xs text-slate-700">
                  <span className="font-semibold">{copy.actionLabel}:</span> {f.suggestedAction}
                </p>
              )}
              {f.fieldKey === 'bankStatement.closingBalance' && (
                <ManualBalanceForm
                  finding={f}
                  defaultCurrency={result.packet.bankStatement?.currency ?? 'INR'}
                  copy={copy}
                  disabled={running}
                  onSubmit={onRerun}
                />
              )}
            </li>
          ))}
        </ul>
        {result.selfVerification.lowConfidenceFlags.length > 0 && (
          <div className="mt-4 rounded-lg bg-slate-50 p-3">
            <p className="text-xs font-semibold text-slate-600">Self-verification flags</p>
            <ul className="mt-1 list-disc pl-5 text-xs text-slate-500">
              {result.selfVerification.lowConfidenceFlags.map((flag) => (
                <li key={flag}>{flag}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="rounded-xl border-2 border-indigo-200 bg-indigo-50/50 p-5">
        <div className="mb-2 flex items-center gap-2">
          <ShieldCheck className="size-5 text-indigo-600" />
          <h2 className="text-sm font-semibold uppercase tracking-wide text-indigo-900">{copy.confirmationTitle}</h2>
        </div>
        <p className="mb-3 text-xs text-indigo-900/80">{copy.confirmationBody}</p>
        <button
          type="button"
          onClick={onApprove}
          disabled={approved}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white disabled:bg-emerald-600"
        >
          {approved ? `✓ ${copy.approvedBadge}` : copy.approveAction}
        </button>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">{copy.draftsTitle}</h2>
          <button
            type="button"
            onClick={downloadReport}
            disabled={!approved}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium enabled:hover:bg-slate-50 disabled:opacity-40"
          >
            <Download className="size-3.5" /> {copy.downloadReport}
          </button>
        </div>
        {result.drafts.length === 0 ? (
          <p className="text-xs text-slate-500">—</p>
        ) : (
          <ul className="space-y-4">
            {result.drafts.map((d) => (
              <li key={d.id} className="rounded-lg border border-slate-200 p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium">{d.title}</p>
                    <p className="text-xs text-slate-500">{d.subject}</p>
                  </div>
                  <button
                    type="button"
                    disabled={!approved}
                    onClick={() => void copyDraft(d.id, `Subject: ${d.subject}\n\n${d.body}`)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs enabled:hover:bg-slate-50 disabled:opacity-40"
                  >
                    <Copy className="size-3.5" /> {copied === d.id ? '✓' : copy.copyDraft}
                  </button>
                </div>
                <pre className="mt-2 whitespace-pre-wrap rounded bg-slate-50 p-3 font-sans text-xs text-slate-700">
                  {d.body}
                </pre>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
