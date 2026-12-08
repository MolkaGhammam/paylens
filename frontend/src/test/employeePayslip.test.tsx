import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import PayslipView from '../workspace/PayslipView'
import type { createApiClient, Payslip } from '../api'
import { formatMoney } from '../money'

afterEach(cleanup)

const payslip: Payslip = {
  id: 1, employeeId: 7, payrollRunId: 3,
  grossSalary: '3000.00', contribution: '300.00', tax: '250.00', netPay: '2450.00',
  lines: [
    { ruleId: 'GROSS_SALARY_INPUT', label: 'Gross salary', amount: '3000.00', inputs: {}, kind: 'GROSS', explanation: 'Your salary for this period, before anything is taken out.' },
    { ruleId: 'FLAT_CONTRIBUTION', label: 'Flat contribution', amount: '300.00', inputs: { rate: '0.10' }, kind: 'CONTRIBUTION', explanation: '10% of your gross salary (3,000.00) is paid as a contribution.' },
    { ruleId: 'TAX_BRACKET_1', label: 'Tax bracket 1', amount: '50.00', inputs: { rate: '0.05', taxableAmount: '1000.00' }, kind: 'TAX', explanation: 'The part of your salary between 0 and 1,000 (1,000.00) is taxed at 5%.' },
    { ruleId: 'TAX_BRACKET_2', label: 'Tax bracket 2', amount: '200.00', inputs: { rate: '0.10', taxableAmount: '2000.00' }, kind: 'TAX', explanation: 'The part of your salary between 1,000 and 5,000 (2,000.00) is taxed at 10%.' },
    { ruleId: 'TAX_BRACKET_3', label: 'Tax bracket 3', amount: '0.00', inputs: { rate: '0.15', taxableAmount: '0.00' }, kind: 'TAX', explanation: 'Your salary does not reach this band (above 5,000), so no tax is due here.' },
    { ruleId: 'NET_PAY_TOTAL', label: 'Net pay', amount: '2450.00', inputs: {}, kind: 'NET', explanation: 'Your gross salary (3,000.00) minus your contribution (300.00) and tax (250.00).' },
    { ruleId: 'LEGACY', label: 'Legacy item', amount: '1.00', inputs: {}, kind: 'OTHER', explanation: null },
  ],
}

function renderPayslip(data: Payslip[] = [payslip]) {
  const api = { getMyPayslips: vi.fn().mockResolvedValue(data) } as unknown as ReturnType<typeof createApiClient>
  render(<PayslipView api={api} />)
  return api
}

function step(label: string) {
  return screen.getByText(label, { selector: '.line-label' }).closest('li')!
}

it('formats money for reading without changing any digits', () => {
  expect(formatMoney('3000.00')).toBe('3,000.00 TND')
  expect(formatMoney('9007199254740993.10')).toBe('9,007,199,254,740,993.10 TND')
  expect(formatMoney('0.20')).toBe('0.20 TND')
  expect(formatMoney('not a number')).toBe('not a number')
})

it('walks through the calculation from gross to take-home with server explanations visible', async () => {
  renderPayslip()
  await screen.findByText('Gross salary', { selector: '.line-label' })

  const labels = Array.from(document.querySelectorAll('.pay-step .line-label')).map((node) => node.textContent)
  expect(labels).toEqual(['Gross salary', 'Flat contribution', 'Income tax', 'Legacy item', 'Take-home pay'])

  expect(within(step('Flat contribution')).getByText(/10% of your gross salary/)).toBeTruthy()
  const amount = (label: string) => step(label).querySelector('.line-amount')!.textContent
  expect(amount('Flat contribution')).toBe('minus 300.00 TND')
  expect(amount('Income tax')).toBe('minus 250.00 TND')
  expect(amount('Take-home pay')).toBe('2,450.00 TND')
  expect(within(step('Take-home pay')).getByText(/minus your contribution/)).toBeTruthy()
  expect(within(step('Legacy item')).queryByRole('paragraph')).toBeNull()
  expect(screen.getByText(/not Tunisian tax law/)).toBeTruthy()
})

it('summarises where the gross salary goes', async () => {
  renderPayslip()
  const split = (await screen.findByText('Where your gross salary goes')).closest('.pay-split') as HTMLElement
  expect(within(split).getByText('82%')).toBeTruthy()
  expect(within(split).getByText('10%')).toBeTruthy()
  expect(within(split).getByText('8%')).toBeTruthy()
})

it('reveals the tax bands on request and mutes bands the salary does not reach', async () => {
  renderPayslip()
  const user = userEvent.setup()
  const tax = (await screen.findByText('Income tax', { selector: '.line-label' })).closest('li')!
  expect(within(tax).queryByRole('list', { name: 'Tax bands' })).toBeNull()

  const toggle = within(tax).getByRole('button', { name: /show tax bands/i })
  await user.click(toggle)
  expect(toggle.getAttribute('aria-expanded')).toBe('true')
  const bands = within(tax).getByRole('list', { name: 'Tax bands' })
  expect(within(bands).getAllByRole('listitem')).toHaveLength(3)
  expect(within(bands).getByText(/does not reach this band/).closest('li')!.className).toContain('is-unreached')
  expect(within(bands).getByText('5%')).toBeTruthy()
})

it('makes no extra request to explain a payslip', async () => {
  const api = renderPayslip()
  await screen.findByText('Gross salary', { selector: '.line-label' })
  expect(Object.keys(api)).toEqual(['getMyPayslips'])
})
