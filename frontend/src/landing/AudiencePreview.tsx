import { useState } from 'react'
import type { KeyboardEvent } from 'react'
import { demoPay, formatDemoAmount } from '../demoPay'
import { useI18n } from '../i18n'

type Audience = 'employee' | 'hr'
const AUDIENCES: readonly Audience[] = ['employee', 'hr']
const NAV_KEYS = ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End']

function EmployeeMock() {
  const { t, moneyStyle } = useI18n()
  const amount = (minorUnits: number) => formatDemoAmount(minorUnits, moneyStyle)
  return (
    <div className="mock-body">
      <div className="mock-heading">
        <div><small>{t('landing.audience.mock.yourPay')}</small><h4>{t('landing.audience.mock.payOverview')}</h4></div>
        <span className="mock-avatar">DE</span>
      </div>
      <div className="mock-net">
        <span>{t('landing.audience.mock.takeHome')}</span>
        <strong>{amount(demoPay.net)}</strong>
        <small>{t('landing.audience.mock.afterDeductions')}</small>
      </div>
      <div className="mock-deduction">
        <div><span>{t('landing.audience.mock.beforeDeductions')}</span><strong>{amount(demoPay.gross)}</strong></div>
        <div className="mock-bar" aria-label={t('landing.audience.mock.barLabel')}>
          <span style={{ width: `${demoPay.net * 100 / demoPay.gross}%` }} /><span />
        </div>
        <div><span>{t('landing.audience.mock.deductions')}</span><strong>{amount(demoPay.deductions)}</strong></div>
      </div>
      <div className="mock-list-heading">
        {t('landing.audience.mock.recentPayslips')} <span>{t('landing.audience.mock.example')}</span>
      </div>
      {demoPay.recentMonths.map((number) => (
        <div className="mock-row" key={number}>
          <span>{t('landing.audience.mock.month', { number })}</span>
          <strong>{amount(demoPay.net)}</strong>
        </div>
      ))}
    </div>
  )
}

function HrMock() {
  const { t, moneyStyle } = useI18n()
  const amount = (minorUnits: number) => formatDemoAmount(minorUnits, moneyStyle)
  return (
    <div className="mock-body">
      <div className="mock-heading">
        <div><small>{t('landing.audience.mock.payroll')}</small><h4>{t('landing.audience.mock.payrollOverview')}</h4></div>
        <span className="mock-avatar">HR</span>
      </div>
      <div className="mock-search">
        <span>{t('landing.audience.mock.employeeSearch')}</span>
        <strong>{t('landing.audience.mock.demoEmployee')}</strong>
        <small>{t('landing.audience.mock.illustrative')}</small>
      </div>
      <div className="mock-preview">
        <span>{t('landing.audience.mock.payrollPreview')}</span>
        <div><span>{t('landing.audience.mock.grossSalary')}</span><strong>{amount(demoPay.gross)}</strong></div>
        <div><span>{t('landing.audience.mock.takeHome')}</span><strong>{amount(demoPay.net)}</strong></div>
      </div>
      <div className="mock-list-heading">
        {t('landing.audience.mock.recentRuns')} <span>{t('landing.audience.mock.example')}</span>
      </div>
      {demoPay.recentMonths.map((number) => (
        <div className="mock-row" key={number}>
          <span>{t('landing.audience.mock.run', { number })}</span>
          <strong>{t('landing.audience.mock.preview')}</strong>
        </div>
      ))}
    </div>
  )
}

export default function AudiencePreview() {
  const { t } = useI18n()
  const [audience, setAudience] = useState<Audience>('employee')
  const other: Audience = audience === 'employee' ? 'hr' : 'employee'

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
        <span className="how-eyebrow">{t('landing.audience.eyebrow')}</span>
        <h2 id="audience-heading">{t('landing.audience.title')}</h2>
        <p>{t('landing.audience.intro')}</p>
      </div>

      <div className="audience-tabs" role="tablist" aria-label={t('landing.audience.tabs')}>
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
            {t(`landing.audience.${item}.tab`)}
          </button>
        ))}
      </div>

      <div className="audience-layout">
        <div className="audience-copy">
          <span className="audience-index" dir="ltr">{audience === 'employee' ? '01 / 02' : '02 / 02'}</span>
          <h3>{t(`landing.audience.${audience}.heading`)}</h3>
          <p>{t(`landing.audience.${audience}.body`)}</p>
          <span className="audience-fiction">{t('landing.audience.fictional')}</span>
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
            <span className="mock-pill">{t(`landing.audience.${audience}.pill`)}</span>
          </div>
          {audience === 'employee' ? <EmployeeMock /> : <HrMock />}
          <div className="mock-footer">{t('landing.audience.fictional')}</div>
        </div>
        <div role="tabpanel" hidden id={`audience-panel-${other}`} aria-labelledby={`audience-tab-${other}`} />
      </div>
    </section>
  )
}
