-- The original salt also identifies this account in the backup deletion
-- register. Keep it stable when changing credentials or upgrading older hashes.
ALTER TABLE alc.users
  ALTER COLUMN password DROP NOT NULL,
  ADD COLUMN password_salt text CHECK (
    password_salt IS NULL OR (password IS NOT NULL AND password_salt ~ '^s3:[0-9a-f]{64}$')
  );

GRANT UPDATE (password, password_salt) ON alc.users TO alc_app;
CREATE POLICY change_own_password ON alc.users FOR UPDATE TO alc_app
  USING (name = current_setting('alc.owner', true))
  WITH CHECK (name = current_setting('alc.owner', true));

-- Keep the verified browser signed in without exposing any other session
-- hashes to the runtime role.
CREATE FUNCTION alc.end_other_sessions() RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = pg_catalog AS $$
  DELETE FROM alc.sessions
  WHERE owner = current_setting('alc.owner', true)
    AND hash <> current_setting('alc.session', true)
    AND EXISTS (
      SELECT 1 FROM alc.sessions AS active
      WHERE active.hash = current_setting('alc.session', true)
        AND active.owner = current_setting('alc.owner', true)
    );
$$;
REVOKE ALL ON FUNCTION alc.end_other_sessions() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION alc.end_other_sessions() TO alc_app;
