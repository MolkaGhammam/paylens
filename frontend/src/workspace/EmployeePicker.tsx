import { useEffect, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { createApiClient } from '../api'
import type { EmployeeOption, EmployeePage } from '../api'

type Client = ReturnType<typeof createApiClient>

type EmployeePickerProps = {
  api: Client
  search: string
  selected: EmployeeOption | null
  onSearchChange: (search: string) => void
  onSelect: (employee: EmployeeOption) => void
}

export default function EmployeePicker({ api, search, selected, onSearchChange, onSelect }: EmployeePickerProps) {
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
      .catch(() => {
        if (active) setError('Employees could not be loaded. Please try again.')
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
