# Authentication API

All routes are under `/api/v1/auth`. PostgreSQL must already contain the `users`, `refresh_tokens`, and `password_reset_tokens` tables and indexes supplied for FinSight AI.

## Endpoints

| Method and path | Request | Behavior |
| --- | --- | --- |
| `POST /signup` | `username`, `email`, `firstName`, `lastName`, `password` | Creates an account and returns its public profile and short-lived access token. |
| `POST /login` | `email`, `password` | Authenticates an active account and returns its public profile and access token. |
| `POST /refresh` | No body | Rotates the refresh token cookie and returns a new access token. |
| `POST /logout` | No body | Revokes the refresh token and clears its cookie. |
| `POST /forgot-password` | `email` | Creates a one-use reset token with a 30-minute expiry. The response does not reveal whether the account exists. |
| `POST /reset-password` | `token`, `password` | Consumes the reset token, changes the password, and revokes existing refresh sessions. |

Signup, login, and refresh responses set the `finsight_refresh` cookie as `HttpOnly`, `SameSite=Strict`, and `Secure` in production. Send credentials with browser requests (`credentials: 'include'` or `withCredentials: true`). The access token is returned as JSON and should be held in memory and sent as `Authorization: Bearer <token>`.

Passwords must be at least 12 characters. Access tokens last 15 minutes; refresh tokens last 30 days and are stored only as SHA-256 hashes in the database. Auth endpoints have a per-IP, per-route in-memory limit of 10 requests per 15 minutes. Use a shared rate-limit store before running multiple backend instances.

## Password reset delivery

Production email delivery is not configured in this repository. Connect `requestPasswordReset` to the chosen email provider before enabling resets for real users. For local development only, set `AUTH_EXPOSE_RESET_TOKEN=true` to include the reset token in the forgot-password response. This option is ignored in production.

## Required environment

Set `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and `FRONTEND_URL` alongside the other required backend settings. Both JWT secrets must be at least 32 characters. `AUTH_EXPOSE_RESET_TOKEN` defaults to `false`.
