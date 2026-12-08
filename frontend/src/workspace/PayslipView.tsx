import { useEffect, useId, useState } from 'react'
import type { ReactNode } from 'react'
import { ChevronDown, FileText, Lightbulb } from 'lucide-react'
import { ApiError, createApiClient } from '../api'
import type { Payslip, PayslipLine } from '../api'
import { formatMonth } from '../dates'
import { formatMoney, formatRate, shareOf, subtractMoney } from '../money'

type Client = ReturnType<typeof createApiClient>

const TAX_HOW =
  'Your salary is split into bands. Each band has its own rate, and only the part of your salary inside a band is taxed at that rate.'

// Plain-language meaning of each kind of deduction, for people reading their first payslips.
const DEDUCTION_MEANING = {
  CONTRIBUTION: 'Money set aside for social protection, such as health care and retirement.',
  TAX: 'Money paid to the state to fund public services.',
}

function errorMessage(error: unknown) {
  if (error instanceof ApiError && error.status === 403) return 'You do not have permission to view this payslip.'
  if (error instanceof ApiError && error.status === 404) return 'Payslip not found.'
  return 'Could not load payslip information. Please try again.'
}

function OutOfEveryHundred({ payslip }: { payslip: Payslip }) {
  const contribution = Math.round(shareOf(payslip.contribution, payslip.grossSalary))
  const tax = Math.round(shareOf(payslip.tax, payslip.grossSalary))
  const keep = Math.max(0, 100 - contribution - tax)
  const parts = [
    { key: 'net', value: keep, text: 'you keep' },
    { key: 'contribution', value: contribution, text: 'go to contributions' },
    { key: 'tax', value: tax, text: 'go to income tax' },
  ]
  return (
    <div className="pay-split">
      <p className="pay-split-title">Out of every 100 TND you earn</p>
      <div className="pay-split-bar" aria-hidden="true">
        {parts.map((part) => (
          <span key={part.key} className={`pay-split-${part.key}`} style={{ width: `${part.value}%` }} />
        ))}
      </div>
      <ul className="pay-split-legend">
        {parts.map((part) => (
          <li key={part.key}>
            <span className={`pay-split-dot pay-split-${part.key}`} aria-hidden="true" />
            <strong>{part.value} TND</strong> {part.text}
          </li>
        ))}
      </ul>
    </div>
  )
}

function TaxBands({ lines }: { lines: PayslipLine[] }) {
  return (
    <ul className="tax-bands" aria-label="Tax bands">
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
              <strong>{formatMoney(line.amount)}</strong>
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
  amount: string
  meaning?: string
  how: string | null
  children?: ReactNode
}

function Deduction({ label, amount, meaning, how, children }: DeductionProps) {
  const [open, setOpen] = useState(false)
  const detailsId = useId()
  return (
    <li className="deduction">
      <div className="deduction-heading">
        <span className="line-label">{label}</span>
        <strong className="line-amount">
          <span className="visually-hidden">minus </span>
          {formatMoney(amount)}
        </strong>
      </div>
      <dl className="deduction-facts">
        {meaning && (
          <div>
            <dt>What is it?</dt>
            <dd>{meaning}</dd>
          </div>
        )}
        {how && (
          <div>
            <dt>How is it calculated?</dt>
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
            {open ? 'Hide' : 'Show'} tax bands <ChevronDown size={15} aria-hidden="true" />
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
  meaning: string
  amount: string
  sign?: '−' | '='
  children?: ReactNode
}

function FlowStep({ step, title, term, meaning, amount, sign, children }: FlowStepProps) {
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
              On your payslip: <span className="line-label">{term}</span>
            </span>
          </div>
          <strong className="flow-step-amount line-amount">
            {sign === '−' && <span className="visually-hidden">minus </span>}
            {formatMoney(amount)}
          </strong>
        </div>
        <p className="flow-step-meaning">{meaning}</p>
        {children}
      </div>
    </li>
  )
}

function ChangeFromPrevious({ payslip, previous }: { payslip: Payslip; previous: Payslip }) {
  const difference = subtractMoney(payslip.netPay, previous.netPay)
  const month = formatMonth(previous.period)
  if (Number(difference) === 0) return <p className="take-home-change">The same as in {month}.</p>
  const more = !difference.startsWith('-')
  return (
    <p className={`take-home-change ${more ? 'is-up' : 'is-down'}`}>
      {formatMoney(difference.replace('-', ''))} {more ? 'more' : 'less'} than in {month}.
    </p>
  )
}

function PayslipCard({ payslip, previous }: { payslip: Payslip; previous?: Payslip }) {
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
          <FileText size={15} /> YOUR PAYSLIP
        </span>
        <h2 id={headingId}>{formatMonth(payslip.period)}</h2>
        <span className="payslip-ref">Reference #{payslip.id}</span>
      </header>

      <div className="pay-summary">
        <div className="take-home">
          <div className="take-home-label">Your take-home pay</div>
          <strong>{formatMoney(payslip.netPay)}</strong>
          <span>This is the amount paid into your bank account.</span>
          {previous && <ChangeFromPrevious payslip={payslip} previous={previous} />}
        </div>
        <OutOfEveryHundred payslip={payslip} />
      </div>

      <section className="pay-calculation" aria-label="How your pay is calculated">
        <h3>How we get to {formatMoney(payslip.netPay)}</h3>
        <ol className="pay-flow">
          <FlowStep
            step={1}
            title="You earn"
            term={gross?.label ?? 'Gross salary'}
            meaning={gross?.explanation ?? 'Your full salary, before anything is taken out.'}
            amount={payslip.grossSalary}
          />
          <FlowStep
            step={2}
            title="Some is taken out"
            term="Deductions"
            meaning="These are paid for you before your salary reaches you. You do not need to pay them yourself."
            amount={deductions}
            sign="−"
          >
            <ul className="deductions">
              {ofKind('CONTRIBUTION').map((line, index) => (
                <Deduction
                  key={`${line.ruleId}-${index}`}
                  label={line.label}
                  amount={line.amount}
                  meaning={DEDUCTION_MEANING.CONTRIBUTION}
                  how={line.explanation}
                />
              ))}
              {taxLines.length > 0 && (
                <Deduction label="Income tax" amount={payslip.tax} meaning={DEDUCTION_MEANING.TAX} how={TAX_HOW}>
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
            title="You receive"
            term="Take-home pay"
            meaning={net?.explanation ?? 'What is left after deductions.'}
            amount={payslip.netPay}
            sign="="
          />
        </ol>
      </section>

      <aside className="pay-tip">
        <Lightbulb size={18} aria-hidden="true" />
        <p>
          <strong>Good to know:</strong> a raise never lowers your take-home pay. Only the part of your salary above a
          band limit is taxed at the higher rate.
        </p>
      </aside>

      <p className="pay-rules-note">Calculated with PayLens demo rules. Illustrative rules, not Tunisian tax law.</p>
    </article>
  )
}

function PayslipHistory({ payslips }: { payslips: Payslip[] }) {
  const [selectedId, setSelectedId] = useState(payslips[0].id)
  const index = Math.max(0, payslips.findIndex((payslip) => payslip.id === selectedId))
  return (
    <>
      <nav className="month-picker" aria-label="Choose a month">
        {payslips.map((payslip) => (
          <button
            key={payslip.id}
            type="button"
            aria-pressed={payslip.id === payslips[index].id}
            onClick={() => setSelectedId(payslip.id)}
          >
            <span>{formatMonth(payslip.period)}</span>
            <strong>{formatMoney(payslip.netPay)}</strong>
          </button>
        ))}
      </nav>
      <PayslipCard payslip={payslips[index]} previous={payslips[index + 1]} />
    </>
  )
}

type ViewProps = { api: Client; mode: 'latest' | 'history' }

export default function PayslipView({ api, mode }: ViewProps) {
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
        if (active) setError(errorMessage(cause))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [api])

  if (loading) return <p className="payslip-status">Loading your payslips...</p>
  if (error) {
    return (
      <p className="payslip-status" role="alert">
        {error}
      </p>
    )
  }
  if (!payslips.length) {
    return (
      <div className="payslip-status">
        <strong>No payslips yet</strong>
        <p>Your payslips will appear here when they are available.</p>
      </div>
    )
  }
  if (mode === 'history') return <PayslipHistory payslips={payslips} />
  return <PayslipCard payslip={payslips[0]} previous={payslips[1]} />
}
