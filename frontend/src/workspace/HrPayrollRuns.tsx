import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { ApiError, createApiClient } from '../api'
import type { EmployeeOption, PayrollRunPage, PayslipPreview } from '../api'
import { currentMonth } from '../dates'
import { useI18n } from '../i18n'
import EmployeePicker from './EmployeePicker'

type Client = ReturnType<typeof createApiClient>

const GROSS_SALARY_PATTERN = /^\d{1,17}(\.\d{1,2})?$/
const PREVIEW_DELAY_MS = 300

function errorKey(error: unknown, creating = false) {
  if (error instanceof ApiError) {
    if (error.status === 400) return 'hr.errors.invalid'
    if (error.status === 409) return 'hr.errors.alreadyPaid'
    if (error.status === 403) return 'hr.errors.forbidden'
    if (error.status === 404) return creating ? 'hr.errors.employeeGone' : 'hr.errors.notFound'
  }
  return 'hr.errors.generic'
}

function nameOf(employee: EmployeeOption) {
  return employee.name || employee.email
}

function PreviewPanel({ employee, preview }: { employee: EmployeeOption | null; preview: PayslipPreview }) {
  const { t, money } = useI18n()
  return (
    <div className="pay-preview-panel" aria-live="polite">
      <p className="pay-preview-panel-title">
        {employee ? t('hr.pay.willReceive', { name: nameOf(employee) }) : t('hr.pay.someoneWillReceive')}
      </p>
      <strong className="pay-preview-panel-net">{money(preview.netPay)}</strong>
      <dl>
        <div>
          <dt>{t('hr.pay.previewGross')}</dt>
          <dd>{money(preview.grossSalary)}</dd>
        </div>
        <div>
          <dt>{t('hr.pay.previewContribution')}</dt>
          <dd>− {money(preview.contribution)}</dd>
        </div>
        <div>
          <dt>{t('hr.pay.previewTax')}</dt>
          <dd>− {money(preview.tax)}</dd>
        </div>
      </dl>
    </div>
  )
}

function PayForm({ api, onPaid }: { api: Client; onPaid: () => void }) {
  const { t, month } = useI18n()
  const [period, setPeriod] = useState(currentMonth())
  const [employee, setEmployee] = useState<EmployeeOption | null>(null)
  const [search, setSearch] = useState('')
  const [grossSalary, setGrossSalary] = useState('')
  const [preview, setPreview] = useState<PayslipPreview | null>(null)
  const [error, setError] = useState('')
  const [done, setDone] = useState('')
  const [saving, setSaving] = useState(false)
  const salaryIsValid = GROSS_SALARY_PATTERN.test(grossSalary) && Number(grossSalary) > 0

  useEffect(() => {
    if (!salaryIsValid) return
    let active = true
    const timer = window.setTimeout(() => {
      api
        .previewPayslip(grossSalary)
        .then((result) => {
          if (active) setPreview(result)
        })
        .catch(() => {
          if (active) setPreview(null)
        })
    }, PREVIEW_DELAY_MS)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [api, grossSalary, salaryIsValid])

  function changeSearch(value: string) {
    setEmployee(null)
    setSearch(value)
  }

  function chooseEmployee(chosen: EmployeeOption) {
    setEmployee(chosen)
    setSearch(nameOf(chosen))
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setDone('')
    if (!period || !employee || !salaryIsValid) {
      setError(t('hr.pay.validation'))
      return
    }
    setSaving(true)
    try {
      await api.createPayrollRun(period, employee.id, grossSalary)
      setDone(t('hr.pay.done', { name: nameOf(employee), month: month(period) }))
      setEmployee(null)
      setSearch('')
      setGrossSalary('')
      setPreview(null)
      onPaid()
    } catch (cause) {
      setError(t(errorKey(cause, true), { name: nameOf(employee), month: month(period) }))
    } finally {
      setSaving(false)
    }
  }

  const buttonLabel = employee
    ? t('hr.pay.createFor', { month: month(period), name: nameOf(employee) })
    : t('hr.pay.create')

  return (
    <section className="hr-card" aria-labelledby="pay-heading">
      <h2 id="pay-heading">{t('hr.pay.title')}</h2>
      <p className="hr-card-intro">{t('hr.pay.intro')}</p>
      <div className="pay-form-layout">
        <form className="pay-form" onSubmit={submit}>
          <div className="pay-form-step">
            <span className="pay-form-number" aria-hidden="true">1</span>
            <div>
              <label htmlFor="pay-period">{t('hr.pay.monthLabel')}</label>
              <input id="pay-period" type="month" value={period} onChange={(event) => setPeriod(event.target.value)} required />
              <p className="form-note">{t('hr.pay.monthHint')}</p>
            </div>
          </div>
          <div className="pay-form-step">
            <span className="pay-form-number" aria-hidden="true">2</span>
            <div>
              <label htmlFor="employee-search">{t('hr.pay.whoLabel')}</label>
              <EmployeePicker
                api={api}
                search={search}
                selected={employee}
                onSearchChange={changeSearch}
                onSelect={chooseEmployee}
              />
            </div>
          </div>
          <div className="pay-form-step">
            <span className="pay-form-number" aria-hidden="true">3</span>
            <div>
              <label htmlFor="gross-salary">{t('hr.pay.salaryLabel', { currency: t('money.currency') })}</label>
              <input
                id="gross-salary"
                type="number"
                min="0.01"
                step="0.01"
                inputMode="decimal"
                dir="ltr"
                placeholder={t('hr.pay.salaryPlaceholder')}
                required
                value={grossSalary}
                onChange={(event) => setGrossSalary(event.target.value)}
              />
              <p className="form-note">{t('hr.pay.salaryHint')}</p>
            </div>
          </div>
          <div className="error" role="alert">
            {error}
          </div>
          {done && (
            <p className="success-message" role="status">
              <CheckCircle2 size={17} aria-hidden="true" /> {done}
            </p>
          )}
          <button type="submit" className="primary-button" disabled={saving}>
            {saving ? t('hr.pay.creating') : buttonLabel}
          </button>
        </form>
        {salaryIsValid && preview ? (
          <PreviewPanel employee={employee} preview={preview} />
        ) : (
          <div className="pay-preview-panel is-empty">
            <p>{t('hr.pay.previewEmpty')}</p>
          </div>
        )}
      </div>
    </section>
  )
}

type HistoryProps = { runs: PayrollRunPage | null; page: number; onPageChange: (page: number) => void }

function PayrollHistory({ runs, page, onPageChange }: HistoryProps) {
  const { t, money, month, day } = useI18n()
  return (
    <>
      {runs?.runs.length ? (
        <ul className="run-list">
          {runs.runs.map((run) => (
            <li key={run.id}>
              <div>
                <strong>{month(run.period)}</strong>
                <span>
                  {t('hr.peoplePaid', { count: run.payslipCount })} ·{' '}
                  {t('hr.history.created', { date: day(run.createdAt) })}
                </span>
              </div>
              <div className="run-list-amount">
                <strong>{money(run.totalNet)}</strong>
                <span>{t('hr.history.paidOut', { id: run.id })}</span>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p>{t('hr.history.empty')}</p>
      )}
      {runs && runs.totalPages > 1 && (
        <div className="pagination">
          <button type="button" disabled={page === 0} onClick={() => onPageChange(page - 1)}>
            {t('hr.history.newer')}
          </button>
          <span>{t('hr.history.pageOf', { page: page + 1, total: runs.totalPages })}</span>
          <button type="button" disabled={page + 1 >= runs.totalPages} onClick={() => onPageChange(page + 1)}>
            {t('hr.history.older')}
          </button>
        </div>
      )}
    </>
  )
}

export default function HrPayrollRuns({ api }: { api: Client }) {
  const { t } = useI18n()
  const [page, setPage] = useState(0)
  const [runs, setRuns] = useState<PayrollRunPage | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)

  useEffect(() => {
    let active = true
    api
      .getPayrollRuns(page)
      .then((result) => {
        if (active) setRuns(result)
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
  }, [api, page, reload])

  function changePage(next: number) {
    setLoading(true)
    setError('')
    setPage(next)
  }

  function refresh() {
    changePage(0)
    setReload((value) => value + 1)
  }

  return (
    <div className="hr-overview">
      <PayForm api={api} onPaid={refresh} />
      <section className="hr-card" aria-labelledby="history-heading">
        <h2 id="history-heading">{t('hr.history.title')}</h2>
        {loading ? (
          <p>{t('hr.history.loading')}</p>
        ) : error ? (
          <p role="alert">{t(error)}</p>
        ) : (
          <PayrollHistory runs={runs} page={page} onPageChange={changePage} />
        )}
      </section>
    </div>
  )
}
