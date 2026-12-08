import { useEffect, useState } from 'react'
import { ChevronDown, CircleHelp, FileText, WalletCards } from 'lucide-react'
import type { Payslip, PayslipLine } from '../api'
import { ApiError, createApiClient } from '../api'

type Client = ReturnType<typeof createApiClient>

function errorMessage(error: unknown) {
  if (error instanceof ApiError && error.status === 403) return 'You do not have permission to view this payslip.'
  if (error instanceof ApiError && error.status === 404) return 'Payslip not found.'
  return 'Could not load payslip information. Please try again.'
}

function rateLabel(rate: string) {
  const value = Number(rate)
  return Number.isFinite(value) ? `${Number((value * 100).toFixed(6))}%` : rate
}

function explainLine(line: PayslipLine, payslip: Payslip) {
  const { inputs } = line
  if (line.ruleId === 'GROSS_SALARY_INPUT') return 'This is your salary before contributions and tax are taken out.'
  if (line.ruleId === 'FLAT_CONTRIBUTION') {
    return inputs.grossSalary && inputs.rate
      ? `This contribution is calculated from your gross salary of ${inputs.grossSalary} using a rate of ${rateLabel(inputs.rate)}. The amount deducted is ${line.amount}.`
      : 'This is the contribution deducted from your gross salary.'
  }
  if (line.ruleId.startsWith('TAX_BRACKET_')) {
    return inputs.taxableAmount && inputs.rate
      ? `For this tax bracket, ${inputs.taxableAmount} of your pay is multiplied by a rate of ${rateLabel(inputs.rate)}. The tax for this bracket is ${line.amount}.`
      : 'This is the tax calculated for this portion of your pay.'
  }
  if (line.ruleId === 'NET_PAY_TOTAL') return `Your take-home pay is your gross salary (${payslip.grossSalary}) minus your contribution (${payslip.contribution}) and tax (${payslip.tax}).`
  return 'No further explanation is available for this item.'
}

function PayslipCard({ payslip, api }: { payslip: Payslip; api: Client }) {
  const [openLine, setOpenLine] = useState<number | null>(null)
  const [explanation, setExplanation] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [explanationError, setExplanationError] = useState('')
  async function toggleLine(index: number) {
    if (openLine === index) { setOpenLine(null); return }
    setOpenLine(index)
    if (explanation !== null) return
    setLoading(true)
    setExplanationError('')
    try { setExplanation((await api.getExplanation(payslip.id)).explanation) }
    catch (cause) { setExplanationError(errorMessage(cause)) }
    finally { setLoading(false) }
  }
  return (
    <section className="payslip employee-payslip" aria-label="Payslip">
      <div className="payslip-intro"><div><span className="payslip-overline"><FileText size={15} /> YOUR PAYSLIP</span><h2>Your pay at a glance</h2><p>See what you earned and what was deducted.</p></div></div>
      <div className="pay-summary">
        <div className="take-home"><div className="take-home-label"><WalletCards size={18} /> Take-home pay</div><strong>{payslip.netPay}</strong><span>What remains after deductions</span></div>
        <dl className="pay-summary-details"><div><dt>Gross salary <small>Before deductions</small></dt><dd>{payslip.grossSalary}</dd></div><div><dt>Contribution</dt><dd>{payslip.contribution}</dd></div><div><dt>Tax</dt><dd>{payslip.tax}</dd></div></dl>
      </div>
      <div className="breakdown-heading"><div><h3>Pay breakdown</h3><p>Explore each item to understand how your pay is calculated.</p></div><CircleHelp size={20} aria-hidden="true" /></div>
      <ul className="payslip-lines">
        {payslip.lines.map((line, index) => {
          const expanded = openLine === index
          const explanationId = `payslip-${payslip.id}-line-${index}`
          return <li key={`${line.ruleId}-${index}`}>
            <div className="line-heading"><span className="line-label">{line.label}</span><strong className="line-amount">{line.amount}</strong><button type="button" className="why-button" aria-expanded={expanded} aria-controls={explanationId} onClick={() => void toggleLine(index)}> <span>{expanded ? 'Hide details' : 'See details'}</span><ChevronDown size={16} aria-hidden="true" /></button></div>
            {expanded && <div id={explanationId} className="explanation"><strong>What this means</strong><p>{loading ? 'Loading explanation...' : explanationError || (explanation?.split('\n').some((item) => item.startsWith(`ruleId=${line.ruleId};`)) ? explainLine(line, payslip) : 'No explanation is available for this item.')}</p></div>}
          </li>
        })}
      </ul>
    </section>
  )
}

export default function PayslipView({ api }: { api: Client }) {
  const [payslips, setPayslips] = useState<Payslip[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    api.getMyPayslips().then((result) => { if (active) setPayslips(result) }).catch((cause: unknown) => { if (active) setError(errorMessage(cause)) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [api])
  if (loading) return <p className="payslip-status">Loading your payslips...</p>
  if (error) return <p className="payslip-status" role="alert">{error}</p>
  if (!payslips.length) return <div className="payslip-status"><strong>No payslips yet</strong><p>Your payslips will appear here when they are available.</p></div>
  return <>{payslips.map((payslip) => <PayslipCard key={payslip.id} payslip={payslip} api={api} />)}</>
}
