import { useEffect, useId, useState } from 'react'
import type { ReactNode } from 'react'
import { ChevronDown, FileText, WalletCards } from 'lucide-react'
import { ApiError, createApiClient } from '../api'
import type { Payslip, PayslipLine } from '../api'
import { formatMoney, formatRate, shareOf } from '../money'

type Client = ReturnType<typeof createApiClient>

const TAX_SUMMARY = 'Tax is progressive: each rate applies only to the part of your salary inside its band.'

function errorMessage(error: unknown) {
  if (error instanceof ApiError && error.status === 403) return 'You do not have permission to view this payslip.'
  if (error instanceof ApiError && error.status === 404) return 'Payslip not found.'
  return 'Could not load payslip information. Please try again.'
}

function PaySplit({ payslip }: { payslip: Payslip }) {
  const parts = [
    { key: 'net', label: 'Take-home pay', value: payslip.netPay },
    { key: 'contribution', label: 'Contribution', value: payslip.contribution },
    { key: 'tax', label: 'Tax', value: payslip.tax },
  ]
  return (
    <div className="pay-split">
      <p className="pay-split-title">Where your gross salary goes</p>
      <div className="pay-split-bar" aria-hidden="true">
        {parts.map((part) => (
          <span
            key={part.key}
            className={`pay-split-${part.key}`}
            style={{ width: `${shareOf(part.value, payslip.grossSalary)}%` }}
          />
        ))}
      </div>
      <dl className="pay-split-legend">
        {parts.map((part) => (
          <div key={part.key}>
            <dt><span className={`pay-split-dot pay-split-${part.key}`} aria-hidden="true" />{part.label}</dt>
            <dd>
              {formatMoney(part.value)}
              <small>{Math.round(shareOf(part.value, payslip.grossSalary))}%</small>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

type StepProps = {
  sign?: '−' | '='
  label: string
  amount: string
  explanation: string | null
  total?: boolean
  children?: ReactNode
  detailsLabel?: string
}

function CalculationStep({ sign, label, amount, explanation, total = false, children, detailsLabel }: StepProps) {
  const [open, setOpen] = useState(false)
  const detailsId = useId()
  return (
    <li className={`pay-step${total ? ' pay-step--total' : ''}`}>
      <span className="pay-step-sign" aria-hidden="true">{sign}</span>
      <div className="pay-step-body">
        <span className="line-label">{label}</span>
        {explanation && <p className="pay-step-explanation">{explanation}</p>}
        {children && (
          <button
            type="button"
            className="pay-step-toggle"
            aria-expanded={open}
            aria-controls={detailsId}
            onClick={() => setOpen(!open)}
          >
            {open ? 'Hide' : 'Show'} {detailsLabel} <ChevronDown size={15} aria-hidden="true" />
          </button>
        )}
        {children && open && <div id={detailsId}>{children}</div>}
      </div>
      <strong className="line-amount">
        {sign === '−' && <span className="visually-hidden">minus </span>}
        {formatMoney(amount)}
      </strong>
    </li>
  )
}

function TaxBands({ lines }: { lines: PayslipLine[] }) {
  return (
    <ul className="tax-bands" aria-label="Tax bands">
      {lines.map((line, index) => {
        const reached = Number(line.amount) > 0 || Number(line.inputs.taxableAmount ?? 0) > 0
        return (
          <li key={`${line.ruleId}-${index}`} className={reached ? '' : 'is-unreached'}>
            <div className="tax-band-heading">
              <span>
                {line.label}
                {line.inputs.rate && <span className="tax-band-rate">{formatRate(line.inputs.rate)}</span>}
              </span>
              <strong>{formatMoney(line.amount)}</strong>
            </div>
            {line.explanation && <p>{line.explanation}</p>}
          </li>
        )
      })}
    </ul>
  )
}

function PayslipCard({ payslip }: { payslip: Payslip }) {
  const headingId = useId()
  const ofKind = (kind: PayslipLine['kind']) => payslip.lines.filter((line) => line.kind === kind)
  const gross = ofKind('GROSS')[0]
  const net = ofKind('NET')[0]
  const taxLines = ofKind('TAX')

  return (
    <article className="payslip employee-payslip" aria-labelledby={headingId}>
      <div className="payslip-intro">
        <span className="payslip-overline">
          <FileText size={15} /> PAYSLIP #{payslip.id} · PAYROLL RUN #{payslip.payrollRunId}
        </span>
        <h2 id={headingId}>Your pay at a glance</h2>
      </div>

      <div className="pay-summary">
        <div className="take-home">
          <div className="take-home-label"><WalletCards size={18} /> Take-home pay</div>
          <strong>{formatMoney(payslip.netPay)}</strong>
          <span>From a gross salary of {formatMoney(payslip.grossSalary)}</span>
        </div>
        <PaySplit payslip={payslip} />
      </div>

      <section className="pay-calculation" aria-label="How your pay is calculated">
        <h3>How your pay is calculated</h3>
        <p className="pay-calculation-intro">
          Start from your gross salary, take away each deduction, and what is left is your take-home pay.
        </p>
        <ol className="pay-steps">
          <CalculationStep
            label={gross?.label ?? 'Gross salary'}
            amount={payslip.grossSalary}
            explanation={gross?.explanation ?? null}
          />
          {ofKind('CONTRIBUTION').map((line, index) => (
            <CalculationStep
              key={`${line.ruleId}-${index}`}
              sign="−"
              label={line.label}
              amount={line.amount}
              explanation={line.explanation}
            />
          ))}
          {taxLines.length > 0 && (
            <CalculationStep
              sign="−"
              label="Income tax"
              amount={payslip.tax}
              explanation={TAX_SUMMARY}
              detailsLabel="tax bands"
            >
              <TaxBands lines={taxLines} />
            </CalculationStep>
          )}
          {ofKind('OTHER').map((line, index) => (
            <CalculationStep
              key={`${line.ruleId}-${index}`}
              label={line.label}
              amount={line.amount}
              explanation={line.explanation}
            />
          ))}
          <CalculationStep
            sign="="
            total
            label="Take-home pay"
            amount={payslip.netPay}
            explanation={net?.explanation ?? null}
          />
        </ol>
      </section>

      <p className="pay-rules-note">Calculated with PayLens demo rules. Illustrative rules, not Tunisian tax law.</p>
    </article>
  )
}

export default function PayslipView({ api }: { api: Client }) {
  const [payslips, setPayslips] = useState<Payslip[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api.getMyPayslips()
      .then((result) => { if (active) setPayslips(result) })
      .catch((cause: unknown) => { if (active) setError(errorMessage(cause)) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [api])

  if (loading) return <p className="payslip-status">Loading your payslips...</p>
  if (error) return <p className="payslip-status" role="alert">{error}</p>
  if (!payslips.length) {
    return (
      <div className="payslip-status">
        <strong>No payslips yet</strong>
        <p>Your payslips will appear here when they are available.</p>
      </div>
    )
  }
  return <>{payslips.map((payslip) => <PayslipCard key={payslip.id} payslip={payslip} />)}</>
}
