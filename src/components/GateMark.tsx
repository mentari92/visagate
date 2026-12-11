export function GateMark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 30 36" aria-hidden="true" className={className}>
      <path
        fill="currentColor"
        d="M0 36V15C0 6.7 6.7 0 15 0s15 6.7 15 15v21h-9V17a6 6 0 0 0-12 0v19z"
      />
    </svg>
  )
}
