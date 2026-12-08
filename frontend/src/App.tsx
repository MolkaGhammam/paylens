import { useCallback, useEffect, useState } from 'react'
import { BrowserRouter, Navigate, useLocation, useNavigate } from 'react-router'
import LoginDialog from './auth/LoginDialog'
import { useSession } from './auth/useSession'
import AppShell from './components/AppShell'
import type { WorkspacePage } from './components/AppShell'
import Landing from './landing/Landing'
import AdminAccounts from './workspace/AdminAccounts'
import HrOverview from './workspace/HrOverview'
import HrPayrollRuns from './workspace/HrPayrollRuns'
import PayslipView from './workspace/PayslipView'
import ProfileView from './workspace/ProfileView'
import './App.css'

const pagePaths: Record<WorkspacePage, string> = {
  overview: '/app',
  payslips: '/app/payslips',
  payroll: '/app/payroll-runs',
  profile: '/app/account',
}

function pageFor(path: string): WorkspacePage | null {
  const match = Object.entries(pagePaths).find(([, route]) => route === path)
  return (match?.[0] as WorkspacePage | undefined) ?? null
}

function NotFound() {
  return (
    <main className="route-not-found">
      <h1>Page not found</h1>
      <p>This page is not available.</p>
      <a href="/">Return to PayLens</a>
    </main>
  )
}

function PayLensRoutes() {
  const location = useLocation()
  const navigate = useNavigate()
  const { session, api, message, signIn, signOut, endSession } = useSession()
  const [loginOpen, setLoginOpen] = useState(false)
  const [displayName, setDisplayName] = useState('')
  const [demo, setDemo] = useState(false)

  useEffect(() => {
    if (!session) return
    let active = true
    api.getProfile()
      .then((profile) => {
        if (!active) return
        setDisplayName(profile.name ?? '')
        setDemo(profile.demo)
      })
      .catch(() => {})
    return () => { active = false }
  }, [api, session])

  const openLogin = useCallback(() => {
    setLoginOpen(true)
    navigate('/login')
  }, [navigate])

  const closeLogin = useCallback(() => {
    setLoginOpen(false)
    navigate('/')
  }, [navigate])

  async function submitLogin(email: string, password: string) {
    const signedIn = await signIn(email, password)
    if (signedIn) {
      setLoginOpen(false)
      setDisplayName('')
      setDemo(false)
    }
    return signedIn
  }

  const path = location.pathname.replace(/\/$/, '') || '/'
  const page = pageFor(path)
  const isPublic = path === '/' || path === '/login'

  if (!session && page) return <Navigate to="/login" replace />
  if (session && isPublic) return <Navigate to="/app" replace />
  if (!page && !isPublic) return <NotFound />

  if (session && page) {
    // The UI hides HR pages from other roles; the server enforces the same rule.
    if (page === 'payroll' && session.role !== 'HR') return <Navigate to="/app" replace />
    return (
      <AppShell
        role={session.role}
        email={session.email}
        displayName={displayName}
        demo={demo}
        page={page}
        onNavigate={(next) => navigate(pagePaths[next])}
        onSignOut={() => void signOut()}
      >
        {page === 'overview' && session.role === 'EMPLOYEE' && <PayslipView api={api} mode="latest" />}
        {page === 'overview' && session.role === 'HR' && (
          <HrOverview api={api} onRunPayroll={() => navigate(pagePaths.payroll)} />
        )}
        {page === 'overview' && session.role === 'ADMIN' && <AdminAccounts api={api} />}
        {page === 'payslips' && <PayslipView api={api} mode="history" />}
        {page === 'payroll' && <HrPayrollRuns api={api} />}
        {page === 'profile' && (
          <ProfileView
            api={api}
            onUpdated={(profile) => setDisplayName(profile.name ?? '')}
            onPasswordChanged={() => endSession('Password changed. Please sign in again.')}
          />
        )}
      </AppShell>
    )
  }

  return (
    <main className="auth-layout">
      <a className="skip-link" href="#landing-content">Skip to content</a>
      <Landing notice={loginOpen ? '' : message} onLogin={openLogin} />
      {path === '/login' && loginOpen && (
        <LoginDialog error={message} onSubmit={submitLogin} onClose={closeLogin} />
      )}
    </main>
  )
}

export default function App() {
  return <BrowserRouter><PayLensRoutes /></BrowserRouter>
}
