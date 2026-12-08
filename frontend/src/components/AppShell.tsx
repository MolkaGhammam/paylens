import { useState } from 'react'
import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Banknote, FileText, LayoutDashboard, LogOut, Menu, Sparkles, UsersRound, X } from 'lucide-react'
import { useI18n } from '../i18n'
import Logo from './Logo'

export type WorkspacePage = 'overview' | 'payslips' | 'payroll' | 'profile'
type Role = 'EMPLOYEE' | 'HR' | 'ADMIN'

type Props = {
  role: Role
  email: string
  displayName: string
  demo: boolean
  page: WorkspacePage
  onNavigate: (page: WorkspacePage) => void
  onSignOut: () => void
  children: ReactNode
}

type NavItem = { page: WorkspacePage; label: string; icon: LucideIcon }

const navigation: Record<Role, NavItem[]> = {
  EMPLOYEE: [
    { page: 'overview', label: 'shell.nav.myPay', icon: LayoutDashboard },
    { page: 'payslips', label: 'shell.nav.myPayslips', icon: FileText },
  ],
  HR: [
    { page: 'overview', label: 'shell.nav.payrollOverview', icon: LayoutDashboard },
    { page: 'payroll', label: 'shell.nav.runPayroll', icon: Banknote },
    { page: 'payslips', label: 'shell.nav.myPayslips', icon: FileText },
  ],
  ADMIN: [
    { page: 'overview', label: 'shell.nav.peopleAccess', icon: UsersRound },
    { page: 'payslips', label: 'shell.nav.myPayslips', icon: FileText },
  ],
}

function initialsOf(displayName: string, email: string) {
  const source = displayName
    ? displayName.split(/\s+/).slice(0, 2).map((part) => part[0]).join('')
    : email.slice(0, 1)
  return source.toUpperCase() || 'P'
}

export default function AppShell({ role, email, displayName, demo, page, onNavigate, onSignOut, children }: Props) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const { t } = useI18n()
  const initials = initialsOf(displayName, email)
  const roleLabel = t(`shell.roles.${role}`)
  const items = navigation[role]
  const pageLabel = t(items.find((item) => item.page === page)?.label ?? 'shell.myAccount')
  const firstName = displayName.trim().split(/\s+/)[0]
  const greeting = firstName ? t('shell.hello', { name: firstName }) : t('shell.helloAnonymous')
  const title = page === 'overview' ? greeting : t(`shell.pages.${page}.title`)
  const subtitle = page === 'overview' ? t(`shell.subtitles.${role}`) : t(`shell.pages.${page}.subtitle`)

  function navigate(next: WorkspacePage) {
    setMenuOpen(false)
    setAccountOpen(false)
    onNavigate(next)
  }

  return (
    <div className={`app-shell ${role === 'EMPLOYEE' ? 'employee-shell' : ''}`}>
      {menuOpen && (
        <button className="mobile-backdrop" aria-label={t('shell.closeNavigation')} onClick={() => setMenuOpen(false)} />
      )}

      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`} aria-label={t('shell.mainNavigation')}>
        <div className="sidebar-brand">
          <Logo markOnly />
          <span>
            Pay<span className="brand-accent">Lens</span>
            <small>{t('shell.tagline')}</small>
          </span>
          <button
            className="mobile-close icon-button"
            type="button"
            aria-label={t('shell.closeNavigation')}
            onClick={() => setMenuOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <div className="workspace-label">
          {t('shell.workspace')} <span>{roleLabel}</span>
        </div>

        <nav className="side-nav" aria-label={t('shell.workspaceNavigation')}>
          {items.map(({ page: target, label, icon: Icon }) => (
            <button
              key={target}
              type="button"
              aria-current={page === target ? 'page' : undefined}
              onClick={() => navigate(target)}
            >
              <Icon size={19} />
              {t(label)}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-account">
            <span className="avatar">{initials}</span>
            <span>
              <strong>{displayName || email}</strong>
              <small>{roleLabel}</small>
            </span>
          </div>
          <button className="signout" type="button" onClick={onSignOut}>
            <LogOut size={18} /> {t('shell.signOut')}
          </button>
        </div>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <button
            className="mobile-menu icon-button"
            type="button"
            aria-label={t('shell.openNavigation')}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(true)}
          >
            <Menu size={21} />
          </button>
          <span className="topbar-brand">
            <Logo />
          </span>
          <div className="breadcrumb">
            <span>{roleLabel}</span>
            <span aria-hidden="true">/</span>
            <strong>{pageLabel}</strong>
          </div>
          <div className="account-menu">
            <button
              type="button"
              className="topbar-user"
              aria-label={t('shell.accountMenu')}
              aria-expanded={accountOpen}
              onClick={() => setAccountOpen((open) => !open)}
            >
              <span className="avatar small">{initials}</span>
              <span>{displayName || roleLabel}</span>
            </button>
            {accountOpen && (
              <div className="account-dropdown">
                <button type="button" onClick={() => navigate('profile')}>
                  {t('shell.myAccount')}
                </button>
                <button type="button" onClick={onSignOut}>
                  {t('shell.signOut')}
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="workspace">
          {demo && (
            <p className="demo-banner">
              <Sparkles size={16} aria-hidden="true" />
              {t('shell.demoBanner')}
            </p>
          )}
          <div className="page-heading">
            <div>
              <p className="eyebrow">{roleLabel}</p>
              <h1>{title}</h1>
              <p className="page-subtitle">{subtitle}</p>
            </div>
            <span className="session-label">
              <span /> {t('shell.signedIn')}
            </span>
          </div>
          {children}
        </main>
      </div>
    </div>
  )
}
