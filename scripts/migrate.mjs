import { readdir, readFile } from "node:fs/promises";
import { digest } from "../server/postgres.mjs";
import { token, validId } from "../server/common.mjs";
const directory = new URL("../supabase/migrations/", import.meta.url);

export async function transaction(pool, fn, mode = "") {
  const client = await pool.connect();
  try {
    await client.query("BEGIN " + mode);
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}

export async function migrate(pool, stage) {
  if (!["development", "preview", "production"].includes(stage))
    throw Error("Select the target stage");
  const files = (await readdir(directory))
    .filter((x) => /^\d+_\w+\.sql$/.test(x))
    .sort();
  return transaction(pool, async (client) => {
    await client.query("SELECT pg_advisory_xact_lock(290134318)");
    // The migration table is created only after the first schema file.
    let exists = (
      await client.query("SELECT to_regclass('alc.migrations') AS name")
    ).rows[0].name;
    for (const file of files) {
      const sql = (await readFile(new URL(file, directory), "utf8")).replaceAll(
        "\r\n",
        "\n",
      );
      const prev =
        exists &&
        (
          await client.query(
            "SELECT checksum FROM alc.migrations WHERE file=$1",
            [file],
          )
        ).rows[0];
      if (prev) {
        if (prev.checksum !== digest(sql))
          throw Error("Previously applied SQL changed");
        continue;
      }
      await client.query(sql);
      if (!exists) {
        await client.query(
          "CREATE TABLE alc.migrations (file text PRIMARY KEY,checksum text NOT NULL,applied timestamptz NOT NULL DEFAULT now())",
        );
        exists = true;
      }
      await client.query(
        "INSERT INTO alc.migrations(file,checksum) VALUES($1,$2)",
        [file, digest(sql)],
      );
    }
    await client.query(
      "INSERT INTO alc.environment(stage) VALUES ($1) ON CONFLICT DO NOTHING",
      [stage],
    );
    if (
      (await client.query("SELECT stage FROM alc.environment")).rows[0]
        .stage !== stage
    )
      throw Error("Different deployment environment");
    return { schema: files.length, stage };
  });
}

const columns = {
  users: "name,salt,password,password_salt,accepted_terms_at,terms_version",
  sessions: "hash,owner,expires",
  desks: "id,recovery_code_hash,recovery_code_cipher,created_at,last_seen_at",
  letters:
    "id,owner,desk_id,body,status,token,is_time_capsule,open_at,created,updated",
  received_letters:
    "id,desk_id,letter_id,first_opened_at,last_opened_at,hidden_at",
  attachments: "key,letter,mime,size",
};
export const counts = (rows) =>
  Object.fromEntries(Object.keys(columns).map((t) => [t, rows[t].length]));

// Older archives predate desk ownership and separate time-capsule columns.
export function normalizeRecords(rows) {
  rows.desks ??= [];
  rows.received_letters ??= [];
  for (const d of rows.desks) {
    d.created_at = Number(d.created_at);
    d.last_seen_at = Number(d.last_seen_at);
  }
  for (const r of rows.received_letters) {
    r.first_opened_at = Number(r.first_opened_at);
    r.last_opened_at = Number(r.last_opened_at);
    if (r.hidden_at != null) r.hidden_at = Number(r.hidden_at);
  }
  for (const l of rows.letters) {
    l.desk_id ??= l.owner;
    const opensAt = l.status === "private" && JSON.parse(l.body).opensAt;
    l.is_time_capsule = Boolean(l.is_time_capsule || opensAt);
    l.open_at =
      l.open_at || opensAt
        ? new Date(l.open_at || opensAt).toISOString()
        : null;
    l.created = Number(l.created);
    l.updated = Number(l.updated);
  }
  return rows;
}
export async function records(client, includeSessions = true) {
  const rows = {};
  for (const [table, fields] of Object.entries(columns)) {
    if (table === "sessions" && !includeSessions) {
      rows.sessions = [];
      continue;
    }
    const sort =
      table === "attachments"
        ? "position"
        : fields.split(",")[0] + ' COLLATE "C"';
    rows[table] = (
      await client.query(
        "SELECT " + fields + " FROM alc." + table + " ORDER BY " + sort,
      )
    ).rows;
  }
  for (const u of rows.users) {
    if (u.password != null) u.password = u.password.toString("hex");
    if (u.accepted_terms_at != null)
      u.accepted_terms_at = Number(u.accepted_terms_at);
  }
  for (const s of rows.sessions) s.expires = Number(s.expires);
  return normalizeRecords(rows);
}
export async function sqliteSnapshot(path) {
  const { DatabaseSync } = await import("node:sqlite");
  const db = new DatabaseSync(path, { readOnly: true });
  try {
    db.exec("BEGIN");
    if (
      db.prepare("PRAGMA integrity_check").get().integrity_check !== "ok" ||
      db.prepare("PRAGMA foreign_key_check").all().length ||
      db.prepare("PRAGMA user_version").get().user_version > 1
    )
      throw Error("Unsupported or damaged SQLite source");
    const rows = {};
    for (const [table, fields] of Object.entries(columns)) {
      if (table === "attachments") continue;
      const available = new Set(
        db
          .prepare("PRAGMA table_info(" + table + ")")
          .all()
          .map((c) => c.name),
      );
      if (!available.size && ["desks", "received_letters"].includes(table)) {
        rows[table] = [];
        continue;
      }
      const projection = fields
        .split(",")
        .map((name) =>
          !available.has(name) &&
          [
            "password_salt",
            "accepted_terms_at",
            "terms_version",
            "desk_id",
            "is_time_capsule",
            "open_at",
          ].includes(name)
            ? "NULL AS " + name
            : name,
        )
        .join(",");
      rows[table] = db
        .prepare("SELECT " + projection + " FROM " + table + " ORDER BY 1")
        .all();
    }
    for (const u of rows.users) {
      if (u.password != null)
        u.password = Buffer.from(u.password).toString("hex");
    }
    const assets = db
      .prepare(
        "SELECT 1 FROM sqlite_master WHERE type='table' AND name='attachments'",
      )
      .get()
      ? db
          .prepare(
            "SELECT key,letter,mime,length(bytes) AS size FROM attachments ORDER BY rowid",
          )
          .all()
      : [];
    rows.attachments = assets;
    return {
      rows: normalizeRecords(rows),
      read: (key) =>
        Buffer.from(
          db.prepare("SELECT bytes FROM attachments WHERE key=?").get(key)
            .bytes,
        ),
      close: () => db.close(),
    };
  } catch (e) {
    db.close();
    throw e;
  }
}

export async function install(pool, storage, { rows, read }) {
  // A partially uploaded import cannot overwrite an existing object. Queue
  // paths durably before upload and cancel cleanup in the DB commit itself.
  await storage.check();
  for await (const item of storage.list("alc-private"))
    throw Error("Target bucket must be empty");
  const keys = rows.attachments.map((a) => {
    if (!validId(a.key)) throw Error("Invalid attachment key");
    return "media/" + a.key;
  });
  const empty = async (client) => {
    const r = await client.query(
      "SELECT alc.storage_ready() AND NOT EXISTS (SELECT FROM alc.users) AND NOT EXISTS (SELECT FROM alc.desks) AND NOT EXISTS (SELECT FROM alc.letters) AND NOT EXISTS (SELECT FROM alc.attachments) AS ok",
    );
    if (!r.rows[0].ok) throw Error("Target database must be empty");
  };
  await transaction(pool, async (client) => {
    await empty(client);
    for (const path of keys)
      await client.query("INSERT INTO alc.cleanup VALUES($1,$2)", [
        path,
        Date.now() + 86400000,
      ]);
  });
  return transaction(pool, async (client) => {
    await client.query(
      "LOCK TABLE alc.users,alc.desks,alc.letters,alc.received_letters,alc.attachments,alc.sessions IN ACCESS EXCLUSIVE MODE",
    );
    await empty(client);
    for (const [table, fields] of Object.entries(columns)) {
      const names = fields.split(",");
      // Device cookies are never backed up. Fill the legacy NOT NULL column
      // with a fresh random value that cannot authenticate any browser.
      if (table === "desks") names.push("desk_token_hash");
      const sql =
        "INSERT INTO alc." +
        table +
        "(" +
        names.join(",") +
        ") VALUES(" +
        names.map((_, i) => "$" + (i + 1)).join(",") +
        ")";
      for (const row of rows[table]) {
        await client.query(
          sql,
          names.map((name) =>
            name === "desk_token_hash"
              ? token()
              : name === "password" && row[name] != null
                ? Buffer.from(row[name], "hex")
                : row[name],
          ),
        );
        if (table === "attachments") {
          const bytes = await read(row.key),
            path = "media/" + row.key;
          if (bytes.length !== row.size) throw Error("Source size mismatch");
          await storage.put(path, bytes, row.mime);
          const copy = await storage.read(path, row.size);
          if (digest(bytes) !== digest(copy))
            throw Error("Stored media mismatch");
          if (
            !(
              await client.query("DELETE FROM alc.cleanup WHERE path=$1", [
                path,
              ])
            ).rowCount
          )
            throw Error("Import reservation missing");
        }
      }
    }
    const result = await records(client);
    for (const [table, fields] of Object.entries(columns)) {
      const canonical = (list) =>
        JSON.stringify(list.map((r) => fields.split(",").map((k) => r[k])));
      if (canonical(result[table]) !== canonical(rows[table]))
        throw Error("Imported row mismatch");
    }
    return counts(result);
  });
}
