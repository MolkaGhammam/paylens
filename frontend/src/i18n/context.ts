import { createContext, useContext } from 'react'
import { buildI18n } from './translate'
import type { I18n } from './translate'

// Without a provider (for example a component rendered on its own), everything is in English.
export const I18nContext = createContext<I18n>(buildI18n('en', () => {}))

export function useI18n(): I18n {
  return useContext(I18nContext)
}
