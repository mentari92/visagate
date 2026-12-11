import { Circle, CircleCheck, CircleX, LoaderCircle, TriangleAlert } from 'lucide-react'
import type { AgentStep } from '../core/schemas'

const STATUS_ICON = {
  pending: <Circle className="size-5 text-slate-300" />,
  running: <LoaderCircle className="size-5 animate-spin text-indigo-600" />,
  done: <CircleCheck className="size-5 text-emerald-600" />,
  warning: <TriangleAlert className="size-5 text-amber-600" />,
  error: <CircleX className="size-5 text-rose-600" />,
} as const

export function StepTrace({ steps, title }: { steps: AgentStep[]; title: string }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5">
      <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500">{title}</h2>
      <ol className="space-y-3">
        {steps.map((s, i) => (
          <li key={s.id} className="flex gap-3">
            <div className="mt-0.5">{STATUS_ICON[s.status]}</div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-slate-900">
                {i + 1}. {s.label}
                {s.durationMs !== undefined && (
                  <span className="ml-2 text-xs font-normal text-slate-400">{s.durationMs} ms</span>
                )}
              </p>
              <p className="text-xs text-slate-500">
                <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono">{s.tool}</span> {s.reason}
              </p>
              {s.summary && <p className="mt-1 break-words text-xs text-slate-700">{s.summary}</p>}
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
