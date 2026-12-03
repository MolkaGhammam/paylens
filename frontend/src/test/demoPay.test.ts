import { expect, it } from 'vitest'
import { demoPay } from '../demoPay'

it('keeps the fictional payslip amounts consistent in minor units', () => {
  expect(demoPay.gross - demoPay.deductions).toBe(demoPay.net)
  expect(demoPay.contribution + demoPay.tax).toBe(demoPay.deductions)
  expect(demoPay.brackets.reduce((sum, bracket) => sum + bracket.tax, 0)).toBe(demoPay.tax)
})
