import pg from "pg";
import { createHash } from "node:crypto";

export const digest = (text) => createHash("sha256").update(text).digest("hex");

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
    // Escape delimiters before attaching the host. Retain existing %XX
    // escapes, including encoded slashes in a password.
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
      ])
        if (row[k] != null) row[k] = Number(row[k]);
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
    lock: async (owner) => {
      await get("SELECT pg_advisory_xact_lock(hashtextextended(?,0))", owner);
    },
    list: (owner) =>
      all(
        `SELECT id,status,created,updated,fields.kind,fields."to",paper,envelope,seal,"sealDesign",
       gifts->0 IS NOT NULL AS "hasGifts",
       btrim(coalesce(ps, '')) <> '' AS "hasPs",
       EXISTS(SELECT 1 FROM attachments WHERE letter=letters.id AND mime LIKE 'image/%') AS "hasPhotos",
       EXISTS(SELECT 1 FROM attachments WHERE letter=letters.id AND mime LIKE 'audio/%') AS "hasAudio",
       CASE WHEN "openedAt" IS NULL THEN "opensAt" END AS "opensAt"
       FROM letters CROSS JOIN LATERAL jsonb_to_record(body::jsonb) AS fields(
         kind text, "to" text, paper text, envelope text, seal text, "sealDesign" text,
         gifts jsonb, ps text, "opensAt" bigint, "openedAt" bigint
       )
       WHERE owner=? ORDER BY updated DESC`,
        owner,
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
       set_config('alc.session',?,true),set_config('alc.login',?,true),
       set_config('alc.share',?,true),set_config('alc.owner','',true)`,
        ctx.session || "",
        ctx.login || "",
        ctx.share || "",
      );
      if (ready.role !== "alc_app" || ready.stage !== stage || !ready.private)
        throw Error("Invalid storage configuration");
      if (ctx.session) {
        const find = async () =>
          (
            await db.get(
              "SELECT owner FROM sessions WHERE hash=? AND expires>?",
              ctx.session,
              Date.now(),
            )
          )?.owner;
        db.owner = await find();
        if (db.owner && ctx.write) {
          await db.lock(db.owner);
          db.owner = await find();
        }
        if (db.owner)
          await db.get("SELECT set_config('alc.owner',?,true)", db.owner);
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
  // Only due paths may be removed. A failed Storage call leaves work queued.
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
