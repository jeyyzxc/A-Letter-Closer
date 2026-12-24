import pg from "pg";
import EmbeddedPostgres from "embedded-postgres";
import { randomBytes } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "node:net";
import { once } from "node:events";
import { migrate } from "../../scripts/migrate.mjs";

async function freePort() {
  const s = createServer().listen(0, "127.0.0.1");
  await once(s, "listening");
  const { port } = s.address();
  s.close();
  await once(s, "close");
  return port;
}
export async function cluster(fn) {
  const dir = await mkdtemp(join(tmpdir(), "alc-test-"));
  const port = await freePort(),
    password = randomBytes(24).toString("hex");
  const server = new EmbeddedPostgres({
    databaseDir: join(dir, "pg"),
    password,
    port,
    initdbFlags: ["--encoding=UTF8", "--locale=C"],
    postgresFlags: ["-h", "127.0.0.1"],
    authMethod: "scram-sha-256",
    onLog: () => {},
  });
  const config = {
    user: "postgres",
    database: "postgres",
    password,
    port,
    host: "127.0.0.1",
    max: 4,
  };
  const admin = new pg.Pool(config),
    pools = [admin];
  try {
    await server.initialise();
    await server.start();
    await admin.query(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE SCHEMA storage;
   CREATE TABLE storage.buckets(id text,public boolean);
   INSERT INTO storage.buckets VALUES('alc-private',false),('alc-ledger',false);
   CREATE TABLE storage.objects(bucket_id text);
   ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;`);
    await migrate(admin, "development");
    await migrate(admin, "development");
    await admin.query("ALTER ROLE alc_app PASSWORD '" + password + "'");
    await admin.query("ALTER ROLE alc_backup PASSWORD '" + password + "'");
    const runtime = (user = "alc_app") => {
      const pool = new pg.Pool({ ...config, user });
      pools.push(pool);
      return pool;
    };
    await fn(admin, runtime, dir, { ...config, user: "alc_app" });
  } finally {
    for (const pool of pools) if (!pool.ending) await pool.end();
    await server.stop();
    await rm(dir, { recursive: true, force: true, maxRetries: 4 });
  }
}
