import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import PayslipView from '../workspace/PayslipView'
import type { createApiClient, Payslip } from '../api'
import { formatMoney, subtractMoney } from '../money'

afterEach(cleanup)

const payslip: Payslip = {
  id: 1,
  employeeId: 7,
  payrollRunId: 3,
  period: '2026-11',
  grossSalary: '3000.00',
  contribution: '300.00',
  tax: '250.00',
  netPay: '2450.00',
  lines: [
    { ruleId: 'GROSS_SALARY_INPUT', label: 'Gross salary', amount: '3000.00', inputs: {}, kind: 'GROSS', explanation: 'Your salary for this period, before anything is taken out.' },
    { ruleId: 'FLAT_CONTRIBUTION', label: 'Flat contribution', amount: '300.00', inputs: { rate: '0.10' }, kind: 'CONTRIBUTION', explanation: '10% of your gross salary (3,000.00) is paid as a contribution.' },
    { ruleId: 'TAX_BRACKET_1', label: 'Tax bracket 1', amount: '50.00', inputs: { lowerBound: '0', upperBound: '1000', rate: '0.05', taxableAmount: '1000.00' }, kind: 'TAX', explanation: 'The part of your salary between 0 and 1,000 (1,000.00) is taxed at 5%.' },
    { ruleId: 'TAX_BRACKET_2', label: 'Tax bracket 2', amount: '200.00', inputs: { lowerBound: '1000', upperBound: '5000', rate: '0.10', taxableAmount: '2000.00' }, kind: 'TAX', explanation: 'The part of your salary between 1,000 and 5,000 (2,000.00) is taxed at 10%.' },
    { ruleId: 'TAX_BRACKET_3', label: 'Tax bracket 3', amount: '0.00', inputs: { lowerBound: '5000', rate: '0.15', taxableAmount: '0.00' }, kind: 'TAX', explanation: 'Your salary does not reach this band (above 5,000), so no tax is due here.' },
    { ruleId: 'NET_PAY_TOTAL', label: 'Net pay', amount: '2450.00', inputs: {}, kind: 'NET', explanation: 'Your gross salary (3,000.00) minus your contribution (300.00) and tax (250.00).' },
  ],
}

const october: Payslip = { ...payslip, id: 0, period: '2026-10', grossSalary: '2800.00', netPay: '2290.00' }

function renderPayslip(data: Payslip[] = [payslip], mode: 'latest' | 'history' = 'latest') {
  const api = { getMyPayslips: vi.fn().mockResolvedValue(data) } as unknown as ReturnType<typeof createApiClient>
  render(<PayslipView api={api} mode={mode} />)
  return api
}

function item(label: string) {
  return screen.getByText(label, { selector: '.line-label' }).closest('li')!
}

function amountOf(element: Element) {
  return element.querySelector('.line-amount')!.textContent
}

it('formats and subtracts money without changing any digits', () => {
  expect(formatMoney('3000.00')).toBe('3,000.00 TND')
  expect(formatMoney('9007199254740993.10')).toBe('9,007,199,254,740,993.10 TND')
  expect(formatMoney('not a number')).toBe('not a number')
  expect(subtractMoney('3000.00', '2450.00')).toBe('550.00')
  expect(subtractMoney('9007199254740993.10', '9007199254740992.90')).toBe('0.20')
  expect(subtractMoney('10', '0.5')).toBe('9.5')
})

it('explains the pay in three steps: earned, taken out, received', async () => {
  renderPayslip()
  await screen.findByText('Gross salary', { selector: '.line-label' })

  const titles = screen.getAllByRole('heading', { level: 4 }).map((heading) => heading.textContent)
  expect(titles).toEqual(['You earn', 'Some is taken out', 'You receive'])

  expect(amountOf(item('Gross salary'))).toBe('3,000.00 TND')
  expect(amountOf(item('Deductions'))).toBe('minus 550.00 TND')
  expect(amountOf(item('Take-home pay'))).toBe('2,450.00 TND')
  expect(within(item('Gross salary')).getByText(/before anything is taken out/)).toBeTruthy()
})

it('says what each deduction is and how it is calculated', async () => {
  renderPayslip()
  const contribution = (await screen.findByText('Flat contribution', { selector: '.line-label' })).closest('li')!
  expect(within(contribution).getByText('What is it?')).toBeTruthy()
  expect(within(contribution).getByText(/social protection/)).toBeTruthy()
  expect(within(contribution).getByText(/10% of your gross salary/)).toBeTruthy()
  expect(amountOf(contribution)).toBe('minus 300.00 TND')

  const tax = item('Income tax')
  expect(within(tax).getByText(/fund public services/)).toBeTruthy()
  expect(amountOf(tax)).toBe('minus 250.00 TND')
})

it('shows what happens to every 100 TND earned', async () => {
  renderPayslip()
  const split = (await screen.findByText('Out of every 100 TND you earn')).closest('.pay-split') as HTMLElement
  const rows = within(split).getAllByRole('listitem').map((row) => row.textContent)
  expect(rows).toEqual(['82 TND you keep', '10 TND go to contributions', '8 TND go to income tax'])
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
})

it('reassures that a raise never lowers take-home pay', async () => {
  renderPayslip()
  expect(await screen.findByText(/a raise never lowers your take-home pay/)).toBeTruthy()
  expect(screen.getByText(/not Tunisian tax law/)).toBeTruthy()
})

it('makes no extra request to explain a payslip', async () => {
  const api = renderPayslip()
  await screen.findByText('Gross salary', { selector: '.line-label' })
  expect(Object.keys(api)).toEqual(['getMyPayslips'])
})

it('names the payslip after its month and compares it with the month before', async () => {
  renderPayslip([payslip, october])
  expect(await screen.findByRole('heading', { level: 2, name: 'November 2026' })).toBeTruthy()
  expect(screen.getByText('160.00 TND more than in October 2026.')).toBeTruthy()
})

it('lets the employee switch between months in their history', async () => {
  renderPayslip([payslip, october], 'history')
  const user = userEvent.setup()
  const months = await screen.findByRole('navigation', { name: 'Choose a month' })
  expect(within(months).getAllByRole('button').map((button) => button.getAttribute('aria-pressed'))).toEqual([
    'true',
    'false',
  ])

  await user.click(within(months).getByRole('button', { name: /October 2026/ }))
  expect(screen.getByRole('heading', { level: 2, name: 'October 2026' })).toBeTruthy()
  expect(screen.queryByText(/than in/)).toBeNull()
})
