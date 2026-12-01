import { createContext } from 'react'
import type { AuthTokens } from '../api/auth.api'

export type AuthContextValue = {
  accessToken: string | null
  isCheckingSession: boolean
  establishSession: (tokens: AuthTokens) => void
  endSession: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
