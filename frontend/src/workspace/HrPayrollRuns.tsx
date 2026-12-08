import { useCallback, useEffect, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import { ApiError, createApiClient } from '../api'
import type { EmployeeOption, EmployeePage, PayrollRunPage } from '../api'

type Client = ReturnType<typeof createApiClient>

const GROSS_SALARY_PATTERN = /^\d{1,17}(\.\d{1,2})?$/

function errorMessage(error: unknown, creating = false) {
  if (error instanceof ApiError) {
    if (error.status === 400) return error.message
    if (error.status === 403) return 'You do not have permission to manage payroll runs.'
    if (error.status === 404) {
      return creating
        ? 'The selected employee no longer exists. Refresh the page and select another employee.'
        : 'Payroll information not found.'
    }
  }
  return 'Could not complete the request. Please try again.'
}

type RunListProps = {
  runs: PayrollRunPage | null
  page: number
  onPageChange: (page: number) => void
}

function RunList({ runs, page, onPageChange }: RunListProps) {
  return (
    <>
      {runs?.runs.length ? (
        <ul className="run-list">
          {runs.runs.map((run) => (
            <li key={run.id}>
              <span>Run {run.id}</span>
              <time dateTime={run.createdAt}>{run.createdAt}</time>
            </li>
          ))}
        </ul>
      ) : (
        <p>No payroll runs yet.</p>
      )}
      <div className="pagination">
        <button type="button" disabled={page === 0} onClick={() => onPageChange(page - 1)}>
          Previous
        </button>
        <span>Page {page + 1}</span>
        <button type="button" disabled={!runs || page + 1 >= runs.totalPages} onClick={() => onPageChange(page + 1)}>
          Next
        </button>
      </div>
    </>
  )
}

type EmployeePickerProps = {
  api: Client
  search: string
  selected: EmployeeOption | null
  onSearchChange: (search: string) => void
  onSelect: (employee: EmployeeOption) => void
}

function EmployeePicker({ api, search, selected, onSearchChange, onSelect }: EmployeePickerProps) {
  const [open, setOpen] = useState(false)
  const [page, setPage] = useState(0)
  const [results, setResults] = useState<EmployeePage | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    let active = true
    api
      .searchEmployees(search, page)
      .then((result) => {
        if (!active) return
        setResults(result)
        setError('')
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
  }, [api, search, page, open])

  function openResults() {
    setOpen(true)
    setLoading(true)
  }

  function changeSearch(value: string) {
    onSearchChange(value)
    setPage(0)
    openResults()
  }

  function changePage(next: number) {
    setLoading(true)
    setPage(next)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape') setOpen(false)
    if (event.key === 'ArrowDown' && open) {
      event.preventDefault()
      document.getElementById('employee-option-0')?.focus()
    }
  }

  function choose(employee: EmployeeOption) {
    onSelect(employee)
    setOpen(false)
  }

  const showResults = !loading && !error
  const employees = results?.employees ?? []

  return (
    <div className="employee-picker">
      <input
        id="employee-search"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls="employee-options"
        autoComplete="off"
        placeholder="Search by name or email"
        value={search}
        onFocus={openResults}
        onChange={(event) => changeSearch(event.target.value)}
        onKeyDown={handleKeyDown}
      />
      {open && (
        <div className="employee-results">
          {loading && <p role="status">Searching employees...</p>}
          {error && <p role="alert">{error}</p>}
          {showResults && !employees.length && <p>No employees found. Try another name or email.</p>}

          <div id="employee-options" className="employee-options" role="listbox" aria-label="Matching employees">
            {showResults &&
              employees.map((employee, index) => (
                <button
                  type="button"
                  id={`employee-option-${index}`}
                  role="option"
                  aria-selected={selected?.id === employee.id}
                  key={employee.id}
                  onClick={() => choose(employee)}
                >
                  <strong>{employee.name || 'Name not provided'}</strong>
                  <span>{employee.email}</span>
                </button>
              ))}
          </div>

          {!loading && results && results.totalPages > 1 && (
            <div className="employee-pages">
              <button type="button" disabled={page === 0} onClick={() => changePage(page - 1)}>
                Previous results
              </button>
              <span>Page {page + 1}</span>
              <button type="button" disabled={page + 1 >= results.totalPages} onClick={() => changePage(page + 1)}>
                More results
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default function HrPayrollRuns({ api }: { api: Client }) {
  const [page, setPage] = useState(0)
  const [runs, setRuns] = useState<PayrollRunPage | null>(null)
  const [loading, setLoading] = useState(true)
  const [listError, setListError] = useState('')
  const [reload, setReload] = useState(0)

  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeOption | null>(null)
  const [employeeSearch, setEmployeeSearch] = useState('')
  const [grossSalary, setGrossSalary] = useState('')
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const load = useCallback((pageNumber: number) => api.getPayrollRuns(pageNumber), [api])

  useEffect(() => {
    let active = true
    load(page)
      .then((result) => {
        if (active) setRuns(result)
      })
      .catch((cause: unknown) => {
        if (active) setListError(errorMessage(cause))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [load, page, reload])

  function changePage(next: number) {
    setLoading(true)
    setListError('')
    setPage(next)
  }

  function changeEmployeeSearch(search: string) {
    setSelectedEmployee(null)
    setEmployeeSearch(search)
  }

  function selectEmployee(employee: EmployeeOption) {
    setSelectedEmployee(employee)
    setEmployeeSearch(employee.name || employee.email)
  }

  async function createRun(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError('')
    if (!selectedEmployee || !GROSS_SALARY_PATTERN.test(grossSalary)) {
      setFormError('Select an employee and enter a gross salary with up to two decimal places.')
      return
    }
    setSaving(true)
    try {
      await api.createPayrollRun(selectedEmployee.id, grossSalary)
      setSelectedEmployee(null)
      setEmployeeSearch('')
      setGrossSalary('')
      changePage(0)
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
      {loading ? (
        <p>Loading payroll runs…</p>
      ) : listError ? (
        <p role="alert">{listError}</p>
      ) : (
        <RunList runs={runs} page={page} onPageChange={changePage} />
      )}

      <h3>Create payroll run</h3>
      <form onSubmit={createRun}>
        <label htmlFor="employee-search">Employee</label>
        <EmployeePicker
          api={api}
          search={employeeSearch}
          selected={selectedEmployee}
          onSearchChange={changeEmployeeSearch}
          onSelect={selectEmployee}
        />
        {selectedEmployee && (
          <p className="form-note">Selected: {selectedEmployee.name || selectedEmployee.email}</p>
        )}

        <label htmlFor="gross-salary">Gross salary</label>
        <input
          id="gross-salary"
          type="number"
          min="0"
          step="0.01"
          required
          value={grossSalary}
          onChange={(event) => setGrossSalary(event.target.value)}
        />
        <div className="error" role="alert">
          {formError}
        </div>
        <button type="submit" disabled={saving}>
          {saving ? 'Creating…' : 'Create payroll run'}
        </button>
      </form>
    </section>
  )
}
