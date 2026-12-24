import { application } from "./app.mjs";
import { poolFor, postgres } from "./postgres.mjs";
import { connection } from "./storage.mjs";
export function production(env = process.env, opts = {}) {
  if (
    env.VERCEL &&
    !["development", "preview", "production"].includes(env.VERCEL_ENV)
  )
    throw Error("Missing deployment environment");
  if (!env.CRON_SECRET || env.CRON_SECRET.length < 32)
    throw Error("Missing maintenance configuration");
  const storage = connection(env);
  const store = postgres(
    poolFor(env.DATABASE_URL, env),
    storage,
    env.VERCEL_ENV || "production",
  );
  return application(store, {
    ...opts,
    secure: true,
    cronSecret: env.CRON_SECRET,
  });
}
