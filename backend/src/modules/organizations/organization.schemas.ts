import { z } from 'zod'

export const createOrganizationSchema = z.object({ name: z.string().trim().min(2).max(255) })
export const updateOrganizationSchema = z.object({ name: z.string().trim().min(2).max(255) }).strict()
export const changeRoleSchema = z.object({ role: z.enum(['admin', 'member']) })
export const inviteSchema = z.object({ email: z.string().trim().email().max(255), role: z.enum(['admin', 'member']).default('member') })
export const acceptInvitationSchema = z.object({ token: z.string().trim().min(32).max(128) })
