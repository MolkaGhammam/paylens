import { STORAGE_KEY, initialLanguage } from './translate'
import type { Language } from './translate'

// The chosen language lives outside React so that API requests can read it at any time;
// components subscribe to it with useSyncExternalStore.
let current: Language = initialLanguage()
const listeners = new Set<() => void>()

export function getLanguage(): Language {
  return current
}

export function setLanguage(next: Language) {
  if (next === current) return
  current = next
  try {
    window.localStorage.setItem(STORAGE_KEY, next)
  } catch {
    // The choice still applies for this visit.
  }
  listeners.forEach((listener) => listener())
}

export function subscribeToLanguage(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
