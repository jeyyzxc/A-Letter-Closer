import { connection, mediaBucket, ledgerBucket } from "../server/storage.mjs";
import { poolFor } from "../server/postgres.mjs";
import { migrate, install, sqliteSnapshot, counts } from "./migrate.mjs";
import { backup, restore } from "./backup.mjs";
import { readdir, stat } from "node:fs/promises";
import { join } from "node:path";

const env = process.env;
const [command, arg, approval] = process.argv.slice(2);
async function run() {
  if (command === "audit-sqlite") {
    const copy = await sqliteSnapshot(arg || "letters.sqlite");
    try {
      return counts(copy.rows);
    } finally {
      copy.close();
    }
  }
  const scheduled = ["backup", "monitor"].includes(command);
  const pool = scheduled
    ? poolFor(env.BACKUP_DATABASE_URL, env, "alc_backup")
    : poolFor(env.ADMIN_DATABASE_URL, env, "postgres");
  try {
    const storage = connection(env);
    const project = new URL(env.SUPABASE_S3_ENDPOINT).hostname.split(".")[0];
    const path = env.BACKUP_DIR,
      secret = env.BACKUP_KEY;
    if (command === "migrate") {
      if (arg !== project) throw Error("Confirm target");
      await storage.check();
      return await migrate(pool, approval);
    }
    if (command === "import" && approval === project) {
      // Never replay the legacy source into a project with deletion history.
      for await (const obj of storage.list(ledgerBucket))
        throw Error("Nonempty target");
      const snapshot = await sqliteSnapshot(arg);
      try {
        const after = await install(pool, storage, snapshot);
        return { before: counts(snapshot.rows), after };
      } finally {
        snapshot.close();
      }
    }
    if (command === "backup") return await backup(pool, storage, path, secret);
    if (
      command === "restore" &&
      approval === project &&
      env.SOURCE_FROZEN === "yes"
    ) {
      const source = Object.fromEntries(
        Object.entries(env)
          .filter(([k]) => k.startsWith("SOURCE_"))
          .map(([k, v]) => [k.slice(7), v]),
      );
      if (
        new URL(source.SUPABASE_S3_ENDPOINT).hostname.split(".")[0] === project
      )
        throw Error("Use a new project");
      for await (const obj of storage.list(ledgerBucket))
        throw Error("Nonempty target");
      return await restore(
        pool,
        storage,
        connection(source),
        path,
        secret,
        arg,
      );
    }
    if (command === "monitor") {
      const health = new URL(env.HEALTH_URL);
      if (health.protocol !== "https:" || health.pathname !== "/api/health")
        throw Error("Invalid health endpoint");
      const response = await fetch(health, {
        redirect: "error",
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok || !(await response.json()).ok)
        throw Error("Unhealthy API");
      await storage.check();
      const row = (
        await pool.query(
          "SELECT pg_database_size(current_database()) AS bytes, alc.storage_ready() AS private, (SELECT count(*) FROM alc.cleanup WHERE due < $1) AS overdue",
          [Date.now() - 86400000],
        )
      ).rows[0];
      let storageBytes = 0,
        last = 0;
      for (const bucket of [mediaBucket, ledgerBucket])
        for await (const obj of storage.list(bucket)) storageBytes += obj.Size;
      for (const d of await readdir(path))
        if (/^alc-\d{13}-[a-f0-9-]{36}$/.test(d)) {
          const file = await stat(join(path, d, "manifest.alc")).catch(
            () => null,
          );
          if (file?.isFile() && file.size > 28)
            last = Math.max(last, file.mtimeMs);
        }
      const pgBytes = Number(row.bytes),
        backupAgeHours = Math.floor((Date.now() - last) / 3600000);
      if (
        !row.private ||
        +row.overdue ||
        backupAgeHours >= 26 ||
        !(pgBytes < Number(env.DB_WARN_BYTES)) ||
        !(storageBytes < Number(env.STORAGE_WARN_BYTES))
      )
        process.exitCode = 2;
      return {
        pgBytes,
        storageBytes,
        backupAgeHours,
        private: row.private,
        overdue: +row.overdue,
        alert: !!process.exitCode,
      };
    }
    throw Error("Check command and target");
  } finally {
    await pool.end();
  }
}
try {
  console.log(await run());
} catch (e) {
  // Do not print database details, usernames, object paths, URLs or credentials.
  console.error(
    "Operation failed. Check the runbook, configuration, target and connectivity.",
    /^[0-9A-Z]{5}$/.test(e.code) ? e.code : "",
  );
  process.exitCode = 1;
}
