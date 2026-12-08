import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../App'
import { currentMonth } from '../dates'
import { setLanguage } from '../i18n'
import { openLogin } from './openLogin'

type Role = 'EMPLOYEE' | 'HR' | 'ADMIN'

const payslip = {
  id: 42, employeeId: 7, payrollRunId: 3, period: '2026-11', grossSalary: 3000,
  contribution: 300, tax: 250, netPay: 2450,
  lines: [
    { ruleId: 'GROSS_SALARY_INPUT', label: 'Gross salary', amount: 3000, inputs: {}, kind: 'GROSS', explanation: 'Your salary for this period, before anything is taken out.' },
    { ruleId: 'NET_PAY_TOTAL', label: 'Net pay', amount: 2450, inputs: {}, kind: 'NET', explanation: 'Your gross salary minus your contribution and tax.' },
  ],
}

function fakeToken(role: Role) {
  return `${btoa('{}')}.${btoa(JSON.stringify({ sub: '7', role }))}.test-signature`
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

type Options = { role?: Role;createStatus?: number; loginStatus?: number; payslipStatus?: number; payslipRaw?: string; directoryEmpty?: boolean; legacyProfile?: boolean; token?: string; demoProfile?: boolean; existingRun?: boolean; preferredLanguage?: 'en' | 'fr' | 'ar' }
function mockApi(options: Options = {}) {
  let created = false
  const run = (id: number, period: string) => ({ id, createdAt: '2026-12-03T12:00:00Z', period, payslipCount: 9, totalGross: 31000, totalNet: 25780.5 })
  let profile = { demo: options.demoProfile ?? false, id: 7, name: 'Fictional User', firstName: options.legacyProfile ? null : 'Fictional', lastName: options.legacyProfile ? null : 'User', phone: null as string | null, preferredLanguage: options.preferredLanguage ?? 'en', email: 'fictional@example.com', role: options.role ?? 'EMPLOYEE' }
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    const method = init?.method ?? 'GET'
    if (url.includes('/auth/login')) {
      if (options.loginStatus) return json({ message: 'Invalid email or password' }, options.loginStatus)
      return json({ token: options.token ?? fakeToken(options.role ?? 'EMPLOYEE'), tokenType: 'Bearer', expiresAt: '2099-01-01T00:00:00Z' })
    }
    if (url.includes('/admin/accounts')) {
      return json({ accounts: [{ id: 1, name: 'Ines Mansouri', email: 'demo.hr@example.com', role: 'HR', demo: true }], page: 0, totalPages: 1, totalAccounts: 1, roleCounts: { EMPLOYEE: 7, HR: 1, ADMIN: 1 } })
    }
    if (url.includes('/payroll-runs/preview')) return json({ grossSalary: 3000, contribution: 300, tax: 250, netPay: 2450 })
    if (url.includes('/auth/logout') || url.includes('/auth/change-password')) return new Response(null, { status: 204 })
    if (url.includes('/auth/me')) {
      if (method === 'PATCH') profile = { ...profile, ...JSON.parse(String(init?.body)) }
      return json(profile)
    }
    if (url.includes('/employees')) return json({ employees: options.directoryEmpty ? [] : [{ id: 7, name: 'Fictional Employee', email: 'fictional.employee@example.com' }], page: 0, totalPages: 1 })
    if (url.includes('/payslips/me')) {
      if (options.payslipStatus) return json({ message: 'Unavailable' }, options.payslipStatus)
      if (options.payslipRaw) return new Response(options.payslipRaw, { status: 200 })
      return json([payslip])
    }
    if (url.includes('/payroll-runs') && method === 'POST') {
      if (options.createStatus) return json({ code: 'request_error', message: 'Invalid payroll entry' }, options.createStatus)
      created = true
      return json(run(99, currentMonth()), 201)
    }
    if (url.includes('/payroll-runs')) {
      const runs = [...(created ? [run(99, currentMonth())] : []), ...(options.existingRun ? [run(12, '2026-11')] : [])]
      return json({ runs, page: 0, pageSize: 20, totalRuns: runs.length, totalPages: runs.length ? 1 : 0 })
    }
    return json({ code: 'not_found', message: 'Not found' }, 404)
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

async function signIn() {
  const user = userEvent.setup()
  await openLogin(user)
  await user.type(screen.getByLabelText(/email/i), 'fictional@example.com')
  await user.type(screen.getByLabelText(/password/i, { selector: 'input' }), crypto.randomUUID())
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^sign in$/i }))
  return user
}

beforeEach(() => mockApi())
afterEach(() => { cleanup(); vi.unstubAllGlobals(); setLanguage('en'); localStorage.clear() })

describe('login', () => {
  it('submits the login form and shows the signed-in state', async () => {
    const fetchMock = mockApi()
    render(<App />)
    await signIn()
    expect(await screen.findByText('Signed in')).toBeTruthy()
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes('/auth/login'))).toBe(true)
  })

  it('allows the password field to be revealed and hidden', async () => {
    render(<App />)
    const user = userEvent.setup()
    await openLogin(user)
    const password = screen.getByLabelText(/password/i, { selector: 'input' }) as HTMLInputElement
    expect(password.type).toBe('password')
    await user.click(screen.getByRole('button', { name: /show password/i }))
    expect(password.type).toBe('text')
    await user.click(screen.getByRole('button', { name: /hide password/i }))
    expect(password.type).toBe('password')
  })

  it('signs out and returns to the login form', async () => {
    const fetchMock = mockApi()
    render(<App />)
    const user = await signIn()
    await screen.findByText('Signed in')
    await user.click(screen.getByRole('button', { name: /sign out/i }))
    await openLogin(user)
    expect(within(screen.getByRole('dialog')).getByRole('button', { name: /^sign in$/i })).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Payslip' })).toBeNull()
    expect(fetchMock.mock.calls.some(([url, init]) => String(url).includes('/auth/logout') && init?.method === 'POST')).toBe(true)
  })

  it('opens the authenticated profile and shows account details', async () => {
    render(<App />)
    const user = await signIn()
    await user.click(await screen.findByRole('button', { name: /account menu/i }))
    await user.click(screen.getByRole('button', { name: /my account/i }))
    expect(await screen.findByDisplayValue('Fictional')).toBeTruthy()
    expect((screen.getByDisplayValue('fictional@example.com') as HTMLInputElement).readOnly).toBe(true)
    expect(screen.getByText('EMPLOYEE')).toBeTruthy()
  })

  it('keeps an existing display name without guessing a first or last name', async () => {
    mockApi({ legacyProfile: true })
    render(<App />)
    const user = await signIn()
    await user.click(await screen.findByRole('button', { name: /account menu/i }))
    await user.click(screen.getByRole('button', { name: /my account/i }))
    expect(await screen.findByRole('heading', { name: 'Fictional User' })).toBeTruthy()
    expect((screen.getByLabelText(/^first name$/i) as HTMLInputElement).value).toBe('')
    expect((screen.getByLabelText(/^last name$/i) as HTMLInputElement).value).toBe('')
  })

  it('saves edited profile details through the API', async () => {
    const fetchMock = mockApi()
    render(<App />)
    const user = await signIn()
    await user.click(await screen.findByRole('button', { name: /account menu/i }))
    await user.click(screen.getByRole('button', { name: /my account/i }))
    const name = await screen.findByLabelText(/^first name$/i)
    await user.clear(name)
    await user.type(name, 'Amina')
    await user.click(screen.getByRole('button', { name: /save changes/i }))
    expect(await screen.findByText(/personal information saved/i)).toBeTruthy()
    expect(fetchMock.mock.calls.some(([url, init]) => String(url).includes('/auth/me') && init?.method === 'PATCH')).toBe(true)
  })

  it('cancels personal edits and restores saved values', async () => {
    render(<App />)
    const user = await signIn()
    await user.click(await screen.findByRole('button', { name: /account menu/i }))
    await user.click(screen.getByRole('button', { name: /my account/i }))
    const firstName = await screen.findByLabelText(/^first name$/i)
    await user.clear(firstName)
    await user.type(firstName, 'Changed')
    await user.click(screen.getByRole('button', { name: /cancel personal/i }))
    expect((firstName as HTMLInputElement).value).toBe('Fictional')
  })

  it('saves the preferred language without changing email or role', async () => {
    const fetchMock = mockApi()
    render(<App />)
    const user = await signIn()
    await user.click(await screen.findByRole('button', { name: /account menu/i }))
    await user.click(screen.getByRole('button', { name: /my account/i }))
    const language = await screen.findByLabelText(/preferred language/i)
    await user.selectOptions(language, 'fr')
    await user.click(screen.getByRole('button', { name: /save language/i }))
    const call = fetchMock.mock.calls.find(([url, init]) => String(url).includes('/auth/me') && init?.method === 'PATCH')
    const body = JSON.parse(String(call?.[1]?.body))
    expect(body.preferredLanguage).toBe('fr')
    expect(body).not.toHaveProperty('email')
    expect(body).not.toHaveProperty('role')
  })

  it('preserves a personal draft when saving the language preference', async () => {
    render(<App />)
    const user = await signIn()
    await user.click(await screen.findByRole('button', { name: /account menu/i }))
    await user.click(screen.getByRole('button', { name: /my account/i }))
    const first = await screen.findByLabelText(/^first name$/i) as HTMLInputElement
    await user.clear(first)
    await user.type(first, 'Amina')
    await user.selectOptions(screen.getByLabelText(/preferred language/i), 'fr')
    await user.click(screen.getByRole('button', { name: /save language/i }))
    expect(await screen.findByText('Langue enregistrée.')).toBeTruthy()
    expect(document.documentElement.lang).toBe('fr')
    expect(first.value).toBe('Amina')
  })

  it('cancels language changes without sending a request', async () => {
    const fetchMock = mockApi()
    render(<App />)
    const user = await signIn()
    await user.click(await screen.findByRole('button', { name: /account menu/i }))
    await user.click(screen.getByRole('button', { name: /my account/i }))
    const language = await screen.findByLabelText(/preferred language/i) as HTMLSelectElement
    await user.selectOptions(language, 'fr')
    await user.click(screen.getByRole('button', { name: /cancel language/i }))
    expect(language.value).toBe('en')
    expect(fetchMock.mock.calls.some(([url, init]) => String(url).includes('/auth/me') && init?.method === 'PATCH')).toBe(false)
  })

  it('blocks invalid phone numbers before submitting', async () => {
    const fetchMock = mockApi()
    render(<App />)
    const user = await signIn()
    await user.click(await screen.findByRole('button', { name: /account menu/i }))
    await user.click(screen.getByRole('button', { name: /my account/i }))
    await user.type(await screen.findByLabelText(/phone number/i), 'bad!')
    await user.click(screen.getByRole('button', { name: /save changes/i }))
    expect(await screen.findByText(/valid phone number/i)).toBeTruthy()
    expect(fetchMock.mock.calls.some(([url, init]) => String(url).includes('/auth/me') && init?.method === 'PATCH')).toBe(false)
  })

  it('rejects mismatched password confirmation without sending it', async () => {
    const fetchMock = mockApi()
    render(<App />)
    const user = await signIn()
    await user.click(await screen.findByRole('button', { name: /account menu/i }))
    await user.click(screen.getByRole('button', { name: /my account/i }))
    await user.type(await screen.findByLabelText(/^current password$/i), crypto.randomUUID())
    await user.type(screen.getByLabelText(/^new password$/i), crypto.randomUUID())
    await user.type(screen.getByLabelText(/^confirm new password$/i), crypto.randomUUID())
    await user.click(screen.getByRole('button', { name: /update password/i }))
    expect(await screen.findByText(/passwords do not match/i)).toBeTruthy()
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes('/auth/change-password'))).toBe(false)
  })

  it('signs in again after changing the password', async () => {
    render(<App />)
    const user = await signIn()
    await user.click(await screen.findByRole('button', { name: /account menu/i }))
    await user.click(screen.getByRole('button', { name: /my account/i }))
    const value = crypto.randomUUID()
    await user.type(await screen.findByLabelText(/^current password$/i), crypto.randomUUID())
    await user.type(screen.getByLabelText(/^new password$/i), value)
    await user.type(screen.getByLabelText(/^confirm new password$/i), value)
    await user.click(screen.getByRole('button', { name: /update password/i }))
    expect(await screen.findByText(/password changed.*sign in/i)).toBeTruthy()
    await openLogin(user)
    expect(within(screen.getByRole('dialog')).getByRole('button', { name: /^sign in$/i })).toBeTruthy()
  })

  it('shows a generic login error for rejected credentials', async () => {
    mockApi({ loginStatus: 401 })
    render(<App />)
    await signIn()
    expect(await screen.findByRole('alert')).toHaveProperty('textContent', 'Unable to sign in. Please check your details and try again.')
  })

  it.each(['malformed', `${btoa('{}')}.${btoa('{}')}.test-signature`, `${btoa('{}')}.${btoa(JSON.stringify({ role: 'EMPLOYEE', exp: 1 }))}.test-signature`])(
    'returns to login when the token is invalid, expired, or lacks a role', async (token) => {
      mockApi({ token })
      render(<App />)
      await signIn()
      await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/invalid or expired/i))
      expect(within(screen.getByRole('dialog')).getByRole('button', { name: /^sign in$/i })).toBeTruthy()
      expect(screen.queryByRole('region', { name: 'Payslip' })).toBeNull()
    },
  )
})

describe('payslip and explanations', () => {
  it('shows the employee payslip steps with formatted amounts', async () => {
    render(<App />)
    await signIn()
    const gross = (await screen.findByText('Gross salary', { selector: '.line-label' })).closest('li')!
    expect(gross.querySelector('.line-amount')!.textContent).toBe('3,000 TND')
    expect(within(gross).getByText(/before anything is taken out/)).toBeTruthy()
    expect(screen.getByText('Take-home pay', { selector: '.line-label' })).toBeTruthy()
    expect(await screen.findByRole('heading', { level: 1, name: 'Hello, Fictional' })).toBeTruthy()
  })

  it('preserves money values from the server without rounding or losing decimal places', async () => {
    mockApi({ payslipRaw: '[{"id":42,"employeeId":7,"payrollRunId":3,"period":"2026-11","grossSalary":9007199254740993.10,"contribution":0.20,"tax":0.00,"netPay":9007199254740992.90,"lines":[{"ruleId":"GROSS_SALARY_INPUT","label":"Gross salary","amount":9007199254740993.10,"inputs":{},"kind":"GROSS","explanation":null}]}]' })
    render(<App />)
    await signIn()
    await screen.findByText('Gross salary', { selector: '.line-label' })
    const amounts = Array.from(document.querySelectorAll('.line-amount, .take-home strong')).map((node) => node.textContent)
    expect(amounts).toContain('9,007,199,254,740,993.10 TND')
    expect(amounts).toContain('9,007,199,254,740,992.90 TND')
    expect(amounts).toContain('minus 0.20 TND')
  })

  it.each([403, 404])('shows a clear error when payslips return %s', async (status) => {
    mockApi({ payslipStatus: status })
    render(<App />)
    await signIn()
    expect(await screen.findByText(status === 403 ? /permission/i : /not found/i)).toBeTruthy()
  })

  it('renders labels and explanations from the server as literal text', async () => {
    const text = '<img src=x onerror=alert(1)>'
    mockApi({ payslipRaw: JSON.stringify([{ ...payslip, lines: [{ ...payslip.lines[0], label: text, explanation: text }] }]) })
    const { container } = render(<App />)
    await signIn()
    expect(await screen.findByText(text, { selector: '.line-label' })).toBeTruthy()
    expect(screen.getByText(text, { selector: 'p' })).toBeTruthy()
    expect(container.querySelector('img')).toBeNull()
  })
})

async function openRunPayroll(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole('button', { name: 'Run payroll' }))
}

async function fillPayForm(user: ReturnType<typeof userEvent.setup>) {
  await openRunPayroll(user)
  await user.click(await screen.findByRole('combobox', { name: /who are you paying/i }))
  await user.type(screen.getByRole('combobox', { name: /who are you paying/i }), 'Fictional')
  await user.click(await screen.findByRole('option', { name: /fictional employee/i }))
  await user.type(screen.getByLabelText(/gross salary/i), '3000')
}

describe('HR payroll creation', () => {
  it('does not show HR controls to an employee', async () => {
    render(<App />)
    await signIn()
    await screen.findByText('Gross salary', { selector: '.line-label' })
    expect(screen.queryByRole('button', { name: 'Run payroll' })).toBeNull()
    expect(screen.queryByRole('combobox', { name: /who are you paying/i })).toBeNull()
  })

  it('opens on a payroll summary with the next step, not on personal payslips', async () => {
    mockApi({ role: 'HR', existingRun: true })
    render(<App />)
    await signIn()
    expect(await screen.findByRole('heading', { name: 'November 2026' })).toBeTruthy()
    expect(screen.getByText('9')).toBeTruthy()
    expect(screen.getByText('25,780.5 TND')).toBeTruthy()
    expect(screen.queryByText(/no payslips yet/i)).toBeNull()
  })

  it.each([403, 404])('shows a clear message for a %s response when creating a run', async (status) => {
    mockApi({ role: 'HR', createStatus: status })
    render(<App />)
    const user = await signIn()
    await fillPayForm(user)
    await user.click(screen.getByRole('button', { name: /create .* payslip for/i }))
    expect(await screen.findByText(status === 403 ? /permission to manage/i : /selected employee.*no longer exists/i)).toBeTruthy()
  })

  it('explains when an employee search has no results', async () => {
    mockApi({ role: 'HR', directoryEmpty: true })
    render(<App />)
    const user = await signIn()
    await openRunPayroll(user)
    await user.click(await screen.findByRole('combobox', { name: /who are you paying/i }))
    expect(await screen.findByText(/no employees found/i)).toBeTruthy()
  })

  it('previews the payslip, then creates it for the chosen month', async () => {
    const fetchMock = mockApi({ role: 'HR' })
    render(<App />)
    const user = await signIn()
    await fillPayForm(user)
    expect(await screen.findByText('Fictional Employee will receive')).toBeTruthy()
    expect(screen.getByText('2,450 TND')).toBeTruthy()

    await user.click(screen.getByRole('button', { name: /create .* payslip for fictional employee/i }))
    expect(await screen.findByText(/payslip for .* is ready/i)).toBeTruthy()
    expect(await screen.findByText(/ref\. #99/)).toBeTruthy()
    const call = fetchMock.mock.calls.find(([url, init]) => String(url).endsWith('/payroll-runs') && init?.method === 'POST')
    expect(JSON.parse(String(call?.[1]?.body))).toEqual({ period: currentMonth(), entries: [{ employeeId: 7, grossSalary: 3000 }] })
  })

  it('displays a server validation error', async () => {
    mockApi({ role: 'HR', createStatus: 400 })
    render(<App />)
    const user = await signIn()
    await fillPayForm(user)
    await user.click(screen.getByRole('button', { name: /create .* payslip for/i }))
    expect(await screen.findByText(/payroll entry is not valid/i)).toBeTruthy()
  })
})

describe('administrator workspace', () => {
  it('shows people and access, not salaries', async () => {
    mockApi({ role: 'ADMIN' })
    render(<App />)
    await signIn()
    expect(await screen.findByRole('heading', { name: 'Who can see what' })).toBeTruthy()
    expect(await screen.findByText('7 Employees')).toBeTruthy()
    expect(screen.getByText(/cannot see anyone else/i)).toBeTruthy()
    expect(await screen.findByText('demo.hr@example.com')).toBeTruthy()
    expect(screen.queryByText(/TND/)).toBeNull()
    expect(screen.queryByRole('button', { name: 'Run payroll' })).toBeNull()
  })
})

describe('shared demo accounts', () => {
  it('says the data is fictional and locks the account details', async () => {
    mockApi({ demoProfile: true })
    render(<App />)
    const user = await signIn()
    expect(await screen.findByText(/exploring a demo company/i)).toBeTruthy()
    await user.click(screen.getByRole('button', { name: /account menu/i }))
    await user.click(screen.getByRole('button', { name: 'My account' }))
    expect(await screen.findByText(/its details are locked/i)).toBeTruthy()
    expect(screen.getByLabelText('First name').matches(':disabled')).toBe(true)
    expect(screen.getByLabelText('Current password').matches(':disabled')).toBe(true)
  })
})

describe('languages', () => {
  it('switches the landing page to Arabic, right to left, and remembers the choice', async () => {
    render(<App />)
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'العربية' }))

    expect(screen.getByRole('heading', { level: 1, name: /راتبك/ })).toBeTruthy()
    expect(document.documentElement.dir).toBe('rtl')
    expect(document.documentElement.lang).toBe('ar')
    expect(screen.getByRole('button', { name: 'العربية' }).getAttribute('aria-pressed')).toBe('true')
    expect(localStorage.getItem('paylens.language')).toBe('ar')

    await user.click(screen.getByRole('button', { name: 'English' }))
    expect(screen.getByRole('heading', { level: 1, name: /your pay,\s*made clear/i })).toBeTruthy()
    expect(document.documentElement.dir).toBe('ltr')
  })

  it('asks the server for text in the chosen language, then in the profile language', async () => {
    const fetchMock = mockApi({ preferredLanguage: 'ar' })
    render(<App />)
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Français' }))
    await user.click(screen.getByRole('button', { name: /^se connecter/i }))
    await user.type(screen.getByLabelText(/adresse e-mail/i), 'fictional@example.com')
    await user.type(screen.getByLabelText(/mot de passe/i, { selector: 'input' }), crypto.randomUUID())
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^se connecter$/i }))

    const language = (path: string) =>
      fetchMock.mock.calls
        .filter(([url]) => String(url).includes(path))
        .map(([, init]) => new Headers(init?.headers).get('Accept-Language'))
    expect(language('/auth/login')).toEqual(['fr'])
    await waitFor(() => expect(language('/payslips/me').at(-1)).toBe('ar'))
    expect(document.documentElement.dir).toBe('rtl')
  })

  it('applies the language saved in the profile after sign-in', async () => {
    mockApi({ preferredLanguage: 'fr' })
    render(<App />)
    await signIn()
    expect(await screen.findByRole('button', { name: 'Mon salaire' })).toBeTruthy()
    expect(document.documentElement.lang).toBe('fr')
  })

  it('keeps the visitor’s own language on a shared demo account', async () => {
    mockApi({ demoProfile: true, preferredLanguage: 'fr' })
    render(<App />)
    await signIn()
    expect(await screen.findByText(/exploring a demo company/i)).toBeTruthy()
    expect(document.documentElement.lang).toBe('en')
  })
})
