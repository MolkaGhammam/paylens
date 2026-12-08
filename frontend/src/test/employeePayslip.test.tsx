import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import PayslipView from '../workspace/PayslipView'
import type { createApiClient } from '../api'

afterEach(cleanup)
it('explains pay calculations in plain language using the payslip inputs', async () => {
  const api = { getExplanation: vi.fn().mockResolvedValue({ explanation: 'ruleId=FLAT_CONTRIBUTION;\nruleId=NET_PAY_TOTAL;\nruleId=OTHER;' }), getMyPayslips: vi.fn().mockResolvedValue([{ id: 1, grossSalary: '3000.00', contribution: '300.00', tax: '250.00', netPay: '2450.00', lines: [
    { ruleId: 'FLAT_CONTRIBUTION', label: 'Contribution', amount: '300.00', inputs: { grossSalary: '3000.00', rate: '0.10' } },
    { ruleId: 'NET_PAY_TOTAL', label: 'Net pay', amount: '2450.00', inputs: {} },
    { ruleId: 'OTHER', label: 'Other item', amount: '1.00', inputs: {} },
  ] }]) } as unknown as ReturnType<typeof createApiClient>
  render(<PayslipView api={api} />)
  const user = userEvent.setup()
  const contribution = (await screen.findByText('Contribution', { selector: '.line-label' })).closest('li')!
  await user.click(within(contribution).getByRole('button', { name: 'See details' }))
  expect(within(contribution).getByText(/rate of 10%/)).toBeTruthy()
  expect(within(contribution).queryByText(/ruleId=/)).toBeNull()
  const net = screen.getByText('Net pay', { selector: '.line-label' }).closest('li')!
  await user.click(within(net).getByRole('button', { name: 'See details' }))
  expect(within(net).getByText(/gross salary.*3000.00.*contribution.*300.00.*tax.*250.00/)).toBeTruthy()
  const other = screen.getByText('Other item').closest('li')!
  await user.click(within(other).getByRole('button', { name: 'See details' }))
  expect(within(other).getByText(/no further explanation/i)).toBeTruthy()
})
