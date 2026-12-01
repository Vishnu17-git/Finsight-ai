const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || '/api/v1'

type ApiResponse<T> = {
  success: boolean
  data?: T
  error?: { code?: string; message?: string }
}

export type AuthTokens = { accessToken: string; tokenType: 'Bearer'; expiresIn: number }
export type AuthUser = {
  id: string
  username: string
  email: string
  first_name: string
  last_name: string
  status: 'active' | 'inactive' | 'suspended'
}
export type AuthResult = { user: AuthUser; tokens: AuthTokens }

async function request<T>(path: string, body?: unknown, accessToken?: string): Promise<T> {
  const response = await fetch(`${apiBaseUrl}/auth${path}`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })

  if (response.status === 204) return undefined as T

  const payload = await response.json() as ApiResponse<T>
  if (!response.ok || !payload.success || payload.data === undefined) {
    throw new Error(payload.error?.message ?? 'The request could not be completed.')
  }
  return payload.data
}

export function signIn(email: string, password: string) {
  return request<AuthResult>('/login', { email, password })
}

export function signUp(input: {
  username: string
  email: string
  firstName: string
  lastName: string
  password: string
}) {
  return request<AuthResult>('/signup', input)
}

export function requestPasswordReset(email: string) {
  return request<{ message: string; resetToken?: string }>('/forgot-password', { email })
}

export function resetPassword(token: string, password: string) {
  return request<{ message: string }>('/reset-password', { token, password })
}

let refreshInFlight: Promise<AuthTokens | null> | null = null

export function refreshAccessToken(): Promise<AuthTokens | null> {
  if (!refreshInFlight) {
    refreshInFlight = request<{ tokens: AuthTokens }>('/refresh')
      .then(({ tokens }) => tokens)
      .catch(() => null)
      .finally(() => { refreshInFlight = null })
  }
  return refreshInFlight
}

export function signOut() {
  return request<void>('/logout')
}
