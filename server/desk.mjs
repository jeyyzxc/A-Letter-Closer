import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";
import { digest, problem, token } from "./common.mjs";

export const DESK_AGE = 2 * 365 * 24 * 60 * 60 * 1000; // 2 years
const DESK_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"; // 31 unambiguous chars
const MAX_TOKENS_PER_DESK = 15;
const LAST_SEEN_TOUCH_MS = 5 * 60 * 1000;

// Loopback SQLite uses a bounded in-memory sliding bucket map. Hosted uses alc.throttle.
const localBuckets = new Map();

function cipherKey(deskId) {
  const secret =
    process.env.DESK_CODE_SECRET ||
    process.env.CRON_SECRET ||
    "alc-local-desk-secret-v1";
  return createHash("sha256")
    .update(secret + ":desk-code:" + deskId)
    .digest();
}

export function encryptDeskCode(code, deskId) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", cipherKey(deskId), iv);
  const enc = Buffer.concat([cipher.update(code, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString("hex")}:${tag.toString("hex")}:${enc.toString("hex")}`;
}

export function decryptDeskCode(payload, deskId) {
  if (typeof payload !== "string" || !payload.startsWith("v1:")) return "";
  const [, ivHex, tagHex, ctHex] = payload.split(":");
  if (!ivHex || !tagHex || !ctHex) return "";
  try {
    const decipher = createDecipheriv(
      "aes-256-gcm",
      cipherKey(deskId),
      Buffer.from(ivHex, "hex"),
    );
    decipher.setAuthTag(Buffer.from(tagHex, "hex"));
    const out = Buffer.concat([
      decipher.update(Buffer.from(ctHex, "hex")),
      decipher.final(),
    ]);
    return out.toString("utf8");
  } catch {
    return "";
  }
}

export function hashDeskToken(rawToken) {
  return digest("desk-token:" + rawToken);
}

export function hashDeskCode(normalizedCode) {
  return digest("desk-code:" + normalizedCode);
}

export function generateDeskCode() {
  let chars = "";
  while (chars.length < 8) {
    const buf = randomBytes(16);
    for (const byte of buf) {
      if (byte >= 248) continue; // 248 = 31 * 8 -> unbiased modulo
      chars += DESK_ALPHABET[byte % DESK_ALPHABET.length];
      if (chars.length === 8) break;
    }
  }
  return `ALC-${chars.slice(0, 4)}-${chars.slice(4, 8)}`;
}

export function normalizeDeskCode(raw) {
  if (typeof raw !== "string") return null;
  let cleaned = raw.trim().toUpperCase().replace(/[\s-]+/g, "");
  if (cleaned.startsWith("ALC")) cleaned = cleaned.slice(3);
  if (cleaned.length !== 8) return null;
  for (const ch of cleaned) {
    if (!DESK_ALPHABET.includes(ch)) return null;
  }
  return `ALC-${cleaned.slice(0, 4)}-${cleaned.slice(4, 8)}`;
}

export async function createDesk(db) {
  const now = Date.now();
  for (let attempt = 0; attempt < 5; attempt++) {
    const id = token();
    const rawToken = token();
    const code = generateDeskCode();
    const tokenHash = hashDeskToken(rawToken);
    const codeHash = hashDeskCode(code);
    const codeCipher = encryptDeskCode(code, id);
    // A named conflict target requires SELECT on the proposed row in Postgres.
    // A first-time visitor has no desk yet. Retry any unique collision without
    // reading another desk or relaxing the lookup policy.
    const inserted = await db.run(
      `INSERT INTO desks(id, desk_token_hash, recovery_code_hash, recovery_code_cipher, created_at, last_seen_at)
       VALUES(?,?,?,?,?,?)
       ON CONFLICT DO NOTHING`,
      id,
      tokenHash,
      codeHash,
      codeCipher,
      now,
      now,
    );
    if (!inserted.changes) continue;
    await db.setDesk({ id, code });
    await db.run(
      "INSERT INTO desk_tokens(token_hash, desk_id, created_at, last_seen_at) VALUES(?,?,?,?)",
      tokenHash,
      id,
      now,
      now,
    );
    return { id, code, rawToken };
  }
  throw problem(503, "Unable to create your stationery desk. Please try again.");
}

export async function touchDeskIfStale(db, deskId, lastSeenAt) {
  const now = Date.now();
  if (now - Number(lastSeenAt || 0) < LAST_SEEN_TOUCH_MS) return;
  await db.run("UPDATE desks SET last_seen_at=? WHERE id=?", now, deskId);
}

async function mintDeviceToken(db, deskId) {
  const now = Date.now();
  const rawToken = token();
  const tokenHash = hashDeskToken(rawToken);
  await db.run(
    "INSERT INTO desk_tokens(token_hash, desk_id, created_at, last_seen_at) VALUES(?,?,?,?)",
    tokenHash,
    deskId,
    now,
    now,
  );
  await db.run("UPDATE desks SET last_seen_at=? WHERE id=?", now, deskId);
  const active = await db.all(
    "SELECT token_hash FROM desk_tokens WHERE desk_id=? ORDER BY last_seen_at DESC",
    deskId,
  );
  if (active.length > MAX_TOKENS_PER_DESK) {
    for (const stale of active.slice(MAX_TOKENS_PER_DESK)) {
      await db.run("DELETE FROM desk_tokens WHERE token_hash=?", stale.token_hash);
    }
  }
  return rawToken;
}

export async function restoreDeskByCode(
  db,
  rawCode,
  { currentDeskId = null, silent = false } = {},
) {
  const normalized = normalizeDeskCode(rawCode);
  if (!normalized) {
    if (silent) return null;
    throw problem(
      400,
      "Enter a valid Desk Code (for example, ALC-7K92-M4PX).",
      "code",
    );
  }
  const row = await db.get(
    "SELECT id, recovery_code_cipher FROM desks WHERE recovery_code_hash=?",
    hashDeskCode(normalized),
  );
  if (!row) {
    if (silent) return null;
    throw problem(
      404,
      "We couldn’t find a desk with that code. Check the characters and try again.",
      "code",
    );
  }
  if (currentDeskId && row.id === currentDeskId) {
    return { id: row.id, code: normalized, alreadyActive: true };
  }
  // Bind the verified desk before minting or pruning that desk's tokens.
  await db.setDesk({ id: row.id, code: normalized });
  if (db.cloud) await db.lock(row.id);
  const rawToken = await mintDeviceToken(db, row.id);
  return { id: row.id, code: normalized, rawToken, restored: true };
}

export async function recordReceivedLetter(db, { deskId, letterId }) {
  if (!deskId || !letterId) return;
  const now = Date.now();
  await db.run(
    `INSERT INTO received_letters(id, desk_id, letter_id, first_opened_at, last_opened_at, hidden_at)
     VALUES(?,?,?,?,?,NULL)
     ON CONFLICT(desk_id, letter_id)
     DO UPDATE SET last_opened_at = excluded.last_opened_at, hidden_at = NULL`,
    token(),
    deskId,
    letterId,
    now,
    now,
  );
}

export async function removeReceivedLetter(db, { deskId, id }) {
  if (!deskId || typeof id !== "string" || !/^[a-f0-9]{64}$/.test(id)) {
    throw problem(404, "Received letter not found.");
  }
  const now = Date.now();
  const res = await db.run(
    `UPDATE received_letters
     SET hidden_at = ?
     WHERE desk_id = ? AND (id = ? OR letter_id = ?) AND hidden_at IS NULL`,
    now,
    deskId,
    id,
    id,
  );
  if (!res.changes) throw problem(404, "Received letter not found.");
  return { removed: true };
}

export async function throttle(
  store,
  subject,
  group,
  limit,
  windowMs = 60000,
  message = "Please wait a moment before trying again.",
) {
  const now = Date.now();
  const slot = Math.floor(now / windowMs);
  const key = digest(`${group}:${subject}:${slot}`);
  if (store.cloud) {
    const row = await store.tx({}, (db) =>
      db.get(
        "INSERT INTO throttle VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET hits=throttle.hits+1 RETURNING hits",
        key,
        now + windowMs * 2,
      ),
    );
    if (Number(row?.hits || 0) > limit) {
      const err = problem(429, message);
      err.retryAfter = Math.ceil(windowMs / 1000);
      throw err;
    }
    return;
  }
  if (localBuckets.size >= 1024) {
    for (const [k, entry] of localBuckets) {
      if (entry.expires <= now) localBuckets.delete(k);
    }
  }
  const prev = localBuckets.get(key);
  const hits = prev && prev.expires > now ? prev.hits + 1 : 1;
  localBuckets.set(key, { hits, expires: now + windowMs * 2 });
  if (hits > limit) {
    const err = problem(429, message);
    err.retryAfter = Math.ceil(windowMs / 1000);
    throw err;
  }
}
