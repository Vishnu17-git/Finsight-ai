const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || '/api/v1'
type Organization = { id: string; name: string; slug: string; role: 'owner' | 'admin' | 'member' }
type Member = { id: string; username: string; email: string; first_name: string; last_name: string; role: 'owner' | 'admin' | 'member'; joined_at: string }
type Invitation = { id: string; email: string; role: 'admin' | 'member'; expires_at: string }
type ApiResult<T> = { success: boolean; data?: T; error?: { message?: string } }

async function request<T>(path: string, token: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch(`${apiBaseUrl}/organizations${path}`, {
    method, headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })
  if (response.status === 204) return undefined as T
  const result = await response.json() as ApiResult<T>
  if (!response.ok || !result.success || result.data === undefined) throw new Error(result.error?.message ?? 'Request could not be completed.')
  return result.data
}

export const listOrganizations = (token: string) => request<Organization[]>('', token)
export const createOrganization = (token: string, name: string) => request<Organization>('', token, 'POST', { name })
export const updateOrganization = (token: string, orgId: string, name: string) => request<Organization>(`/${orgId}`, token, 'PATCH', { name })
export const listMembers = (token: string, orgId: string) => request<Member[]>(`/${orgId}/members`, token)
export const listInvitations = (token: string, orgId: string) => request<Invitation[]>(`/${orgId}/invitations`, token)
export const createInvitation = (token: string, orgId: string, email: string, role: string) => request<Invitation & { token: string }>(`/${orgId}/invitations`, token, 'POST', { email, role })
export const removeMember = (token: string, orgId: string, memberId: string) => request<void>(`/${orgId}/members/${memberId}`, token, 'DELETE')
export const changeRole = (token: string, orgId: string, memberId: string, role: string) => request<void>(`/${orgId}/members/${memberId}`, token, 'PATCH', { role })
export const revokeInvitation = (token: string, orgId: string, id: string) => request<void>(`/${orgId}/invitations/${id}`, token, 'DELETE')
export const acceptInvitation = (token: string, inviteToken: string) => request<{ organizationId: string; role: string }>('/invitations/accept', token, 'POST', { token: inviteToken })
export type { Organization, Member, Invitation }
