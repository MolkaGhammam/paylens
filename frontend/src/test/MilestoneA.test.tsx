/// <reference types="node" />
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import App from '../App'
import { openLogin } from './openLogin'

function go(path: string) { window.history.replaceState({}, '', path) }
function setReducedMotion(reduce: boolean) {
  vi.stubGlobal('matchMedia', vi.fn().mockImplementation((query: string) => ({
    matches: reduce && query.includes('prefers-reduced-motion'), media: query,
    onchange: null, addEventListener: vi.fn(), removeEventListener: vi.fn(),
    addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
  })))
}

beforeEach(() => { go('/'); setReducedMotion(false) })
afterEach(() => { cleanup(); vi.unstubAllGlobals(); go('/') })

describe('public routes and session', () => {
  it('renders the public landing page and its fictional-data label without authenticated requests', () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: /your pay,\s*made clear/i })).toBeTruthy()
    expect(screen.getAllByText(/fictional demo data/i).length).toBeGreaterThan(0)
    expect(screen.getByRole('link', { name: /explore an example/i })).toBeTruthy()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('sends an unauthenticated visitor from a protected app route to login', async () => {
    go('/app/payslips')
    render(<App />)
    await waitFor(() => expect(window.location.pathname).toBe('/login'))
    await openLogin(userEvent.setup())
    expect(screen.getByRole('button', { name: /^sign in$/i })).toBeTruthy()
  })

  it('shows a friendly page for an unknown route', () => {
    go('/this-page-does-not-exist')
    render(<App />)
    expect(screen.getByRole('heading', { name: /page not found/i })).toBeTruthy()
  })

  it('keeps login errors generic on the login route', async () => {
    go('/login')
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ message: 'Unauthorized' }), { status: 401 })))
    render(<App />)
    const user = userEvent.setup()
    await openLogin(user)
    await user.type(screen.getByLabelText(/email/i), 'fictional@example.com')
    await user.type(screen.getByLabelText(/password/i, { selector: 'input' }), crypto.randomUUID())
    await user.click(screen.getByRole('button', { name: /^sign in$/i }))
    expect(await screen.findByText(/unable to sign in/i)).toBeTruthy()
    expect(screen.queryByText(/unknown email/i)).toBeNull()
  })

  it('returns to login on logout', async () => {
    go('/login')
    const token = `${btoa('{}')}.${btoa(JSON.stringify({ sub: '7', role: 'EMPLOYEE' }))}.synthetic`
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.includes('/auth/login')) return new Response(JSON.stringify({ token }), { status: 200 })
      if (url.includes('/auth/logout')) return new Response(null, { status: 204 })
      if (url.includes('/auth/me')) return new Response(JSON.stringify({ name: 'Fictional User', role: 'EMPLOYEE', email: 'fictional@example.com' }), { status: 200 })
      return new Response('[]', { status: 200 })
    }))
    render(<App />)
    const user = userEvent.setup()
    await openLogin(user)
    await user.type(screen.getByLabelText(/email/i), 'fictional@example.com')
    await user.type(screen.getByLabelText(/password/i, { selector: 'input' }), crypto.randomUUID())
    await user.click(screen.getByRole('button', { name: /^sign in$/i }))
    await screen.findByText('Signed in')
    expect(window.location.pathname).toMatch(/^\/app(?:\/|$)/)
    await user.click(screen.getByRole('button', { name: /sign out/i }))
    await waitFor(() => expect(window.location.pathname).toBe('/login'))
  })

  it('disables landing animations when reduced motion is requested', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/App.css'), 'utf8')
    const motionBlocks = css.match(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*?\n\}/g) ?? []
    for (const selector of ['.headline-first', '.pay-preview']) {
      expect(motionBlocks.some((block) => block.split('}').some((rule) => rule.includes(selector) && /animation:\s*none/.test(rule)))).toBe(true)
    }
  })
})

describe('palette guard', () => {
  const scanner = resolve(process.cwd(), 'scripts/check-palette.mjs')
  it('checks application code and existing assets for disallowed green or teal', () => {
    expect(() => execFileSync(process.execPath, [scanner], { stdio: 'pipe' })).not.toThrow()
  })
  it('rejects a green color in its self-check', () => {
    expect(existsSync(scanner)).toBe(true)
    expect(() => execFileSync(process.execPath, [scanner, '--check-color', '#00ff00'], { stdio: 'pipe' })).toThrow()
  })
})
