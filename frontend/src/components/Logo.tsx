import './Logo.css'

export default function Logo({ markOnly = false }: { markOnly?: boolean }) {
  return (
    <span className="ui-logo">
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 36 36" width="28" height="28" fill="none">
          <circle cx="15" cy="15" r="9" stroke="currentColor" strokeWidth="2" />
          <path d="M21.5 21.5 27 27M10 18v-3m4 3v-6m4 6V9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </span>
      {!markOnly && <span>PayLens</span>}
    </span>
  )
}
