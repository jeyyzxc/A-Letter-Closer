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
const server = app.listen(Number(env.PORT || 4173), "127.0.0.1", () =>
  console.log("Ready at http://127.0.0.1:" + server.address().port),
);
