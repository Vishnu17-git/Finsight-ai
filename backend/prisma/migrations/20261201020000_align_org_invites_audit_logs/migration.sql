-- Reuse the requested organization_invites/audit_logs tables when present.
-- Otherwise rename and reshape the earlier Phase 02 tables. The existing
-- organizations and organization_members tables are not recreated.
DO $$
BEGIN
  IF to_regclass('public.organization_invites') IS NULL
     AND to_regclass('public.organization_invitations') IS NOT NULL THEN
    ALTER TABLE organization_invitations RENAME TO organization_invites;
    ALTER TABLE organization_invites RENAME COLUMN token_hash TO token;
    ALTER TABLE organization_invites ALTER COLUMN role TYPE VARCHAR(50);
    ALTER TABLE organization_invites DROP CONSTRAINT organization_invitations_role_check;
    ALTER TABLE organization_invites ADD COLUMN status VARCHAR(30);
    UPDATE organization_invites
    SET status = CASE
      WHEN accepted_at IS NOT NULL THEN 'ACCEPTED'
      WHEN revoked_at IS NOT NULL THEN 'REVOKED'
      ELSE 'PENDING'
    END;
    ALTER TABLE organization_invites ALTER COLUMN status SET DEFAULT 'PENDING';
    ALTER TABLE organization_invites ALTER COLUMN status SET NOT NULL;
    ALTER TABLE organization_invites ADD COLUMN updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
    ALTER TABLE organization_invites ALTER COLUMN expires_at TYPE TIMESTAMP WITHOUT TIME ZONE USING expires_at AT TIME ZONE 'UTC';
    ALTER TABLE organization_invites ALTER COLUMN accepted_at TYPE TIMESTAMP WITHOUT TIME ZONE USING accepted_at AT TIME ZONE 'UTC';
    ALTER TABLE organization_invites ALTER COLUMN created_at TYPE TIMESTAMP WITHOUT TIME ZONE USING created_at AT TIME ZONE 'UTC';
    ALTER TABLE organization_invites ALTER COLUMN updated_at TYPE TIMESTAMP WITHOUT TIME ZONE USING updated_at AT TIME ZONE 'UTC';
  ELSIF to_regclass('public.organization_invites') IS NOT NULL
        AND to_regclass('public.organization_invitations') IS NOT NULL THEN
    INSERT INTO organization_invites (id, organization_id, email, role, token, status, invited_by, expires_at, accepted_at, created_at, updated_at)
    SELECT id, organization_id, email, role, token_hash,
      CASE WHEN accepted_at IS NOT NULL THEN 'ACCEPTED' WHEN revoked_at IS NOT NULL THEN 'REVOKED' ELSE 'PENDING' END,
      invited_by, expires_at, accepted_at, created_at, NOW()
    FROM organization_invitations
    ON CONFLICT DO NOTHING;
    DROP TABLE organization_invitations;
  END IF;
END $$;

DO $$
BEGIN
  IF to_regclass('public.audit_logs') IS NULL
     AND to_regclass('public.organization_audit_logs') IS NOT NULL THEN
    ALTER TABLE organization_audit_logs RENAME TO audit_logs;
    ALTER TABLE audit_logs RENAME COLUMN actor_id TO user_id;
    ALTER TABLE audit_logs RENAME COLUMN target_user_id TO entity_id;
    ALTER TABLE audit_logs ALTER COLUMN action TYPE VARCHAR(100);
    ALTER TABLE audit_logs ADD COLUMN entity_type VARCHAR(100);
    ALTER TABLE audit_logs ADD COLUMN description TEXT;
    ALTER TABLE audit_logs ADD COLUMN ip_address VARCHAR(45);
    ALTER TABLE audit_logs DROP CONSTRAINT organization_audit_logs_organization_id_fkey;
    ALTER TABLE audit_logs DROP CONSTRAINT organization_audit_logs_actor_id_fkey;
    ALTER TABLE audit_logs ALTER COLUMN organization_id DROP NOT NULL;
    ALTER TABLE audit_logs ALTER COLUMN user_id DROP NOT NULL;
    ALTER TABLE audit_logs ADD CONSTRAINT audit_logs_organization_id_fkey
      FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE SET NULL;
    ALTER TABLE audit_logs ADD CONSTRAINT audit_logs_user_id_fkey
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL;
    ALTER TABLE audit_logs ALTER COLUMN created_at TYPE TIMESTAMP WITHOUT TIME ZONE USING created_at AT TIME ZONE 'UTC';
  ELSIF to_regclass('public.audit_logs') IS NOT NULL
        AND to_regclass('public.organization_audit_logs') IS NOT NULL THEN
    INSERT INTO audit_logs (id, organization_id, user_id, action, entity_type, entity_id, description, metadata, created_at)
    SELECT id, organization_id, actor_id, action, CASE WHEN target_user_id IS NULL THEN NULL ELSE 'user' END,
      target_user_id, action, metadata, created_at
    FROM organization_audit_logs
    ON CONFLICT DO NOTHING;
    DROP TABLE organization_audit_logs;
  END IF;
END $$;

DROP INDEX IF EXISTS idx_org_invitations_org_email;
DROP INDEX IF EXISTS idx_org_invitations_expires_at;
DROP INDEX IF EXISTS idx_org_audit_org_created;
CREATE INDEX IF NOT EXISTS idx_org_invites_organization ON organization_invites(organization_id);
CREATE INDEX IF NOT EXISTS idx_org_invites_email ON organization_invites(email);
CREATE INDEX IF NOT EXISTS idx_org_invites_token ON organization_invites(token);
CREATE INDEX IF NOT EXISTS idx_audit_logs_organization ON audit_logs(organization_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);
