import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError, createApiClient } from './api'
import type { PayrollRunPage } from './api'

type Client = ReturnType<typeof createApiClient>

function errorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 400) return error.message
    if (error.status === 403) return 'You do not have permission to manage payroll runs.'
    if (error.status === 404) return 'Payroll information not found.'
  }
  return 'Could not complete the request. Please try again.'
}

export default function HrPayrollRuns({ api }: { api: Client }) {
  const [page, setPage] = useState(0)
  const [runs, setRuns] = useState<PayrollRunPage | null>(null)
  const [employeeId, setEmployeeId] = useState('')
  const [grossSalary, setGrossSalary] = useState('')
  const [listError, setListError] = useState('')
  const [formError, setFormError] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [reload, setReload] = useState(0)

  const load = useCallback(async (pageNumber: number) => api.getPayrollRuns(pageNumber), [api])
  useEffect(() => {
    let active = true
    load(page).then((result) => {
      if (active) setRuns(result)
    }).catch((cause: unknown) => {
      if (active) setListError(errorMessage(cause))
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [load, page, reload])

  async function createRun(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError('')
    if (!/^[1-9]\d*$/.test(employeeId) || !Number.isSafeInteger(Number(employeeId)) || !/^\d{1,17}(\.\d{1,2})?$/.test(grossSalary)) {
      setFormError('Enter a valid employee ID and a gross salary with up to two decimal places.')
      return
    }
    setSaving(true)
    try {
      await api.createPayrollRun(Number(employeeId), grossSalary)
      setLoading(true)
      setListError('')
      setEmployeeId('')
      setGrossSalary('')
      setPage(0)
      setReload((value) => value + 1)
    } catch (cause) {
      setFormError(errorMessage(cause))
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="hr-section">
      <h2>Payroll runs</h2>
      {loading ? <p>Loading payroll runs…</p> : listError ? <p role="alert">{listError}</p> : (
        <>
          {runs?.runs.length ? <ul className="run-list">{runs.runs.map((run) => (
            <li key={run.id}><span>Run {run.id}</span><time dateTime={run.createdAt}>{run.createdAt}</time></li>
          ))}</ul> : <p>No payroll runs yet.</p>}
          <div className="pagination">
            <button type="button" disabled={page === 0} onClick={() => { setLoading(true); setListError(''); setPage((value) => value - 1) }}>Previous</button>
            <span>Page {page + 1}</span>
            <button type="button" disabled={!runs || page + 1 >= runs.totalPages} onClick={() => { setLoading(true); setListError(''); setPage((value) => value + 1) }}>Next</button>
          </div>
        </>
      )}
      <h3>Create payroll run</h3>
      <form onSubmit={createRun}>
        <label htmlFor="employee-id">Employee ID</label>
        <input id="employee-id" type="number" min="1" step="1" required value={employeeId} onChange={(event) => setEmployeeId(event.target.value)} />
        <label htmlFor="gross-salary">Gross salary</label>
        <input id="gross-salary" type="number" min="0" step="0.01" required value={grossSalary} onChange={(event) => setGrossSalary(event.target.value)} />
        <div className="error" role="alert">{formError}</div>
        <button type="submit" disabled={saving}>{saving ? 'Creating…' : 'Create payroll run'}</button>
      </form>
    </section>
  )
}
