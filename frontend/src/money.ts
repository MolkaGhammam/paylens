// Works on the decimal string directly so large amounts never lose digits through a float.
export function formatMoney(value: string): string {
  const match = /^(-?)(\d+)(\.\d+)?$/.exec(value.trim())
  if (!match) return value
  const [, sign, whole, fraction = ''] = match
  return `${sign}${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}${fraction} TND`
}

export function shareOf(part: string, total: string): number {
  const ratio = Number(part) / Number(total)
  return Number.isFinite(ratio) ? Math.min(100, Math.max(0, ratio * 100)) : 0
}

export function formatRate(rate: string): string {
  const value = Number(rate)
  return Number.isFinite(value) ? `${Number((value * 100).toFixed(6))}%` : rate
}
