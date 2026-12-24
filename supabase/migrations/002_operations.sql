-- A reservation is temporary. It is never a saved attachment.
CREATE TABLE alc.uploads (
  key text PRIMARY KEY CHECK (key ~ '^[0-9a-f]{64}$'),
  letter text NOT NULL REFERENCES alc.letters ON DELETE CASCADE,
  mime text NOT NULL,
  size integer NOT NULL CHECK (size BETWEEN 1 AND 16777216),
  revision bigint NOT NULL,
  expires bigint NOT NULL
);
CREATE INDEX uploads_letter ON alc.uploads(letter);
ALTER TABLE alc.uploads ENABLE ROW LEVEL SECURITY;
GRANT SELECT,INSERT,DELETE ON alc.uploads TO alc_app;
CREATE POLICY owner_upload ON alc.uploads FOR ALL TO alc_app USING
 (EXISTS (SELECT 1 FROM alc.letters l WHERE l.id=letter AND l.owner=current_setting('alc.owner',true)));

CREATE TABLE alc.cleanup (
  path text PRIMARY KEY CHECK (path ~ '^(incoming|media)/[0-9a-f]{64}$'),
  due bigint NOT NULL
);
CREATE INDEX cleanup_due ON alc.cleanup(due);
CREATE TABLE alc.throttle (key text PRIMARY KEY, hits integer NOT NULL, until_ms bigint NOT NULL);
-- Operational rows contain only random object paths and hashed rate-limit keys.
REVOKE ALL ON ALL TABLES IN SCHEMA alc FROM PUBLIC;
GRANT SELECT,INSERT,DELETE,UPDATE ON alc.cleanup,alc.throttle TO alc_app;
CREATE FUNCTION alc.queue_deletion() RETURNS trigger LANGUAGE plpgsql
SECURITY DEFINER SET search_path = pg_catalog AS $$
BEGIN
 INSERT INTO alc.cleanup(path,due) VALUES ('media/' || OLD.key,0)
 ON CONFLICT(path) DO UPDATE SET due = 0;
 RETURN OLD;
END $$;
REVOKE ALL ON FUNCTION alc.queue_deletion() FROM PUBLIC;
CREATE TRIGGER media_outbox AFTER DELETE ON alc.attachments FOR EACH ROW EXECUTE FUNCTION alc.queue_deletion();

CREATE FUNCTION alc.expire_transient() RETURNS void LANGUAGE plpgsql
SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE ms bigint := (extract(epoch FROM clock_timestamp()) * 1000)::bigint;
BEGIN
 DELETE FROM alc.sessions WHERE expires<=ms;
 DELETE FROM alc.uploads WHERE expires<=ms;
 DELETE FROM alc.throttle WHERE until_ms<=ms;
END $$;
REVOKE ALL ON FUNCTION alc.expire_transient() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION alc.expire_transient() TO alc_app;
