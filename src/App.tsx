import { Play, ShieldCheck, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { DocumentEditor } from './components/DocumentEditor'
import { ResultPanel } from './components/ResultPanel'
import { StepTrace } from './components/StepTrace'
import { runAudit, type ManualBalance } from './core/agent'
import { COPY } from './core/i18n'
import { extractViaApi } from './core/llm-client'
import { loadMemory, saveMemory, toHistoryEntry, type Memory } from './core/memory'
import { SAMPLE_PRESETS } from './core/samples'
import type {
  AgentStep,
  AuditResult,
  DestinationRegion,
  DocumentInput,
  LanguageCode,
  OverallAuditStatus,
} from './core/schemas'

const LANGUAGES: Array<[LanguageCode, string]> = [
  ['en', 'English'],
  ['id', 'Bahasa Indonesia'],
  ['hi', 'हिन्दी'],
]
const REGIONS: DestinationRegion[] = ['schengen', 'uk', 'japan', 'us', 'other']

function App() {
  const [memory, setMemory] = useState<Memory>(loadMemory)
  const [documents, setDocuments] = useState<DocumentInput[]>([])
  const [userRequest, setUserRequest] = useState('')
  const [simulateFx, setSimulateFx] = useState(false)
  const [simulateLlm, setSimulateLlm] = useState(false)
  const [running, setRunning] = useState(false)
  const [steps, setSteps] = useState<AgentStep[]>([])
  const [result, setResult] = useState<AuditResult | null>(null)
  const [approved, setApproved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const copy = COPY[memory.language]
  const statusLabels: Record<OverallAuditStatus, string> = {
    READY_TO_SUBMIT: copy.readyStatus,
    NEEDS_MANUAL_CHECK: copy.manualStatus,
    RED_FLAGS_FOUND: copy.redFlagStatus,
  }

  const updateMemory = (patch: Partial<Memory>) => {
    const next = { ...memory, ...patch }
    setMemory(next)
    saveMemory(next)
  }

  const execute = async (
    docs: DocumentInput[],
    request: string,
    extra: { manualBalance?: ManualBalance; reuse?: AuditResult } = {},
  ) => {
    setRunning(true)
    setError(null)
    setApproved(false)
    try {
      const next = await runAudit({
        documents: docs,
        userRequest: request,
        region: memory.region === 'auto' ? undefined : memory.region,
        llmExtract: extractViaApi,
        simulateFxFailure: simulateFx,
        simulateLlmFailure: simulateLlm,
        manualBalance: extra.manualBalance,
        cached: extra.reuse && { packet: extra.reuse.packet, provider: extra.reuse.providerUsed },
        onStep: setSteps,
      })
      setResult(next)
      updateMemory({ history: [toHistoryEntry(next), ...memory.history].slice(0, 10) })
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setRunning(false)
    }
  }

  const loadPreset = (id: string) => {
    const preset = SAMPLE_PRESETS.find((p) => p.id === id)
    if (!preset) return
    const docs = preset.documents.map((d) => ({ ...d }))
    setDocuments(docs)
    setUserRequest(preset.userRequest)
    setResult(null)
    void execute(docs, preset.userRequest)
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-8 text-indigo-600" />
            <h1 className="text-3xl font-bold tracking-tight">VisaGate</h1>
          </div>
          <p className="mt-1 text-lg font-medium text-slate-700">{copy.tagline}</p>
          <p className="mt-1 text-sm text-slate-500">{copy.subtitle}</p>
        </div>
        <div className="flex gap-1 rounded-lg border border-slate-200 bg-white p-1">
          {LANGUAGES.map(([code, label]) => (
            <button
              key={code}
              type="button"
              onClick={() => updateMemory({ language: code })}
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                memory.language === code ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      <section className="mb-6 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">{copy.presetsTitle}</h2>
        <div className="grid gap-3 md:grid-cols-3">
          {SAMPLE_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              disabled={running}
              onClick={() => loadPreset(p.id)}
              className="rounded-lg border border-slate-200 p-3 text-left hover:border-indigo-400 hover:bg-indigo-50/40 disabled:opacity-50"
            >
              <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
                {p.badge}
              </span>
              <p className="mt-1.5 text-sm font-semibold">{p.label}</p>
              <p className="mt-1 text-xs text-slate-500">{p.description}</p>
            </button>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <label className="mb-2 block text-sm font-semibold uppercase tracking-wide text-slate-500" htmlFor="request">
              {copy.promptLabel}
            </label>
            <textarea
              id="request"
              value={userRequest}
              onChange={(e) => setUserRequest(e.target.value)}
              placeholder={copy.promptPlaceholder}
              rows={3}
              className="w-full rounded-lg border border-slate-300 p-3 text-sm"
            />
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600">
              <label className="flex items-center gap-2">
                {copy.regionLabel}
                <select
                  value={memory.region}
                  onChange={(e) => updateMemory({ region: e.target.value as Memory['region'] })}
                  className="rounded border border-slate-300 bg-white px-2 py-1"
                >
                  <option value="auto">{copy.regionAuto}</option>
                  {REGIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={simulateFx} onChange={(e) => setSimulateFx(e.target.checked)} />
                {copy.simulateFxFailure}
              </label>
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={simulateLlm} onChange={(e) => setSimulateLlm(e.target.checked)} />
                {copy.simulateLlmFailure}
              </label>
            </div>
            <button
              type="button"
              disabled={running || documents.length === 0}
              onClick={() => void execute(documents, userRequest)}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-40"
            >
              <Play className="size-4" /> {running ? copy.running : copy.runAgent}
            </button>
            {error && <p className="mt-3 text-sm text-rose-600">{error}</p>}
          </section>

          <DocumentEditor documents={documents} onChange={setDocuments} copy={copy} />
        </div>

        <div className="space-y-6">
          {steps.length > 0 && <StepTrace steps={steps} title={copy.planTitle} />}
          {result && (
            <ResultPanel
              result={result}
              copy={copy}
              statusLabel={statusLabels[result.overallStatus]}
              approved={approved}
              running={running}
              onApprove={() => setApproved(true)}
              onRerun={(manualBalance) => void execute(documents, userRequest, { manualBalance, reuse: result })}
            />
          )}
        </div>
      </div>

      <section className="mt-8 rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">{copy.historyTitle}</h2>
          {memory.history.length > 0 && (
            <button
              type="button"
              onClick={() => updateMemory({ history: [] })}
              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-rose-600"
            >
              <Trash2 className="size-3.5" /> {copy.clearHistory}
            </button>
          )}
        </div>
        {memory.history.length === 0 ? (
          <p className="text-xs text-slate-400">{copy.noHistory}</p>
        ) : (
          <ul className="divide-y divide-slate-100 text-xs">
            {memory.history.map((h) => (
              <li key={h.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2">
                <span className="font-medium text-slate-800">{h.applicant}</span>
                <span className="text-slate-500">{new Date(h.at).toLocaleString()}</span>
                <span className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold">{statusLabels[h.status]}</span>
                <span className="text-slate-500">
                  {h.score}/100 · {h.redFlags} red flag(s) · {h.provider}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

export default App
