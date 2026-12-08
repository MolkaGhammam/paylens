import { useState } from 'react'
import type { ReactNode } from 'react'
import { FileText, LayoutDashboard, LogOut, Menu, UsersRound, X } from 'lucide-react'
import Logo from './Logo'

export type WorkspacePage = 'overview' | 'payslips' | 'payroll' | 'profile'
type Role = 'EMPLOYEE' | 'HR' | 'ADMIN'

type Props = {
  role: Role
  email: string
  displayName: string
  page: WorkspacePage
  onNavigate: (page: WorkspacePage) => void
  onSignOut: () => void
  children: ReactNode
}

const roleLabels: Record<Role, string> = {
  EMPLOYEE: 'Employee workspace',
  HR: 'HR workspace',
  ADMIN: 'Administrator workspace',
}

const pageLabels: Record<WorkspacePage, string> = {
  overview: 'Overview',
  payslips: 'My payslips',
  payroll: 'Payroll runs',
  profile: 'My account',
}

function initialsOf(displayName: string, email: string) {
  const source = displayName
    ? displayName.split(/\s+/).slice(0, 2).map((part) => part[0]).join('')
    : email.slice(0, 1)
  return source.toUpperCase() || 'P'
}

function greeting(displayName: string) {
  const firstName = displayName.trim().split(/\s+/)[0]
  return firstName ? `Hello, ${firstName}` : 'Hello'
}

export default function AppShell({ role, email, displayName, page, onNavigate, onSignOut, children }: Props) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const initials = initialsOf(displayName, email)
  const roleLabel = roleLabels[role]
  const isEmployeePayView = role === 'EMPLOYEE' && (page === 'overview' || page === 'payslips')
  const isEmployeeHome = role === 'EMPLOYEE' && page === 'overview'

  function navigate(next: WorkspacePage) {
    setMenuOpen(false)
    setAccountOpen(false)
    onNavigate(next)
  }

  const current = (target: WorkspacePage) => (page === target ? 'page' : undefined)

  return (
    <div className={`app-shell ${role === 'EMPLOYEE' ? 'employee-shell' : ''}`}>
      {menuOpen && (
        <button className="mobile-backdrop" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />
      )}

      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`} aria-label="Main navigation">
        <div className="sidebar-brand">
          <Logo markOnly />
          <span>
            Pay<span className="brand-accent">Lens</span>
            <small>PAYROLL, EXPLAINED</small>
          </span>
          <button
            className="mobile-close icon-button"
            type="button"
            aria-label="Close navigation"
            onClick={() => setMenuOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <div className="workspace-label">
          WORKSPACE <span>{roleLabel}</span>
        </div>

        <nav className="side-nav" aria-label="Workspace">
          <button type="button" aria-current={current('overview')} onClick={() => navigate('overview')}>
            <LayoutDashboard size={19} />
            Overview
          </button>
          <button type="button" aria-current={current('payslips')} onClick={() => navigate('payslips')}>
            <FileText size={19} />
            My payslips
          </button>
          {role === 'HR' && (
            <button type="button" aria-current={current('payroll')} onClick={() => navigate('payroll')}>
              <UsersRound size={19} />
              Payroll runs
            </button>
          )}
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
            <LogOut size={18} /> Sign out
          </button>
        </div>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <button
            className="mobile-menu icon-button"
            type="button"
            aria-label="Open navigation"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(true)}
          >
            <Menu size={21} />
          </button>
          <span className="topbar-brand">
            <Logo />
          </span>
          <div className="breadcrumb">
            <span>Workspace</span>
            <span aria-hidden="true">/</span>
            <strong>{pageLabels[page]}</strong>
          </div>
          <div className="account-menu">
            <button
              type="button"
              className="topbar-user"
              aria-label="Account menu"
              aria-expanded={accountOpen}
              onClick={() => setAccountOpen((open) => !open)}
            >
              <span className="avatar small">{initials}</span>
              <span>{roleLabel}</span>
            </button>
            {accountOpen && (
              <div className="account-dropdown">
                <button type="button" onClick={() => navigate('profile')}>
                  My account
                </button>
                <button type="button" onClick={onSignOut}>
                  Sign out
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="workspace">
          <div className="page-heading">
            <div>
              <p className="eyebrow">{roleLabel}</p>
              <h1>{isEmployeeHome ? greeting(displayName) : pageLabels[page]}</h1>
              <p className="page-subtitle">
                {isEmployeeHome
                  ? 'Here is your latest payslip, explained in plain words.'
                  : isEmployeePayView
                    ? 'Understand your pay, one clear step at a time.'
                    : 'Your payroll information, clear and easy to explore.'}
              </p>
            </div>
            <span className="session-label">
              <span /> Signed in
            </span>
          </div>
          {children}
        </main>
      </div>
    </div>
  )
}
