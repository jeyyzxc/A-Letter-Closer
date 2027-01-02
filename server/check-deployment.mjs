import { production, startupCode } from "./production.mjs";

// Vercel can successfully build static files even when every function would
// fail to initialize. Reuse the runtime checks before promoting production.
// Creating the handler is lazy and does not open a database or S3 connection.
if (process.env.VERCEL_ENV === "production") {
  try {
    production();
  } catch (error) {
    // Never log the original exception. It can contain a connection string.
    console.error("ALC_STARTUP", startupCode(error));
    console.error("Check the production settings in docs/DEPLOYMENT.md.");
    process.exitCode = 1;
  }
}
