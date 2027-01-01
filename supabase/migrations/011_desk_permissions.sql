-- Browser roles never connect to the private application schema.
REVOKE ALL ON SCHEMA alc FROM PUBLIC, anon, authenticated;
REVOKE ALL ON ALL TABLES IN SCHEMA alc FROM PUBLIC, anon, authenticated;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA alc FROM PUBLIC, anon, authenticated;

-- Legacy records are preserved for recovery. The anonymous app has no
-- account endpoints and does not need credentials or old sessions.
REVOKE ALL ON alc.users, alc.sessions FROM alc_app;
REVOKE EXECUTE ON FUNCTION alc.end_other_sessions() FROM alc_app;

-- Restrict operational data as well. Only the migration owner can read or
-- change migration history. Cleanup and throttling run across desks.
ALTER TABLE alc.migrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE alc.environment ENABLE ROW LEVEL SECURITY;
ALTER TABLE alc.cleanup ENABLE ROW LEVEL SECURITY;
ALTER TABLE alc.throttle ENABLE ROW LEVEL SECURITY;
CREATE POLICY environment_read ON alc.environment FOR SELECT
  TO alc_app, alc_backup USING (true);
CREATE POLICY cleanup_read ON alc.cleanup FOR SELECT
  TO alc_app, alc_backup USING (true);
CREATE POLICY cleanup_reserve ON alc.cleanup FOR INSERT
  TO alc_app WITH CHECK (true);
CREATE POLICY cleanup_finish ON alc.cleanup FOR DELETE
  TO alc_app USING (true);
REVOKE UPDATE ON alc.cleanup FROM alc_app;
CREATE POLICY throttle_runtime ON alc.throttle FOR ALL
  TO alc_app USING (true) WITH CHECK (true);
REVOKE DELETE ON alc.throttle FROM alc_app;

-- The application may touch a desk, never overwrite its recovery material.
REVOKE UPDATE, DELETE ON alc.desks FROM alc_app;
GRANT UPDATE(last_seen_at) ON alc.desks TO alc_app;
REVOKE UPDATE ON alc.desk_tokens FROM alc_app;
REVOKE DELETE ON alc.received_letters FROM alc_app;
REVOKE UPDATE ON alc.received_letters FROM alc_app;
GRANT UPDATE(last_opened_at, hidden_at) ON alc.received_letters TO alc_app;
ALTER POLICY own_desk_tokens ON alc.desk_tokens
  WITH CHECK (desk_id = (SELECT current_setting('alc.desk',true)));
ALTER POLICY own_letter ON alc.letters
  USING (desk_id = (SELECT current_setting('alc.desk',true)))
  WITH CHECK (desk_id = (SELECT current_setting('alc.desk',true)) AND owner = desk_id);

-- Backups need desk identity and encrypted recovery data but never a device
-- credential. A restored browser proves ownership with its saved Desk Code.
GRANT SELECT(id, recovery_code_hash, recovery_code_cipher, created_at, last_seen_at)
  ON alc.desks TO alc_backup;
GRANT SELECT ON alc.received_letters TO alc_backup;
CREATE POLICY backup_desks ON alc.desks FOR SELECT TO alc_backup USING (true);
CREATE POLICY backup_received ON alc.received_letters FOR SELECT TO alc_backup USING (true);
CREATE INDEX IF NOT EXISTS received_by_letter ON alc.received_letters(letter_id);
