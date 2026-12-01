import { createHash, randomBytes, randomUUID } from 'node:crypto'
import bcrypt from 'bcryptjs'
import jwt, { type JwtPayload } from 'jsonwebtoken'
import type { PoolClient, QueryResultRow } from 'pg'
import { database } from '../../config/database.js'
import { env } from '../../config/env.js'

type User = {
  id: string
  username: string
  email: string
  first_name: string
  last_name: string
  password_hash: string
  status: 'active' | 'inactive' | 'suspended'
}

type PublicUser = Omit<User, 'password_hash'>
export type AuthTokens = { accessToken: string; refreshToken: string; tokenType: 'Bearer'; expiresIn: number }
const accessLifetimeSeconds = 15 * 60
const refreshLifetimeSeconds = 30 * 24 * 60 * 60

export class AuthError extends Error {
  constructor(readonly code: string, message: string, readonly status: number) {
    super(message)
  }
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

function publicUser(user: User): PublicUser {
  const { password_hash: _passwordHash, ...safeUser } = user
  return safeUser
}

function issueTokens(userId: string, refreshId = randomUUID()): AuthTokens & { refreshId: string } {
  const accessToken = jwt.sign({ type: 'access' }, env.JWT_ACCESS_SECRET, {
    subject: userId,
    expiresIn: accessLifetimeSeconds,
    issuer: 'finsight-api',
    audience: 'finsight-client',
  })
  const refreshToken = jwt.sign({ type: 'refresh' }, env.JWT_REFRESH_SECRET, {
    subject: userId,
    jwtid: refreshId,
    expiresIn: refreshLifetimeSeconds,
    issuer: 'finsight-api',
    audience: 'finsight-client',
  })
  return { accessToken, refreshToken, tokenType: 'Bearer', expiresIn: accessLifetimeSeconds, refreshId }
}

async function addRefreshToken(client: PoolClient, userId: string, id: string, token: string): Promise<void> {
  const decoded = jwt.decode(token) as JwtPayload
  const expiresAt = new Date((decoded.exp ?? 0) * 1000)
  await client.query(
    'INSERT INTO refresh_tokens (id, user_id, token_hash, expires_at) VALUES ($1, $2, $3, $4)',
    [id, userId, hashToken(token), expiresAt],
  )
}

export async function signup(input: {
  username: string; email: string; firstName: string; lastName: string; password: string
}): Promise<{ user: PublicUser; tokens: AuthTokens }> {
  const passwordHash = await bcrypt.hash(input.password, 12)
  const client = await database.connect()
  try {
    await client.query('BEGIN')
    const inserted = await client.query<User>(
      `INSERT INTO users (username, email, first_name, last_name, password_hash)
       VALUES ($1, lower($2), $3, $4, $5)
       RETURNING id, username, email, first_name, last_name, password_hash, status`,
      [input.username, input.email, input.firstName, input.lastName, passwordHash],
    )
    const user = inserted.rows[0]
    if (!user) throw new Error('User insert returned no row.')
    const tokens = issueTokens(user.id)
    await addRefreshToken(client, user.id, tokens.refreshId, tokens.refreshToken)
    await client.query('COMMIT')
    const { refreshId: _refreshId, ...publicTokens } = tokens
    return { user: publicUser(user), tokens: publicTokens }
  } catch (error) {
    await client.query('ROLLBACK')
    if (isUniqueViolation(error)) throw new AuthError('EMAIL_ALREADY_REGISTERED', 'An account with this email already exists.', 409)
    throw error
  } finally {
    client.release()
  }
}

function isUniqueViolation(error: unknown): error is QueryResultRow & { code: string } {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === '23505'
}

export async function login(email: string, password: string): Promise<{ user: PublicUser; tokens: AuthTokens }> {
  const result = await database.query<User>(
    `SELECT id, username, email, first_name, last_name, password_hash, status
     FROM users WHERE email = lower($1) LIMIT 1`, [email],
  )
  const user = result.rows[0]
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    throw new AuthError('INVALID_CREDENTIALS', 'Email or password is incorrect.', 401)
  }
  if (user.status !== 'active') throw new AuthError('ACCOUNT_UNAVAILABLE', 'This account is unavailable.', 403)
  const client = await database.connect()
  try {
    await client.query('BEGIN')
    const tokens = issueTokens(user.id)
    await addRefreshToken(client, user.id, tokens.refreshId, tokens.refreshToken)
    await client.query('COMMIT')
    const { refreshId: _refreshId, ...publicTokens } = tokens
    return { user: publicUser(user), tokens: publicTokens }
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

function verifiedRefreshToken(token: string): JwtPayload {
  try {
    const payload = jwt.verify(token, env.JWT_REFRESH_SECRET, {
      issuer: 'finsight-api', audience: 'finsight-client', algorithms: ['HS256'],
    })
    if (typeof payload === 'string' || payload.type !== 'refresh' || !payload.sub || !payload.jti) throw new Error('Invalid token claims')
    return payload
  } catch {
    throw new AuthError('INVALID_REFRESH_TOKEN', 'The refresh token is invalid or expired.', 401)
  }
}

export async function refresh(token: string): Promise<AuthTokens> {
  const payload = verifiedRefreshToken(token)
  const userId = payload.sub as string
  const client = await database.connect()
  try {
    await client.query('BEGIN')
    const userResult = await client.query<{ status: string }>('SELECT status FROM users WHERE id = $1 FOR UPDATE', [userId])
    const user = userResult.rows[0]
    if (!user || user.status !== 'active') throw new AuthError('ACCOUNT_UNAVAILABLE', 'This account is unavailable.', 403)
    const revoked = await client.query(
      `UPDATE refresh_tokens SET revoked_at = NOW()
       WHERE id = $1 AND user_id = $2 AND token_hash = $3 AND revoked_at IS NULL AND expires_at > NOW()
       RETURNING id`, [payload.jti, userId, hashToken(token)],
    )
    if (revoked.rowCount !== 1) throw new AuthError('INVALID_REFRESH_TOKEN', 'The refresh token is invalid or expired.', 401)
    const tokens = issueTokens(userId)
    await addRefreshToken(client, userId, tokens.refreshId, tokens.refreshToken)
    await client.query('COMMIT')
    const { refreshId: _refreshId, ...publicTokens } = tokens
    return publicTokens
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

export async function logout(token: string): Promise<void> {
  let payload: JwtPayload
  try {
    payload = verifiedRefreshToken(token)
  } catch {
    return
  }
  await database.query(
    `UPDATE refresh_tokens SET revoked_at = NOW()
     WHERE id = $1 AND user_id = $2 AND token_hash = $3 AND revoked_at IS NULL`,
    [payload.jti, payload.sub, hashToken(token)],
  )
}

export async function requestPasswordReset(email: string): Promise<string | undefined> {
  const userResult = await database.query<{ id: string }>(
    `SELECT id FROM users WHERE email = lower($1) AND status = 'active' LIMIT 1`, [email],
  )
  const userId = userResult.rows[0]?.id
  if (!userId) return undefined

  const token = randomBytes(32).toString('base64url')
  await database.query(
    'UPDATE password_reset_tokens SET used_at = NOW() WHERE user_id = $1 AND used_at IS NULL',
    [userId],
  )
  await database.query(
    `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
     VALUES ($1, $2, NOW() + INTERVAL '30 minutes')`, [userId, hashToken(token)],
  )
  // The caller may expose this only behind the explicit development-only opt-in.
  return token
}

export async function resetPassword(token: string, password: string): Promise<void> {
  const passwordHash = await bcrypt.hash(password, 12)
  const client = await database.connect()
  try {
    await client.query('BEGIN')
    const resetResult = await client.query<{ user_id: string }>(
      `UPDATE password_reset_tokens SET used_at = NOW()
       WHERE token_hash = $1 AND used_at IS NULL AND expires_at > NOW()
       RETURNING user_id`, [hashToken(token)],
    )
    const reset = resetResult.rows[0]
    if (!reset) throw new AuthError('INVALID_RESET_TOKEN', 'The password reset token is invalid or expired.', 400)
    await client.query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [passwordHash, reset.user_id])
    await client.query(
      'UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL', [reset.user_id],
    )
    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}
