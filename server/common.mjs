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
