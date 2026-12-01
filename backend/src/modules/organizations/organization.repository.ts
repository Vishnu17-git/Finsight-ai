import { database } from '../../config/database.js'

export async function listForUser(userId: string) {
  const result = await database.query(
    `SELECT o.id, o.name, o.slug, o.status, m.role, m.joined_at
     FROM organizations o JOIN organization_members m ON m.organization_id = o.id
     WHERE m.user_id = $1 AND m.status = 'active' AND o.status = 'active' ORDER BY o.name`, [userId],
  )
  return result.rows
}

export async function getAccess(organizationId: string, userId: string) {
  const result = await database.query<{ role: string }>(
    `SELECT m.role FROM organizations o JOIN organization_members m ON m.organization_id = o.id
     WHERE o.id = $1 AND o.status = 'active' AND m.user_id = $2 AND m.status = 'active'`, [organizationId, userId],
  )
  return result.rows[0]?.role
}

export async function listMembers(organizationId: string) {
  const result = await database.query(
    `SELECT u.id, u.username, u.email, u.first_name, u.last_name, m.role, m.joined_at
     FROM organization_members m JOIN users u ON u.id = m.user_id
     WHERE m.organization_id = $1 AND m.status = 'active' ORDER BY m.joined_at`, [organizationId],
  )
  return result.rows
}

export async function audit(client: { query: typeof database.query }, organizationId: string, actorId: string, action: string, targetUserId: string | null, metadata: object = {}) {
  await client.query(
    `INSERT INTO audit_logs (organization_id, user_id, action, entity_type, entity_id, description, metadata)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [organizationId, actorId, action, targetUserId ? 'user' : null, targetUserId, action, JSON.stringify(metadata)],
  )
}
