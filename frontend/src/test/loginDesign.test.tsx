import { afterEach, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../App'

afterEach(cleanup)
it.each(['/', '/login'])('shows the landing page first at %s and opens login on request', async (path) => {
  window.history.replaceState({}, '', path)
  render(<App />)
  expect(within(screen.getByLabelText('Fictional payroll example')).getByText('Fictional demo data')).toBeTruthy()
  expect(screen.getByRole('heading', { name: 'See your pay come together.' })).toBeTruthy()
  expect(screen.queryByRole('dialog')).toBeNull()
  const user = userEvent.setup()
  await user.click(screen.getByRole('button', { name: /log in/i }))
  expect(screen.getByRole('dialog')).toBeTruthy()
  expect(screen.getByLabelText('Email address')).toBeTruthy()
  expect(screen.getByLabelText('Password')).toBeTruthy()
  await user.keyboard('{Escape}')
  expect(screen.queryByRole('dialog')).toBeNull()
})

it('lets visitors explore each part of the fictional payslip', async () => {
  window.history.replaceState({}, '', '/')
  render(<App />)
  const user = userEvent.setup()
  const deductions = screen.getByRole('button', { name: /deductions.*what is taken out/i })
  await user.click(deductions)
  expect(deductions.getAttribute('aria-pressed')).toBe('true')
  expect(screen.getByText(/contributions and tax are taken from your gross salary/i)).toBeTruthy()
  await user.click(screen.getByRole('button', { name: /explore next/i }))
  expect(screen.getByText(/after deductions, this is the amount left/i)).toBeTruthy()
})
