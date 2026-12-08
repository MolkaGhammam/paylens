import type { PayrollRun } from '../api'
import { addMoney } from '../money'

export type PayrollMonth = { period: string; people: number; totalGross: string; totalNet: string }

// HR may pay a month in several runs; people think in months, so totals are grouped by month.
export function groupByMonth(runs: PayrollRun[]): PayrollMonth[] {
  const months = new Map<string, PayrollMonth>()
  for (const run of runs) {
    const month = months.get(run.period) ?? { period: run.period, people: 0, totalGross: '0', totalNet: '0' }
    months.set(run.period, {
      period: run.period,
      people: month.people + run.payslipCount,
      totalGross: addMoney(month.totalGross, run.totalGross),
      totalNet: addMoney(month.totalNet, run.totalNet),
    })
  }
  return [...months.values()].sort((a, b) => b.period.localeCompare(a.period))
}

export function nextMonth(period: string): string {
  const [year, month] = period.split('-').map(Number)
  return month === 12 ? `${year + 1}-01` : `${year}-${String(month + 1).padStart(2, '0')}`
}
