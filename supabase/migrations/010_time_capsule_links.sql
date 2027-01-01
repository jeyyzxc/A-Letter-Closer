-- Time-capsule direct link tokens & ISO 8601 UTC open_at lock columns.

ALTER TABLE alc.letters
  ADD COLUMN IF NOT EXISTS is_time_capsule boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS open_at timestamptz;

UPDATE alc.letters
SET
  is_time_capsule = true,
  open_at = to_timestamp(((body::jsonb ->> 'opensAt')::bigint) / 1000.0)
WHERE status = 'private'
  AND (body::jsonb ->> 'kind') = 'self'
  AND (body::jsonb ->> 'opensAt') IS NOT NULL
  AND is_time_capsule = false;

-- Allow sealed private time capsules to carry an unguessable direct link token
-- while keeping drafts tokenless and shared letters guaranteed to have a token.
DO $$
DECLARE
  con record;
BEGIN
  FOR con IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'alc.letters'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) LIKE '%status = ''shared''%'
      AND pg_get_constraintdef(oid) LIKE '%token IS NOT NULL%'
  LOOP
    EXECUTE format('ALTER TABLE alc.letters DROP CONSTRAINT %I', con.conname);
  END LOOP;
END $$;

ALTER TABLE alc.letters
  DROP CONSTRAINT IF EXISTS letters_draft_token_check,
  ADD CONSTRAINT letters_draft_token_check
    CHECK (status <> 'draft' OR token IS NULL),
  DROP CONSTRAINT IF EXISTS letters_shared_token_check,
  ADD CONSTRAINT letters_shared_token_check
    CHECK (status <> 'shared' OR token IS NOT NULL);

DROP POLICY IF EXISTS shared_letter ON alc.letters;
CREATE POLICY shared_letter ON alc.letters FOR SELECT TO alc_app USING (
  token = current_setting('alc.share', true)
  AND (
    status = 'shared'
    OR (status = 'private' AND is_time_capsule = true)
  )
);
