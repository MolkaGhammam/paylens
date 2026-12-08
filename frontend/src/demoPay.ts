import { DEFAULT_MONEY_STYLE, formatMoney } from './money'
import type { MoneyStyle } from './money'

// Keep in sync with backend LandingDemoRulesTest and its configured fictional rules.
// TODO: Switch the demo to TND's three decimal places when the engine supports them.
export const demoPay = {
  gross: 300000, contribution: 30000, tax: 25000, deductions: 55000, net: 245000,
  recentMonths: ['03', '02'],
  brackets: [
    { from: 0, to: 100000, rate: 5, reached: 100000, tax: 5000 },
    { from: 100000, to: 500000, rate: 10, reached: 200000, tax: 20000 },
    { from: 500000, to: null, rate: 15, reached: 0, tax: 0 },
  ],
} as const
export function formatDemoAmount(minorUnits: number, style: MoneyStyle = DEFAULT_MONEY_STYLE) {
  const digits = String(minorUnits).padStart(3, '0')
  return formatMoney(`${digits.slice(0, -2)}.${digits.slice(-2)}`, style)
}
