-- Anonymous Desk identity & Received letters support (zero-login model).
-- Preserves existing legacy letters safely while migrating ownership to desk_id.

CREATE TABLE IF NOT EXISTS alc.desks (
  id text PRIMARY KEY CHECK (id ~ '^[0-9a-f]{64}$'),
  desk_token_hash text UNIQUE NOT NULL CHECK (desk_token_hash ~ '^[0-9a-f]{64}$'),
  recovery_code_hash text UNIQUE NOT NULL CHECK (recovery_code_hash ~ '^[0-9a-f]{64}$'),
  recovery_code_cipher text NOT NULL,
  created_at bigint NOT NULL,
  last_seen_at bigint NOT NULL
);

CREATE TABLE IF NOT EXISTS alc.desk_tokens (
  token_hash text PRIMARY KEY CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  desk_id text NOT NULL REFERENCES alc.desks(id) ON DELETE CASCADE,
  created_at bigint NOT NULL,
  last_seen_at bigint NOT NULL
);
CREATE INDEX IF NOT EXISTS desk_tokens_desk ON alc.desk_tokens(desk_id, last_seen_at DESC);

ALTER TABLE alc.letters
  DROP CONSTRAINT IF EXISTS letters_owner_fkey;

ALTER TABLE alc.letters
  ADD COLUMN IF NOT EXISTS desk_id text;

UPDATE alc.letters SET desk_id = owner WHERE desk_id IS NULL;

CREATE INDEX IF NOT EXISTS by_desk ON alc.letters(desk_id, updated DESC);

CREATE TABLE IF NOT EXISTS alc.received_letters (
  id text PRIMARY KEY CHECK (id ~ '^[0-9a-f]{64}$'),
  desk_id text NOT NULL REFERENCES alc.desks(id) ON DELETE CASCADE,
  letter_id text NOT NULL REFERENCES alc.letters(id) ON DELETE CASCADE,
  first_opened_at bigint NOT NULL,
  last_opened_at bigint NOT NULL,
  hidden_at bigint,
  UNIQUE(desk_id, letter_id)
);
CREATE INDEX IF NOT EXISTS received_by_desk ON alc.received_letters(desk_id, last_opened_at DESC);

ALTER TABLE alc.desks ENABLE ROW LEVEL SECURITY;
ALTER TABLE alc.desk_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE alc.received_letters ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON alc.desks, alc.desk_tokens, alc.received_letters TO alc_app;

DROP POLICY IF EXISTS lookup_desk ON alc.desks;
CREATE POLICY lookup_desk ON alc.desks FOR SELECT TO alc_app USING (
  id = current_setting('alc.desk', true)
  OR desk_token_hash = current_setting('alc.desk_token', true)
  OR recovery_code_hash = current_setting('alc.desk_code', true)
  OR EXISTS (
    SELECT 1 FROM alc.desk_tokens t
    WHERE t.desk_id = alc.desks.id
      AND t.token_hash = current_setting('alc.desk_token', true)
  )
);

DROP POLICY IF EXISTS create_desk ON alc.desks;
CREATE POLICY create_desk ON alc.desks FOR INSERT TO alc_app WITH CHECK (true);

DROP POLICY IF EXISTS touch_desk ON alc.desks;
CREATE POLICY touch_desk ON alc.desks FOR UPDATE TO alc_app USING (
  id = current_setting('alc.desk', true)
  OR recovery_code_hash = current_setting('alc.desk_code', true)
);

DROP POLICY IF EXISTS own_desk_tokens ON alc.desk_tokens;
CREATE POLICY own_desk_tokens ON alc.desk_tokens FOR ALL TO alc_app USING (
  token_hash = current_setting('alc.desk_token', true)
  OR desk_id = current_setting('alc.desk', true)
) WITH CHECK (true);

DROP POLICY IF EXISTS own_letter ON alc.letters;
CREATE POLICY own_letter ON alc.letters FOR ALL TO alc_app USING (
  desk_id = current_setting('alc.desk', true)
  OR owner = current_setting('alc.owner', true)
) WITH CHECK (
  desk_id = current_setting('alc.desk', true)
  OR owner = current_setting('alc.owner', true)
);

DROP POLICY IF EXISTS received_shared_letter ON alc.letters;
CREATE POLICY received_shared_letter ON alc.letters FOR SELECT TO alc_app USING (
  status = 'shared'
  AND EXISTS (
    SELECT 1 FROM alc.received_letters r
    WHERE r.letter_id = alc.letters.id
      AND r.desk_id = current_setting('alc.desk', true)
      AND r.hidden_at IS NULL
  )
);

DROP POLICY IF EXISTS edit_attachment ON alc.attachments;
CREATE POLICY edit_attachment ON alc.attachments FOR ALL TO alc_app USING (
  EXISTS (
    SELECT 1 FROM alc.letters l
    WHERE l.id = letter
      AND (l.desk_id = current_setting('alc.desk', true) OR l.owner = current_setting('alc.owner', true))
      AND l.status = 'draft'
  )
);

DROP POLICY IF EXISTS owner_upload ON alc.uploads;
CREATE POLICY owner_upload ON alc.uploads FOR ALL TO alc_app USING (
  EXISTS (
    SELECT 1 FROM alc.letters l
    WHERE l.id = letter
      AND (l.desk_id = current_setting('alc.desk', true) OR l.owner = current_setting('alc.owner', true))
  )
);

DROP POLICY IF EXISTS own_received_letters ON alc.received_letters;
CREATE POLICY own_received_letters ON alc.received_letters FOR ALL TO alc_app USING (
  desk_id = current_setting('alc.desk', true)
) WITH CHECK (
  desk_id = current_setting('alc.desk', true)
);
