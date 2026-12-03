import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { BrowserRouter, Navigate, useLocation, useNavigate } from 'react-router'
import { createApiClient } from './api'
import PayslipView from './PayslipView'
import HrPayrollRuns from './HrPayrollRuns'
import ProfileView from './ProfileView'
import { Logo } from './components/ui'
import { Eye, EyeOff, ShieldCheck } from 'lucide-react'
import AppShell from './components/AppShell'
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

import type { WorkspacePage } from './components/AppShell'
const pagePaths: Record<WorkspacePage, string> = {
  overview: '/app', payslips: '/app/payslips', payroll: '/app/payroll-runs', profile: '/app/account',
}

function WorkspaceApp() {
  const location = useLocation()
  const navigateTo = useNavigate()
  const [session, setSession] = useState<Session | null>(null)
  const [email, setEmail] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const clearSession = useCallback(() => {
    setSession(null)
    setDisplayName('')
    setError('Your session has ended. Please sign in again.')
    navigateTo('/login', { replace: true })
  }, [navigateTo])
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
      navigateTo('/app', { replace: true })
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

  const path = location.pathname.replace(/\/$/, '') || '/'
  const page = (Object.entries(pagePaths).find(([, route]) => route === path)?.[0] ?? null) as WorkspacePage | null
  if (!session && page) return <Navigate to="/login" replace />
  if ((session && (path === '/' || path === '/login'))) return <Navigate to="/app" replace />
  if (!page && path !== '/' && path !== '/login') {
    return <main className="route-not-found"><h1>Page not found</h1><p>This page is not available.</p><a href="/">Return to PayLens</a></main>
  }

  if (session && page) {
    if (page === 'payroll' && session.role !== 'HR') return <Navigate to="/app" replace />
    return (
      <AppShell role={session.role} email={email} displayName={displayName} page={page}
        onNavigate={(next) => navigateTo(pagePaths[next])} onSignOut={() => void signOut()}>
        {(page === 'overview' || page === 'payslips') && <PayslipView api={api} />}
        {session.role === 'HR' && (page === 'overview' || page === 'payroll') && <HrPayrollRuns api={api} />}
        {page === 'profile' && <ProfileView api={api} onUpdated={(profile) => { setEmail(profile.email); setDisplayName(profile.name ?? '') }} onPasswordChanged={() => { clearSession(); setError('Password changed. Please sign in again.') }} />}
      </AppShell>
    )
  }

  return (
    <main className="auth-layout">
      <section className="auth-intro" aria-label="About PayLens">
        <div className="auth-brand"><Logo markOnly /><span>PayLens</span></div>
        <div className="auth-message"><span className="auth-kicker">PAYROLL, WITH CLARITY</span><h1>Every number<br /><em>has a story.</em></h1><p>A clearer perspective on every dinar. Understand what goes into your pay, with a clearer view of every calculation.</p><div className="auth-proof"><ShieldCheck size={20} /><span>Thoughtfully designed for clarity and privacy.</span></div></div>
        <p className="auth-footnote">PAYLENS ? BEYOND THE NUMBERS</p>
      </section>
      <section className="auth-content"><div className="auth-card"><div className="auth-mobile-brand"><Logo markOnly /> PayLens</div><p className="eyebrow">WELCOME BACK</p><h2>Sign in to PayLens</h2><p className="auth-description">Your payroll workspace is just a moment away.</p>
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

export default function App() {
  return <BrowserRouter><WorkspaceApp /></BrowserRouter>
}
