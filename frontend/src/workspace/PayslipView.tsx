import { useEffect, useId, useState } from 'react'
import type { ReactNode } from 'react'
import { ChevronDown, FileText, Lightbulb } from 'lucide-react'
import { ApiError, createApiClient } from '../api'
import type { Payslip, PayslipLine } from '../api'
import { useI18n } from '../i18n'
import { formatRate, shareOf, subtractMoney } from '../money'

type Client = ReturnType<typeof createApiClient>

// The French words people see on real Tunisian payslips, shown next to the English or Arabic term.
const PAYSLIP_FRENCH = {
  gross: 'salaire brut',
  deductions: 'retenues',
  net: 'salaire net',
  contribution: 'cotisation sociale (ex. CNSS)',
  tax: 'impôt sur le revenu (IRPP)',
}

function errorKey(error: unknown) {
  if (error instanceof ApiError && error.status === 403) return 'payslip.errors.forbidden'
  if (error instanceof ApiError && error.status === 404) return 'payslip.errors.notFound'
  return 'payslip.errors.generic'
}

function FrenchTerm({ term }: { term: string }) {
  const { language } = useI18n()
  if (language === 'fr') return null
  return (
    <span className="french-term">
      <span aria-hidden="true">·</span>{' '}
      <span lang="fr" dir="ltr">
        {term}
      </span>
    </span>
  )
}

function OutOfEveryHundred({ payslip }: { payslip: Payslip }) {
  const { t } = useI18n()
  const currency = t('money.currency')
  const contribution = Math.round(shareOf(payslip.contribution, payslip.grossSalary))
  const tax = Math.round(shareOf(payslip.tax, payslip.grossSalary))
  const keep = Math.max(0, 100 - contribution - tax)
  const parts = [
    { key: 'net', value: keep, text: t('payslip.split.keep') },
    { key: 'contribution', value: contribution, text: t('payslip.split.contribution') },
    { key: 'tax', value: tax, text: t('payslip.split.tax') },
  ]
  return (
    <div className="pay-split">
      <p className="pay-split-title">{t('payslip.split.title', { currency })}</p>
      <div className="pay-split-bar" aria-hidden="true">
        {parts.map((part) => (
          <span key={part.key} className={`pay-split-${part.key}`} style={{ width: `${part.value}%` }} />
        ))}
      </div>
      <ul className="pay-split-legend">
        {parts.map((part) => (
          <li key={part.key}>
            <span className={`pay-split-dot pay-split-${part.key}`} aria-hidden="true" />
            <strong>
              {part.value} {currency}
            </strong>{' '}
            {part.text}
          </li>
        ))}
      </ul>
    </div>
  )
}

function TaxBands({ lines }: { lines: PayslipLine[] }) {
  const { t, money } = useI18n()
  return (
    <ul className="tax-bands" aria-label={t('payslip.bands')}>
      {lines.map((line, index) => {
        const lower = Number(line.inputs.lowerBound ?? 0)
        const upper = line.inputs.upperBound ? Number(line.inputs.upperBound) : null
        const taxable = Number(line.inputs.taxableAmount ?? 0)
        const reached = Number(line.amount) > 0 || taxable > 0
        const fill = !reached ? 0 : upper === null ? 100 : Math.min(100, (taxable / (upper - lower)) * 100)
        return (
          <li key={`${line.ruleId}-${index}`} className={reached ? '' : 'is-unreached'}>
            <div className="tax-band-heading">
              <span>
                {line.label}
                {line.inputs.rate && <span className="tax-band-rate">{formatRate(line.inputs.rate)}</span>}
              </span>
              <strong>{money(line.amount)}</strong>
            </div>
            <div className="tax-band-bar" aria-hidden="true">
              <span style={{ width: `${fill}%` }} />
            </div>
            {line.explanation && <p>{line.explanation}</p>}
          </li>
        )
      })}
    </ul>
  )
}

type DeductionProps = {
  label: string
  french?: string
  amount: string
  meaning?: string
  how: string | null
  children?: ReactNode
}

function Deduction({ label, french, amount, meaning, how, children }: DeductionProps) {
  const { t, money } = useI18n()
  const [open, setOpen] = useState(false)
  const detailsId = useId()
  return (
    <li className="deduction">
      <div className="deduction-heading">
        <span>
          <span className="line-label">{label}</span>
          {french && <FrenchTerm term={french} />}
        </span>
        <strong className="line-amount">
          <span className="visually-hidden">{t('payslip.minus')} </span>
          {money(amount)}
        </strong>
      </div>
      <dl className="deduction-facts">
        {meaning && (
          <div>
            <dt>{t('payslip.whatIsIt')}</dt>
            <dd>{meaning}</dd>
          </div>
        )}
        {how && (
          <div>
            <dt>{t('payslip.howCalculated')}</dt>
            <dd>{how}</dd>
          </div>
        )}
      </dl>
      {children && (
        <>
          <button
            type="button"
            className="pay-step-toggle"
            aria-expanded={open}
            aria-controls={detailsId}
            onClick={() => setOpen(!open)}
          >
            {open ? t('payslip.hideBands') : t('payslip.showBands')} <ChevronDown size={15} aria-hidden="true" />
          </button>
          {open && <div id={detailsId}>{children}</div>}
        </>
      )}
    </li>
  )
}

type FlowStepProps = {
  step: number
  title: string
  term: string
  french: string
  meaning: string
  amount: string
  minus?: boolean
  children?: ReactNode
}

function FlowStep({ step, title, term, french, meaning, amount, minus = false, children }: FlowStepProps) {
  const { t, money } = useI18n()
  return (
    <li className={`flow-step flow-step--${step}`}>
      <span className="flow-step-number" aria-hidden="true">
        {step}
      </span>
      <div className="flow-step-body">
        <div className="flow-step-heading">
          <div>
            <h4>{title}</h4>
            <span className="flow-term">
              {t('payslip.onPayslip')} <span className="line-label">{term}</span>
              <FrenchTerm term={french} />
            </span>
          </div>
          <strong className="flow-step-amount line-amount">
            {minus && <span className="visually-hidden">{t('payslip.minus')} </span>}
            {money(amount)}
          </strong>
        </div>
        <p className="flow-step-meaning">{meaning}</p>
        {children}
      </div>
    </li>
  )
}

function ChangeFromPrevious({ payslip, previous }: { payslip: Payslip; previous: Payslip }) {
  const { t, money, month: formatMonth } = useI18n()
  const difference = subtractMoney(payslip.netPay, previous.netPay)
  const month = formatMonth(previous.period)
  if (Number(difference) === 0) return <p className="take-home-change">{t('payslip.same', { month })}</p>
  const more = !difference.startsWith('-')
  const amount = money(difference.replace('-', ''))
  return (
    <p className={`take-home-change ${more ? 'is-up' : 'is-down'}`}>
      {t(more ? 'payslip.more' : 'payslip.less', { amount, month })}
    </p>
  )
}

function PayslipCard({ payslip, previous }: { payslip: Payslip; previous?: Payslip }) {
  const { t, money, month } = useI18n()
  const headingId = useId()
  const ofKind = (kind: PayslipLine['kind']) => payslip.lines.filter((line) => line.kind === kind)
  const gross = ofKind('GROSS')[0]
  const net = ofKind('NET')[0]
  const taxLines = ofKind('TAX')
  const deductions = subtractMoney(payslip.grossSalary, payslip.netPay)

  return (
    <article className="payslip employee-payslip" aria-labelledby={headingId}>
      <header className="payslip-intro">
        <span className="payslip-overline">
          <FileText size={15} /> {t('payslip.overline')}
        </span>
        <h2 id={headingId}>{month(payslip.period)}</h2>
        <span className="payslip-ref">{t('payslip.reference', { id: payslip.id })}</span>
      </header>

      <div className="pay-summary">
        <div className="take-home">
          <div className="take-home-label">{t('payslip.takeHome')}</div>
          <strong>{money(payslip.netPay)}</strong>
          <span>{t('payslip.takeHomeNote')}</span>
          {previous && <ChangeFromPrevious payslip={payslip} previous={previous} />}
        </div>
        <OutOfEveryHundred payslip={payslip} />
      </div>

      <section className="pay-calculation" aria-label={t('payslip.calculation')}>
        <h3>{t('payslip.calculationTitle', { amount: money(payslip.netPay) })}</h3>
        <ol className="pay-flow">
          <FlowStep
            step={1}
            title={t('payslip.earn.title')}
            term={gross?.label ?? t('payslip.earn.term')}
            french={PAYSLIP_FRENCH.gross}
            meaning={gross?.explanation ?? t('payslip.earn.meaning')}
            amount={payslip.grossSalary}
          />
          <FlowStep
            step={2}
            title={t('payslip.takenOut.title')}
            term={t('payslip.takenOut.term')}
            french={PAYSLIP_FRENCH.deductions}
            meaning={t('payslip.takenOut.meaning')}
            amount={deductions}
            minus
          >
            <ul className="deductions">
              {ofKind('CONTRIBUTION').map((line, index) => (
                <Deduction
                  key={`${line.ruleId}-${index}`}
                  label={line.label}
                  french={PAYSLIP_FRENCH.contribution}
                  amount={line.amount}
                  meaning={t('payslip.meaning.contribution')}
                  how={line.explanation}
                />
              ))}
              {taxLines.length > 0 && (
                <Deduction
                  label={t('payslip.incomeTax')}
                  french={PAYSLIP_FRENCH.tax}
                  amount={payslip.tax}
                  meaning={t('payslip.meaning.tax')}
                  how={t('payslip.taxHow')}
                >
                  <TaxBands lines={taxLines} />
                </Deduction>
              )}
              {ofKind('OTHER').map((line, index) => (
                <Deduction key={`${line.ruleId}-${index}`} label={line.label} amount={line.amount} how={line.explanation} />
              ))}
            </ul>
          </FlowStep>
          <FlowStep
            step={3}
            title={t('payslip.receive.title')}
            term={t('payslip.receive.term')}
            french={PAYSLIP_FRENCH.net}
            meaning={net?.explanation ?? t('payslip.receive.meaning')}
            amount={payslip.netPay}
          />
        </ol>
      </section>

      <aside className="pay-tip">
        <Lightbulb size={18} aria-hidden="true" />
        <p>
          <strong>{t('payslip.tipLabel')}</strong> {t('payslip.tip')}
        </p>
      </aside>

      <p className="pay-rules-note">{t('payslip.rulesNote')}</p>
    </article>
  )
}

function PayslipHistory({ payslips }: { payslips: Payslip[] }) {
  const { t, money, month } = useI18n()
  const [selectedId, setSelectedId] = useState(payslips[0].id)
  const index = Math.max(0, payslips.findIndex((payslip) => payslip.id === selectedId))
  return (
    <>
      <nav className="month-picker" aria-label={t('payslip.chooseMonth')}>
        {payslips.map((payslip) => (
          <button
            key={payslip.id}
            type="button"
            aria-pressed={payslip.id === payslips[index].id}
            onClick={() => setSelectedId(payslip.id)}
          >
            <span>{month(payslip.period)}</span>
            <strong>{money(payslip.netPay)}</strong>
          </button>
        ))}
      </nav>
      <PayslipCard payslip={payslips[index]} previous={payslips[index + 1]} />
    </>
  )
}

type ViewProps = { api: Client; mode: 'latest' | 'history' }

export default function PayslipView({ api, mode }: ViewProps) {
  const { t, language } = useI18n()
  const [payslips, setPayslips] = useState<Payslip[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api
      .getMyPayslips()
      .then((result) => {
        if (active) setPayslips(result)
      })
      .catch((cause: unknown) => {
        if (active) setError(errorKey(cause))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [api, language])

  if (loading) return <p className="payslip-status">{t('payslip.loading')}</p>
  if (error) {
    return (
      <p className="payslip-status" role="alert">
        {t(error)}
      </p>
    )
  }
  if (!payslips.length) {
    return (
      <div className="payslip-status">
        <strong>{t('payslip.emptyTitle')}</strong>
        <p>{t('payslip.emptyBody')}</p>
      </div>
    )
  }
  if (mode === 'history') return <PayslipHistory payslips={payslips} />
  return <PayslipCard payslip={payslips[0]} previous={payslips[1]} />
}
