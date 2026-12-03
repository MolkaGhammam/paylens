import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../App'

type Role = 'EMPLOYEE' | 'HR'

const payslip = {
  id: 42, employeeId: 7, payrollRunId: 3, grossSalary: 3000,
  contribution: 300, tax: 250, netPay: 2450,
  lines: [
    { ruleId: 'GROSS_SALARY_INPUT', label: 'Gross salary', amount: 3000, inputs: {} },
    { ruleId: 'NET_PAY_TOTAL', label: 'Net pay', amount: 2450, inputs: {} },
  ],
}
const explanation = [
  'ruleId=GROSS_SALARY_INPUT; label=Gross salary; inputs=salary=3000; amount=3000.00',
  'ruleId=NET_PAY_TOTAL; label=Net pay; inputs=; amount=2450.00',
].join('\n')

function fakeToken(role: Role) {
  return `${btoa('{}')}.${btoa(JSON.stringify({ sub: '7', role }))}.test-signature`
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

type Options = { role?: Role; explanationText?: string; createStatus?: number; loginStatus?: number; payslipStatus?: number; payslipRaw?: string; token?: string }
function mockApi(options: Options = {}) {
  let created = false
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    const method = init?.method ?? 'GET'
    if (url.includes('/auth/login')) {
      if (options.loginStatus) return json({ message: 'Invalid email or password' }, options.loginStatus)
      return json({ token: options.token ?? fakeToken(options.role ?? 'EMPLOYEE'), tokenType: 'Bearer', expiresAt: '2099-01-01T00:00:00Z' })
    }
    if (url.includes('/payslips/42/explanation')) return json({ payslipId: 42, explanation: options.explanationText ?? explanation })
    if (url.includes('/payslips/me')) {
      if (options.payslipStatus) return json({ message: 'Unavailable' }, options.payslipStatus)
      if (options.payslipRaw) return new Response(options.payslipRaw, { status: 200 })
      return json([payslip])
    }
    if (url.includes('/payroll-runs') && method === 'POST') {
      if (options.createStatus) return json({ code: 'request_error', message: 'Invalid payroll entry' }, options.createStatus)
      created = true
      return json({ id: 99, createdAt: '2026-12-03T12:00:00Z' }, 201)
    }
    if (url.includes('/payroll-runs')) return json({ runs: created ? [{ id: 99, createdAt: '2026-12-03T12:00:00Z' }] : [], page: 0, pageSize: 20, totalRuns: created ? 1 : 0, totalPages: created ? 1 : 0 })
    return json({ code: 'not_found', message: 'Not found' }, 404)
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

async function signIn() {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText(/email/i), 'fictional@example.com')
  await user.type(screen.getByLabelText(/password/i), crypto.randomUUID())
  await user.click(screen.getByRole('button', { name: /sign in|log in/i }))
  return user
}

beforeEach(() => mockApi())
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

describe('login', () => {
  it('submits the login form and shows the signed-in state', async () => {
    const fetchMock = mockApi()
    render(<App />)
    await signIn()
    expect(await screen.findByText('Signed in')).toBeTruthy()
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes('/auth/login'))).toBe(true)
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
      expect(screen.getByRole('button', { name: /sign in|log in/i })).toBeTruthy()
      expect(screen.queryByText('Gross salary')).toBeNull()
    },
  )
})

describe('payslip and explanations', () => {
  it('shows the employee payslip lines and amounts', async () => {
    render(<App />)
    await signIn()
    expect(await screen.findByText('Gross salary')).toBeTruthy()
    expect(screen.getByText('Net pay')).toBeTruthy()
    expect(within(screen.getByText('Gross salary').closest('li')!).getByText('3000')).toBeTruthy()
  })

  it('preserves money values from the server without rounding or losing decimal places', async () => {
    mockApi({ payslipRaw: '[{"id":42,"employeeId":7,"payrollRunId":3,"grossSalary":9007199254740993.10,"contribution":0.20,"tax":0.00,"netPay":9007199254740992.90,"lines":[{"ruleId":"GROSS_SALARY_INPUT","label":"Gross salary","amount":9007199254740993.10,"inputs":{}}]}]' })
    render(<App />)
    await signIn()
    expect((await screen.findAllByText('9007199254740993.10')).length).toBeGreaterThan(0)
    expect(screen.getByText('0.20')).toBeTruthy()
    expect(screen.getByText('9007199254740992.90')).toBeTruthy()
  })

  it.each([403, 404])('shows a clear error when payslips return %s', async (status) => {
    mockApi({ payslipStatus: status })
    render(<App />)
    await signIn()
    expect(await screen.findByText(status === 403 ? /permission/i : /not found/i)).toBeTruthy()
  })

  it('renders explanation markup as literal text', async () => {
    const text = 'ruleId=GROSS_SALARY_INPUT; label=<img src=x onerror=alert(1)>; inputs=; amount=3000.00'
    mockApi({ explanationText: text })
    const { container } = render(<App />)
    const user = await signIn()
    const label = await screen.findByText('Gross salary')
    const line = label.closest('li') ?? label.parentElement!
    const button = within(line as HTMLElement).getByRole('button', { name: /why/i })
    expect(button.getAttribute('aria-expanded')).toBe('false')
    await user.click(button)
    expect(await screen.findByText(text)).toBeTruthy()
    expect(button.getAttribute('aria-expanded')).toBe('true')
    expect(container.querySelector('img')).toBeNull()
  })

  it('shows the matching explanation for the selected line', async () => {
    render(<App />)
    const user = await signIn()
    const label = await screen.findByText('Gross salary')
    const line = label.closest('li') ?? label.parentElement!
    await user.click(within(line as HTMLElement).getByRole('button', { name: /why/i }))
    expect(await screen.findByText(/ruleId=GROSS_SALARY_INPUT/)).toBeTruthy()
    expect(screen.queryByText(/ruleId=NET_PAY_TOTAL/)).toBeNull()
  })

  it('shows a fallback when the explanation has no matching rule', async () => {
    mockApi({ explanationText: 'ruleId=OTHER_RULE; label=Other; inputs=; amount=1.00' })
    render(<App />)
    const user = await signIn()
    const label = await screen.findByText('Gross salary')
    const line = label.closest('li') ?? label.parentElement!
    await user.click(within(line as HTMLElement).getByRole('button', { name: /why/i }))
    expect(await screen.findByText(/no explanation.*available/i)).toBeTruthy()
  })
})

describe('HR payroll creation', () => {
  it('does not show HR controls to an employee', async () => {
    render(<App />)
    await signIn()
    await screen.findByText('Gross salary')
    expect(screen.queryByLabelText(/employee id/i)).toBeNull()
  })

  it.each([403, 404])('shows a clear message for a %s response when creating a run', async (status) => {
    mockApi({ role: 'HR', createStatus: status })
    render(<App />)
    const user = await signIn()
    await user.type(await screen.findByLabelText(/employee id/i), '7')
    await user.type(screen.getByLabelText(/gross salary/i), '3000')
    await user.click(screen.getByRole('button', { name: /create.*run/i }))
    expect(await screen.findByText(status === 403 ? /permission to manage/i : /payroll information not found/i)).toBeTruthy()
  })

  it('creates one employee entry and shows the new run', async () => {
    const fetchMock = mockApi({ role: 'HR' })
    render(<App />)
    const user = await signIn()
    await user.type(await screen.findByLabelText(/employee id/i), '7')
    await user.type(screen.getByLabelText(/gross salary/i), '3000')
    await user.click(screen.getByRole('button', { name: /create.*run/i }))
    expect(await screen.findByText(/\b99\b/)).toBeTruthy()
    const call = fetchMock.mock.calls.find(([url, init]) => String(url).includes('/payroll-runs') && init?.method === 'POST')
    expect(JSON.parse(String(call?.[1]?.body))).toEqual({ entries: [{ employeeId: 7, grossSalary: 3000 }] })
  })

  it('displays a server validation error', async () => {
    mockApi({ role: 'HR', createStatus: 400 })
    render(<App />)
    const user = await signIn()
    await user.type(await screen.findByLabelText(/employee id/i), '7')
    await user.type(screen.getByLabelText(/gross salary/i), '3000')
    await user.click(screen.getByRole('button', { name: /create.*run/i }))
    expect(await screen.findByText(/invalid payroll entry/i)).toBeTruthy()
  })
})
