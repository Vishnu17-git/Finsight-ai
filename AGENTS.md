# AGENTS.md — FinSight AI

## Project Overview
FinSight AI is an AI-powered Financial Intelligence & Risk Platform for financial analytics, portfolio management, risk detection, fraud detection, forecasting, and AI-driven insights.

## Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, shadcn/ui
- **Backend:** Node.js, TypeScript, Express.js
- **AI Service:** Python, FastAPI, Pandas, NumPy, Scikit-learn
- **Database:** PostgreSQL, Prisma ORM
- **Cache:** Redis
- **Charts:** Recharts
- **Infrastructure:** Docker, Docker Compose

## Architecture

1. React handles UI, dashboards, charts, and user interactions.
2. Node.js handles authentication, authorization, APIs, business logic, and database operations.
3. FastAPI handles AI/ML, risk scoring, fraud detection, anomaly detection, and financial forecasting.
4. PostgreSQL stores application and financial data.
5. Redis handles caching and background jobs.

**Flow:** React → Node.js → PostgreSQL / FastAPI.

Node.js is the primary backend. FastAPI is an internal AI service.

## Project Structure

```text
finsight-ai/
├── frontend/
├── backend/
├── ai-service/
├── docs/
├── infrastructure/
├── docker-compose.yml
├── .env.example
└── AGENTS.md
```

## Frontend Rules

- Use functional React components and TypeScript.
- Use reusable components and custom hooks.
- Use TanStack Query for API state.
- Use Zustand for client state.
- Use Tailwind CSS and shadcn/ui.
- Use Recharts for financial visualizations.
- Ensure responsive and accessible UI.
- Include loading, error, and empty states.
- Never hardcode production financial data.

## Backend Rules

- Use modular architecture.
- Follow Route → Controller → Service → Repository.
- Use Prisma for database access.
- Use Zod for request validation.
- Implement JWT authentication and RBAC.
- Use centralized error handling.
- Version APIs under `/api/v1`.
- Document APIs using Swagger/OpenAPI.

## FastAPI Rules

- Use Pydantic for validation.
- Separate routes, services, and ML models.
- Implement credit risk scoring, fraud detection, anomaly detection, portfolio risk, and forecasting.
- Add model versioning and explainable outputs.
- Test all financial calculations.
- Never expose experimental model predictions as validated financial advice.

## Financial Data & Security

- Never use floating-point arithmetic for financial amounts.
- Use Decimal/Numeric types.
- Store currency using ISO 4217 codes.
- Store timestamps in UTC.
- Never hardcode credentials or secrets.
- Enforce authentication, authorization, and tenant isolation.
- Encrypt sensitive data.
- Maintain audit logs.
- Never expose sensitive financial information in logs.

## Coding Standards

- Use clean, modular, maintainable code.
- Enable TypeScript strict mode.
- Avoid `any`.
- Use Python type hints.
- Follow consistent naming conventions.
- Avoid duplicated logic.
- Handle errors explicitly.
- Write tests for new functionality.

## AI Agent Instructions

Before implementing:
1. Inspect the existing codebase.
2. Read this AGENTS.md.
3. Understand existing architecture.
4. Reuse existing components and conventions.
5. Plan changes before implementation.

After implementing:
1. Run lint and type checks.
2. Run relevant tests.
3. Verify API contracts.
4. Check security and financial accuracy.
5. Update documentation when necessary.

Never:
- Invent real financial data.
- Present demo data as live data.
- Guarantee AI predictions.
- Execute financial transactions without authorization.
- Expose secrets or bypass security.

## Development Priority

1. Authentication and dashboard.
2. Portfolio and transaction management.
3. Financial analytics.
4. AI risk detection.
5. AI financial analyst.
6. Alerts and reports.
7. Production deployment.

**Core Principle:** Build FinSight AI as a secure, scalable, explainable, and reliable financial intelligence platform. Prioritize accuracy, security, and maintainability.