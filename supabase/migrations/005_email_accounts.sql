-- Allow canonical lowercase email addresses (and preserve legacy usernames) in alc.users.name,
-- allow s2:-prefixed scrypt salts alongside legacy 64-hex salts,
-- and record Terms of Service / Privacy Policy consent metadata on account creation.
ALTER TABLE alc.users DROP CONSTRAINT IF EXISTS users_name_check;
ALTER TABLE alc.users ADD CONSTRAINT users_name_check CHECK (
  name = lower(name)
  AND char_length(name) BETWEEN 3 AND 254
  AND (
    name ~ '^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,63}$'
    OR name ~ '^[a-z0-9_-]{3,32}$'
  )
);

ALTER TABLE alc.users DROP CONSTRAINT IF EXISTS users_salt_check;
ALTER TABLE alc.users ADD CONSTRAINT users_salt_check CHECK (
  salt ~ '^(s2:)?[0-9a-f]{64}$'
);

ALTER TABLE alc.users
  ADD COLUMN IF NOT EXISTS accepted_terms_at bigint,
  ADD COLUMN IF NOT EXISTS terms_version text;
