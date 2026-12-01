import assert from 'node:assert/strict'
import test from 'node:test'
import { acceptInvitationSchema, changeRoleSchema, createOrganizationSchema, inviteSchema } from './organization.schemas.ts'

test('organization names are trimmed and bounded', () => {
  assert.equal(createOrganizationSchema.parse({ name: '  Northstar  ' }).name, 'Northstar')
  assert.equal(createOrganizationSchema.safeParse({ name: 'x' }).success, false)
})

test('invitations accept only member or admin roles and valid email addresses', () => {
  assert.equal(inviteSchema.parse({ email: 'person@example.com' }).role, 'member')
  assert.equal(inviteSchema.safeParse({ email: 'bad', role: 'owner' }).success, false)
  assert.equal(changeRoleSchema.safeParse({ role: 'owner' }).success, false)
})

test('invitation acceptance requires a sufficiently long opaque token', () => {
  assert.equal(acceptInvitationSchema.safeParse({ token: 'x'.repeat(32) }).success, true)
  assert.equal(acceptInvitationSchema.parse({ token: `  ${'x'.repeat(32)}  ` }).token, 'x'.repeat(32))
  assert.equal(acceptInvitationSchema.safeParse({ token: 'short' }).success, false)
})
