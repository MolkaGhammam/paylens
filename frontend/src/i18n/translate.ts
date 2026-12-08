import { formatDay, formatMonth } from '../dates'
import { formatMoney } from '../money'
import type { MoneyStyle } from '../money'
import ar from './ar.json'
import en from './en.json'
import fr from './fr.json'

export type Language = 'en' | 'fr' | 'ar'
type Dictionary = { [key: string]: string | Dictionary }
type Params = Record<string, string | number>

export const LANGUAGES: { code: Language; name: string; short: string }[] = [
  { code: 'en', name: 'English', short: 'EN' },
  { code: 'fr', name: 'Français', short: 'FR' },
  { code: 'ar', name: 'العربية', short: 'ع' },
]

export const dictionaries: Record<Language, Dictionary> = { en, fr, ar }

// Arabic keeps Western digits (latn), as on Tunisian payslips.
const LOCALES: Record<Language, string> = { en: 'en-GB', fr: 'fr-FR', ar: 'ar-TN-u-nu-latn' }

const MONEY: Record<Language, Omit<MoneyStyle, 'currency'>> = {
  en: { group: ',', decimal: '.' },
  fr: { group: ' ', decimal: ',' },
  ar: { group: ',', decimal: '.' },
}

export const STORAGE_KEY = 'paylens.language'

export function isLanguage(value: unknown): value is Language {
  return value === 'en' || value === 'fr' || value === 'ar'
}

function lookup(dictionary: Dictionary, key: string): string | Dictionary | undefined {
  let node: string | Dictionary | undefined = dictionary
  for (const part of key.split('.')) {
    if (typeof node !== 'object' || node === null) return undefined
    node = node[part]
  }
  return node
}

function interpolate(template: string, params: Params = {}) {
  return template.replace(/\{(\w+)\}/g, (match, name: string) => (name in params ? String(params[name]) : match))
}

export function translate(language: Language, key: string, params?: Params): string {
  for (const dictionary of [dictionaries[language], dictionaries.en]) {
    let entry = lookup(dictionary, key)
    if (typeof entry === 'object' && params && typeof params.count === 'number') {
      const form = new Intl.PluralRules(LOCALES[language]).select(params.count)
      entry = entry[form] ?? entry.other
    }
    if (typeof entry === 'string') return interpolate(entry, params)
  }
  return key
}

export function initialLanguage(): Language {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (isLanguage(stored)) return stored
  } catch {
    // Storage can be unavailable (private mode); the browser language is enough.
  }
  const browser = typeof navigator === 'undefined' ? '' : navigator.language.slice(0, 2)
  return isLanguage(browser) ? browser : 'en'
}

export type I18n = {
  language: Language
  setLanguage: (language: Language) => void
  /** Current language, readable at any time without causing a re-render (e.g. for API requests). */
  getLanguage: () => Language
  dir: 'ltr' | 'rtl'
  t: (key: string, params?: Params) => string
  money: (value: string) => string
  moneyStyle: MoneyStyle
  month: (period: string) => string
  day: (timestamp: string) => string
}

export function buildI18n(
  language: Language,
  setLanguage: (language: Language) => void,
  getLanguage: () => Language = () => language,
): I18n {
  const t = (key: string, params?: Params) => translate(language, key, params)
  const moneyStyle = { ...MONEY[language], currency: t('money.currency') }
  return {
    language,
    setLanguage,
    getLanguage,
    dir: language === 'ar' ? 'rtl' : 'ltr',
    t,
    moneyStyle,
    money: (amount: string) => formatMoney(amount, moneyStyle),
    month: (period: string) => formatMonth(period, LOCALES[language]),
    day: (timestamp: string) => formatDay(timestamp, LOCALES[language]),
  }
}
