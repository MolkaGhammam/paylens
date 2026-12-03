import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../App'
import { demoPay, formatDemoAmount } from '../demoPay'

afterEach(() => { cleanup(); vi.unstubAllGlobals() })
it('provides navigation and keyboard-accessible explanations of both bar segments', async () => {
  window.history.replaceState({}, '', '/')
  render(<App />)
  expect(screen.getByRole('link', { name: /skip to content/i }).getAttribute('href')).toBe('#landing-content')
  const nav = screen.getByRole('navigation', { name: /landing page/i })
  expect(within(nav).getByRole('link', { name: /how it works/i }).getAttribute('href')).toBe('#pay-demo')
  expect(within(nav).getByRole('link', { name: /for you/i }).getAttribute('href')).toBe('#audiences')
  const preview = screen.getByLabelText('Fictional payroll example')
  const takeHome = within(preview).getByRole('button', { name: /take-home pay/i })
  const deductions = within(preview).getByRole('button', { name: /deductions/i })
  const user = userEvent.setup()
  takeHome.focus()
  fireEvent.focus(takeHome)
  expect(within(preview).getByRole('tooltip')).toHaveProperty('textContent', expect.stringContaining(formatDemoAmount(demoPay.net)))
  await user.tab()
  expect(document.activeElement).toBe(deductions)
  expect(within(preview).getByRole('tooltip')).toHaveProperty('textContent', expect.stringContaining(formatDemoAmount(demoPay.deductions)))
})
it('shows the exact final amount without animation when reduced motion is requested', () => {
  vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
  window.history.replaceState({}, '', '/')
  render(<App />)
  const preview = screen.getByLabelText('Fictional payroll example')
  expect(within(preview).getByTestId('hero-net-amount').textContent).toBe(formatDemoAmount(demoPay.net))
})

it('ends the count-up at the exact amount in minor units', () => {
  let callback: FrameRequestCallback = () => {}
  vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
  vi.stubGlobal('requestAnimationFrame', vi.fn((next: FrameRequestCallback) => { callback = next; return 1 }))
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
  window.history.replaceState({}, '', '/')
  render(<App />)
  const amount = within(screen.getByLabelText('Fictional payroll example')).getByTestId('hero-net-amount')
  act(() => callback(100))
  act(() => callback(1300))
  expect(amount.textContent).toBe(formatDemoAmount(demoPay.net))
})
