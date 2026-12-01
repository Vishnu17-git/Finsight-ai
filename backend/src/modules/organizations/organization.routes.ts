import { Router } from 'express'
import { requireAuth } from '../../middleware/auth.middleware.js'
import { validateBody, validateParams } from '../../middleware/validation.middleware.js'
import { acceptInvitation, changeMemberRole, createInvitation, createOrganization, getOrganization, listInvitations, listMembers, listOrganizations, removeMember, revokeInvitation, updateOrganization } from './organization.controller.js'
import { acceptInvitationSchema, changeRoleSchema, createOrganizationSchema, inviteSchema, updateOrganizationSchema } from './organization.schemas.js'
import { z } from 'zod'

const organizationParams = z.object({ organizationId: z.string().uuid() })
const memberParams = organizationParams.extend({ userId: z.string().uuid() })
const invitationParams = organizationParams.extend({ invitationId: z.string().uuid() })
export const organizationRouter = Router()
organizationRouter.use(requireAuth)
organizationRouter.get('/', listOrganizations)
organizationRouter.post('/', validateBody(createOrganizationSchema), createOrganization)
organizationRouter.post('/invitations/accept', validateBody(acceptInvitationSchema), acceptInvitation)
organizationRouter.get('/:organizationId', validateParams(organizationParams), getOrganization)
organizationRouter.patch('/:organizationId', validateParams(organizationParams), validateBody(updateOrganizationSchema), updateOrganization)
organizationRouter.get('/:organizationId/members', validateParams(organizationParams), listMembers)
organizationRouter.patch('/:organizationId/members/:userId', validateParams(memberParams), validateBody(changeRoleSchema), changeMemberRole)
organizationRouter.delete('/:organizationId/members/:userId', validateParams(memberParams), removeMember)
organizationRouter.get('/:organizationId/invitations', validateParams(organizationParams), listInvitations)
organizationRouter.post('/:organizationId/invitations', validateParams(organizationParams), validateBody(inviteSchema), createInvitation)
organizationRouter.delete('/:organizationId/invitations/:invitationId', validateParams(invitationParams), revokeInvitation)
