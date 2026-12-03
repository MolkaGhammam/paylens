import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent, KeyboardEvent as ReactKeyboardEvent } from 'react'
import { BrowserRouter, Navigate, useLocation, useNavigate } from 'react-router'
import { createApiClient } from './api'
import PayslipView from './PayslipView'
import HrPayrollRuns from './HrPayrollRuns'
import ProfileView from './ProfileView'
import { Eye, EyeOff, ShieldCheck, X, ChartNoAxesCombined, Sparkles, WalletCards, ReceiptText, ArrowDownToLine, ArrowRight, KeyRound, LockKeyhole, UserRoundCheck, Database, ListChecks, ScanSearch } from 'lucide-react'
import AppShell from './components/AppShell'
import { demoPay, formatDemoAmount } from './demoPay'
import { GITHUB_URL } from './siteConfig'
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

const demoSteps = [
  { title: 'Gross salary', amount: formatDemoAmount(demoPay.gross), subtitle: 'Your starting point', description: 'This is the amount earned before anything is taken out.', icon: WalletCards },
  { title: 'Deductions', amount: formatDemoAmount(demoPay.deductions), subtitle: 'What is taken out', description: `Contributions and tax are taken from your gross salary. In this example, they add up to ${formatDemoAmount(demoPay.deductions)}.`, icon: ReceiptText },
  { title: 'Take-home pay', amount: formatDemoAmount(demoPay.net), subtitle: 'What you take home', description: 'After deductions, this is the amount left from your salary.', icon: ArrowDownToLine },
]

function PayWalkthrough() {
  const [step, setStep] = useState(0)
  const [taxOpen, setTaxOpen] = useState(false)
  const current = demoSteps[step]
  const Icon = current.icon
  return <section className="how-it-works" id="pay-demo" aria-labelledby="how-heading">
    <div className="how-heading"><span className="how-eyebrow">A LITTLE CLARITY GOES A LONG WAY</span><h2 id="how-heading">See your pay come together.</h2><p>Curious about the numbers? Tap through this example to see what each part means.</p><p className="demo-rules-note">Illustrative rules, not Tunisian tax law.</p></div>
    <div className="demo-layout">
      <div className="demo-steps" aria-label="Explore the payslip example">
        {demoSteps.map((item, index) => <button type="button" key={item.title} className={`demo-step ${step === index ? 'is-active' : ''}`} aria-pressed={step === index} onClick={() => setStep(index)}><span className="demo-step-number">0{index + 1}</span><span><strong>{item.title}</strong><small>{item.subtitle}</small></span><ArrowRight size={18} aria-hidden="true" /></button>)}
      </div>
      <div className="demo-visual" aria-live="polite">
        <div className="demo-visual-top"><span>EXAMPLE PAYSLIP</span><span>FICTIONAL DATA</span></div>
        <div className="demo-feature"><span className="demo-feature-icon"><Icon size={23} /></span><div><span>{current.title}</span><strong>{current.amount}</strong></div></div>
        <p className="demo-description">{current.description}</p>
        {step === 1 && <div className="demo-deductions"><div><span>Contribution</span><strong>{formatDemoAmount(demoPay.contribution)}</strong></div><div><span>Tax</span><strong>{formatDemoAmount(demoPay.tax)}</strong></div><div><span>Total deductions</span><strong>{formatDemoAmount(demoPay.deductions)}</strong></div><button type="button" aria-expanded={taxOpen} aria-controls="tax-ladder" onClick={() => setTaxOpen(!taxOpen)}>Why this tax? <span aria-hidden="true">{taxOpen ? '-' : '+'}</span></button>{taxOpen && <section id="tax-ladder" className="tax-ladder" aria-label="Tax brackets"><p className="tax-rules-note">Illustrative rules, not Tunisian tax law.</p><p>Each rate applies only to the part of your salary in that range.</p>{demoPay.brackets.map((bracket) => <div className="tax-bracket" key={bracket.from}><div><strong>{bracket.to === null ? `Above ${formatDemoAmount(bracket.from)}` : `${formatDemoAmount(bracket.from)} to ${formatDemoAmount(bracket.to)}`}</strong><span>{bracket.rate}%</span></div><div className="tax-bar" aria-hidden="true"><span style={{ width: bracket.to === null ? '0%' : `${bracket.reached * 100 / (bracket.to - bracket.from)}%` }} /></div><div><small>{bracket.reached === 0 ? 'Your income did not reach this bracket' : `${formatDemoAmount(bracket.reached)} of income in this bracket`}</small><strong>{formatDemoAmount(bracket.tax)}</strong></div></div>)}</section>}</div>}
        <div className="demo-math" aria-label={`Gross salary ${formatDemoAmount(demoPay.gross)} minus deductions ${formatDemoAmount(demoPay.deductions)} equals take-home pay ${formatDemoAmount(demoPay.net)}`}><div className={step === 0 ? 'is-active' : ''}><span>Gross salary</span><strong>{formatDemoAmount(demoPay.gross)}</strong></div><span className="demo-operator">&minus;</span><div className={step === 1 ? 'is-active' : ''}><span>Deductions</span><strong>{formatDemoAmount(demoPay.deductions)}</strong></div><span className="demo-operator">=</span><div className={step === 2 ? 'is-active' : ''}><span>Take-home</span><strong>{formatDemoAmount(demoPay.net)}</strong></div></div>
        <div className="demo-progress" aria-hidden="true"><span style={{ width: `${demoPay.net * 100 / demoPay.gross}%` }} /><span /></div><p className="demo-caption">Amounts shown in TND &middot; A fictional example</p>
      </div>
    </div>
    <div className="demo-footer"><span>Every number has a story. Now you can see it.</span><button type="button" onClick={() => setStep((step + 1) % demoSteps.length)}>Explore {step === 2 ? 'again' : 'next'} <ArrowRight size={16} /></button></div>
  </section>
}

function AudiencePreview() {
  const [audience, setAudience] = useState<'employee' | 'hr'>('employee')
  function navigateTabs(event: ReactKeyboardEvent<HTMLButtonElement>) {
    if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const next = event.key === 'Home' ? 'employee' : event.key === 'End' ? 'hr' : audience === 'employee' ? 'hr' : 'employee'
    setAudience(next)
    document.getElementById(`audience-tab-${next}`)?.focus()
  }
  return <section className="audience-section" id="audiences" aria-labelledby="audience-heading">
    <div className="audience-heading"><span className="how-eyebrow">A CLEARER WAY TO WORK</span><h2 id="audience-heading">A better view for everyone.</h2><p>Explore how PayLens brings clarity to employees and payroll teams.</p></div>
    <div className="audience-tabs" role="tablist" aria-label="Explore PayLens">{(['employee', 'hr'] as const).map((item) => <button key={item} id={`audience-tab-${item}`} role="tab" type="button" aria-selected={audience === item} aria-controls={`audience-panel-${item}`} tabIndex={audience === item ? 0 : -1} onKeyDown={navigateTabs} onClick={() => setAudience(item)}>{item === 'employee' ? 'For employees' : 'For HR'}</button>)}</div>
    <div className="audience-layout"><div className="audience-copy"><span className="audience-index">{audience === 'employee' ? '01 / 02' : '02 / 02'}</span><h3>{audience === 'employee' ? 'Your pay, without the guesswork.' : 'Payroll, all in one place.'}</h3><p>{audience === 'employee' ? 'See your take-home pay, explore deductions, and find your payslips in one clear view.' : 'Find an employee and review a payroll preview alongside recent runs.'}</p><span className="audience-fiction">Fictional demo data</span></div>
      <div className="audience-window" role="tabpanel" id={`audience-panel-${audience}`} aria-labelledby={`audience-tab-${audience}`} tabIndex={0}>
        <div className="mock-top"><span className="mock-brand"><span className="mock-brand-mark">P</span> PayLens</span><span className="mock-pill">{audience === 'employee' ? 'EMPLOYEE' : 'HR WORKSPACE'}</span></div>
        {audience === 'employee' ? <div className="mock-body"><div className="mock-heading"><div><small>YOUR PAY</small><h4>Pay overview</h4></div><span className="mock-avatar">DE</span></div><div className="mock-net"><span>Take-home pay</span><strong>{formatDemoAmount(demoPay.net)}</strong><small>After deductions</small></div><div className="mock-deduction"><div><span>Before deductions</span><strong>{formatDemoAmount(demoPay.gross)}</strong></div><div className="mock-bar" aria-label="Take-home pay and deductions"><span style={{ width: `${demoPay.net * 100 / demoPay.gross}%` }} /><span /></div><div><span>Deductions</span><strong>{formatDemoAmount(demoPay.deductions)}</strong></div></div><div className="mock-list-heading">Recent payslips <span>Example</span></div>{demoPay.recentPayslips.map((label) => <div className="mock-row" key={label}><span>{label}</span><strong>{formatDemoAmount(demoPay.net)}</strong></div>)}</div> : <div className="mock-body"><div className="mock-heading"><div><small>PAYROLL</small><h4>Payroll overview</h4></div><span className="mock-avatar">HR</span></div><div className="mock-search"><span>Employee search</span><strong>{demoPay.employeeLabel}</strong><small>Illustrative preview</small></div><div className="mock-preview"><span>Payroll preview</span><div><span>Gross salary</span><strong>{formatDemoAmount(demoPay.gross)}</strong></div><div><span>Take-home pay</span><strong>{formatDemoAmount(demoPay.net)}</strong></div></div><div className="mock-list-heading">Recent runs <span>Example</span></div>{demoPay.recentRuns.map((label) => <div className="mock-row" key={label}><span>{label}</span><strong>Preview</strong></div>)}</div>}
        <div className="mock-footer">Fictional demo data</div>
      </div><div role="tabpanel" hidden id={`audience-panel-${audience === 'employee' ? 'hr' : 'employee'}`} aria-labelledby={`audience-tab-${audience === 'employee' ? 'hr' : 'employee'}`} /></div></section>
}

const trustItems = [
  { icon: KeyRound, title: 'Signed sign-in tokens', description: 'Sign-in tokens are signed and checked using a fixed algorithm.' },
  { icon: LockKeyhole, title: 'Passwords are stored as hashes', description: 'Passwords are hashed using BCrypt before they are stored.' },
  { icon: UserRoundCheck, title: 'Access follows your role', description: 'Employees can view their own payslips; payroll management is restricted to HR.' },
  { icon: Database, title: 'Versioned database migrations', description: 'Database changes are tracked as versioned migrations.' },
  { icon: ListChecks, title: 'Automated tests', description: 'Automated tests are included in the project.' },
  { icon: ScanSearch, title: 'Secret-scanning hooks', description: 'Secret-scanning hooks are included in the repository.' },
]

function TrustStrip() {
  return <section className="trust-section" id="trust" aria-labelledby="trust-heading"><div className="trust-heading"><span className="how-eyebrow">BUILT WITH CARE</span><h2 id="trust-heading">How PayLens is built</h2><p>A clear look at the safeguards and practices in this project.</p></div><ul className="trust-list">{trustItems.map(({ icon: Icon, title, description }) => <li key={title}><span className="trust-icon"><Icon size={19} aria-hidden="true" /></span><div><h3>{title}</h3><p>{description}</p></div></li>)}</ul></section>
}

function HeroPayAmount() {
  const [amount, setAmount] = useState(() => typeof window.matchMedia !== 'function' || window.matchMedia('(prefers-reduced-motion: reduce)').matches ? demoPay.net : 0)
  useEffect(() => {
    const media = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null
    if (!media || media.matches) return
    let frame = 0
    let start: number | null = null
    function animate(time: number) {
      start ??= time
      const progress = Math.min((time - start) / 1200, 1)
      setAmount(progress === 1 ? demoPay.net : Math.floor(demoPay.net * (1 - (1 - progress) ** 3)))
      if (progress < 1) frame = window.requestAnimationFrame(animate)
    }
    const motionChanged = () => { if (media.matches) { window.cancelAnimationFrame(frame); setAmount(demoPay.net) } }
    frame = window.requestAnimationFrame(animate)
    media.addEventListener('change', motionChanged)
    return () => { window.cancelAnimationFrame(frame); media.removeEventListener('change', motionChanged) }
  }, [])
  return <strong data-testid="hero-net-amount" aria-label={formatDemoAmount(demoPay.net)}>{formatDemoAmount(amount)}</strong>
}

function HeroPayBar() {
  const [active, setActive] = useState<'net' | 'deductions' | null>(null)
  return <div className="hero-bar-wrap"><div className="pay-preview-bar" aria-label="Pay distribution">
    <button type="button" aria-label="Take-home pay" aria-describedby={active === 'net' ? 'hero-pay-tooltip' : undefined} onFocus={() => setActive('net')} onBlur={() => setActive(null)} onMouseEnter={() => setActive('net')} onMouseLeave={() => setActive(null)} style={{ width: `${demoPay.net * 100 / demoPay.gross}%` }} />
    <button type="button" aria-label="Deductions" aria-describedby={active === 'deductions' ? 'hero-pay-tooltip' : undefined} onFocus={() => setActive('deductions')} onBlur={() => setActive(null)} onMouseEnter={() => setActive('deductions')} onMouseLeave={() => setActive(null)} />
  </div>{active && <span className="hero-bar-tooltip" id="hero-pay-tooltip" role="tooltip">{active === 'net' ? `Take-home pay: ${formatDemoAmount(demoPay.net)}` : `Deductions: ${formatDemoAmount(demoPay.deductions)}`}</span>}</div>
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
  const [loginOpen, setLoginOpen] = useState(false)
  const clearSession = useCallback(() => {
    setSession(null)
    setLoginOpen(false)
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
      setLoginOpen(false)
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

  useEffect(() => {
    if (!loginOpen || location.pathname !== '/login') return
    document.getElementById('email')?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setLoginOpen(false); navigateTo('/') }
      if (event.key === 'Tab') {
        const controls = Array.from(document.querySelectorAll<HTMLElement>('.auth-card button:not(:disabled), .auth-card input:not(:disabled)'))
        const first = controls[0]
        const last = controls[controls.length - 1]
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [location.pathname, loginOpen, navigateTo])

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
    <main className="auth-layout"><a className="skip-link" href="#landing-content">Skip to content</a>
      <section className="auth-intro" aria-label="About PayLens">
        {error && !loginOpen && <p className="auth-session-message" role="status">{error}</p>}
        <header className="auth-header"><div className="auth-brand"><span className="auth-logo" aria-hidden="true"><svg viewBox="0 0 40 40" fill="none"><path d="M8 29V11h10c5.5 0 9 3 9 7.5S23.5 26 18 26h-4"/><path d="M20 16h12v13H20z"/><path d="m23 24 3-3 3 3"/></svg></span><span>PayLens</span></div><nav className="landing-nav" aria-label="Landing page"><a href="#pay-demo">How it works</a><a href="#audiences">For you</a><a href="#trust">About</a></nav><button className="auth-login-button" type="button" onClick={() => { setLoginOpen(true); navigateTo('/login') }}>Log in <span aria-hidden="true">&rarr;</span></button></header>
        <div className="auth-message" id="landing-content" tabIndex={-1}><span className="auth-kicker">A CLEARER VIEW OF YOUR PAY</span><h1><span className="headline-first">Your pay,</span><br /><em>made clear.</em></h1><p>Every payslip tells a story. Get a clearer picture of the numbers behind yours.</p><a className="demo-link" href="#pay-demo">Explore an example <ArrowRight size={16} /></a>
          <div className="pay-preview" aria-label="Fictional payroll example">
            <div className="pay-preview-top"><div><span className="preview-label">YOUR PAY AT A GLANCE</span><strong>Monthly payslip</strong></div><span className="preview-icon" aria-hidden="true"><ChartNoAxesCombined size={20} /></span></div>
            <div className="pay-preview-net"><span>Take-home pay</span><HeroPayAmount /><small>After deductions</small></div>
            <HeroPayBar />
            <div className="pay-preview-breakdown"><div><span>Before deductions</span><strong>{formatDemoAmount(demoPay.gross)}</strong></div><div><span>Deductions</span><strong>{formatDemoAmount(demoPay.deductions)}</strong></div></div>
            <div className="pay-preview-footer"><Sparkles size={14} aria-hidden="true" /> Fictional demo data</div>
          </div>
        </div>
        <PayWalkthrough />
        <AudiencePreview />
        <TrustStrip />
        <footer className="landing-footer" role="contentinfo"><span className="footer-brand">PAYLENS &middot; BEYOND THE NUMBERS</span><p>Portfolio project. All data is fictional. Not payroll or legal advice.</p>{GITHUB_URL && <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">GitHub</a>}</footer>
      </section>
      {path === '/login' && loginOpen && <section className="auth-content" role="dialog" aria-modal="true" aria-labelledby="login-heading" onClick={(event) => { if (event.target === event.currentTarget) { setLoginOpen(false); navigateTo('/') } }}><div className="auth-card"><button type="button" className="auth-close" aria-label="Close login" onClick={() => { setLoginOpen(false); navigateTo('/') }}><X size={21} /></button><p className="auth-welcome">YOUR PAYROLL WORKSPACE</p><h2 id="login-heading">Welcome back.</h2><p className="auth-description">Sign in to see the full picture of your pay.</p>
        <form onSubmit={handleLogin} className="auth-form">
          <label htmlFor="email">Email address</label>
          <input id="email" type="email" autoComplete="username" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required />
          <label htmlFor="password">Password</label>
          <div className="password-control"><input id="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /><button type="button" className="password-toggle" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword((value) => !value)}>{showPassword ? <EyeOff size={19} /> : <Eye size={19} />}</button></div>
          <div className="error" role="alert">{error}</div>
          <button type="submit" className="primary-button" disabled={pending}>{pending ? 'Signing in...' : 'Sign in'}</button>
        </form><p className="auth-note"><ShieldCheck size={16} /> Your information stays protected.</p></div></section>}
    </main>
  )
}

export default function App() {
  return <BrowserRouter><WorkspaceApp /></BrowserRouter>
}
