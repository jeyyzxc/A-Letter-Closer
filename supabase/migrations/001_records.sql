-- Run once per dedicated project as the schema administrator. Never use this
-- login to serve requests. Provision the runtime password out of band.
CREATE ROLE alc_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;
CREATE SCHEMA alc;
REVOKE ALL ON SCHEMA alc FROM PUBLIC;
GRANT USAGE ON SCHEMA alc TO alc_app;

CREATE TABLE alc.users (
  name text PRIMARY KEY CHECK (name ~ '^[a-z0-9_-]{3,32}$'),
  salt text NOT NULL CHECK (salt ~ '^[0-9a-f]{64}$'),
  password bytea NOT NULL CHECK (octet_length(password) = 64)
);
CREATE TABLE alc.sessions (
  hash text PRIMARY KEY CHECK (hash ~ '^[0-9a-f]{64}$'),
  owner text NOT NULL REFERENCES alc.users ON DELETE CASCADE,
  expires bigint NOT NULL
);
CREATE INDEX sessions_owner ON alc.sessions(owner);
CREATE INDEX sessions_expiry ON alc.sessions(expires);
CREATE TABLE alc.letters (
  id text PRIMARY KEY CHECK (id ~ '^[0-9a-f]{64}$'),
  owner text NOT NULL REFERENCES alc.users ON DELETE CASCADE,
  -- Keep the exact legacy JSON serialization, including whitespace.
  body text NOT NULL CHECK (body::json->>'kind' IN ('someone','self')),
  status text NOT NULL CHECK (status IN ('draft','private','shared')),
  token text UNIQUE CHECK (token ~ '^[0-9a-f]{64}$'),
  created bigint NOT NULL,
  updated bigint NOT NULL,
  CHECK ((status = 'shared') = (token IS NOT NULL)),
  CHECK (status <> 'shared' OR body::json->>'kind' = 'someone'),
  CHECK (status <> 'private' OR body::json->>'kind' = 'self')
);
CREATE INDEX by_owner ON alc.letters(owner,updated DESC);
CREATE TABLE alc.attachments (
  key text PRIMARY KEY CHECK (key ~ '^[0-9a-f]{64}$'),
  letter text NOT NULL REFERENCES alc.letters ON DELETE CASCADE,
  mime text NOT NULL CHECK (mime IN ('image/webp','audio/mpeg','audio/wav')),
  size integer NOT NULL CHECK (size BETWEEN 1 AND 16777216),
  position bigint GENERATED ALWAYS AS IDENTITY
);
CREATE INDEX attached_to ON alc.attachments(letter,position);

ALTER TABLE alc.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE alc.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE alc.letters ENABLE ROW LEVEL SECURITY;
ALTER TABLE alc.attachments ENABLE ROW LEVEL SECURITY;
GRANT SELECT,INSERT,DELETE ON alc.users,alc.sessions,alc.attachments TO alc_app;
GRANT SELECT,INSERT,UPDATE,DELETE ON alc.letters TO alc_app;

-- Context is local to each transaction. Only the server can connect.
CREATE POLICY lookup_user ON alc.users FOR SELECT TO alc_app USING
 (name = current_setting('alc.login',true) OR name = current_setting('alc.owner',true));
CREATE POLICY register_user ON alc.users FOR INSERT TO alc_app WITH CHECK
 (name = current_setting('alc.login',true));
CREATE POLICY delete_account ON alc.users FOR DELETE TO alc_app USING
 (name = current_setting('alc.owner',true));
CREATE POLICY own_session ON alc.sessions FOR SELECT TO alc_app USING
 (hash = current_setting('alc.session',true));
CREATE POLICY new_session ON alc.sessions FOR INSERT TO alc_app WITH CHECK
 (owner = current_setting('alc.login',true));
CREATE POLICY end_session ON alc.sessions FOR DELETE TO alc_app USING
 (hash = current_setting('alc.session',true));
CREATE POLICY own_letter ON alc.letters FOR ALL TO alc_app USING
 (owner = current_setting('alc.owner',true)) WITH CHECK (owner = current_setting('alc.owner',true));
CREATE POLICY shared_letter ON alc.letters FOR SELECT TO alc_app USING
 (status = 'shared' AND token = current_setting('alc.share',true));
CREATE POLICY read_attachment ON alc.attachments FOR SELECT TO alc_app USING
 (EXISTS (SELECT 1 FROM alc.letters l WHERE l.id=letter));
CREATE POLICY edit_attachment ON alc.attachments FOR ALL TO alc_app USING
 (EXISTS (SELECT 1 FROM alc.letters l WHERE l.id=letter AND l.owner=current_setting('alc.owner',true) AND l.status='draft'));
