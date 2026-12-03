import { afterEach, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import App from '../App'

afterEach(cleanup)
it('shows the portfolio notice without a GitHub link while the URL is empty', () => {
  window.history.replaceState({}, '', '/')
  render(<App />)
  const footer = screen.getByRole('contentinfo')
  expect(within(footer).getByText('Portfolio project. All data is fictional. Not payroll or legal advice.')).toBeTruthy()
  expect(within(footer).queryByRole('link', { name: /github/i })).toBeNull()
})
