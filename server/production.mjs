import { application } from "./app.mjs";
import { PoolConfigError, poolFor, postgres } from "./postgres.mjs";
import { connection } from "./storage.mjs";

export function startupCode(error) {
  if (error instanceof PoolConfigError) return error.message;
  switch (error?.message) {
    case "Missing deployment environment":
      return "VERCEL_ENV";
    case "Missing maintenance configuration":
      return "CRON_SECRET";
    case "Missing private Storage configuration":
      return "S3_CONFIG";
    default:
      return "INITIALIZATION";
  }
}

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
