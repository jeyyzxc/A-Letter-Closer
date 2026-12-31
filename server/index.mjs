import { fileURLToPath } from "node:url";
import { application } from "./app.mjs";
import { production } from "./production.mjs";
import { postgres, poolFor } from "./postgres.mjs";
import { connection } from "./storage.mjs";

const dist = fileURLToPath(new URL("../dist", import.meta.url));
const env = process.env;
const hosted = env.VERCEL || env.VERCEL_ENV || env.NODE_ENV === "production";
const remote = Object.keys(env).some(
  (k) => k === "DATABASE_URL" || k.startsWith("SUPABASE_"),
);
const app = hosted
  ? production(env, { dist })
  : remote
    ? application(postgres(poolFor(env.DATABASE_URL), connection()), {
        dist,
        cronSecret: env.CRON_SECRET,
      })
    : application((await import("./local.mjs")).local(), { dist });
const port = Number(env.PORT || 4175);
const server = app.listen(port, "127.0.0.1", () =>
  console.log("Ready at http://127.0.0.1:" + server.address().port),
);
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
