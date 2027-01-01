import { DatabaseSync } from "node:sqlite";
import { migrate } from "./media.mjs";
import { decryptDeskCode, touchDeskIfStale } from "./desk.mjs";
import { fileURLToPath } from "node:url";

// Imported only by the explicit loopback development entry point.
export function local(
  file = process.env.DB ||
    fileURLToPath(new URL("../letters.sqlite", import.meta.url)),
) {
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA busy_timeout=3000;
    PRAGMA secure_delete=ON;
    CREATE TABLE IF NOT EXISTS users(
      name TEXT PRIMARY KEY,
      salt TEXT,
      password BLOB,
      password_salt TEXT,
      accepted_terms_at INTEGER,
      terms_version TEXT
    );
    CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY,owner TEXT,expires INTEGER);
    CREATE TABLE IF NOT EXISTS desks(
      id TEXT PRIMARY KEY,
      desk_token_hash TEXT UNIQUE NOT NULL,
      recovery_code_hash TEXT UNIQUE NOT NULL,
      recovery_code_cipher TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      last_seen_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS desk_tokens(
      token_hash TEXT PRIMARY KEY,
      desk_id TEXT NOT NULL REFERENCES desks(id) ON DELETE CASCADE,
      created_at INTEGER NOT NULL,
      last_seen_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_desk_tokens_desk ON desk_tokens(desk_id, last_seen_at DESC);
    CREATE TABLE IF NOT EXISTS letters(
      id TEXT PRIMARY KEY,
      owner TEXT,
      desk_id TEXT,
      body TEXT,
      status TEXT,
      token TEXT UNIQUE,
      is_time_capsule INTEGER NOT NULL DEFAULT 0,
      open_at TEXT,
      created INTEGER,
      updated INTEGER
    );
    CREATE INDEX IF NOT EXISTS byOwner ON letters(owner,updated);
    CREATE TABLE IF NOT EXISTS received_letters(
      id TEXT PRIMARY KEY,
      desk_id TEXT NOT NULL REFERENCES desks(id) ON DELETE CASCADE,
      letter_id TEXT NOT NULL REFERENCES letters(id) ON DELETE CASCADE,
      first_opened_at INTEGER NOT NULL,
      last_opened_at INTEGER NOT NULL,
      hidden_at INTEGER,
      UNIQUE(desk_id, letter_id)
    );
    CREATE INDEX IF NOT EXISTS idx_received_desk ON received_letters(desk_id, last_opened_at DESC);
  `);
  const letterCols = new Set(
    db.prepare("PRAGMA table_info(letters)").all().map((c) => c.name),
  );
  if (!letterCols.has("desk_id")) {
    db.exec("ALTER TABLE letters ADD COLUMN desk_id TEXT");
  }
  if (!letterCols.has("is_time_capsule")) {
    db.exec("ALTER TABLE letters ADD COLUMN is_time_capsule INTEGER NOT NULL DEFAULT 0");
  }
  if (!letterCols.has("open_at")) {
    db.exec("ALTER TABLE letters ADD COLUMN open_at TEXT");
  }
  db.exec("UPDATE letters SET desk_id = owner WHERE desk_id IS NULL");
  db.exec(
    `UPDATE letters
     SET is_time_capsule = 1
     WHERE status = 'private'
       AND json_extract(body,'$.kind') = 'self'
       AND json_extract(body,'$.opensAt') IS NOT NULL
       AND is_time_capsule = 0`,
  );
  db.exec("CREATE INDEX IF NOT EXISTS byDesk ON letters(desk_id, updated DESC)");

  migrate(db);

  const get = (sql, ...args) => db.prepare(sql).get(...args);
  const all = (sql, ...args) => db.prepare(sql).all(...args);
  const run = (sql, ...args) => db.prepare(sql).run(...args);
  const assets = (id) =>
    all(
      "SELECT key,mime,length(bytes) AS size FROM attachments WHERE letter=? ORDER BY rowid",
      id,
    );
  const list = (deskId) =>
    all(
      `SELECT id,status,token AS shareToken,is_time_capsule AS isTimeCapsule,open_at AS openAt,created,updated,json_extract(body,'$.kind') AS kind,
     json_extract(body,'$.to') AS "to",json_extract(body,'$.paper') AS paper,
     json_extract(body,'$.envelope') AS envelope,
     json_extract(body,'$.seal') AS seal,
     json_extract(body,'$.sealDesign') AS sealDesign,
     json_extract(body,'$.gifts[0]') IS NOT NULL AS hasGifts,
     length(trim(coalesce(json_extract(body,'$.ps'), ''))) > 0 AS hasPs,
     EXISTS(SELECT 1 FROM attachments WHERE letter=letters.id AND mime LIKE 'image/%') AS hasPhotos,
     EXISTS(SELECT 1 FROM attachments WHERE letter=letters.id AND mime LIKE 'audio/%') AS hasAudio,
     CASE WHEN json_extract(body,'$.openedAt') IS NULL THEN json_extract(body,'$.opensAt') END AS opensAt
     FROM letters WHERE desk_id=? ORDER BY updated DESC`,
      deskId,
    );
  const listReceived = (deskId) =>
    all(
      `SELECT r.id AS receivedId,
     r.first_opened_at AS firstOpenedAt,
     r.last_opened_at AS lastOpenedAt,
     l.id,
     l.token AS shareToken,
     l.created,
     l.updated,
     json_extract(l.body,'$.sender') AS sender,
     json_extract(l.body,'$.to') AS "to",
     json_extract(l.body,'$.paper') AS paper,
     json_extract(l.body,'$.envelope') AS envelope,
     json_extract(l.body,'$.seal') AS seal,
     json_extract(l.body,'$.sealDesign') AS sealDesign,
     json_extract(l.body,'$.gifts[0]') IS NOT NULL AS hasGifts,
     length(trim(coalesce(json_extract(l.body,'$.ps'), ''))) > 0 AS hasPs,
     EXISTS(SELECT 1 FROM attachments WHERE letter=l.id AND mime LIKE 'image/%') AS hasPhotos,
     EXISTS(SELECT 1 FROM attachments WHERE letter=l.id AND mime LIKE 'audio/%') AS hasAudio
     FROM received_letters r
     JOIN letters l ON l.id = r.letter_id
     WHERE r.desk_id=? AND r.hidden_at IS NULL AND l.status='shared' AND l.token IS NOT NULL
     ORDER BY r.last_opened_at DESC`,
      deskId,
    );
  let tail = Promise.resolve();
  function tx(ctx, fn) {
    const result = tail.then(async () => {
      db.exec("BEGIN IMMEDIATE");
      try {
        let desk = null;
        if (ctx.deskTokenHash) {
          desk =
            get(
              `SELECT d.id, d.recovery_code_cipher, d.last_seen_at
               FROM desk_tokens t
               JOIN desks d ON d.id = t.desk_id
               WHERE t.token_hash = ?`,
              ctx.deskTokenHash,
            ) ||
            get(
              "SELECT id, recovery_code_cipher, last_seen_at FROM desks WHERE desk_token_hash = ?",
              ctx.deskTokenHash,
            );
        }
        const handle = {
          get,
          all,
          run,
          assets,
          list,
          listReceived,
          deskId: desk?.id || null,
          owner: desk?.id || null,
          deskCode: desk ? decryptDeskCode(desk.recovery_code_cipher, desk.id) : null,
          setDesk(next) {
            handle.deskId = next.id;
            handle.owner = next.id;
            handle.deskCode = next.code;
          },
        };
        if (desk) {
          await touchDeskIfStale(handle, desk.id, desk.last_seen_at);
        }
        const value = await fn(handle);
        db.exec("COMMIT");
        return value;
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    });
    tail = result.catch(() => {});
    return result;
  }
  return { tx, close: () => db.close() };
}
