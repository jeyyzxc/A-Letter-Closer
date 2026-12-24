CREATE TABLE alc.environment (
 singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
 stage text NOT NULL CHECK (stage IN ('development','preview','production'))
);
REVOKE ALL ON alc.environment FROM PUBLIC;
GRANT SELECT ON alc.environment TO alc_app;

-- Scheduled jobs cannot change database contents or read live sessions.
CREATE ROLE alc_backup LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;
GRANT USAGE ON SCHEMA alc TO alc_backup;
GRANT SELECT ON alc.users,alc.letters,alc.attachments,alc.cleanup,alc.environment TO alc_backup;
GRANT EXECUTE ON FUNCTION alc.storage_ready() TO alc_backup;
CREATE POLICY backup_users ON alc.users FOR SELECT TO alc_backup USING (true);
CREATE POLICY backup_letters ON alc.letters FOR SELECT TO alc_backup USING (true);
CREATE POLICY backup_assets ON alc.attachments FOR SELECT TO alc_backup USING (true);
