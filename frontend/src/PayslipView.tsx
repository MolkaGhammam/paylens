import { useEffect, useState } from 'react'
import type { Payslip } from './api'
import { ApiError, createApiClient } from './api'

type Client = ReturnType<typeof createApiClient>

function errorMessage(error: unknown) {
  if (error instanceof ApiError && error.status === 403) return 'You do not have permission to view this payslip.'
  if (error instanceof ApiError && error.status === 404) return 'Payslip not found.'
  return 'Could not load payslip information. Please try again.'
}

function PayslipCard({ payslip, api }: { payslip: Payslip; api: Client }) {
  const [openRule, setOpenRule] = useState<string | null>(null)
  const [explanation, setExplanation] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function toggle(ruleId: string) {
    if (openRule === ruleId) {
      setOpenRule(null)
      return
    }
    setOpenRule(ruleId)
    if (explanation !== null) return
    setLoading(true)
    setError('')
    try {
      const result = await api.getExplanation(payslip.id)
      setExplanation(result.explanation)
    } catch (cause) {
      setError(errorMessage(cause))
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="payslip">
      <h2>Payslip</h2>
      <dl className="totals">
        <div><dt>Gross</dt><dd>{payslip.grossSalary}</dd></div>
        <div><dt>Contribution</dt><dd>{payslip.contribution}</dd></div>
        <div><dt>Tax</dt><dd>{payslip.tax}</dd></div>
        <div><dt>Net</dt><dd>{payslip.netPay}</dd></div>
      </dl>
      <ul className="payslip-lines">
        {payslip.lines.map((line, index) => {
          const expanded = openRule === `${index}`
          const match = explanation?.split('\n').find((item) => item.startsWith(`ruleId=${line.ruleId};`))
          return (
            <li key={`${line.ruleId}-${index}`}>
              <div className="line-heading"><span>{line.label}</span><span>{line.amount}</span>
                <button type="button" className="why-button" aria-expanded={expanded} onClick={() => void toggle(`${index}`)}>Why?</button>
              </div>
              {expanded && <div className="explanation">
                {loading ? 'Loading explanation…' : error || match || 'No explanation is available for this line.'}
              </div>}
            </li>
          )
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
    api.getMyPayslips().then((result) => {
      if (active) setPayslips(result)
    }).catch((cause: unknown) => {
      if (active) setError(errorMessage(cause))
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [api])

  if (loading) return <p>Loading payslips…</p>
  if (error) return <p role="alert">{error}</p>
  if (!payslips.length) return <p>No payslips available.</p>
  return <>{payslips.map((payslip) => <PayslipCard key={payslip.id} payslip={payslip} api={api} />)}</>
}
