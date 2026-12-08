import { useEffect, useState } from 'react'
import { ArrowRight, Banknote, CalendarCheck2, UsersRound } from 'lucide-react'
import { createApiClient } from '../api'
import { currentMonth, formatMonth } from '../dates'
import { formatMoney, subtractMoney } from '../money'
import { groupByMonth, nextMonth } from './payrollMonths'
import type { PayrollMonth } from './payrollMonths'

type Client = ReturnType<typeof createApiClient>

function MonthSummary({ month }: { month: PayrollMonth }) {
  const deductions = subtractMoney(month.totalGross, month.totalNet)
  return (
    <section className="hr-card" aria-labelledby="latest-payroll">
      <p className="hr-card-eyebrow">LATEST PAYROLL</p>
      <h2 id="latest-payroll">{formatMonth(month.period)}</h2>
      <dl className="hr-stats">
        <div>
          <dt>
            <UsersRound size={17} aria-hidden="true" /> People paid
          </dt>
          <dd>{month.people}</dd>
        </div>
        <div>
          <dt>
            <Banknote size={17} aria-hidden="true" /> Total salaries (gross)
          </dt>
          <dd>{formatMoney(month.totalGross)}</dd>
        </div>
        <div>
          <dt>Taken out for contributions and tax</dt>
          <dd>{formatMoney(deductions)}</dd>
        </div>
        <div className="hr-stat-highlight">
          <dt>Paid into bank accounts (net)</dt>
          <dd>{formatMoney(month.totalNet)}</dd>
        </div>
      </dl>
    </section>
  )
}

type Props = { api: Client; onRunPayroll: () => void }

export default function HrOverview({ api, onRunPayroll }: Props) {
  const [months, setMonths] = useState<PayrollMonth[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api
      .getPayrollRuns(0)
      .then((page) => {
        if (active) setMonths(groupByMonth(page.runs))
      })
      .catch(() => {
        if (active) setError('Payroll information could not be loaded. Please try again.')
      })
    return () => {
      active = false
    }
  }, [api])

  if (error) return <p role="alert" className="payslip-status">{error}</p>
  if (!months) return <p className="payslip-status">Loading payroll…</p>

  const latest = months[0]
  const upcoming = latest ? nextMonth(latest.period) : currentMonth()
  const upcomingIsDue = upcoming <= currentMonth()

  return (
    <div className="hr-overview">
      <section className={`hr-next-step ${upcomingIsDue ? 'is-due' : ''}`} aria-labelledby="next-step">
        <CalendarCheck2 size={22} aria-hidden="true" />
        <div>
          <h2 id="next-step">
            {upcomingIsDue ? `${formatMonth(upcoming)} has not been paid yet` : 'Payroll is up to date'}
          </h2>
          <p>
            {upcomingIsDue
              ? 'Pay your team for this month. You will see what each person receives before you confirm.'
              : `Everyone has been paid up to ${formatMonth(latest.period)}.`}
          </p>
        </div>
        <button type="button" className="primary-button" onClick={onRunPayroll}>
          Run payroll <ArrowRight size={16} aria-hidden="true" />
        </button>
      </section>

      {latest ? (
        <MonthSummary month={latest} />
      ) : (
        <div className="payslip-status">
          <strong>No payroll yet</strong>
          <p>Once you pay someone, a summary of the month appears here.</p>
        </div>
      )}

      {months.length > 1 && (
        <section className="hr-card" aria-labelledby="earlier-months">
          <h2 id="earlier-months">Earlier months</h2>
          <ul className="month-list">
            {months.slice(1, 6).map((month) => (
              <li key={month.period}>
                <strong>{formatMonth(month.period)}</strong>
                <span>{month.people === 1 ? '1 person paid' : `${month.people} people paid`}</span>
                <span className="month-list-amount">{formatMoney(month.totalNet)} paid out</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
