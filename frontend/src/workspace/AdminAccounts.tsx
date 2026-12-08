import { useEffect, useState } from 'react'
import { BriefcaseBusiness, Search, ShieldCheck, UserRound } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { createApiClient } from '../api'
import type { AccountsPage } from '../api'
import { useI18n } from '../i18n'

type Client = ReturnType<typeof createApiClient>

const SEARCH_DELAY_MS = 250

const roles: { role: string; icon: LucideIcon }[] = [
  { role: 'EMPLOYEE', icon: UserRound },
  { role: 'HR', icon: BriefcaseBusiness },
  { role: 'ADMIN', icon: ShieldCheck },
]

export default function AdminAccounts({ api }: { api: Client }) {
  const { t } = useI18n()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [result, setResult] = useState<AccountsPage | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    const timer = window.setTimeout(() => {
      api
        .getAccounts(search, page)
        .then((accounts) => {
          if (!active) return
          setResult(accounts)
          setFailed(false)
        })
        .catch(() => {
          if (active) setFailed(true)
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
        <h2 id="roles-heading">{t('admin.rolesTitle')}</h2>
        <ul className="role-summary">
          {roles.map(({ role, icon: Icon }) => (
            <li key={role}>
              <Icon size={20} aria-hidden="true" />
              <strong>{result ? t(`admin.roles.${role}`, { count: result.roleCounts[role] ?? 0 }) : '–'}</strong>
              <span>{t(`admin.access.${role}`)}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="hr-card" aria-labelledby="accounts-heading">
        <div className="accounts-header">
          <h2 id="accounts-heading">{t('admin.accounts')}</h2>
          <label className="accounts-search">
            <Search size={16} aria-hidden="true" />
            <span className="visually-hidden">{t('admin.search')}</span>
            <input
              type="search"
              placeholder={t('admin.searchPlaceholder')}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(0)
              }}
            />
          </label>
        </div>

        {failed && <p role="alert">{t('admin.loadError')}</p>}
        {!failed && !result && <p>{t('admin.loading')}</p>}
        {result && !result.accounts.length && <p>{t('admin.noMatch', { search })}</p>}
        {result && result.accounts.length > 0 && (
          <ul className="account-list">
            {result.accounts.map((account) => (
              <li key={account.id}>
                <span className="avatar small" aria-hidden="true">
                  {(account.name || account.email).slice(0, 1).toUpperCase()}
                </span>
                <div>
                  <strong>{account.name || t('admin.noName')}</strong>
                  <span>{account.email}</span>
                </div>
                <span className={`role-pill role-pill--${account.role.toLowerCase()}`}>
                  {t(`admin.roleNames.${account.role}`)}
                </span>
              </li>
            ))}
          </ul>
        )}
        {result && result.totalPages > 1 && (
          <div className="pagination">
            <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)}>
              {t('admin.previous')}
            </button>
            <span>{t('admin.pageOf', { page: page + 1, total: result.totalPages })}</span>
            <button type="button" disabled={page + 1 >= result.totalPages} onClick={() => setPage(page + 1)}>
              {t('admin.next')}
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
