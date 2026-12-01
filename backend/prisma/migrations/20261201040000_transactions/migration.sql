CREATE TYPE transaction_type AS ENUM ('INCOME', 'EXPENSE', 'TRANSFER');
CREATE TYPE transaction_status AS ENUM ('PENDING', 'COMPLETED', 'CANCELLED');
CREATE TYPE transaction_source AS ENUM ('MANUAL', 'CSV', 'API');
CREATE TYPE category_type AS ENUM ('INCOME', 'EXPENSE');
CREATE TYPE transfer_direction AS ENUM ('OUTGOING', 'INCOMING');
CREATE TYPE transaction_import_status AS ENUM ('PROCESSING', 'COMPLETED', 'COMPLETED_WITH_ERRORS', 'FAILED');

CREATE UNIQUE INDEX unique_accounts_organization_id_id ON accounts(organization_id, id);

CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
  name VARCHAR(80) NOT NULL,
  type category_type NOT NULL,
  description VARCHAR(500),
  color VARCHAR(20),
  icon VARCHAR(50),
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT unique_categories_organization_id_id UNIQUE (organization_id, id),
  CONSTRAINT unique_categories_org_type_name UNIQUE (organization_id, type, name)
);
CREATE INDEX idx_categories_org_type_active ON categories(organization_id, type, is_active);
CREATE UNIQUE INDEX unique_categories_org_type_name_ci ON categories(organization_id, type, lower(name));

CREATE TABLE transaction_tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
  name VARCHAR(50) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT unique_transaction_tags_organization_id_id UNIQUE (organization_id, id),
  CONSTRAINT unique_transaction_tags_org_name UNIQUE (organization_id, name)
);
CREATE UNIQUE INDEX unique_transaction_tags_org_name_ci ON transaction_tags(organization_id, lower(name));

CREATE TABLE transaction_import_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
  account_id UUID NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  total_rows INTEGER NOT NULL DEFAULT 0 CHECK (total_rows >= 0),
  successful_rows INTEGER NOT NULL DEFAULT 0 CHECK (successful_rows >= 0),
  failed_rows INTEGER NOT NULL DEFAULT 0 CHECK (failed_rows >= 0),
  duplicate_rows INTEGER NOT NULL DEFAULT 0 CHECK (duplicate_rows >= 0),
  status transaction_import_status NOT NULL DEFAULT 'PROCESSING',
  row_errors JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT unique_import_batches_organization_id_id UNIQUE (organization_id, id),
  CONSTRAINT transaction_import_batches_account_org_fk FOREIGN KEY (organization_id, account_id)
    REFERENCES accounts(organization_id, id) ON DELETE RESTRICT
);
CREATE INDEX idx_import_batches_org_created ON transaction_import_batches(organization_id, created_at DESC);

CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
  account_id UUID NOT NULL,
  category_id UUID,
  import_batch_id UUID,
  transfer_group_id UUID,
  transfer_direction transfer_direction,
  amount NUMERIC(20,4) NOT NULL CHECK (amount > 0),
  currency CHAR(3) NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  transaction_type transaction_type NOT NULL,
  merchant VARCHAR(160),
  description VARCHAR(1000),
  transaction_date TIMESTAMPTZ NOT NULL,
  source transaction_source NOT NULL DEFAULT 'MANUAL',
  status transaction_status NOT NULL DEFAULT 'COMPLETED',
  reference_number VARCHAR(120),
  created_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT transactions_account_org_fk FOREIGN KEY (organization_id, account_id)
    REFERENCES accounts(organization_id, id) ON DELETE RESTRICT,
  CONSTRAINT transactions_category_org_fk FOREIGN KEY (organization_id, category_id)
    REFERENCES categories(organization_id, id) ON DELETE RESTRICT,
  CONSTRAINT transactions_import_batch_org_fk FOREIGN KEY (organization_id, import_batch_id)
    REFERENCES transaction_import_batches(organization_id, id) ON DELETE RESTRICT,
  CONSTRAINT transactions_transfer_shape CHECK (
    (transaction_type = 'TRANSFER' AND transfer_group_id IS NOT NULL AND transfer_direction IS NOT NULL AND category_id IS NULL)
    OR (transaction_type <> 'TRANSFER' AND transfer_group_id IS NULL AND transfer_direction IS NULL)
  )
);
ALTER TABLE transactions ADD CONSTRAINT unique_transactions_organization_id_id UNIQUE (organization_id, id);
CREATE INDEX idx_transactions_org_date ON transactions(organization_id, transaction_date DESC, id);
CREATE INDEX idx_transactions_org_account_date ON transactions(organization_id, account_id, transaction_date DESC);
CREATE INDEX idx_transactions_org_type_status ON transactions(organization_id, transaction_type, status);
CREATE INDEX idx_transactions_category ON transactions(category_id);
CREATE INDEX idx_transactions_transfer_group ON transactions(transfer_group_id);
CREATE INDEX idx_transactions_import_batch ON transactions(import_batch_id);
CREATE INDEX idx_transactions_org_merchant ON transactions(organization_id, lower(merchant));
CREATE INDEX idx_transactions_duplicate_detection ON transactions(organization_id, account_id, transaction_date, amount, currency);

CREATE TABLE transaction_tag_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  transaction_id UUID NOT NULL,
  tag_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT unique_transaction_tag_assignment UNIQUE (organization_id, transaction_id, tag_id),
  CONSTRAINT transaction_tag_assignments_transaction_org_fk FOREIGN KEY (organization_id, transaction_id)
    REFERENCES transactions(organization_id, id) ON DELETE CASCADE,
  CONSTRAINT transaction_tag_assignments_tag_org_fk FOREIGN KEY (organization_id, tag_id)
    REFERENCES transaction_tags(organization_id, id) ON DELETE RESTRICT
);
CREATE INDEX idx_tag_assignments_org_tag ON transaction_tag_assignments(organization_id, tag_id);

CREATE TABLE transaction_revisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  transaction_id UUID NOT NULL,
  changed_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  previous_data JSONB NOT NULL,
  new_data JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT transaction_revisions_transaction_org_fk FOREIGN KEY (organization_id, transaction_id)
    REFERENCES transactions(organization_id, id) ON DELETE CASCADE
);
CREATE INDEX idx_transaction_revisions_org_transaction ON transaction_revisions(organization_id, transaction_id, created_at DESC);
