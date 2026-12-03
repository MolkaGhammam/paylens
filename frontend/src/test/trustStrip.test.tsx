import { afterEach, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import App from '../App'

afterEach(cleanup)
it('shows verified trust information without unsupported marketing claims', () => {
  window.history.replaceState({}, '', '/')
  render(<App />)
  const strip = screen.getByRole('region', { name: /how paylens is built/i })
  expect(within(strip).getByText(/signed sign-in tokens/i)).toBeTruthy()
  expect(within(strip).getByText(/passwords are stored as hashes/i)).toBeTruthy()
  expect(within(strip).getByText(/employees can view their own payslips/i)).toBeTruthy()
  expect(within(strip).getByText(/versioned database migrations/i)).toBeTruthy()
  expect(within(strip).getByRole('heading', { name: 'Automated tests' })).toBeTruthy()
  expect(within(strip).getByText(/secret-scanning hooks are included in the repository/i)).toBeTruthy()
  expect(strip.textContent).not.toMatch(/enterprise-grade|certified|compliant|bank-level/i)
})
