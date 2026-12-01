# Capability Map: FinSight AI

This map decomposes the supplied platform brief into independently specifiable capabilities. The Node.js service remains the owner of application workflows and data; the FastAPI service provides internal model inference.

| Module id | Responsibility | Depends on |
|---|---|---|
| identity | Authentication, user and organization membership, roles, sessions/tokens, and tenant boundaries | — |
| financial-core | Portfolios, assets, transactions, financial metrics, currency precision, and data provenance | identity |
| dashboard | Overview and performance views combining financial and risk information, with clear loading, error, empty, and demo/live states | identity, financial-core, risk-engine, intelligence |
| risk-engine | Internal AI service and Node.js orchestration for credit risk, fraud/anomaly detection, portfolio risk, explainability, model versioning, and limitations | identity, financial-core |
| intelligence | Forecasting and AI-generated insights, including source and estimate/projection labeling | identity, financial-core, risk-engine |
| alerts-reports | Risk alerts, read state, report listing and generation, and audit-aware delivery | identity, financial-core, risk-engine, intelligence |
| platform-foundation | Repository/service setup, shared configuration, API conventions, observability, local infrastructure, and CI/deployment foundations | — |

## Build order

`platform-foundation` and `identity` → `financial-core` → `risk-engine` → `intelligence` → `alerts-reports` → `dashboard`

`platform-foundation` can proceed alongside `identity`. The dashboard is placed last because its supplied requirements aggregate outputs from the other user-facing capabilities. The AI/ML service stays behind the `risk-engine` boundary and does not own identity or financial workflows.

## Scope notes

- This map follows the supplied brief and current `AGENTS.md`; it does not assert that any capability is already implemented.
- Live financial data integrations, cloud deployment specifics, and production model validation need explicit scope in their relevant module specs.
- The project workspace currently contains no application source, package manifests, or existing specifications.
