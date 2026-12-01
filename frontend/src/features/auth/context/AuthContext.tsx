import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { refreshAccessToken, signOut, type AuthTokens } from '../api/auth.api'
import { AuthContext } from './auth.context'
import type { AuthContextValue } from './auth.context'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthTokens | null>(null)
  const [isCheckingSession, setIsCheckingSession] = useState(true)

  useEffect(() => {
    let active = true
    refreshAccessToken().then((tokens) => {
      if (!active) return
      setSession(tokens)
      setIsCheckingSession(false)
    })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!session) return
    const refreshTimer = window.setTimeout(() => {
      refreshAccessToken().then(setSession)
    }, Math.max(30_000, (session.expiresIn - 60) * 1000))
    return () => window.clearTimeout(refreshTimer)
  }, [session])

  const value = useMemo<AuthContextValue>(() => ({
    accessToken: session?.accessToken ?? null,
    isCheckingSession,
    establishSession: (tokens) => setSession(tokens),
    endSession: async () => {
      try { await signOut() } finally { setSession(null) }
    },
  }), [session, isCheckingSession])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
