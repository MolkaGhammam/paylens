import { isLosslessNumber, LosslessNumber, parse, stringify } from 'lossless-json'

export type EmployeeOption = { id: number; name: string | null; email: string }
export type EmployeePage = { employees: EmployeeOption[]; page: number; totalPages: number }

export type UserProfile = {
  id: number
  name: string | null
  firstName: string | null
  lastName: string | null
  phone: string | null
  preferredLanguage: 'en' | 'fr'
  email: string
  role: string
}
export type ProfileChanges = Partial<Pick<UserProfile, 'firstName' | 'lastName' | 'phone' | 'preferredLanguage'>>

export type LoginResponse = { token: string; tokenType: string; expiresAt: string }

export type PayslipLine = { ruleId: string; label: string; amount: string; inputs: Record<string, string> }
export type Payslip = {
  id: number
  employeeId: number
  payrollRunId: number
  grossSalary: string
  contribution: string
  tax: string
  netPay: string
  lines: PayslipLine[]
}

export type PayslipExplanation = { payslipId: number; explanation: string }

export type PayrollRun = { id: number; createdAt: string }
export type PayrollRunPage = {
  runs: PayrollRun[]
  page: number
  pageSize: number
  totalRuns: number
  totalPages: number
}

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
    this.name = 'ApiError'
  }
}

const DEFAULT_ERRORS: Record<number, string> = {
  400: 'Invalid request',
  401: 'Please sign in again',
  403: 'You do not have permission to do that',
  404: 'The requested item was not found',
}

const ID_FIELDS = ['id', 'employeeId', 'payrollRunId']

// Money stays a decimal string so amounts are never rounded through a float.
function parsePreservingDecimals<T>(text: string): T {
  return parse(text, (key, value) => {
    if (!isLosslessNumber(value)) return value
    return ID_FIELDS.includes(key) ? Number(value.toString()) : value.toString()
  }) as T
}

export function createApiClient(getToken: () => string | null, onUnauthorized: () => void) {
  const baseUrl = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '')

  async function request<T>(path: string, options: RequestInit = {}, preserveDecimals = false): Promise<T> {
    const headers = new Headers(options.headers)
    const token = getToken()
    if (token) headers.set('Authorization', `Bearer ${token}`)
    if (options.body) headers.set('Content-Type', 'application/json')

    const response = await fetch(`${baseUrl}${path}`, { ...options, headers })
    if (!response.ok) {
      if (response.status === 401 && token) onUnauthorized()
      const body = (await response.json().catch(() => null)) as { message?: string } | null
      throw new ApiError(response.status, body?.message || DEFAULT_ERRORS[response.status] || 'Request failed')
    }
    if (response.status === 204) return undefined as T
    if (preserveDecimals) return parsePreservingDecimals<T>(await response.text())
    return response.json() as Promise<T>
  }

  const send = (method: string, body: unknown): RequestInit => ({ method, body: JSON.stringify(body) })

  return {
    login: (email: string, password: string) =>
      request<LoginResponse>('/auth/login', send('POST', { email, password })),

    getProfile: () => request<UserProfile>('/auth/me'),
    updateProfile: (changes: ProfileChanges) => request<UserProfile>('/auth/me', send('PATCH', changes)),
    logout: () => request<void>('/auth/logout', { method: 'POST' }),
    changePassword: (currentPassword: string, newPassword: string, confirmPassword: string) =>
      request<void>('/auth/change-password', send('POST', { currentPassword, newPassword, confirmPassword })),

    searchEmployees: (search: string, page = 0) =>
      request<EmployeePage>(`/employees?search=${encodeURIComponent(search)}&page=${page}`),

    getMyPayslips: () => request<Payslip[]>('/payslips/me', {}, true),
    getPayslip: (id: number) => request<Payslip>(`/payslips/${id}`, {}, true),
    getExplanation: (id: number) => request<PayslipExplanation>(`/payslips/${id}/explanation`),

    getPayrollRuns: (page = 0) => request<PayrollRunPage>(`/payroll-runs?page=${page}`),
    createPayrollRun: (employeeId: number, grossSalary: string) =>
      request<PayrollRun>('/payroll-runs', {
        method: 'POST',
        body: stringify({ entries: [{ employeeId, grossSalary: new LosslessNumber(grossSalary) }] }),
      }),
  }
}
