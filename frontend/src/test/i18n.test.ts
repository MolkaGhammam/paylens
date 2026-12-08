/// <reference types="node" />
import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { dictionaries, translate } from '../i18n'
import type { Language } from '../i18n'
import { formatMonth } from '../dates'
import { formatMoney } from '../money'

type Node = string | { [key: string]: Node }
const PLURAL_FORMS = new Set(['zero', 'one', 'two', 'few', 'many', 'other'])

// Flattens a dictionary to dotted keys. A plural group ({ one, other, ... }) counts as one key.
function keys(node: Node, prefix = ''): string[] {
  if (typeof node === 'string') return [prefix]
  const children = Object.keys(node)
  if (children.length && children.every((child) => PLURAL_FORMS.has(child))) {
    expect(children, `${prefix} needs an "other" form`).toContain('other')
    return [prefix]
  }
  return children.flatMap((child) => keys(node[child], prefix ? `${prefix}.${child}` : child))
}

function placeholders(language: Language, key: string) {
  const text = translate(language, key, { count: 5 })
  return [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort()
}

function sourceFiles(directory: string): string[] {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name)
    if (statSync(path).isDirectory()) return name === 'test' ? [] : sourceFiles(path)
    return /\.tsx?$/.test(name) ? [path] : []
  })
}

describe('dictionaries', () => {
  const english = keys(dictionaries.en)

  it.each(['fr', 'ar'] as const)('%s has exactly the same keys as English', (language) => {
    const translated = keys(dictionaries[language])
    expect(english.filter((key) => !translated.includes(key)), 'missing keys').toEqual([])
    expect(translated.filter((key) => !english.includes(key)), 'unknown keys').toEqual([])
  })

  it.each(['fr', 'ar'] as const)('%s keeps the same placeholders as English', (language) => {
    for (const key of english) {
      expect(placeholders(language, key), key).toEqual(placeholders('en', key))
    }
  })

  it('has an English entry for every key the code asks for', () => {
    const used = sourceFiles(resolve(process.cwd(), 'src')).flatMap((file) =>
      [...readFileSync(file, 'utf8').matchAll(/\bt\(\s*'([a-zA-Z.]+)'/g)].map((match) => match[1]),
    )
    expect(used.length).toBeGreaterThan(100)
    expect(used.filter((key) => !english.includes(key))).toEqual([])
  })
})

describe('translate', () => {
  it('fills placeholders and picks the plural form of each language', () => {
    expect(translate('en', 'shell.hello', { name: 'Amina' })).toBe('Hello, Amina')
    expect(translate('en', 'hr.peoplePaid', { count: 1 })).toBe('1 person paid')
    expect(translate('en', 'hr.peoplePaid', { count: 9 })).toBe('9 people paid')
    expect(translate('ar', 'hr.peoplePaid', { count: 2 })).toBe('صُرف أجر موظفَين')
    expect(translate('ar', 'hr.peoplePaid', { count: 9 })).toBe('صُرف أجر 9 موظفين')
    expect(translate('ar', 'hr.peoplePaid', { count: 11 })).toBe('صُرف أجر 11 موظفًا')
    expect(translate('fr', 'admin.roles.EMPLOYEE', { count: 7 })).toBe('7 salariés')
  })

  it('falls back to English, then to the key itself', () => {
    expect(translate('fr', 'missing.key')).toBe('missing.key')
  })
})

describe('numbers and months per language', () => {
  it('keeps Western digits and each language’s separators and currency', () => {
    expect(formatMoney('3000.00', { group: ',', decimal: '.', currency: 'TND' })).toBe('3,000.00 TND')
    expect(formatMoney('3000.00', { group: ' ', decimal: ',', currency: 'DT' })).toBe('3 000,00 DT')
    expect(formatMoney('3000.00', { group: ',', decimal: '.', currency: 'د.ت' })).toBe('3,000.00 د.ت')
  })

  it('names months in the chosen language with Western digits', () => {
    expect(formatMonth('2026-11', 'en-GB')).toBe('November 2026')
    expect(formatMonth('2026-11', 'fr-FR')).toBe('novembre 2026')
    const arabic = formatMonth('2026-11', 'ar-TN-u-nu-latn')
    expect(arabic).toContain('2026')
    expect(arabic).not.toMatch(/[٠-٩]/)
  })
})
