# Phase 02 — Organizations & User Management

## Goal
Allow authenticated users to create and manage organizations, collaborate through invitations, and administer members with organization scoped permissions.

## Scope
- Create and update an organization; list organizations the signed in user belongs to.
- Create, list, accept, and revoke email invitations. Acceptance requires a signed in account with the invited email.
- List members, change member roles, and remove members.
- Enforce active membership on every organization scoped operation. Owners/admins manage settings; only owners create, list, and revoke invitations, change member roles, or remove other members. Members can view organization and member lists and leave voluntarily.
- Record auditable organization and membership events without storing invitation secrets.
- Add an organization management page to the authenticated application.

## Data and security
The existing `organizations` and `organization_members` tables in `20261201000000_auth_tables` are retained. Invitations and audits use `organization_invites` and `audit_logs`. Invite tokens are generated with cryptographic randomness; only SHA-256 hashes are stored in the `token` field. Email matching is case-insensitive. Database operations use bound parameters and transactions for multi-row changes. Organization identifiers from clients never imply access.

## API
Under `/api/v1/organizations`: `GET`, `POST`, `GET /:organizationId`, `PATCH /:organizationId`, `GET /:organizationId/members`, `PATCH /:organizationId/members/:userId`, `DELETE /:organizationId/members/:userId`, `GET|POST /:organizationId/invitations`, `DELETE /:organizationId/invitations/:invitationId`, and `POST /invitations/accept`.

Responses use the existing `{ success, data | error }` envelope. All routes require the existing bearer-token middleware. Invitation acceptance also requires the invitation email to match the authenticated user's email.

## Out of scope
Accounts, transactions, dashboard data, billing, external email delivery, and organization deletion/ownership transfer.

## Acceptance criteria
- A user can create an organization and becomes its owner atomically.
- Members can only read or mutate data for organizations where they are active members.
- Role changes, removals, invite creation/revocation, and acceptance are authorized and audited.
- Last owner cannot be demoted or removed; members cannot grant themselves elevated roles.
- Invalid inputs return validation errors; known authorization/not-found/conflict errors have stable status and codes.
- UI supports organization creation, switching/listing, member management, and invitations, with loading/error/empty states.
- Tests and type/build checks pass where supported by the repository.
