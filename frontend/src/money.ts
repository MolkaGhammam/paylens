export type MoneyStyle = { group: string; decimal: string; currency: string }

export const DEFAULT_MONEY_STYLE: MoneyStyle = { group: ',', decimal: '.', currency: 'TND' }

// Works on the decimal string directly so large amounts never lose digits through a float.
export function formatMoney(value: string, style: MoneyStyle = DEFAULT_MONEY_STYLE): string {
  const match = /^(-?)(\d+)(?:\.(\d+))?$/.exec(value.trim())
  if (!match) return value
  const [, sign, whole, fraction] = match
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, style.group)
  return `${sign}${grouped}${fraction ? style.decimal + fraction : ''} ${style.currency}`
}

function decimalsOf(value: string) {
  return value.split('.')[1]?.length ?? 0
}

function toUnits(value: string, scale: number): bigint {
  const negative = value.startsWith('-')
  const [whole, fraction = ''] = value.replace('-', '').split('.')
  const units = BigInt(whole + fraction.padEnd(scale, '0'))
  return negative ? -units : units
}

// Exact decimal subtraction, e.g. gross minus net, without going through a float.
export function subtractMoney(a: string, b: string): string {
  const scale = Math.max(decimalsOf(a), decimalsOf(b))
  const result = toUnits(a, scale) - toUnits(b, scale)
  const sign = result < 0n ? '-' : ''
  const digits = (result < 0n ? -result : result).toString().padStart(scale + 1, '0')
  return scale === 0 ? `${sign}${digits}` : `${sign}${digits.slice(0, -scale)}.${digits.slice(-scale)}`
}

export function shareOf(part: string, total: string): number {
  const ratio = Number(part) / Number(total)
  return Number.isFinite(ratio) ? Math.min(100, Math.max(0, ratio * 100)) : 0
}

export function formatRate(rate: string): string {
  const value = Number(rate)
  return Number.isFinite(value) ? `${Number((value * 100).toFixed(6))}%` : rate
}

export function addMoney(a: string, b: string): string {
  return subtractMoney(a, b.startsWith('-') ? b.slice(1) : `-${b}`)
}
