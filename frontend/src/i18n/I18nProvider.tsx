import { useEffect, useMemo, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import { I18nContext } from './context'
import { getLanguage, setLanguage, subscribeToLanguage } from './languageStore'
import { buildI18n } from './translate'

export default function I18nProvider({ children }: { children: ReactNode }) {
  const language = useSyncExternalStore(subscribeToLanguage, getLanguage)
  const value = useMemo(() => buildI18n(language, setLanguage, getLanguage), [language])

  useEffect(() => {
    document.documentElement.lang = value.language
    document.documentElement.dir = value.dir
  }, [value])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}
