import { isLosslessNumber, LosslessNumber, parse, stringify } from 'lossless-json'

export type EmployeeOption = { id: number; name: string | null; email: string }
export type EmployeePage = { employees: EmployeeOption[]; page: number; totalPages: number }

export type UserProfile = {
  id: number
  name: string | null
  firstName: string | null
  lastName: string | null
  phone: string | null
  preferredLanguage: 'en' | 'fr' | 'ar'
  email: string
  role: string
  demo: boolean
}
export type ProfileChanges = Partial<Pick<UserProfile, 'firstName' | 'lastName' | 'phone' | 'preferredLanguage'>>

export type LoginResponse = { token: string; tokenType: string; expiresAt: string }

export type PayslipLineKind = 'GROSS' | 'CONTRIBUTION' | 'TAX' | 'NET' | 'OTHER'
export type PayslipLine = {
  ruleId: string
  label: string
  amount: string
  inputs: Record<string, string>
  kind: PayslipLineKind
  explanation: string | null
}
export type Payslip = {
  id: number
  employeeId: number
  payrollRunId: number
  period: string
  grossSalary: string
  contribution: string
  tax: string
  netPay: string
  lines: PayslipLine[]
}

export type PayrollRun = {
  id: number
  createdAt: string
  period: string
  payslipCount: number
  totalGross: string
  totalNet: string
}
export type PayslipPreview = { grossSalary: string; contribution: string; tax: string; netPay: string }

export type AccountRow = { id: number; name: string | null; email: string; role: string; demo: boolean }
export type AccountsPage = {
  accounts: AccountRow[]
  page: number
  totalPages: number
  totalAccounts: number
  roleCounts: Record<string, number>
}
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

const ID_FIELDS = ['id', 'employeeId', 'payrollRunId', 'payslipCount']

// Money stays a decimal string so amounts are never rounded through a float.
function parsePreservingDecimals<T>(text: string): T {
  return parse(text, (key, value) => {
    if (!isLosslessNumber(value)) return value
    return ID_FIELDS.includes(key) ? Number(value.toString()) : value.toString()
  }) as T
}

export function createApiClient(
  getToken: () => string | null,
  onUnauthorized: () => void,
  getLanguage: () => string = () => 'en',
) {
  const baseUrl = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '')

  async function request<T>(path: string, options: RequestInit = {}, preserveDecimals = false): Promise<T> {
    const headers = new Headers(options.headers)
    const token = getToken()
    if (token) headers.set('Authorization', `Bearer ${token}`)
    if (options.body) headers.set('Content-Type', 'application/json')
    headers.set('Accept-Language', getLanguage())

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

    getPayrollRuns: (page = 0) => request<PayrollRunPage>(`/payroll-runs?page=${page}`, {}, true),
    createPayrollRun: (period: string, employeeId: number, grossSalary: string) =>
      request<PayrollRun>(
        '/payroll-runs',
        {
          method: 'POST',
          body: stringify({ period, entries: [{ employeeId, grossSalary: new LosslessNumber(grossSalary) }] }),
        },
        true,
      ),
    previewPayslip: (grossSalary: string) =>
      request<PayslipPreview>(
        '/payroll-runs/preview',
        { method: 'POST', body: stringify({ grossSalary: new LosslessNumber(grossSalary) }) },
        true,
      ),

    getAccounts: (search: string, page = 0) =>
      request<AccountsPage>(`/admin/accounts?search=${encodeURIComponent(search)}&page=${page}`),
  }
}
