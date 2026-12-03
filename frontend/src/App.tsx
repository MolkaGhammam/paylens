import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { createApiClient } from './api'
import PayslipView from './PayslipView'
import HrPayrollRuns from './HrPayrollRuns'
import ProfileView from './ProfileView'
import { Eye, EyeOff, FileText, LayoutDashboard, LogOut, Menu, ShieldCheck, UsersRound, X } from 'lucide-react'
import './App.css'

type Role = 'EMPLOYEE' | 'HR' | 'ADMIN'
type Session = { token: string; role: Role; expiresAt?: number }

function readSession(token: string): Session | null {
  try {
    const parts = token.split('.')
    if (parts.length !== 3 || parts.some((part) => !part)) return null
    const decode = (part: string) => JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/')))
    const header = decode(parts[0]) as unknown
    const claims = decode(parts[1]) as { role?: unknown; exp?: unknown } | null
    if (!header || typeof header !== 'object' || !claims || typeof claims !== 'object') return null
    if (claims.role !== 'EMPLOYEE' && claims.role !== 'HR' && claims.role !== 'ADMIN') return null
    if (claims.exp !== undefined && (typeof claims.exp !== 'number' || !Number.isFinite(claims.exp) || claims.exp * 1000 <= Date.now())) return null
    // The role only controls what the UI shows; the server enforces authorization.
    return { token, role: claims.role, expiresAt: typeof claims.exp === 'number' ? claims.exp * 1000 : undefined }
  } catch {
    return null
  }
}

function BrandMark() {
  return <span className="brand-mark" aria-hidden="true"><svg viewBox="0 0 36 36" width="28" height="28" fill="none"><circle cx="15" cy="15" r="8.5" stroke="currentColor" strokeWidth="2" /><path d="M21 21l5 5M9.5 17.5l3-3 3 2 4-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
}

function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [email, setEmail] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [page, setPage] = useState<'overview' | 'payslips' | 'payroll' | 'profile'>('overview')
  const [menuOpen, setMenuOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const clearSession = useCallback(() => {
    setSession(null)
    setPage('overview')
    setDisplayName('')
    setMenuOpen(false)
    setAccountOpen(false)
    setError('Your session has ended. Please sign in again.')
  }, [])
  const api = useMemo(() => createApiClient(() => session?.token ?? null, clearSession), [session, clearSession])

  useEffect(() => {
    if (!session?.expiresAt) return
    const delay = Math.max(0, session.expiresAt - Date.now())
    const timer = window.setTimeout(clearSession, Math.min(delay, 2_147_483_647))
    return () => window.clearTimeout(timer)
  }, [session, clearSession])

  useEffect(() => {
    if (!session) return
    let active = true
    api.getProfile().then((profile) => { if (active) setDisplayName(profile.name ?? '') }).catch(() => {})
    return () => { active = false }
  }, [api, session])

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setPending(true)
    try {
      const response = await api.login(email, password)
      const nextSession = readSession(response.token)
      if (!nextSession) {
        setSession(null)
        setError('Your session is invalid or expired. Please sign in again.')
        return
      }
      setSession(nextSession)
    } catch {
      setSession(null)
      setError('Unable to sign in. Please check your details and try again.')
    } finally {
      setPassword('')
      setPending(false)
    }
  }

  async function signOut() {
    try { await api.logout(); clearSession() }
    catch {
      clearSession()
      setError('Signed out on this device. The server could not confirm session invalidation.')
    }
  }

  if (session) {
    const initials = (displayName ? displayName.split(/\s+/).slice(0, 2).map((part) => part[0]).join('') : email.slice(0, 1)).toUpperCase() || 'P'
    const roleLabel = session.role === 'HR' ? 'HR workspace' : session.role === 'ADMIN' ? 'Administrator workspace' : 'Employee workspace'
    const pageLabel = page === 'overview' ? 'Overview' : page === 'payslips' ? 'My payslips' : page === 'profile' ? 'My account' : 'Payroll runs'
    function navigate(next: 'overview' | 'payslips' | 'payroll' | 'profile') {
      setPage(next)
      setMenuOpen(false)
      setAccountOpen(false)
    }
    return (
      <div className="app-shell">
        {menuOpen && <button className="mobile-backdrop" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
        <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`} aria-label="Main navigation">
          <div className="sidebar-brand"><BrandMark /><span>Pay<span className="brand-accent">Lens</span><small>PAYROLL, EXPLAINED</small></span>
            <button className="mobile-close icon-button" type="button" aria-label="Close navigation" onClick={() => setMenuOpen(false)}><X size={20} /></button>
          </div>
          <div className="workspace-label">WORKSPACE <span>{roleLabel}</span></div>
          <nav className="side-nav" aria-label="Workspace">
            <button type="button" aria-current={page === 'overview' ? 'page' : undefined} onClick={() => navigate('overview')}><LayoutDashboard size={19} />Overview</button>
            <button type="button" aria-current={page === 'payslips' ? 'page' : undefined} onClick={() => navigate('payslips')}><FileText size={19} />My payslips</button>
            {session.role === 'HR' && <button type="button" aria-current={page === 'payroll' ? 'page' : undefined} onClick={() => navigate('payroll')}><UsersRound size={19} />Payroll runs</button>}
          </nav>
          <div className="sidebar-footer"><div className="sidebar-account"><span className="avatar">{initials}</span><span><strong>{displayName || email}</strong><small>{roleLabel}</small></span></div><button className="signout" type="button" onClick={() => void signOut()}><LogOut size={18} /> Sign out</button></div>
        </aside>
        <div className="app-main">
          <header className="topbar"><button className="mobile-menu icon-button" type="button" aria-label="Open navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}><Menu size={21} /></button><div className="breadcrumb"><span>Workspace</span><span aria-hidden="true">/</span><strong>{pageLabel}</strong></div><div className="account-menu"><button type="button" className="topbar-user" aria-label="Account menu" aria-expanded={accountOpen} onClick={() => setAccountOpen((open) => !open)}><span className="avatar small">{initials}</span><span>{roleLabel}</span></button>{accountOpen && <div className="account-dropdown"><button type="button" onClick={() => navigate('profile')}>My account</button><button type="button" onClick={() => void signOut()}>Sign out</button></div>}</div></header>
          <main className="workspace"><div className="page-heading"><div><p className="eyebrow">{roleLabel}</p><h1>{pageLabel}</h1><p className="page-subtitle">Your payroll information, clear and easy to explore.</p></div><span className="session-label"><span /> Signed in</span></div>
            {(page === 'overview' || page === 'payslips') && <PayslipView api={api} />}
            {session.role === 'HR' && (page === 'overview' || page === 'payroll') && <HrPayrollRuns api={api} />}
            {page === 'profile' && <ProfileView api={api} onUpdated={(profile) => { setEmail(profile.email); setDisplayName(profile.name ?? '') }} onPasswordChanged={() => { clearSession(); setError('Password changed. Please sign in again.') }} />}
          </main>
        </div>
      </div>
    )
  }

  return (
    <main className="auth-layout">
      <section className="auth-intro" aria-label="About PayLens">
        <div className="auth-brand"><BrandMark /><span>PayLens</span></div>
        <div className="auth-message"><span className="auth-kicker">PAYROLL, WITH CLARITY</span><h1>Every number<br /><em>has a story.</em></h1><p>A clearer perspective on every dinar. Understand what goes into your pay, with a clearer view of every calculation.</p><div className="auth-proof"><ShieldCheck size={20} /><span>Thoughtfully designed for clarity and privacy.</span></div></div>
        <p className="auth-footnote">PAYLENS ? BEYOND THE NUMBERS</p>
      </section>
      <section className="auth-content"><div className="auth-card"><div className="auth-mobile-brand"><BrandMark /> PayLens</div><p className="eyebrow">WELCOME BACK</p><h2>Sign in to PayLens</h2><p className="auth-description">Your payroll workspace is just a moment away.</p>
        <form onSubmit={handleLogin} className="auth-form">
          <label htmlFor="email">Email address</label>
          <input id="email" type="email" autoComplete="username" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required />
          <label htmlFor="password">Password</label>
          <div className="password-control"><input id="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /><button type="button" className="password-toggle" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword((value) => !value)}>{showPassword ? <EyeOff size={19} /> : <Eye size={19} />}</button></div>
          <div className="error" role="alert">{error}</div>
          <button type="submit" className="primary-button" disabled={pending}>{pending ? 'Signing in?' : 'Sign in'}</button>
        </form><p className="auth-note"><ShieldCheck size={16} /> Your information stays protected.</p></div><p className="auth-bottom">PayLens ? Beyond the numbers</p></section>
    </main>
  )
}

export default App
