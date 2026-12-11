import { useEffect, useState } from 'react'
import { runAudit } from '../core/agent'
import { SAMPLE_PRESETS } from '../core/samples'
import type { AuditResult } from '../core/schemas'

export type SamplesState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; results: Record<string, AuditResult> }

/**
 * Runs the three bundled packets through the real agent so the landing page shows genuine
 * output. It uses the backup exchange rates and no AI call, so it works offline and costs nothing.
 */
export function useSamples(): SamplesState {
  const [state, setState] = useState<SamplesState>({ status: 'loading' })

  useEffect(() => {
    let alive = true
    Promise.all(
      SAMPLE_PRESETS.map((p) =>
        runAudit({ documents: p.documents, userRequest: p.userRequest, simulateFxFailure: true }),
      ),
    )
      .then((all) => {
        if (!alive) return
        setState({
          status: 'ready',
          results: Object.fromEntries(SAMPLE_PRESETS.map((p, i) => [p.id, all[i]])),
        })
      })
      .catch(() => alive && setState({ status: 'error' }))
    return () => {
      alive = false
    }
  }, [])

  return state
}
