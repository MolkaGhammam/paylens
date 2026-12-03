import { useState } from 'react'
import type { ReactNode } from 'react'
import { FileText, LayoutDashboard, LogOut, Menu, UsersRound, X } from 'lucide-react'
import { Logo } from './ui'

export type WorkspacePage = 'overview' | 'payslips' | 'payroll' | 'profile'
type Props = { role: 'EMPLOYEE' | 'HR' | 'ADMIN'; email: string; displayName: string; page: WorkspacePage; onNavigate: (page: WorkspacePage) => void; onSignOut: () => void; children: ReactNode }

export default function AppShell({ role, email, displayName, page, onNavigate, onSignOut, children }: Props) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const initials = (displayName ? displayName.split(/\s+/).slice(0, 2).map((part) => part[0]).join('') : email.slice(0, 1)).toUpperCase() || 'P'
  const roleLabel = role === 'HR' ? 'HR workspace' : role === 'ADMIN' ? 'Administrator workspace' : 'Employee workspace'
  const pageLabel = page === 'overview' ? 'Overview' : page === 'payslips' ? 'My payslips' : page === 'profile' ? 'My account' : 'Payroll runs'
  function navigate(next: WorkspacePage) { setMenuOpen(false); setAccountOpen(false); onNavigate(next) }
  return <div className={`app-shell ${role === 'EMPLOYEE' ? 'employee-shell' : ''}`}>
    {menuOpen && <button className="mobile-backdrop" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
    <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`} aria-label="Main navigation">
      <div className="sidebar-brand"><Logo markOnly /><span>Pay<span className="brand-accent">Lens</span><small>PAYROLL, EXPLAINED</small></span><button className="mobile-close icon-button" type="button" aria-label="Close navigation" onClick={() => setMenuOpen(false)}><X size={20} /></button></div>
      <div className="workspace-label">WORKSPACE <span>{roleLabel}</span></div>
      <nav className="side-nav" aria-label="Workspace">
        <button type="button" aria-current={page === 'overview' ? 'page' : undefined} onClick={() => navigate('overview')}><LayoutDashboard size={19} />Overview</button>
        <button type="button" aria-current={page === 'payslips' ? 'page' : undefined} onClick={() => navigate('payslips')}><FileText size={19} />My payslips</button>
        {role === 'HR' && <button type="button" aria-current={page === 'payroll' ? 'page' : undefined} onClick={() => navigate('payroll')}><UsersRound size={19} />Payroll runs</button>}
      </nav>
      <div className="sidebar-footer"><div className="sidebar-account"><span className="avatar">{initials}</span><span><strong>{displayName || email}</strong><small>{roleLabel}</small></span></div><button className="signout" type="button" onClick={onSignOut}><LogOut size={18} /> Sign out</button></div>
    </aside>
    <div className="app-main"><header className="topbar"><button className="mobile-menu icon-button" type="button" aria-label="Open navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}><Menu size={21} /></button><div className="breadcrumb"><span>Workspace</span><span aria-hidden="true">/</span><strong>{pageLabel}</strong></div><div className="account-menu"><button type="button" className="topbar-user" aria-label="Account menu" aria-expanded={accountOpen} onClick={() => setAccountOpen((open) => !open)}><span className="avatar small">{initials}</span><span>{roleLabel}</span></button>{accountOpen && <div className="account-dropdown"><button type="button" onClick={() => navigate('profile')}>My account</button><button type="button" onClick={onSignOut}>Sign out</button></div>}</div></header>
      <main className="workspace"><div className="page-heading"><div><p className="eyebrow">{roleLabel}</p><h1>{pageLabel}</h1><p className="page-subtitle">{role === 'EMPLOYEE' && (page === 'overview' || page === 'payslips') ? 'Understand your pay, one clear step at a time.' : 'Your payroll information, clear and easy to explore.'}</p></div><span className="session-label"><span /> Signed in</span></div>{children}</main>
    </div>
  </div>
}
