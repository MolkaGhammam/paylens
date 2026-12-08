import { useEffect, useState } from 'react'
import { ArrowRight, Banknote, CalendarCheck2, UsersRound } from 'lucide-react'
import { createApiClient } from '../api'
import { currentMonth } from '../dates'
import { useI18n } from '../i18n'
import { subtractMoney } from '../money'
import { groupByMonth, nextMonth } from './payrollMonths'
import type { PayrollMonth } from './payrollMonths'

type Client = ReturnType<typeof createApiClient>

function MonthSummary({ month }: { month: PayrollMonth }) {
  const { t, money, month: formatMonth } = useI18n()
  const deductions = subtractMoney(month.totalGross, month.totalNet)
  return (
    <section className="hr-card" aria-labelledby="latest-payroll">
      <p className="hr-card-eyebrow">{t('hr.overview.latest')}</p>
      <h2 id="latest-payroll">{formatMonth(month.period)}</h2>
      <dl className="hr-stats">
        <div>
          <dt>
            <UsersRound size={17} aria-hidden="true" /> {t('hr.overview.peoplePaidLabel')}
          </dt>
          <dd>{month.people}</dd>
        </div>
        <div>
          <dt>
            <Banknote size={17} aria-hidden="true" /> {t('hr.overview.totalGross')}
          </dt>
          <dd>{money(month.totalGross)}</dd>
        </div>
        <div>
          <dt>{t('hr.overview.takenOut')}</dt>
          <dd>{money(deductions)}</dd>
        </div>
        <div className="hr-stat-highlight">
          <dt>{t('hr.overview.paidNet')}</dt>
          <dd>{money(month.totalNet)}</dd>
        </div>
      </dl>
    </section>
  )
}

type Props = { api: Client; onRunPayroll: () => void }

export default function HrOverview({ api, onRunPayroll }: Props) {
  const { t, money, month: formatMonth } = useI18n()
  const [months, setMonths] = useState<PayrollMonth[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    api
      .getPayrollRuns(0)
      .then((page) => {
        if (active) setMonths(groupByMonth(page.runs))
      })
      .catch(() => {
        if (active) setFailed(true)
      })
    return () => {
      active = false
    }
  }, [api])

  if (failed) return <p role="alert" className="payslip-status">{t('hr.overview.loadError')}</p>
  if (!months) return <p className="payslip-status">{t('hr.overview.loading')}</p>

  const latest = months[0]
  const upcoming = latest ? nextMonth(latest.period) : currentMonth()
  const upcomingIsDue = upcoming <= currentMonth()

  return (
    <div className="hr-overview">
      <section className={`hr-next-step ${upcomingIsDue ? 'is-due' : ''}`} aria-labelledby="next-step">
        <CalendarCheck2 size={22} aria-hidden="true" />
        <div>
          <h2 id="next-step">
            {upcomingIsDue ? t('hr.overview.due', { month: formatMonth(upcoming) }) : t('hr.overview.upToDate')}
          </h2>
          <p>
            {upcomingIsDue
              ? t('hr.overview.dueBody')
              : t('hr.overview.upToDateBody', { month: formatMonth(latest.period) })}
          </p>
        </div>
        <button type="button" className="primary-button" onClick={onRunPayroll}>
          {t('hr.overview.runPayroll')} <ArrowRight size={16} aria-hidden="true" />
        </button>
      </section>

      {latest ? (
        <MonthSummary month={latest} />
      ) : (
        <div className="payslip-status">
          <strong>{t('hr.overview.emptyTitle')}</strong>
          <p>{t('hr.overview.emptyBody')}</p>
        </div>
      )}

      {months.length > 1 && (
        <section className="hr-card" aria-labelledby="earlier-months">
          <h2 id="earlier-months">{t('hr.overview.earlier')}</h2>
          <ul className="month-list">
            {months.slice(1, 6).map((month) => (
              <li key={month.period}>
                <strong>{formatMonth(month.period)}</strong>
                <span>{t('hr.peoplePaid', { count: month.people })}</span>
                <span className="month-list-amount">
                  {t('hr.overview.paidOut', { amount: money(month.totalNet) })}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
