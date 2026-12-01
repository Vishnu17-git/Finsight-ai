import type { RequestHandler } from 'express'
import * as service from './organization.service.js'

const userId = (response: Parameters<RequestHandler>[1]) => {
  const user = response.locals.user as { sub: string }
  return user.sub
}
const param = (request: Parameters<RequestHandler>[0], key: string) => {
  const value = request.params[key]
  return typeof value === 'string' ? value : ''
}

export const listOrganizations: RequestHandler = async (_request, response, next) => {
  try { response.json({ success: true, data: await service.listOrganizations(userId(response)) }) } catch (error) { next(error) }
}
export const createOrganization: RequestHandler = async (request, response, next) => {
  try { response.status(201).json({ success: true, data: await service.createOrganization(userId(response), request.body.name) }) } catch (error) { next(error) }
}
export const getOrganization: RequestHandler = async (request, response, next) => {
  try { response.json({ success: true, data: await service.getOrganization(param(request, 'organizationId'), userId(response)) }) } catch (error) { next(error) }
}
export const updateOrganization: RequestHandler = async (request, response, next) => {
  try { response.json({ success: true, data: await service.updateOrganization(param(request, 'organizationId'), userId(response), request.body.name) }) } catch (error) { next(error) }
}
export const listMembers: RequestHandler = async (request, response, next) => {
  try { response.json({ success: true, data: await service.members(param(request, 'organizationId'), userId(response)) }) } catch (error) { next(error) }
}
export const changeMemberRole: RequestHandler = async (request, response, next) => {
  try { await service.changeMemberRole(param(request, 'organizationId'), userId(response), param(request, 'userId'), request.body.role); response.status(204).end() } catch (error) { next(error) }
}
export const removeMember: RequestHandler = async (request, response, next) => {
  try { await service.removeMember(param(request, 'organizationId'), userId(response), param(request, 'userId')); response.status(204).end() } catch (error) { next(error) }
}
export const listInvitations: RequestHandler = async (request, response, next) => {
  try { response.json({ success: true, data: await service.invitations(param(request, 'organizationId'), userId(response)) }) } catch (error) { next(error) }
}
export const createInvitation: RequestHandler = async (request, response, next) => {
  try { response.status(201).json({ success: true, data: await service.invite(param(request, 'organizationId'), userId(response), request.body.email, request.body.role) }) } catch (error) { next(error) }
}
export const revokeInvitation: RequestHandler = async (request, response, next) => {
  try { await service.revokeInvitation(param(request, 'organizationId'), userId(response), param(request, 'invitationId')); response.status(204).end() } catch (error) { next(error) }
}
export const acceptInvitation: RequestHandler = async (request, response, next) => {
  try { response.json({ success: true, data: await service.acceptInvitation(userId(response), request.body.token) }) } catch (error) { next(error) }
}
