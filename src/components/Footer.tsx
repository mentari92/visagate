import type { Copy } from '../core/i18n'

export function Footer({ copy, showPrivacy }: { copy: Copy; showPrivacy: boolean }) {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto max-w-[1440px] px-5 py-7 text-[13px] text-ink2 md:px-12 xl:px-20">
        <p className="max-w-[640px]">
          {showPrivacy && <>{copy.footerPrivacy} </>}
          {copy.footerDisclaimer}
        </p>
      </div>
    </footer>
  )
}
