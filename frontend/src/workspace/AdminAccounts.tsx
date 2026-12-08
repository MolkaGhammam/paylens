import { useEffect, useState } from 'react'
import { BriefcaseBusiness, Search, ShieldCheck, UserRound } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { createApiClient } from '../api'
import type { AccountsPage } from '../api'

type Client = ReturnType<typeof createApiClient>

const SEARCH_DELAY_MS = 250

const roles: { role: string; one: string; many: string; access: string; icon: LucideIcon }[] = [
  { role: 'EMPLOYEE', one: 'Employee', many: 'Employees', access: 'See only their own payslips.', icon: UserRound },
  { role: 'HR', one: 'HR manager', many: 'HR managers', access: 'Run payroll and read any payslip.', icon: BriefcaseBusiness },
  {
    role: 'ADMIN',
    one: 'Administrator',
    many: 'Administrators',
    access: 'Manage accounts. They cannot see anyone else’s pay.',
    icon: ShieldCheck,
  },
]

const roleNames: Record<string, string> = { EMPLOYEE: 'Employee', HR: 'HR', ADMIN: 'Administrator' }

export default function AdminAccounts({ api }: { api: Client }) {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [result, setResult] = useState<AccountsPage | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const timer = window.setTimeout(() => {
      api
        .getAccounts(search, page)
        .then((accounts) => {
          if (!active) return
          setResult(accounts)
          setError('')
        })
        .catch(() => {
          if (active) setError('Accounts could not be loaded. Please try again.')
        })
    }, SEARCH_DELAY_MS)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [api, search, page])

  return (
    <div className="hr-overview">
      <section className="hr-card" aria-labelledby="roles-heading">
        <h2 id="roles-heading">Who can see what</h2>
        <ul className="role-summary">
          {roles.map(({ role, one, many, access, icon: Icon }) => (
            <li key={role}>
              <Icon size={20} aria-hidden="true" />
              <strong>
                {result?.roleCounts[role] ?? '–'} {result?.roleCounts[role] === 1 ? one : many}
              </strong>
              <span>{access}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="hr-card" aria-labelledby="accounts-heading">
        <div className="accounts-header">
          <h2 id="accounts-heading">Accounts</h2>
          <label className="accounts-search">
            <Search size={16} aria-hidden="true" />
            <span className="visually-hidden">Search accounts</span>
            <input
              type="search"
              placeholder="Search by name or email"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(0)
              }}
            />
          </label>
        </div>

        {error && <p role="alert">{error}</p>}
        {!error && !result && <p>Loading accounts…</p>}
        {result && !result.accounts.length && <p>No account matches “{search}”.</p>}
        {result && result.accounts.length > 0 && (
          <ul className="account-list">
            {result.accounts.map((account) => (
              <li key={account.id}>
                <span className="avatar small" aria-hidden="true">
                  {(account.name || account.email).slice(0, 1).toUpperCase()}
                </span>
                <div>
                  <strong>{account.name || 'Name not provided'}</strong>
                  <span>{account.email}</span>
                </div>
                <span className={`role-pill role-pill--${account.role.toLowerCase()}`}>
                  {roleNames[account.role] ?? account.role}
                </span>
              </li>
            ))}
          </ul>
        )}
        {result && result.totalPages > 1 && (
          <div className="pagination">
            <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)}>
              Previous
            </button>
            <span>
              Page {page + 1} of {result.totalPages}
            </span>
            <button type="button" disabled={page + 1 >= result.totalPages} onClick={() => setPage(page + 1)}>
              Next
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
