import { afterEach, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../App'

afterEach(cleanup)
it('explains the example deductions and tax brackets on request', async () => {
  window.history.replaceState({}, '', '/')
  render(<App />)
  expect(screen.getByText('Illustrative rules, not Tunisian tax law.')).toBeTruthy()
  const user = userEvent.setup()
  await user.click(screen.getByRole('button', { name: /deductions.*what is taken out/i }))
  expect(screen.getByText('300.00 TND')).toBeTruthy()
  expect(screen.getByText('250.00 TND')).toBeTruthy()
  const button = screen.getByRole('button', { name: /why this tax/i })
  expect(button.getAttribute('aria-expanded')).toBe('false')
  await user.click(button)
  expect(button.getAttribute('aria-expanded')).toBe('true')
  const ladder = screen.getByRole('region', { name: /tax brackets/i })
  expect(within(ladder).getByText('Illustrative rules, not Tunisian tax law.')).toBeTruthy()
  for (const amount of ['50.00 TND', '200.00 TND', '0.00 TND']) expect(within(ladder).getByText(amount)).toBeTruthy()
  expect(within(ladder).getByText(/your income did not reach this bracket/i)).toBeTruthy()
})
