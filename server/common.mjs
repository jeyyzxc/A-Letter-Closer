import { createHash, randomBytes } from "node:crypto";
export const digest = (text) => createHash("sha256").update(text).digest("hex");
export const token = () => randomBytes(32).toString("hex");
export const validId = (v) => typeof v === "string" && /^[a-f0-9]{64}$/.test(v);
export const problem = (status, message, field) =>
  Object.assign(new Error(message), { status, display: true, field });
export const conflict = () =>
  problem(
    409,
    "This letter changed in another tab. Reload to see the latest version.",
  );

export function parseUtcMs(value, fallbackMs = 0) {
  if (value instanceof Date) {
    const t = value.getTime();
    if (Number.isFinite(t)) return t;
  } else if (typeof value === "number") {
    if (Number.isFinite(value)) return value;
  } else if (typeof value === "string" && value.trim()) {
    const t = Date.parse(value.trim());
    if (Number.isFinite(t)) return t;
  }
  const fb = Number(fallbackMs || 0);
  return Number.isFinite(fb) ? fb : 0;
}

export function toUtcIso(value, fallbackMs = 0) {
  const ms = parseUtcMs(value, fallbackMs);
  return ms > 0 ? new Date(ms).toISOString() : null;
}
