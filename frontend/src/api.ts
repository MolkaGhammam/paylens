export type LoginResponse = { token: string; tokenType: string; expiresAt: string }
export type PayslipLine = { ruleId: string; label: string; amount: number; inputs: Record<string, number> }
export type Payslip = { id: number; employeeId: number; payrollRunId: number; grossSalary: number; contribution: number; tax: number; netPay: number; lines: PayslipLine[] }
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

  async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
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
    return response.json() as Promise<T>
  }

  return {
    login: (email: string, password: string) => request<LoginResponse>('/auth/login', {
      method: 'POST', body: JSON.stringify({ email, password }),
    }),
    getMyPayslips: () => request<Payslip[]>('/payslips/me'),
    getPayslip: (id: number) => request<Payslip>(`/payslips/${id}`),
    getExplanation: (id: number) => request<PayslipExplanation>(`/payslips/${id}/explanation`),
    getPayrollRuns: (page = 0) => request<PayrollRunPage>(`/payroll-runs?page=${page}`),
    createPayrollRun: (employeeId: number, grossSalary: number) => request<PayrollRun>('/payroll-runs', {
      method: 'POST', body: JSON.stringify({ entries: [{ employeeId, grossSalary }] }),
    }),
  }
}
