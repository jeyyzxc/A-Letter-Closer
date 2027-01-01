-- Performance indexes for fast desk letter listings, share token lookups,
-- time-capsule queries, received letter joins, and index-only attachment scans.

CREATE INDEX IF NOT EXISTS letters_desk_status_updated
  ON alc.letters (desk_id, status, updated DESC);

CREATE INDEX IF NOT EXISTS letters_token_live
  ON alc.letters (token)
  WHERE token IS NOT NULL;

CREATE INDEX IF NOT EXISTS letters_time_capsule_open
  ON alc.letters (is_time_capsule, open_at)
  WHERE is_time_capsule = true;

CREATE INDEX IF NOT EXISTS received_desk_active
  ON alc.received_letters (desk_id, last_opened_at DESC)
  WHERE hidden_at IS NULL;

CREATE INDEX IF NOT EXISTS received_letter_id
  ON alc.received_letters (letter_id);

CREATE INDEX IF NOT EXISTS attachments_letter_mime
  ON alc.attachments (letter, mime);
