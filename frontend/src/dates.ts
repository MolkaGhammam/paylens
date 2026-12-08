const monthFormats = new Map<string, Intl.DateTimeFormat>()
const dayFormats = new Map<string, Intl.DateTimeFormat>()

function cached(cache: Map<string, Intl.DateTimeFormat>, locale: string, options: Intl.DateTimeFormatOptions) {
  let format = cache.get(locale)
  if (!format) {
    format = new Intl.DateTimeFormat(locale, options)
    cache.set(locale, format)
  }
  return format
}

// "2026-03" -> "March 2026" (or "mars 2026", "مارس 2026")
export function formatMonth(period: string, locale = 'en-GB'): string {
  const [year, month] = period.split('-').map(Number)
  if (!year || !month) return period
  return cached(monthFormats, locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(Date.UTC(year, month - 1, 1)),
  )
}

// ISO timestamp -> "8 Dec 2026"
export function formatDay(timestamp: string, locale = 'en-GB'): string {
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return timestamp
  return cached(dayFormats, locale, { day: 'numeric', month: 'short', year: 'numeric' }).format(date)
}

export function currentMonth(today = new Date()): string {
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`
}
