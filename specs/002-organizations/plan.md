# Phase 02 Implementation Plan

1. **Database:** Map existing user/organization/membership tables in Prisma; preserve existing table definitions. Add invitation and audit tables/indexes in an additive migration.
2. **Backend data layer:** Add repository queries with explicit membership predicates and transactional writes.
3. **Backend service/API:** Add business rules, controllers, authenticated routes, Zod validation, and stable errors.
4. **Backend tests:** Cover permissions, membership isolation, role constraints, invite lifecycle, and audit events.
5. **Frontend:** Add organization management page and accessible forms/member list.
6. **API integration:** Connect UI to authenticated organization endpoints and display server states.
7. **Integration/authorization tests:** Verify route behavior and cross-tenant denial; run backend and frontend checks.

## Existing architecture
Backend uses Express route → controller → service → repository and parameterized `pg` queries. Authentication is `requireAuth` and exposes JWT claims at `response.locals.user`. Validation is Zod via `validateBody`; errors are centralized. Frontend is React Router with an authenticated `AppLayout` and auth token context. No organizations feature exists yet.

## Database inspection
The Prisma schema initially declared no models. Live PostgreSQL catalog inspection confirmed `users`, `organizations`, `organization_members`, `refresh_tokens`, and `password_reset_tokens`; the existing auth migration defines their columns. Existing organization tables are mapped, not recreated. The new migration adds only invitations and audit logs.
