import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { ApiError, createApiClient } from '../api'
import type { EmployeeOption, PayrollRunPage, PayslipPreview } from '../api'
import { currentMonth, formatDay, formatMonth } from '../dates'
import { formatMoney } from '../money'
import EmployeePicker from './EmployeePicker'

type Client = ReturnType<typeof createApiClient>

const GROSS_SALARY_PATTERN = /^\d{1,17}(\.\d{1,2})?$/
const PREVIEW_DELAY_MS = 300

function errorMessage(error: unknown, creating = false) {
  if (error instanceof ApiError) {
    if (error.status === 400 || error.status === 409) return error.message
    if (error.status === 403) return 'You do not have permission to manage payroll runs.'
    if (error.status === 404) {
      return creating
        ? 'The selected employee no longer exists. Refresh the page and select another employee.'
        : 'Payroll information not found.'
    }
  }
  return 'Could not complete the request. Please try again.'
}

function nameOf(employee: EmployeeOption) {
  return employee.name || employee.email
}

function PreviewPanel({ employee, preview }: { employee: EmployeeOption | null; preview: PayslipPreview }) {
  return (
    <div className="pay-preview-panel" aria-live="polite">
      <p className="pay-preview-panel-title">
        {employee ? `${nameOf(employee)} will receive` : 'This person will receive'}
      </p>
      <strong className="pay-preview-panel-net">{formatMoney(preview.netPay)}</strong>
      <dl>
        <div>
          <dt>Gross salary</dt>
          <dd>{formatMoney(preview.grossSalary)}</dd>
        </div>
        <div>
          <dt>Contribution</dt>
          <dd>− {formatMoney(preview.contribution)}</dd>
        </div>
        <div>
          <dt>Income tax</dt>
          <dd>− {formatMoney(preview.tax)}</dd>
        </div>
      </dl>
    </div>
  )
}

function PayForm({ api, onPaid }: { api: Client; onPaid: () => void }) {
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
      setError('Choose a month and an employee, then enter a gross salary above 0 with up to two decimal places.')
      return
    }
    setSaving(true)
    try {
      await api.createPayrollRun(period, employee.id, grossSalary)
      setDone(`${nameOf(employee)}'s payslip for ${formatMonth(period)} is ready. It is now visible in their account.`)
      setEmployee(null)
      setSearch('')
      setGrossSalary('')
      setPreview(null)
      onPaid()
    } catch (cause) {
      setError(errorMessage(cause, true))
    } finally {
      setSaving(false)
    }
  }

  const buttonLabel = employee
    ? `Create ${formatMonth(period)} payslip for ${nameOf(employee)}`
    : 'Create payslip'

  return (
    <section className="hr-card" aria-labelledby="pay-heading">
      <h2 id="pay-heading">Pay an employee</h2>
      <p className="hr-card-intro">
        PayLens calculates contributions and tax for you. Check the amount before you confirm.
      </p>
      <div className="pay-form-layout">
        <form className="pay-form" onSubmit={submit}>
          <div className="pay-form-step">
            <span className="pay-form-number" aria-hidden="true">1</span>
            <div>
              <label htmlFor="pay-period">Which month are you paying?</label>
              <input id="pay-period" type="month" value={period} onChange={(event) => setPeriod(event.target.value)} required />
              <p className="form-note">Pick the month the salary is for. You can pay up to one month ahead.</p>
            </div>
          </div>
          <div className="pay-form-step">
            <span className="pay-form-number" aria-hidden="true">2</span>
            <div>
              <label htmlFor="employee-search">Who are you paying?</label>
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
              <label htmlFor="gross-salary">Gross salary for the month (TND)</label>
              <input
                id="gross-salary"
                type="number"
                min="0.01"
                step="0.01"
                inputMode="decimal"
                placeholder="e.g. 3000.00"
                required
                value={grossSalary}
                onChange={(event) => setGrossSalary(event.target.value)}
              />
              <p className="form-note">The full salary before contributions and tax.</p>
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
            {saving ? 'Creating payslip…' : buttonLabel}
          </button>
        </form>
        {salaryIsValid && preview ? (
          <PreviewPanel employee={employee} preview={preview} />
        ) : (
          <div className="pay-preview-panel is-empty">
            <p>Enter a salary to see what the employee will receive.</p>
          </div>
        )}
      </div>
    </section>
  )
}

type HistoryProps = { runs: PayrollRunPage | null; page: number; onPageChange: (page: number) => void }

function PayrollHistory({ runs, page, onPageChange }: HistoryProps) {
  return (
    <>
      {runs?.runs.length ? (
        <ul className="run-list">
          {runs.runs.map((run) => (
            <li key={run.id}>
              <div>
                <strong>{formatMonth(run.period)}</strong>
                <span>
                  {run.payslipCount === 1 ? '1 person paid' : `${run.payslipCount} people paid`} · created{' '}
                  {formatDay(run.createdAt)}
                </span>
              </div>
              <div className="run-list-amount">
                <strong>{formatMoney(run.totalNet)}</strong>
                <span>paid out · ref. #{run.id}</span>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p>No payroll has been run yet.</p>
      )}
      {runs && runs.totalPages > 1 && (
        <div className="pagination">
          <button type="button" disabled={page === 0} onClick={() => onPageChange(page - 1)}>
            Newer
          </button>
          <span>
            Page {page + 1} of {runs.totalPages}
          </span>
          <button type="button" disabled={page + 1 >= runs.totalPages} onClick={() => onPageChange(page + 1)}>
            Older
          </button>
        </div>
      )}
    </>
  )
}

export default function HrPayrollRuns({ api }: { api: Client }) {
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
        if (active) setError(errorMessage(cause))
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
        <h2 id="history-heading">Payroll history</h2>
        {loading ? (
          <p>Loading payroll history…</p>
        ) : error ? (
          <p role="alert">{error}</p>
        ) : (
          <PayrollHistory runs={runs} page={page} onPageChange={changePage} />
        )}
      </section>
    </div>
  )
}
