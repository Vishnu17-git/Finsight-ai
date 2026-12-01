# Spec: FinSight AI Transactions — V1

## Objective

Deliver organization-scoped transaction management for the existing authenticated FinSight web app. Owners and admins can create, edit, cancel, categorize, tag, import, export, and transfer ledger records. Members can view records and lists. Amounts remain PostgreSQL `NUMERIC(20,4)` and decimal strings throughout the API and UI.

## Tech Stack and Existing Constraints

- Express 5 / TypeScript backend; repositories use parameterized PostgreSQL queries through `pg`.
- React 19 / TypeScript frontend; authenticated access token is available through `useAuth`.
- PostgreSQL schema is also represented in `backend/prisma/schema.prisma`; financial tables do not exist yet.
- Existing organization membership roles are `owner`, `admin`, and `member`; every organization identifier supplied to the API must be verified against active membership.
- No CSV parsing or multipart dependency is installed. Import uses a bounded `text/csv` body; export streams pages of rows as CSV.
- APIs are mounted below `/api/v1`; JSON responses follow `{ success, data }` and existing error middleware conventions.

## Requirements and Acceptance Criteria

1. Add transactions, categories, organization tags, tag assignments, import batches, and transaction revisions. Do not recreate accounts, users, or organization tables.
2. Use positive decimal amounts; transaction type and transfer direction communicate cash-flow direction. A transfer produces outgoing and incoming records atomically and requires active same-organization, same-currency accounts.
3. Every read and write validates active organization membership. Account, category, tag, import batch, and transaction references are constrained to that organization. Owners/admins mutate; members read.
4. Create, list, detail, update, and cancel transactions. Validate active account, matching currency, category type, status transitions, amount, date, tags, and text bounds. Updates/cancellations persist before/after JSONB revisions in the same transaction.
5. Filter and paginate in SQL; allowlist ordering fields. Support search, account/category/tag, type/status, date, and amount filters.
6. Categories support list/create/update/deactivation. Deactivation preserves transaction references. Default income/expense categories seed idempotently without overwriting customizations. Tags are reusable and unique per organization.
7. CSV import is limited to 5 MiB and 20,000 data rows, validates headers and every row, returns persisted batch counts plus row errors, and never treats date+amount alone as a duplicate. Duplicate policy requires a matching account/date/amount/currency/normalized merchant tuple or matching external reference. Valid records are inserted in bounded chunks; failed rows are reported.
8. CSV export applies authorized filters and streams bounded pages. Escape CSV values and neutralize spreadsheet formulas.
9. UI replaces sample transactions with API data and provides organization selection, summaries, search/filter/pagination, create/edit/cancel, transfer, category/tag selection, import results, export, empty/loading/error states.
10. Build, lint, typecheck, and requested tests pass. No real financial data or floating-point calculations are introduced.

## API Contract

All `/transactions` routes require a UUID `organizationId` query parameter and Bearer authentication; the server validates membership and role. Organization IDs are never accepted from mutation bodies.

- `GET /transactions`: filtered, sorted and paginated items plus pagination metadata and page summaries.
- `POST /transactions`: create a manual income/expense.
- `GET /transactions/:id`: organization-scoped detail, including tags.
- `PATCH /transactions/:id`: update permitted fields and append revision.
- `DELETE /transactions/:id`: transition to `CANCELLED`, preserving record and revision.
- `POST /transactions/transfers`: atomic paired transfer.
- `GET|POST /transactions/categories`; `PATCH|DELETE /transactions/categories/:id`.
- `GET|POST /transactions/tags`.
- `POST /transactions/import?accountId=...&fileName=...` with `text/csv` body; `GET /transactions/import/:batchId`.
- `GET /transactions/export`: CSV response with the list filters.

## Data Model

Enums: `transaction_type` (INCOME, EXPENSE, TRANSFER), `transaction_status` (PENDING, COMPLETED, CANCELLED), `transaction_source` (MANUAL, CSV, API), `category_type` (INCOME, EXPENSE), `transfer_direction` (OUTGOING, INCOMING), `import_status` (PROCESSING, COMPLETED, COMPLETED_WITH_ERRORS, FAILED). Financial amounts use `NUMERIC(20,4)`.

Tables: `transactions`, `categories`, `transaction_tags`, `transaction_tag_assignments`, `transaction_import_batches`, `transaction_revisions`. Each table carries `organization_id` where applicable, with composite uniqueness/FKs to prevent cross-tenant references. Existing `accounts`, `users`, and `organizations` are referenced, never recreated.

## Project Structure

- `backend/src/modules/transactions/`: routes, controller, service, repository, schemas, types, constants, CSV import/export helpers.
- `backend/prisma/schema.prisma` and timestamped migration: Prisma representation and additive SQL.
- `frontend/src/features/transactions/`: API client, types, page, form/dialog components.
- `specs/004-transactions/`: this spec, plan, and tracked task checklist.

## Code Style

```ts
const amount = z.string().regex(/^\d{1,16}(\.\d{1,4})?$/)
const result = await client.query(
  'SELECT id FROM accounts WHERE id = $1 AND organization_id = $2 AND status = $3',
  [accountId, organizationId, 'ACTIVE'],
)
```

Use strict TypeScript, Zod validation, parameterized SQL, decimal strings, explicit organization predicates, and small route/controller/service/repository layers. UI follows existing CSS tokens and accessible native controls.

## Testing Strategy

Add backend schema/logic tests where they can run without a database, plus transaction/API integration coverage for atomicity and tenant isolation where a test database is available. Frontend tests use existing project tooling if present; do not add a new test framework solely for this feature. Run backend typecheck, frontend lint/build, and relevant existing tests. The repository currently has no frontend test script and no configured database test harness.

## Boundaries

- Always: preserve history, use positive NUMERIC amounts, verify tenant ownership, validate imported records identically to manual records, retain row-level import errors, and escape CSV output.
- Ask first: new runtime dependencies, database reset, changes to completed auth/organization/account modules, cross-currency conversion, or financial balance mutation from ledger transactions.
- Never: recreate existing tables, infer an organization from an unverified request, parse money through JavaScript `Number`, discard failed import rows silently, or expose sample ledger data as live.

## Out of Scope (Deferred)

- Reconciliation against bank feeds and automatic categorization; no provider integration exists.
- Cross-currency transfers; rejected until exchange-rate and converted-amount semantics are specified.
- Background import jobs and resumable uploads; current bounded 5 MiB request can be processed synchronously.
- Dashboard, portfolio, analytics, alerts, fraud, risk, and AI features.

## Open Questions

- None blocking implementation. Import uses a 5 MiB synchronous CSV request and one selected account; format and limits are documented in the API/UI.
