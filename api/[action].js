import { production, startupCode } from "../server/production.mjs";

// This entry point has no SQLite import, fallback or writable file path.
let handler;
export default function api(req, res) {
  try {
    handler ??= production();
  } catch (error) {
    console.error("ALC_STARTUP", startupCode(error));
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", "application/json");
    res.statusCode = 503;
    return res.end(
      JSON.stringify({
        error: "Private storage is unavailable. Please try again later.",
      }),
    );
  }
  return handler(req, res);
}
