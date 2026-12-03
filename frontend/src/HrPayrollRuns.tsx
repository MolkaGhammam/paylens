import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError, createApiClient } from './api'
import type { EmployeeOption, EmployeePage, PayrollRunPage } from './api'

type Client = ReturnType<typeof createApiClient>

function errorMessage(error: unknown, creating = false) {
  if (error instanceof ApiError) {
    if (error.status === 400) return error.message
    if (error.status === 403) return 'You do not have permission to manage payroll runs.'
    if (error.status === 404) return creating ? 'The selected employee no longer exists. Refresh the page and select another employee.' : 'Payroll information not found.'
  }
  return 'Could not complete the request. Please try again.'
}

export default function HrPayrollRuns({ api }: { api: Client }) {
  const [page, setPage] = useState(0)
  const [runs, setRuns] = useState<PayrollRunPage | null>(null)
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeOption | null>(null)
  const [employeeSearch, setEmployeeSearch] = useState('')
  const [employeePage, setEmployeePage] = useState(0)
  const [employeeResults, setEmployeeResults] = useState<EmployeePage | null>(null)
  const [employeeOpen, setEmployeeOpen] = useState(false)
  const [employeeLoading, setEmployeeLoading] = useState(false)
  const [employeeError, setEmployeeError] = useState('')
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

  useEffect(() => {
    if (!employeeOpen) return
    let active = true
    api.searchEmployees(employeeSearch, employeePage).then((result) => {
      if (active) { setEmployeeResults(result); setEmployeeError('') }
    }).catch((cause: unknown) => {
      if (active) setEmployeeError(errorMessage(cause))
    }).finally(() => { if (active) setEmployeeLoading(false) })
    return () => { active = false }
  }, [api, employeeSearch, employeePage, employeeOpen])

  async function createRun(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError('')
    if (!selectedEmployee || !/^\d{1,17}(\.\d{1,2})?$/.test(grossSalary)) {
      setFormError('Select an employee and enter a gross salary with up to two decimal places.')
      return
    }
    setSaving(true)
    try {
      await api.createPayrollRun(selectedEmployee.id, grossSalary)
      setLoading(true)
      setListError('')
      setSelectedEmployee(null)
      setEmployeeSearch('')
      setGrossSalary('')
      setPage(0)
      setReload((value) => value + 1)
    } catch (cause) {
      setFormError(errorMessage(cause, true))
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
        <label htmlFor="employee-search">Employee</label>
        <div className="employee-picker">
          <input id="employee-search" role="combobox" aria-autocomplete="list" aria-expanded={employeeOpen} aria-controls="employee-options" autoComplete="off" placeholder="Search by name or email" value={employeeSearch}
            onFocus={() => { setEmployeeOpen(true); setEmployeeLoading(true) }}
            onChange={(event) => { setSelectedEmployee(null); setEmployeeSearch(event.target.value); setEmployeePage(0); setEmployeeOpen(true); setEmployeeLoading(true) }}
            onKeyDown={(event) => { if (event.key === 'Escape') setEmployeeOpen(false); if (event.key === 'ArrowDown' && employeeOpen) { event.preventDefault(); document.getElementById('employee-option-0')?.focus() } }} />
          {employeeOpen && <div className="employee-results">
            {employeeLoading && <p role="status">Searching employees...</p>}
            {employeeError && <p role="alert">{employeeError}</p>}
            {!employeeLoading && !employeeError && !employeeResults?.employees.length && <p>No employees found. Try another name or email.</p>}
            <div id="employee-options" className="employee-options" role="listbox" aria-label="Matching employees">
            {!employeeLoading && !employeeError && employeeResults?.employees.map((employee, index) => <button type="button" id={`employee-option-${index}`} role="option" aria-selected={selectedEmployee?.id === employee.id} key={employee.id} onClick={() => { setSelectedEmployee(employee); setEmployeeSearch(employee.name || employee.email); setEmployeeOpen(false) }}><strong>{employee.name || 'Name not provided'}</strong><span>{employee.email}</span></button>)}
            </div>
            {!employeeLoading && employeeResults && employeeResults.totalPages > 1 && <div className="employee-pages"><button type="button" disabled={employeePage === 0} onClick={() => { setEmployeeLoading(true); setEmployeePage((page) => page - 1) }}>Previous results</button><span>Page {employeePage + 1}</span><button type="button" disabled={employeePage + 1 >= employeeResults.totalPages} onClick={() => { setEmployeeLoading(true); setEmployeePage((page) => page + 1) }}>More results</button></div>}
          </div>}
        </div>
        {selectedEmployee && <p className="form-note">Selected: {selectedEmployee.name || selectedEmployee.email}</p>}
        <label htmlFor="gross-salary">Gross salary</label>
        <input id="gross-salary" type="number" min="0" step="0.01" required value={grossSalary} onChange={(event) => setGrossSalary(event.target.value)} />
        <div className="error" role="alert">{formError}</div>
        <button type="submit" disabled={saving}>{saving ? 'Creating…' : 'Create payroll run'}</button>
      </form>
    </section>
  )
}
