import { useState } from 'react'
import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Banknote, FileText, LayoutDashboard, LogOut, Menu, Sparkles, UsersRound, X } from 'lucide-react'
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

const roleLabels: Record<Role, string> = {
  EMPLOYEE: 'Employee workspace',
  HR: 'HR workspace',
  ADMIN: 'Administrator workspace',
}

const navigation: Record<Role, NavItem[]> = {
  EMPLOYEE: [
    { page: 'overview', label: 'My pay', icon: LayoutDashboard },
    { page: 'payslips', label: 'My payslips', icon: FileText },
  ],
  HR: [
    { page: 'overview', label: 'Payroll overview', icon: LayoutDashboard },
    { page: 'payroll', label: 'Run payroll', icon: Banknote },
    { page: 'payslips', label: 'My payslips', icon: FileText },
  ],
  ADMIN: [
    { page: 'overview', label: 'People & access', icon: UsersRound },
    { page: 'payslips', label: 'My payslips', icon: FileText },
  ],
}

const subtitles: Record<Role, string> = {
  EMPLOYEE: 'Here is your latest payslip, explained in plain words.',
  HR: 'Here is where payroll stands, and what to do next.',
  ADMIN: 'See who can use PayLens and what each role is allowed to see.',
}

const pageCopy: Record<Exclude<WorkspacePage, 'overview'>, { title: string; subtitle: string }> = {
  payslips: { title: 'My payslips', subtitle: 'Every payslip you have received, month by month.' },
  payroll: { title: 'Run payroll', subtitle: 'Pay an employee for a month, and look back at past payroll.' },
  profile: { title: 'My account', subtitle: 'Your personal details, password and language.' },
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

export default function AppShell({ role, email, displayName, demo, page, onNavigate, onSignOut, children }: Props) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const initials = initialsOf(displayName, email)
  const roleLabel = roleLabels[role]
  const items = navigation[role]
  const pageLabel = items.find((item) => item.page === page)?.label ?? 'My account'
  const title = page === 'overview' ? greeting(displayName) : pageCopy[page].title
  const subtitle = page === 'overview' ? subtitles[role] : pageCopy[page].subtitle

  function navigate(next: WorkspacePage) {
    setMenuOpen(false)
    setAccountOpen(false)
    onNavigate(next)
  }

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
          {items.map(({ page: target, label, icon: Icon }) => (
            <button
              key={target}
              type="button"
              aria-current={page === target ? 'page' : undefined}
              onClick={() => navigate(target)}
            >
              <Icon size={19} />
              {label}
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
            <span>{roleLabel}</span>
            <span aria-hidden="true">/</span>
            <strong>{pageLabel}</strong>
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
              <span>{displayName || roleLabel}</span>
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
          {demo && (
            <p className="demo-banner">
              <Sparkles size={16} aria-hidden="true" />
              You are exploring a demo company with fictional people and pay. Anything you change is reset every
              night.
            </p>
          )}
          <div className="page-heading">
            <div>
              <p className="eyebrow">{roleLabel}</p>
              <h1>{title}</h1>
              <p className="page-subtitle">{subtitle}</p>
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
