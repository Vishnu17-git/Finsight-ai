# Authentication API

All routes are under `/api/v1/auth`.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/signup` | Create an account and issue an access/refresh token pair |
| POST | `/login` | Authenticate and issue a token pair |
| POST | `/refresh` | Rotate a refresh token (the submitted token is revoked) |
| POST | `/logout` | Revoke a refresh token |
| POST | `/forgot-password` | Request password reset instructions |
| POST | `/reset-password` | Consume a reset token, update password, and revoke all refresh tokens |

Access tokens are signed with `JWT_ACCESS_SECRET`, expire after 15 minutes, and must be sent as `Authorization: Bearer <token>`. Refresh tokens are signed with `JWT_REFRESH_SECRET`, expire after 30 days, and are stored only as SHA-256 hashes. Passwords use bcrypt with 12 rounds. Both JWT secrets must be at least 32 characters and kept out of source control.

Apply `prisma/migrations/20261201000000_auth_tables/migration.sql` to the PostgreSQL database before using these routes. This migration creates the provided tables and indexes.

## Password reset delivery

The forgot-password endpoint always responds with the same generic message and never returns a reset token. The repository does not yet include an email provider, so production password reset is not operational until a delivery adapter is connected at the token creation point in `auth.service.ts`. The reset endpoint is ready to consume the one-time token delivered by that adapter.
