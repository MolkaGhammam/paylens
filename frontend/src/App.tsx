import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { createApiClient } from './api'
import PayslipView from './PayslipView'
import HrPayrollRuns from './HrPayrollRuns'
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

function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const clearSession = useCallback(() => {
    setSession(null)
    setError('Your session has ended. Please sign in again.')
  }, [])
  const api = useMemo(() => createApiClient(() => session?.token ?? null, clearSession), [session, clearSession])

  useEffect(() => {
    if (!session?.expiresAt) return
    const delay = Math.max(0, session.expiresAt - Date.now())
    const timer = window.setTimeout(clearSession, Math.min(delay, 2_147_483_647))
    return () => window.clearTimeout(timer)
  }, [session, clearSession])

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

  if (session) {
    return <main className="login-card dashboard"><p className="brand">PayLens</p><h1>Signed in</h1><PayslipView api={api} />{session.role === 'HR' && <HrPayrollRuns api={api} />}</main>
  }

  return (
    <main className="login-card">
      <p className="brand">PayLens</p>
      <h1>Sign in</h1>
      <p className="intro">Access your payroll information.</p>
      <form onSubmit={handleLogin}>
        <label htmlFor="email">Email</label>
        <input id="email" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required />
        <label htmlFor="password">Password</label>
        <input id="password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
        <div className="error" role="alert">{error}</div>
        <button type="submit" disabled={pending}>{pending ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </main>
  )
}

export default App
