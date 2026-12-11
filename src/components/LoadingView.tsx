import type { ReactNode } from 'react'
import type { Copy } from '../core/i18n'
import type { AgentStep } from '../core/schemas'
import { StepList } from './ResultView'

export function LoadingView({ copy, nav, steps }: { copy: Copy; nav: ReactNode; steps: AgentStep[] }) {
  return (
    <>
      <header className="bg-plum text-on-plum" data-surface="plum">
        {nav}
        <div className="mx-auto max-w-[1440px] px-5 pb-12 pt-6 md:px-12 xl:px-20">
          <h1 className="font-display text-[36px] font-extrabold leading-tight md:text-[50px]">{copy.loadingTitle}</h1>
        </div>
      </header>
      <section className="mx-auto max-w-[640px] px-5 py-12" aria-live="polite">
        <h2 className="mb-1 font-display text-[22px] font-extrabold">{copy.traceTitle}</h2>
        <StepList steps={steps} copy={copy} />
      </section>
    </>
  )
}
