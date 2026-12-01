import { createHash, randomBytes, randomUUID } from 'node:crypto'
import type { PoolClient } from 'pg'
import { database } from '../../config/database.js'
import * as repository from './organization.repository.js'

export class OrganizationError extends Error {
  constructor(readonly code: string, message: string, readonly status: number) { super(message) }
}
const deny = () => new OrganizationError('ORGANIZATION_NOT_FOUND', 'Organization not found.', 404)
const hash = (token: string) => createHash('sha256').update(token).digest('hex')
const slugBase = (name: string) => name.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 180) || 'organization'
async function access(orgId: string, userId: string, allowed: string[]) {
  const role = await repository.getAccess(orgId, userId)
  if (!role || !allowed.includes(role)) throw deny()
  return role
}
async function audit(client: PoolClient, ...args: Parameters<typeof repository.audit> extends [unknown, ...infer R] ? R : never) {
  await repository.audit(client, ...args)
}

export const listOrganizations = (userId: string) => repository.listForUser(userId)

export async function createOrganization(userId: string, name: string) {
  const client = await database.connect()
  try {
    await client.query('BEGIN')
    const slug = `${slugBase(name)}-${randomUUID().slice(0, 8)}`
    const created = await client.query('INSERT INTO organizations (name, slug, created_by) VALUES ($1, $2, $3) RETURNING id, name, slug, status', [name, slug, userId])
    const org = created.rows[0]
    if (!org) throw new Error('Organization insert returned no row.')
    await client.query("INSERT INTO organization_members (user_id, organization_id, role, status) VALUES ($1, $2, 'owner', 'active')", [userId, org.id])
    await audit(client, org.id, userId, 'organization.created', userId)
    await client.query('COMMIT')
    return { ...org, role: 'owner' }
  } catch (error) { await client.query('ROLLBACK'); throw error } finally { client.release() }
}

export async function getOrganization(orgId: string, userId: string) {
  const role = await access(orgId, userId, ['owner', 'admin', 'member'])
  const result = await database.query('SELECT id, name, slug, status, created_at FROM organizations WHERE id = $1 AND status = \'active\'', [orgId])
  if (!result.rows[0]) throw deny()
  return { ...result.rows[0], role }
}

export async function updateOrganization(orgId: string, userId: string, name: string) {
  await access(orgId, userId, ['owner', 'admin'])
  const result = await database.query("UPDATE organizations SET name = $1, updated_at = NOW() WHERE id = $2 AND status = 'active' RETURNING id, name, slug, status", [name, orgId])
  if (!result.rows[0]) throw deny()
  return result.rows[0]
}

export async function members(orgId: string, userId: string) {
  await access(orgId, userId, ['owner', 'admin', 'member'])
  return repository.listMembers(orgId)
}

export async function changeMemberRole(orgId: string, actorId: string, targetId: string, role: 'admin' | 'member') {
  await access(orgId, actorId, ['owner'])
  if (actorId === targetId) throw new OrganizationError('INVALID_ROLE_CHANGE', 'You cannot change your own role.', 409)
  const result = await database.connect()
  try {
    await result.query('BEGIN')
    const changed = await result.query("UPDATE organization_members SET role = $1, updated_at = NOW() WHERE organization_id = $2 AND user_id = $3 AND status = 'active' AND role <> 'owner' RETURNING user_id", [role, orgId, targetId])
    if (!changed.rows[0]) throw new OrganizationError('MEMBER_NOT_FOUND', 'Organization member not found.', 404)
    await audit(result, orgId, actorId, 'membership.role_changed', targetId, { role })
    await result.query('COMMIT')
  } catch (error) { await result.query('ROLLBACK'); throw error } finally { result.release() }
}

export async function removeMember(orgId: string, actorId: string, targetId: string) {
  const actorRole = await access(orgId, actorId, ['owner', 'admin', 'member'])
  if (actorId !== targetId && actorRole !== 'owner') throw deny()
  const client = await database.connect()
  try {
    await client.query('BEGIN')
    await client.query('SELECT id FROM organizations WHERE id = $1 FOR UPDATE', [orgId])
    const target = await client.query<{ role: string }>("SELECT role FROM organization_members WHERE organization_id = $1 AND user_id = $2 AND status = 'active' FOR UPDATE", [orgId, targetId])
    if (!target.rows[0]) throw new OrganizationError('MEMBER_NOT_FOUND', 'Organization member not found.', 404)
    if (target.rows[0].role === 'owner') {
      const owners = await client.query<{ count: string }>("SELECT count(*) FROM organization_members WHERE organization_id = $1 AND role = 'owner' AND status = 'active'", [orgId])
      if (Number(owners.rows[0]?.count) <= 1) throw new OrganizationError('LAST_OWNER', 'The last owner cannot leave or be removed.', 409)
    }
    await client.query("UPDATE organization_members SET status = 'inactive', updated_at = NOW() WHERE organization_id = $1 AND user_id = $2", [orgId, targetId])
    await audit(client, orgId, actorId, 'membership.removed', targetId)
    await client.query('COMMIT')
  } catch (error) { await client.query('ROLLBACK'); throw error } finally { client.release() }
}

export async function invitations(orgId: string, userId: string) {
  await access(orgId, userId, ['owner'])
  const result = await database.query("SELECT id, email, role, expires_at, created_at FROM organization_invites WHERE organization_id = $1 AND status = 'PENDING' AND expires_at > NOW() ORDER BY created_at DESC", [orgId])
  return result.rows
}

export async function invite(orgId: string, actorId: string, email: string, role: 'admin' | 'member') {
  await access(orgId, actorId, ['owner'])
  const token = randomBytes(32).toString('base64url')
  const client = await database.connect()
  try {
    await client.query('BEGIN')
    const existing = await client.query("SELECT 1 FROM organization_members m JOIN users u ON u.id = m.user_id WHERE m.organization_id = $1 AND lower(u.email) = lower($2) AND m.status = 'active'", [orgId, email])
    if (existing.rowCount) throw new OrganizationError('ALREADY_MEMBER', 'This user is already an organization member.', 409)
    const created = await client.query("INSERT INTO organization_invites (organization_id, email, role, token, invited_by, expires_at) VALUES ($1, lower($2), $3, $4, $5, NOW() + INTERVAL '7 days') RETURNING id, email, role, expires_at", [orgId, email, role, hash(token), actorId])
    await audit(client, orgId, actorId, 'invitation.created', null, { email: email.toLowerCase(), role })
    await client.query('COMMIT')
    return { ...created.rows[0], token }
  } catch (error) { await client.query('ROLLBACK'); throw error } finally { client.release() }
}

export async function revokeInvitation(orgId: string, actorId: string, invitationId: string) {
  await access(orgId, actorId, ['owner'])
  const client = await database.connect()
  try {
    await client.query('BEGIN')
    const revoked = await client.query("UPDATE organization_invites SET status = 'REVOKED', updated_at = NOW() WHERE id = $1 AND organization_id = $2 AND status = 'PENDING' RETURNING id", [invitationId, orgId])
    if (!revoked.rows[0]) throw new OrganizationError('INVITATION_NOT_FOUND', 'Invitation not found.', 404)
    await audit(client, orgId, actorId, 'invitation.revoked', null, { invitationId })
    await client.query('COMMIT')
  } catch (error) { await client.query('ROLLBACK'); throw error } finally { client.release() }
}

export async function acceptInvitation(userId: string, token: string) {
  const client = await database.connect()
  try {
    await client.query('BEGIN')
    const found = await client.query<{ id: string; organization_id: string; email: string; role: string }>(
      `SELECT id, organization_id, email, role, status, expires_at
       FROM organization_invites WHERE token = $1 FOR UPDATE`, [hash(token)],
    )
    const invitation = found.rows[0]
    if (!invitation) throw new OrganizationError('INVALID_INVITATION', 'Invitation token was not recognized. Check that you copied the full token from the current invitation.', 400)
    const activeInvitation = await client.query<{ id: string }>(
      "SELECT id FROM organization_invites WHERE id = $1 AND status = 'PENDING' AND expires_at > NOW()",
      [invitation.id],
    )
    if (!activeInvitation.rows[0]) throw new OrganizationError('INVITATION_UNAVAILABLE', 'This invitation has expired, was revoked, or has already been accepted.', 400)
    const user = await client.query<{ email: string; status: string }>('SELECT email, status FROM users WHERE id = $1', [userId])
    if (user.rows[0]?.status !== 'active') throw new OrganizationError('ACCOUNT_UNAVAILABLE', 'This account is unavailable.', 403)
    if (user.rows[0].email.toLowerCase() !== invitation.email.toLowerCase()) {
      throw new OrganizationError('INVITATION_EMAIL_MISMATCH', 'Sign in with the account whose email address received this invitation.', 403)
    }
    await client.query("INSERT INTO organization_members (user_id, organization_id, role, status) VALUES ($1, $2, $3, 'active') ON CONFLICT (user_id, organization_id) DO UPDATE SET role = EXCLUDED.role, status = 'active', joined_at = NOW(), updated_at = NOW()", [userId, invitation.organization_id, invitation.role])
    await client.query("UPDATE organization_invites SET status = 'ACCEPTED', accepted_at = NOW(), updated_at = NOW() WHERE id = $1", [invitation.id])
    await audit(client, invitation.organization_id, userId, 'invitation.accepted', userId, { invitationId: invitation.id, role: invitation.role })
    await client.query('COMMIT')
    return { organizationId: invitation.organization_id, role: invitation.role }
  } catch (error) { await client.query('ROLLBACK'); throw error } finally { client.release() }
}
