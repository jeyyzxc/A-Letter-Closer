import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { application } from "./app.mjs";
import { production } from "./production.mjs";
import { postgres, poolFor } from "./postgres.mjs";
import { connection } from "./storage.mjs";
import { startReminderPoller } from "./notifications.mjs";

const envFile = fileURLToPath(new URL("../.env", import.meta.url));
if (process.env.NODE_ENV !== "test" && existsSync(envFile)) {
  try {
    process.loadEnvFile?.(envFile);
  } catch {
    /* Ignore malformed optional local .env file; explicit shell env still applies. */
  }
}

const dist = fileURLToPath(new URL("../dist", import.meta.url));
const env = process.env;
const hosted = env.VERCEL || env.VERCEL_ENV || env.NODE_ENV === "production";
const remote = Object.keys(env).some(
  (k) => k === "DATABASE_URL" || k.startsWith("SUPABASE_"),
);
let activeStore = null;
const app = hosted
  ? production(env, { dist })
  : remote
    ? ((activeStore = postgres(poolFor(env.DATABASE_URL), connection())),
      application(activeStore, {
        dist,
        cronSecret: env.CRON_SECRET,
      }))
    : ((activeStore = (await import("./local.mjs")).local()),
      application(activeStore, { dist }));
const port = Number(env.PORT || 4175);
let stopReminders = null;
const server = app.listen(port, "127.0.0.1", () => {
  const listeningPort = server.address().port;
  const localUrl = "http://127.0.0.1:" + listeningPort;
  console.log("Ready at " + localUrl);
  if (activeStore && env.NODE_ENV !== "test") {
    stopReminders = startReminderPoller(activeStore, {
      appUrl: env.APP_URL || env.PUBLIC_APP_URL || localUrl,
    });
  }
});
server.on("close", () => {
  stopReminders?.();
  stopReminders = null;
});
// Keep idle sockets open longer than browser keep-alive pools so multi-photo
// canvas compression pauses never trigger mid-upload ECONNRESET / Failed to fetch.
server.keepAliveTimeout = 65000;
server.headersTimeout = 66000;
server.requestTimeout = 120000;
server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(
      `Port ${port} is already in use by an older server process.\n` +
        `Stop the older process (Ctrl+C in its terminal, or run:\n` +
        `  Get-NetTCPConnection -LocalPort ${port} | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }\n` +
        `in PowerShell), then run npm run dev or npm start again.`,
    );
    process.exit(1);
  }
  throw err;
});
