import { afterEach, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../App'

afterEach(cleanup)
it('switches between employee and HR previews with accessible keyboard tabs', async () => {
  window.history.replaceState({}, '', '/')
  render(<App />)
  const user = userEvent.setup()
  const tabs = screen.getByRole('tablist', { name: /explore paylens/i })
  const employee = within(tabs).getByRole('tab', { name: /for employees/i })
  const hr = within(tabs).getByRole('tab', { name: /for hr/i })
  expect(employee.getAttribute('aria-selected')).toBe('true')
  expect(hr.getAttribute('aria-selected')).toBe('false')
  expect(screen.getByRole('tabpanel').textContent).toMatch(/recent payslips/i)
  expect(screen.getByRole('tabpanel').textContent).toMatch(/fictional demo data/i)
  employee.focus()
  await user.keyboard('{ArrowRight}')
  expect(document.activeElement).toBe(hr)
  expect(hr.getAttribute('aria-selected')).toBe('true')
  expect(employee.getAttribute('aria-selected')).toBe('false')
  expect(screen.getByRole('tabpanel').textContent).toMatch(/employee search/i)
  expect(screen.getByRole('tabpanel').textContent).toMatch(/payroll preview/i)
  expect(screen.getByRole('tabpanel').textContent).toMatch(/recent runs/i)
  expect(screen.getByRole('tabpanel').textContent).toMatch(/fictional demo data/i)
  await user.keyboard('{ArrowLeft}')
  expect(document.activeElement).toBe(employee)
  expect(employee.getAttribute('aria-selected')).toBe('true')
})
