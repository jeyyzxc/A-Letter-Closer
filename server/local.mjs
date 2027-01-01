import { DatabaseSync } from "node:sqlite";
import { migrate } from "./media.mjs";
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
    CREATE TABLE IF NOT EXISTS letters(id TEXT PRIMARY KEY,owner TEXT,body TEXT,status TEXT,token TEXT UNIQUE,created INTEGER,updated INTEGER);
    CREATE INDEX IF NOT EXISTS byOwner ON letters(owner,updated);
  `);
  const userCols = new Set(
    db.prepare("PRAGMA table_info(users)").all().map((c) => c.name),
  );
  if (!userCols.has("password_salt")) {
    db.exec("ALTER TABLE users ADD COLUMN password_salt TEXT");
  }
  if (!userCols.has("accepted_terms_at")) {
    db.exec("ALTER TABLE users ADD COLUMN accepted_terms_at INTEGER");
  }
  if (!userCols.has("terms_version")) {
    db.exec("ALTER TABLE users ADD COLUMN terms_version TEXT");
  }
  migrate(db);
  const get = (sql, ...args) => db.prepare(sql).get(...args);
  const all = (sql, ...args) => db.prepare(sql).all(...args);
  const run = (sql, ...args) => db.prepare(sql).run(...args);
  const assets = (id) =>
    all(
      "SELECT key,mime,length(bytes) AS size FROM attachments WHERE letter=? ORDER BY rowid",
      id,
    );
  const list = (owner) =>
    all(
      `SELECT id,status,created,updated,json_extract(body,'$.kind') AS kind,
     json_extract(body,'$.to') AS "to",json_extract(body,'$.paper') AS paper,
     json_extract(body,'$.envelope') AS envelope,
     json_extract(body,'$.seal') AS seal,
     json_extract(body,'$.sealDesign') AS sealDesign,
     json_extract(body,'$.gifts[0]') IS NOT NULL AS hasGifts,
     length(trim(coalesce(json_extract(body,'$.ps'), ''))) > 0 AS hasPs,
     EXISTS(SELECT 1 FROM attachments WHERE letter=letters.id AND mime LIKE 'image/%') AS hasPhotos,
     EXISTS(SELECT 1 FROM attachments WHERE letter=letters.id AND mime LIKE 'audio/%') AS hasAudio,
     CASE WHEN json_extract(body,'$.openedAt') IS NULL THEN json_extract(body,'$.opensAt') END AS opensAt
     FROM letters WHERE owner=? ORDER BY updated DESC`,
      owner,
    );
  let tail = Promise.resolve();
  function tx(ctx, fn) {
    const result = tail.then(async () => {
      db.exec("BEGIN IMMEDIATE");
      try {
        const owner =
          ctx.session &&
          get(
            "SELECT owner FROM sessions WHERE hash=? AND expires>?",
            ctx.session,
            Date.now(),
          )?.owner;
        const value = await fn({ get, all, run, assets, list, owner });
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
