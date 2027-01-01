export const MIN_MESSAGE_CHARS = 10;
export const MAX_LETTERS_PER_ACCOUNT = 200;

export const limits = {
  to: 80,
  sender: 80,
  greeting: 80,
  message: 4000,
  signature: 100,
  signText: 100,
  ps: 300,
  psPin: 4,
  giftNote: 100,
  search: 80,
};

export const SINGLE_LINE_FIELDS = [
  "to",
  "sender",
  "greeting",
  "signature",
  "signText",
];

// Strips unsafe C0/C1 control characters and BiDi spoofing overrides while
// preserving safe Unicode text (and newlines for multi-line fields).
const UNSAFE_CTRL_RE =
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/g;
const HAS_UNSAFE_CTRL_RE =
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/;
const LINE_BREAK_RE = /[\r\n\u2028\u2029]+/g;
const HAS_LINE_BREAK_RE = /[\r\n\u2028\u2029]/;

export function truncateCodeUnits(str, max) {
  if (typeof str !== "string" || str.length <= max) return str || "";
  if (max <= 0) return "";
  let end = max;
  const last = str.charCodeAt(end - 1);
  if (last >= 0xd800 && last <= 0xdbff) end -= 1;
  return str.slice(0, end);
}

export function sanitizeSingleLine(value, max = 100) {
  if (typeof value !== "string") return "";
  const cleaned = value
    .replace(LINE_BREAK_RE, " ")
    .replace(UNSAFE_CTRL_RE, "");
  return truncateCodeUnits(cleaned, max);
}

export function sanitizeMultiLine(value, max = 4000) {
  if (typeof value !== "string") return "";
  const cleaned = value
    .replace(/\r\n?|\u2028|\u2029/g, "\n")
    .replace(UNSAFE_CTRL_RE, "");
  return truncateCodeUnits(cleaned, max);
}

export function hasUnsafeControlChars(value) {
  return typeof value === "string" && HAS_UNSAFE_CTRL_RE.test(value);
}

export function hasLineBreak(value) {
  return typeof value === "string" && HAS_LINE_BREAK_RE.test(value);
}

export function counterTone(length, max) {
  if (!max || length < Math.ceil(max * 0.8)) return null;
  if (length >= max) return "limit";
  if (length >= Math.ceil(max * 0.95)) return "warn";
  return "muted";
}

/**
 * Lightweight Step 1 completeness check used by route guards without pulling
 * full stationery/gift catalog schemas into the initial landing bundle.
 */
export function unfinishedBasic(data) {
  if (!data || typeof data !== "object") return "Write your message before continuing.";
  if (!String(data.to || "").trim())
    return "Who is this letter for? Add a recipient name.";
  const trimmedMsg = String(data.message || "").trim();
  if (!trimmedMsg) return "Write your message before continuing.";
  if (trimmedMsg.length < MIN_MESSAGE_CHARS)
    return `Write at least ${MIN_MESSAGE_CHARS} characters before continuing.`;
  const ps = String(data.ps || "");
  if (ps.length > 0 && !ps.trim())
    return "Write a note for your P.S., or clear it to leave it blank.";
  if (ps.trim() && data.psMode === "pin" && !/^\d{4}$/.test(data.psPin || ""))
    return "Enter a 4-digit PIN for your hidden P.S.";
  return null;
}
