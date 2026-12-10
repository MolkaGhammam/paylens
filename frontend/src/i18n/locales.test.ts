import ar from './locales/ar.json'
import en from './locales/en.json'
import fr from './locales/fr.json'

function keysOf(value: unknown, prefix = ''): string[] {
  if (typeof value !== 'object' || value === null) return [prefix]
  return Object.entries(value).flatMap(([key, child]) => keysOf(child, prefix ? `${prefix}.${key}` : key))
}

describe('translation files', () => {
  const english = keysOf(en).sort()

  it('French has exactly the same keys as English', () => {
    expect(keysOf(fr).sort()).toEqual(english)
  })

  it('Arabic has exactly the same keys as English', () => {
    expect(keysOf(ar).sort()).toEqual(english)
  })

  it('has no empty text', () => {
    for (const file of [en, fr, ar]) {
      const values = JSON.stringify(file).match(/:\s*""/g)
      expect(values).toBeNull()
    }
  })
})
