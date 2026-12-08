import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { createApiClient } from '../api'
import { readSession } from './session'
import type { Session } from './session'

const SESSION_ENDED = 'Your session has ended. Please sign in again.'
const MAX_TIMEOUT_MS = 2_147_483_647

// The token is kept in memory only, so reloading the page signs the user out.
export function useSession() {
  const navigate = useNavigate()
  const [session, setSession] = useState<Session | null>(null)
  const [message, setMessage] = useState('')

  const endSession = useCallback((reason = SESSION_ENDED) => {
    setSession(null)
    setMessage(reason)
    navigate('/login', { replace: true })
  }, [navigate])

  const api = useMemo(
    () => createApiClient(() => session?.token ?? null, () => endSession()),
    [session, endSession],
  )

  useEffect(() => {
    if (!session?.expiresAt) return
    const delay = Math.max(0, session.expiresAt - Date.now())
    const timer = window.setTimeout(() => endSession(), Math.min(delay, MAX_TIMEOUT_MS))
    return () => window.clearTimeout(timer)
  }, [session, endSession])

  async function signIn(email: string, password: string): Promise<boolean> {
    setMessage('')
    try {
      const response = await api.login(email, password)
      const next = readSession(response.token, email)
      if (!next) {
        setSession(null)
        setMessage('Your session is invalid or expired. Please sign in again.')
        return false
      }
      setSession(next)
      navigate('/app', { replace: true })
      return true
    } catch {
      setSession(null)
      setMessage('Unable to sign in. Please check your details and try again.')
      return false
    }
  }

  async function signOut() {
    try {
      await api.logout()
      endSession()
    } catch {
      endSession('Signed out on this device. The server could not confirm session invalidation.')
    }
  }

  return { session, api, message, signIn, signOut, endSession }
}
