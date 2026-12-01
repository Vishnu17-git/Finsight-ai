# Plan: Phase 04 Transactions

## Capability Map and Build Order

| Capability | Responsibility | Depends on |
|---|---|---|
| ledger-core | Schema, tenant authorization, categories/tags, CRUD, filters, revisions | Existing auth, organizations, accounts |
| transfer | Atomic paired transfer creation | ledger-core |
| csv | Bounded CSV import, duplicate review, streamed export | ledger-core |
| ledger-ui | Organization-aware transaction table and mutation workflows | ledger-core, transfer, csv |

Build order: ledger-core → transfer and csv → ledger-ui → verification.

## Implementation Steps

1. Add six Prisma models/enums and additive SQL migration with tenant-safe composite constraints and indexes.
2. Add Zod contracts, organization authorization helpers, repositories, services, and routes for transactions/categories/tags. Record revisions atomically.
3. Implement paired transfers in one PostgreSQL transaction with row locks and same-currency validation.
4. Implement bounded CSV parser/import batch/error persistence and filter-aware paginated CSV export with spreadsheet-safety escaping.
5. Replace the sample transactions screen with organization selection, summaries, filters, table pagination, create/edit/cancel, transfer, category/tag management, and import/export UI.
6. Run backend typecheck, frontend lint/build, and available tests; resolve regressions and update this checklist.

## Risks and Mitigations

- Cross-organization reference mistakes: composite tenant FKs plus explicit scoped query predicates and authorization checks.
- Transfer half-writes: one transaction, both account row locks, shared group UUID, paired inserts before commit.
- Decimal precision loss: accept and serialize decimal strings only; SQL NUMERIC comparisons; UI avoids `Number` conversion.
- CSV attacks and malformed input: 5 MiB raw-body cap, strict parser, row-level validation, no formula cells on export.
- Duplicate false positives: require full account/date/amount/currency/merchant identity or a matching external reference; date and amount alone are insufficient.
- Feature breadth: vertical order keeps data contract and core ledger verified before transfers/imports/UI integration.

## Verification Checkpoints

- Schema/migration: review generated DDL and Prisma mappings; do not run destructive DB commands.
- Backend: TypeScript typecheck and schema-focused tests; integration tests only when a DB test URL is configured.
- Frontend: Oxlint and production TypeScript/Vite build.
- Full feature: inspect access checks, money handling, CSV limits/escaping, and API/UI contract consistency.
