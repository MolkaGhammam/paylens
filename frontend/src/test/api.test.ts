import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, createApiClient } from '../api'

afterEach(() => vi.unstubAllGlobals())

describe('API client', () => {
  it('attaches the in-memory bearer value to authenticated requests', async () => {
    const value = crypto.randomUUID()
    const fetchMock = vi.fn().mockResolvedValue(new Response('[]', { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    const api = createApiClient(() => value, vi.fn())
    await api.getMyPayslips()
    const [url, options] = fetchMock.mock.calls[0]
    expect(String(url)).toContain('/payslips/me')
    expect(new Headers(options.headers).get('Authorization')).toBe(`Bearer ${value}`)
  })

  it('sends the salary decimal exactly as entered', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 201 }))
    vi.stubGlobal('fetch', fetchMock)
    const api = createApiClient(() => null, vi.fn())
    await api.createPayrollRun('2026-11', 7, '9007199254740993.10')
    expect(fetchMock.mock.calls[0][1].body).toBe(
      '{"period":"2026-11","entries":[{"employeeId":7,"grossSalary":9007199254740993.10}]}',
    )
  })

  it('notifies the app on a 401 and preserves the API error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ message: 'Unauthorized' }), { status: 401 })))
    const onUnauthorized = vi.fn()
    const api = createApiClient(() => crypto.randomUUID(), onUnauthorized)
    await expect(api.getMyPayslips()).rejects.toBeInstanceOf(ApiError)
    expect(onUnauthorized).toHaveBeenCalledOnce()
  })
})
