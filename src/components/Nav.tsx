import type { ReactNode } from 'react'
import type { Copy } from '../core/i18n'
import type { LanguageCode } from '../core/schemas'
import { GateMark } from './GateMark'

const LANGUAGES: Array<[LanguageCode, string]> = [
  ['en', 'EN'],
  ['id', 'ID'],
  ['hi', 'हिन्दी'],
]

interface Props {
  copy: Copy
  lang: LanguageCode
  onLang: (lang: LanguageCode) => void
  children?: ReactNode
}

export function Nav({ copy, lang, onLang, children }: Props) {
  return (
    <nav className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-5 py-5 md:px-12 xl:px-20">
      <a href="#top" className="flex items-center gap-3 rounded-sm">
        <GateMark className="h-8 w-[27px]" />
        <span className="font-display text-[26px] font-extrabold leading-none">VisaGate</span>
      </a>
      <div className="flex items-center gap-4 md:gap-8">
        {children}
        <div role="group" aria-label={copy.languageLabel} className="flex gap-0.5 rounded-[5px] bg-sand p-[3px]">
          {LANGUAGES.map(([code, label]) => (
            <button
              key={code}
              type="button"
              aria-pressed={lang === code}
              onClick={() => onLang(code)}
              className={`min-h-9 rounded-[3px] px-2 text-[12.5px] font-bold sm:px-3 ${
                lang === code ? 'bg-ink text-page' : 'text-ink2 hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </nav>
  )
}
