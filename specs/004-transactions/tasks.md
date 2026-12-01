# Tasks: Phase 04 Transactions

- [ ] Schema and migration: add transaction domain enums/tables, tenant-safe relations, indexes, and default-category seed strategy. Verify Prisma schema and SQL by type/build checks where available.
- [ ] Ledger API: implement tenant authorization, category/tag APIs, transaction CRUD, filters/pagination/sorting, and atomic revisions. Verify backend typecheck and schema tests.
- [ ] Transfers: implement same-org/same-currency paired transfer with locking and atomicity. Verify validation paths and typecheck.
- [ ] CSV import/export: implement bounded parser/import batches/duplicate policy/row errors and escaped streaming export. Verify size, malformed row, duplicate, and encoding behavior.
- [ ] Frontend API and UI: replace sample ledger with live list, summaries, filters, pagination, forms, transfer, categories/tags, import/export, and state handling. Verify lint and production build.
- [ ] Final review: reconcile acceptance criteria, migration safety, tenant isolation, API response consistency, and available checks. Update task completion status.
