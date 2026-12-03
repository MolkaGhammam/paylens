// Keep in sync with backend LandingDemoRulesTest and its configured fictional rules.
// TODO: Switch the demo to TND's three decimal places when the engine supports them.
export const demoPay = {
  gross: 300000, contribution: 30000, tax: 25000, deductions: 55000, net: 245000,
  employeeLabel: 'Demo employee',
  recentPayslips: ['Month 03', 'Month 02'],
  recentRuns: ['Run 03', 'Run 02'],
  brackets: [
    { from: 0, to: 100000, rate: 5, reached: 100000, tax: 5000 },
    { from: 100000, to: 500000, rate: 10, reached: 200000, tax: 20000 },
    { from: 500000, to: null, rate: 15, reached: 0, tax: 0 },
  ],
} as const
export function formatDemoAmount(minorUnits: number) {
  const digits = String(minorUnits).padStart(3, '0')
  return `${digits.slice(0, -2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${digits.slice(-2)} TND`
}
