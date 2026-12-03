import { isLosslessNumber, LosslessNumber, parse, stringify } from 'lossless-json'

export type LoginResponse = { token: string; tokenType: string; expiresAt: string }
export type PayslipLine = { ruleId: string; label: string; amount: string; inputs: Record<string, string> }
export type Payslip = { id: number; employeeId: number; payrollRunId: number; grossSalary: string; contribution: string; tax: string; netPay: string; lines: PayslipLine[] }
export type PayslipExplanation = { payslipId: number; explanation: string }
export type PayrollRun = { id: number; createdAt: string }
export type PayrollRunPage = { runs: PayrollRun[]; page: number; pageSize: number; totalRuns: number; totalPages: number }

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
    this.name = 'ApiError'
  }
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
      if (response.status === 401) onUnauthorized()
      const body = await response.json().catch(() => null) as { message?: string } | null
      const defaults: Record<number, string> = {
        400: 'Invalid request',
        401: 'Please sign in again',
        403: 'You do not have permission to do that',
        404: 'The requested item was not found',
      }
      throw new ApiError(response.status, body?.message || defaults[response.status] || 'Request failed')
    }
    if (preserveDecimals) {
      return parse(await response.text(), (key, value) => {
        if (!isLosslessNumber(value)) return value
        return ['id', 'employeeId', 'payrollRunId'].includes(key)
          ? Number(value.toString()) : value.toString()
      }) as T
    }
    return response.json() as Promise<T>
  }

  return {
    login: (email: string, password: string) => request<LoginResponse>('/auth/login', {
      method: 'POST', body: JSON.stringify({ email, password }),
    }),
    getMyPayslips: () => request<Payslip[]>('/payslips/me', {}, true),
    getPayslip: (id: number) => request<Payslip>(`/payslips/${id}`, {}, true),
    getExplanation: (id: number) => request<PayslipExplanation>(`/payslips/${id}/explanation`),
    getPayrollRuns: (page = 0) => request<PayrollRunPage>(`/payroll-runs?page=${page}`),
    createPayrollRun: (employeeId: number, grossSalary: string) => request<PayrollRun>('/payroll-runs', {
      method: 'POST', body: stringify({ entries: [{ employeeId, grossSalary: new LosslessNumber(grossSalary) }] }),
    }),
  }
}
