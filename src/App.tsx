import { useEffect, useRef, useState } from 'react'
import { Footer } from './components/Footer'
import { Hero } from './components/Hero'
import { LoadingView } from './components/LoadingView'
import { Nav } from './components/Nav'
import { ResultView } from './components/ResultView'
import { Samples } from './components/Samples'
import { Workbench } from './components/Workbench'
import { runAudit, type ManualBalance } from './core/agent'
import { COPY } from './core/i18n'
import { extractViaApi } from './core/llm-client'
import { loadMemory, saveMemory, toHistoryEntry, type Memory } from './core/memory'
import { SAMPLE_PRESETS } from './core/samples'
import type { AgentStep, AuditResult, DestinationRegion, DocumentInput, LanguageCode } from './core/schemas'
import { useSamples } from './hooks/useSamples'

function App() {
  const [memory, setMemory] = useState<Memory>(loadMemory)
  const [documents, setDocuments] = useState<DocumentInput[]>([])
  const [request, setRequest] = useState('')
  const [simulateFx, setSimulateFx] = useState(false)
  const [simulateLlm, setSimulateLlm] = useState(false)
  const [running, setRunning] = useState(false)
  const [steps, setSteps] = useState<AgentStep[]>([])
  const [result, setResult] = useState<AuditResult | null>(null)
  const [approved, setApproved] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const scrollToWorkbench = useRef(false)
  const samples = useSamples()

  const copy = COPY[memory.language]

  useEffect(() => {
    document.documentElement.lang = memory.language
  }, [memory.language])

  useEffect(() => {
    if (!scrollToWorkbench.current || result || running) return
    scrollToWorkbench.current = false
    document.getElementById('workbench')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [result, running])

  const updateMemory = (patch: (m: Memory) => Partial<Memory>) =>
    setMemory((prev) => {
      const next = { ...prev, ...patch(prev) }
      saveMemory(next)
      return next
    })

  const execute = async (
    docs: DocumentInput[],
    userRequest: string,
    extra: { manualBalance?: ManualBalance; reuse?: AuditResult; region?: DestinationRegion | 'auto' } = {},
  ) => {
    const chosen = extra.region ?? memory.region
    setRunning(true)
    setError(null)
    setApproved(false)
    try {
      const next = await runAudit({
        documents: docs,
        userRequest,
        region: chosen === 'auto' ? undefined : chosen,
        llmExtract: extractViaApi,
        simulateFxFailure: simulateFx,
        simulateLlmFailure: simulateLlm,
        manualBalance: extra.manualBalance,
        cached: extra.reuse && { packet: extra.reuse.packet, provider: extra.reuse.providerUsed },
        onStep: setSteps,
      })
      setResult(next)
      updateMemory((m) => ({ history: [toHistoryEntry(next), ...m.history].slice(0, 10) }))
      window.scrollTo({ top: 0 })
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setRunning(false)
    }
  }

  const runSample = (id: string) => {
    const preset = SAMPLE_PRESETS.find((p) => p.id === id)
    if (!preset) return
    const docs = preset.documents.map((d) => ({ ...d }))
    setDocuments(docs)
    setRequest(preset.userRequest)
    setResult(null)
    void execute(docs, preset.userRequest, { region: 'auto' })
  }

  const newAudit = () => {
    setResult(null)
    setSteps([])
    setApproved(false)
    setError(null)
    setDocuments([])
    setRequest('')
    scrollToWorkbench.current = true
  }

  const setLanguage = (language: LanguageCode) => updateMemory(() => ({ language }))

  const landingNav = (
    <Nav copy={copy} lang={memory.language} onLang={setLanguage}>
      <a href="#samples" className="hidden text-sm text-on-plum/90 hover:text-on-plum md:inline">
        {copy.navSamples}
      </a>
      <a href="#workbench" className="hidden text-sm text-on-plum/90 hover:text-on-plum md:inline">
        {copy.navDocuments}
      </a>
    </Nav>
  )

  const resultNav = (
    <Nav copy={copy} lang={memory.language} onLang={setLanguage}>
      <button
        type="button"
        onClick={newAudit}
        className="min-h-10 whitespace-nowrap text-right text-[13px] font-bold leading-tight underline-offset-4 hover:underline sm:text-sm"
      >
        <span className="sm:hidden">{copy.newAuditShort}</span>
        <span className="max-sm:hidden">{copy.newAudit}</span>
      </button>
    </Nav>
  )

  if (running && !result) {
    return (
      <div id="top">
        <LoadingView copy={copy} nav={resultNav} steps={steps} />
      </div>
    )
  }

  if (result) {
    return (
      <div id="top">
        <ResultView
          copy={copy}
          nav={resultNav}
          lang={memory.language}
          result={result}
          steps={running ? steps : result.steps}
          history={memory.history}
          approved={approved}
          running={running}
          onApprove={() => setApproved(true)}
          onRerun={(manualBalance) =>
            void execute(documents, request, {
              manualBalance,
              reuse: result,
              region: result.packet.destinationRegion,
            })
          }
          onClearHistory={() => updateMemory(() => ({ history: [] }))}
          onNewAudit={newAudit}
        />
        <Footer copy={copy} showPrivacy />
      </div>
    )
  }

  return (
    <div id="top">
      <header className="bg-plum text-on-plum" data-surface="plum">
        {landingNav}
        <Hero copy={copy} samples={samples} onRunSampleA={() => runSample(SAMPLE_PRESETS[0].id)} />
      </header>
      <main>
        <Samples copy={copy} samples={samples} disabled={running} onRun={runSample} />
        <Workbench
          copy={copy}
          documents={documents}
          onDocuments={setDocuments}
          request={request}
          onRequest={setRequest}
          region={memory.region}
          onRegion={(region) => updateMemory(() => ({ region }))}
          simulateFx={simulateFx}
          onSimulateFx={setSimulateFx}
          simulateLlm={simulateLlm}
          onSimulateLlm={setSimulateLlm}
          running={running}
          error={error}
          onRun={() => void execute(documents, request)}
        />
      </main>
      <Footer copy={copy} showPrivacy />
    </div>
  )
}

export default App
