import { useState } from 'react'
import type { KeyboardEvent } from 'react'
import { demoPay, formatDemoAmount } from '../demoPay'

type Audience = 'employee' | 'hr'
const AUDIENCES: readonly Audience[] = ['employee', 'hr']
const NAV_KEYS = ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End']

const copy = {
  employee: {
    tab: 'For employees',
    index: '01 / 02',
    heading: 'Your pay, without the guesswork.',
    body: 'See your take-home pay, explore deductions, and find your payslips in one clear view.',
    pill: 'EMPLOYEE',
  },
  hr: {
    tab: 'For HR',
    index: '02 / 02',
    heading: 'Payroll, all in one place.',
    body: 'Find an employee and review a payroll preview alongside recent runs.',
    pill: 'HR WORKSPACE',
  },
} as const

function EmployeeMock() {
  return (
    <div className="mock-body">
      <div className="mock-heading">
        <div><small>YOUR PAY</small><h4>Pay overview</h4></div>
        <span className="mock-avatar">DE</span>
      </div>
      <div className="mock-net">
        <span>Take-home pay</span>
        <strong>{formatDemoAmount(demoPay.net)}</strong>
        <small>After deductions</small>
      </div>
      <div className="mock-deduction">
        <div><span>Before deductions</span><strong>{formatDemoAmount(demoPay.gross)}</strong></div>
        <div className="mock-bar" aria-label="Take-home pay and deductions">
          <span style={{ width: `${demoPay.net * 100 / demoPay.gross}%` }} /><span />
        </div>
        <div><span>Deductions</span><strong>{formatDemoAmount(demoPay.deductions)}</strong></div>
      </div>
      <div className="mock-list-heading">Recent payslips <span>Example</span></div>
      {demoPay.recentPayslips.map((label) => (
        <div className="mock-row" key={label}><span>{label}</span><strong>{formatDemoAmount(demoPay.net)}</strong></div>
      ))}
    </div>
  )
}

function HrMock() {
  return (
    <div className="mock-body">
      <div className="mock-heading">
        <div><small>PAYROLL</small><h4>Payroll overview</h4></div>
        <span className="mock-avatar">HR</span>
      </div>
      <div className="mock-search">
        <span>Employee search</span>
        <strong>{demoPay.employeeLabel}</strong>
        <small>Illustrative preview</small>
      </div>
      <div className="mock-preview">
        <span>Payroll preview</span>
        <div><span>Gross salary</span><strong>{formatDemoAmount(demoPay.gross)}</strong></div>
        <div><span>Take-home pay</span><strong>{formatDemoAmount(demoPay.net)}</strong></div>
      </div>
      <div className="mock-list-heading">Recent runs <span>Example</span></div>
      {demoPay.recentRuns.map((label) => (
        <div className="mock-row" key={label}><span>{label}</span><strong>Preview</strong></div>
      ))}
    </div>
  )
}

export default function AudiencePreview() {
  const [audience, setAudience] = useState<Audience>('employee')
  const other: Audience = audience === 'employee' ? 'hr' : 'employee'
  const current = copy[audience]

  // Arrow keys, Home and End follow the WAI-ARIA tabs pattern.
  function navigateTabs(event: KeyboardEvent<HTMLButtonElement>) {
    if (!NAV_KEYS.includes(event.key)) return
    event.preventDefault()
    const next: Audience = event.key === 'Home' ? 'employee' : event.key === 'End' ? 'hr' : other
    setAudience(next)
    document.getElementById(`audience-tab-${next}`)?.focus()
  }

  return (
    <section className="audience-section" id="audiences" aria-labelledby="audience-heading">
      <div className="audience-heading">
        <span className="how-eyebrow">A CLEARER WAY TO WORK</span>
        <h2 id="audience-heading">A better view for everyone.</h2>
        <p>Explore how PayLens brings clarity to employees and payroll teams.</p>
      </div>

      <div className="audience-tabs" role="tablist" aria-label="Explore PayLens">
        {AUDIENCES.map((item) => (
          <button
            key={item}
            id={`audience-tab-${item}`}
            role="tab"
            type="button"
            aria-selected={audience === item}
            aria-controls={`audience-panel-${item}`}
            tabIndex={audience === item ? 0 : -1}
            onKeyDown={navigateTabs}
            onClick={() => setAudience(item)}
          >
            {copy[item].tab}
          </button>
        ))}
      </div>

      <div className="audience-layout">
        <div className="audience-copy">
          <span className="audience-index">{current.index}</span>
          <h3>{current.heading}</h3>
          <p>{current.body}</p>
          <span className="audience-fiction">Fictional demo data</span>
        </div>
        <div
          className="audience-window"
          role="tabpanel"
          id={`audience-panel-${audience}`}
          aria-labelledby={`audience-tab-${audience}`}
          tabIndex={0}
        >
          <div className="mock-top">
            <span className="mock-brand"><span className="mock-brand-mark">P</span> PayLens</span>
            <span className="mock-pill">{current.pill}</span>
          </div>
          {audience === 'employee' ? <EmployeeMock /> : <HrMock />}
          <div className="mock-footer">Fictional demo data</div>
        </div>
        <div role="tabpanel" hidden id={`audience-panel-${other}`} aria-labelledby={`audience-tab-${other}`} />
      </div>
    </section>
  )
}
