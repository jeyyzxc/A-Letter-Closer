import pg from "pg";
import { digest } from "./common.mjs";
import { decryptDeskCode, touchDeskIfStale } from "./desk.mjs";

export { digest };

// Parsing errors from URL may contain the entire connection string.
// Only propagate fixed labels to the deployment logs.
export class PoolConfigError extends Error {}

export function poolFor(url, env = process.env, role = "alc_app") {
  if (!url?.trim()) throw new PoolConfigError("DB_URL_MISSING");
  url = url.trim();
  if (url.length > 1 && /["']/.test(url[0]) && url.at(-1) === url[0])
    url = url.slice(1, -1).trim();
  // A deployment can keep the app login and its public pooler host separate.
  // Only complete a credential-only URI. Never redirect a full URL.
  const host = env.SUPABASE_DB_POOLER_HOST?.trim();
  const login = /^(postgres(?:ql)?:\/\/alc_app\.[a-z0-9]+:)([^/\r\n]+)$/.exec(
    url,
  );
  if (role === "alc_app" && host && login) {
    if (!/^aws-\d+-[a-z0-9-]+\.pooler\.supabase\.com$/.test(host))
      throw new PoolConfigError("DB_HOST_CONFIG");
    const encoded = encodeURIComponent(login[2]).replace(
      /%25([0-9a-f]{2})/gi,
      "%$1",
    );
    url = login[1] + encoded + "@" + host + ":6543/postgres";
  }
  let u;
  try {
    u = new URL(url);
  } catch {
    throw new PoolConfigError("DB_URL_FORMAT");
  }
  const expected = new URL(env.SUPABASE_S3_ENDPOINT).hostname.split(".")[0];
  if (!["postgresql:", "postgres:"].includes(u.protocol) || u.search || u.hash)
    throw new PoolConfigError("DB_URL_FORMAT");
  if (!u.hostname.endsWith(".pooler.supabase.com"))
    throw new PoolConfigError("DB_POOLER_HOST");
  if (u.username !== role + "." + expected)
    throw new PoolConfigError("DB_ROLE_OR_PROJECT");
  if (!u.password || u.password === "APP_PASSWORD")
    throw new PoolConfigError("DB_PASSWORD_MISSING");
  if (
    u.port !== (role === "alc_app" ? "6543" : "5432") ||
    u.pathname !== "/postgres"
  )
    throw new PoolConfigError("DB_PORT_OR_PATH");
  const pool = new pg.Pool({
    connectionString: url,
    max: role === "alc_app" ? 3 : 1,
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 8000,
    ssl: {
      rejectUnauthorized: true,
      ...(env.DATABASE_CA_BASE64
        ? { ca: Buffer.from(env.DATABASE_CA_BASE64, "base64").toString() }
        : {}),
    },
  });
  pool.on("error", () => console.error("PostgreSQL connection interrupted."));
  return pool;
}

// SQLite and PostgreSQL share the same parameterized application statements.
// No prepared statement names, session state or reliance on pooler affinity.
function operations(client) {
  async function run(sql, ...args) {
    let i = 0;
    const result = await client.query(
      sql.replaceAll("?", () => "$" + ++i),
      args,
    );
    for (const row of result.rows)
      for (const k of [
        "created",
        "updated",
        "expires",
        "revision",
        "opensAt",
        "size",
        "firstOpenedAt",
        "lastOpenedAt",
        "last_seen_at",
      ])
        if (row[k] != null) row[k] = Number(row[k]);
    // Do not lose the millisecond portion of a time capsule's release time
    // when the shared handler parses the PostgreSQL timestamp.
    for (const row of result.rows) {
      if (row.open_at instanceof Date) row.open_at = row.open_at.toISOString();
    }
    return { changes: result.rowCount, rows: result.rows };
  }
  const all = async (...args) => (await run(...args)).rows;
  const get = async (...args) => (await all(...args))[0];
  return {
    run,
    all,
    get,
    cloud: true,
    assets: (id) =>
      all(
        "SELECT key,mime,size FROM attachments WHERE letter=? ORDER BY position",
        id,
      ),
    lock: async (deskId) => {
      await get("SELECT pg_advisory_xact_lock(hashtextextended(?,0))", deskId);
    },
    list: (deskId) =>
      all(
        `SELECT l.id,l.status,l.token AS "shareToken",l.is_time_capsule AS "isTimeCapsule",l.open_at AS "openAt",l.created,l.updated,
       fields.kind,fields."to",fields.sender,fields.paper,fields.envelope,fields.seal,fields."sealDesign",
       fields.gifts->0 IS NOT NULL AS "hasGifts",
       btrim(coalesce(fields.ps, '')) <> '' AS "hasPs",
       (fields.soundtrack IS NOT NULL OR coalesce(fields."musicId", '') <> '') AS "hasSoundtrack",
       coalesce(att.has_photos, false) AS "hasPhotos",
       coalesce(att.has_audio, false) AS "hasAudio",
       CASE WHEN fields."openedAt" IS NULL THEN fields."opensAt" END AS "opensAt"
       FROM letters l
       CROSS JOIN LATERAL jsonb_to_record(l.body::jsonb) AS fields(
         kind text, "to" text, sender text, paper text, envelope text, seal text, "sealDesign" text,
         gifts jsonb, ps text, soundtrack jsonb, "musicId" text, "opensAt" bigint, "openedAt" bigint
       )
       LEFT JOIN (
         SELECT a.letter,
                bool_or(a.mime LIKE 'image/%') AS has_photos,
                bool_or(a.mime LIKE 'audio/%') AS has_audio
         FROM attachments a
         JOIN letters l2 ON l2.id = a.letter
         WHERE l2.desk_id = ?
         GROUP BY a.letter
       ) att ON att.letter = l.id
       WHERE l.desk_id=? ORDER BY l.updated DESC`,
        deskId,
        deskId,
      ),
    listReceived: (deskId) =>
      all(
        `SELECT r.id AS "receivedId",
       r.first_opened_at AS "firstOpenedAt",
       r.last_opened_at AS "lastOpenedAt",
       l.id,
       l.token AS "shareToken",
       l.created,
       l.updated,
       fields.sender,
       fields."to",
       fields.paper,
       fields.envelope,
       fields.seal,
       fields."sealDesign",
       fields.gifts->0 IS NOT NULL AS "hasGifts",
       btrim(coalesce(fields.ps, '')) <> '' AS "hasPs",
       (fields.soundtrack IS NOT NULL OR coalesce(fields."musicId", '') <> '') AS "hasSoundtrack",
       coalesce(att.has_photos, false) AS "hasPhotos",
       coalesce(att.has_audio, false) AS "hasAudio"
       FROM received_letters r
       JOIN letters l ON l.id = r.letter_id
       CROSS JOIN LATERAL jsonb_to_record(l.body::jsonb) AS fields(
         sender text, "to" text, paper text, envelope text, seal text, "sealDesign" text,
         gifts jsonb, ps text, soundtrack jsonb, "musicId" text
       )
       LEFT JOIN (
         SELECT a.letter,
                bool_or(a.mime LIKE 'image/%') AS has_photos,
                bool_or(a.mime LIKE 'audio/%') AS has_audio
         FROM attachments a
         JOIN received_letters r2 ON r2.letter_id = a.letter
         WHERE r2.desk_id = ? AND r2.hidden_at IS NULL
         GROUP BY a.letter
       ) att ON att.letter = l.id
       WHERE r.desk_id=? AND r.hidden_at IS NULL AND l.status='shared' AND l.token IS NOT NULL
       ORDER BY r.last_opened_at DESC`,
        deskId,
        deskId,
      ),
  };
}

export function postgres(pool, storage, stage = "development") {
  async function tx(ctx, fn) {
    const client = await pool.connect();
    let destroy = false;
    try {
      await client.query("BEGIN; SET LOCAL search_path=pg_catalog,alc");
      const db = operations(client);
      const ready = await db.get(
        `SELECT current_user AS role, alc.storage_ready() AS private, (SELECT stage FROM alc.environment) AS stage,
       set_config('alc.desk_token',?,true),set_config('alc.desk_code',?,true),
       set_config('alc.share',?,true),set_config('alc.desk','',true),set_config('alc.owner','',true)`,
        ctx.deskTokenHash || "",
        ctx.deskCodeHash || "",
        ctx.share || "",
      );
      if (ready.role !== "alc_app" || ready.stage !== stage || !ready.private)
        throw Error("Invalid storage configuration");

      db.setDesk = async (next) => {
        db.deskId = next.id;
        db.owner = next.id;
        db.deskCode = next.code;
        await db.get(
          "SELECT set_config('alc.desk',?,true), set_config('alc.owner',?,true)",
          next.id,
          next.id,
        );
      };

      if (ctx.deskTokenHash) {
        const find = () =>
          db.get(
            `SELECT d.id, d.recovery_code_cipher, d.last_seen_at
             FROM desk_tokens t
             JOIN desks d ON d.id = t.desk_id
             WHERE t.token_hash = ?`,
            ctx.deskTokenHash,
          );
        let desk = await find();
        if (desk && ctx.write) {
          await db.lock(desk.id);
          desk = await find();
        }
        if (desk) {
          await db.setDesk({
            id: desk.id,
            code: decryptDeskCode(desk.recovery_code_cipher, desk.id),
          });
          await touchDeskIfStale(db, desk.id, desk.last_seen_at);
        }
      }
      const result = await fn(db);
      await client.query("COMMIT");
      return result;
    } catch (e) {
      try {
        await client.query("ROLLBACK");
      } catch {
        destroy = true;
      }
      throw e;
    } finally {
      client.release(destroy);
    }
  }
  async function sweep(limit = 10) {
    const rows = await tx({}, (db) =>
      db.all(
        "SELECT path FROM cleanup WHERE due<=? ORDER BY due LIMIT ?",
        Date.now(),
        limit,
      ),
    );
    for (let i = 0; i < rows.length; i += 5) {
      const attempts = await Promise.allSettled(
        rows.slice(i, i + 5).map(async ({ path }) => {
          await storage.remove(path);
          await tx({}, (db) =>
            db.run(
              "DELETE FROM cleanup WHERE path=? AND due<=?",
              path,
              Date.now(),
            ),
          );
        }),
      );
      if (attempts.some((r) => r.status === "rejected"))
        throw Error("Storage deletion pending");
    }
    return rows.length;
  }
  return { tx, storage, sweep, cloud: true, close: () => pool.end() };
}
