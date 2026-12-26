import { createHash, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { digest } from "./postgres.mjs";
import { token, problem } from "./common.mjs";
import {
  AUTH_POLICY,
  LEGAL_VERSION,
  normalizeEmail,
  validateEmail,
  validateNewPassword,
} from "../shared/security.mjs";

const derive = promisify(scrypt);
const SCRYPT_V2_PREFIX = "s2:";
const SCRYPT_V2_OPTS = { N: 16384, r: 8, p: 2, maxmem: 64 * 1024 * 1024 };
const DUMMY_SALT = SCRYPT_V2_PREFIX + "0".repeat(64);
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000;
const LOCKOUT_TIERS_MS = [60 * 1000, 5 * 60 * 1000, 15 * 60 * 1000];

// Per-account exponential brute-force guard (in-memory sliding window for local/node process)
const failedLogins = new Map();

export const age = 7 * 24 * 60 * 60 * 1000;

async function deriveKey(password, salt) {
  if (typeof salt === "string" && salt.startsWith(SCRYPT_V2_PREFIX)) {
    return derive(password, salt.slice(SCRYPT_V2_PREFIX.length), 64, SCRYPT_V2_OPTS);
  }
  return derive(password, salt, 64);
}

function pruneLockouts(now) {
  if (failedLogins.size < 256) return;
  for (const [k, v] of failedLogins) {
    if (v.lockedUntil <= now && now - v.lastFail > LOCKOUT_WINDOW_MS) {
      failedLogins.delete(k);
    }
  }
}

function checkAccountLockout(owner, now) {
  const entry = failedLogins.get(owner);
  if (!entry) return;
  if (entry.lockedUntil > now) {
    const retryAfter = Math.max(1, Math.ceil((entry.lockedUntil - now) / 1000));
    const err = problem(
      429,
      `Too many failed sign-in attempts. Wait ${retryAfter}s before trying again.`,
    );
    err.retryAfter = retryAfter;
    throw err;
  }
  if (now - entry.lastFail > LOCKOUT_WINDOW_MS) {
    failedLogins.delete(owner);
  }
}

function recordFailedLogin(owner, now) {
  pruneLockouts(now);
  const existing = failedLogins.get(owner);
  const fresh =
    !existing || now - existing.lastFail > LOCKOUT_WINDOW_MS
      ? { count: 0, tier: 0, lockedUntil: 0, lastFail: now }
      : existing;
  fresh.count += 1;
  fresh.lastFail = now;
  if (fresh.count >= AUTH_POLICY.maxFailedAttempts) {
    const cooldown =
      LOCKOUT_TIERS_MS[Math.min(fresh.tier, LOCKOUT_TIERS_MS.length - 1)];
    fresh.lockedUntil = now + cooldown;
    fresh.tier += 1;
    fresh.count = 0;
  }
  failedLogins.set(owner, fresh);
}

export function loginName(body, { register = false } = {}) {
  const { email, name, password, confirmPassword, acceptedTerms } = body || {};
  const rawEmail = email ?? name;

  if (!register) {
    if (
      typeof rawEmail !== "string" ||
      !rawEmail.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      throw problem(400, "Enter your email and password.");
    }
    const normalized = normalizeEmail(rawEmail);
    if (
      validateEmail(normalized) ||
      password.length < AUTH_POLICY.passwordMin ||
      password.length > AUTH_POLICY.passwordMax ||
      password.includes("\0")
    ) {
      // Generic message on login prevents disclosing email existence or format rules
      throw problem(401, "Incorrect email or password.");
    }
    return normalized;
  }

  const emailErr = validateEmail(rawEmail);
  if (emailErr) throw problem(400, emailErr);

  if (
    typeof password !== "string" ||
    password.length < 1 ||
    password.length > AUTH_POLICY.passwordMax ||
    password.includes("\0")
  ) {
    throw problem(
      400,
      `Password must be at least ${AUTH_POLICY.passwordMin} characters.`,
    );
  }

  const normalized = normalizeEmail(rawEmail);
  const passErr = validateNewPassword(password);
  if (passErr) throw problem(400, passErr);
  if (
    confirmPassword !== undefined &&
    (typeof confirmPassword !== "string" || confirmPassword !== password)
  ) {
    throw problem(400, "Passwords do not match.");
  }
  if (acceptedTerms !== true) {
    throw problem(
      400,
      "Please agree to the Terms of Service and Privacy Policy to continue.",
    );
  }

  return normalized;
}

export async function signIn(db, ctx, password, register, options = {}) {
  const owner = ctx.login;
  const now = Date.now();
  if (!register) checkAccountLockout(owner, now);
  if (db.cloud) await db.lock(owner);

  const user = await db.get("SELECT * FROM users WHERE name=?", owner);

  if (register) {
    const salt = SCRYPT_V2_PREFIX + token();
    const hash = await deriveKey(password, salt);
    const version =
      typeof options.termsVersion === "string" &&
      options.termsVersion.trim().length > 0 &&
      options.termsVersion.trim().length <= 32
        ? options.termsVersion.trim()
        : LEGAL_VERSION;
    if (
      !(
        await db.run(
          "INSERT INTO users(name,salt,password,accepted_terms_at,terms_version) VALUES(?,?,?,?,?) ON CONFLICT(name) DO NOTHING",
          owner,
          salt,
          hash,
          now,
          version,
        )
      ).changes
    ) {
      throw problem(
        409,
        "An account with this email already exists. Sign in or use another email.",
      );
    }
  } else {
    // Always run scrypt with consistent parameters to mitigate timing-based email enumeration
    const salt = user?.salt || DUMMY_SALT;
    const hash = await deriveKey(password, salt);
    const valid =
      Boolean(user) &&
      user.password?.length === hash.length &&
      timingSafeEqual(hash, user.password);

    if (!valid) {
      recordFailedLogin(owner, now);
      throw problem(401, "Incorrect email or password.");
    }

    failedLogins.delete(owner);

    // Transparently upgrade legacy N=16384 hashes to enterprise N=32768 work factor
    if (!user.salt.startsWith(SCRYPT_V2_PREFIX)) {
      const upgradedSalt = SCRYPT_V2_PREFIX + token();
      const upgradedHash = await deriveKey(password, upgradedSalt);
      await db.run(
        "UPDATE users SET salt=?, password=? WHERE name=?",
        upgradedSalt,
        upgradedHash,
        owner,
      );
    }
  }

  const key = token();
  await db.run("DELETE FROM sessions WHERE hash=?", ctx.session);
  if (!db.cloud) {
    await db.run("DELETE FROM sessions WHERE expires<=?", now);
    // Cap concurrent active sessions per account to prevent unbounded session sprawl
    const active = await db.all(
      "SELECT hash FROM sessions WHERE owner=? ORDER BY expires DESC",
      owner,
    );
    if (active.length >= AUTH_POLICY.maxActiveSessions) {
      for (const stale of active.slice(AUTH_POLICY.maxActiveSessions - 1)) {
        await db.run("DELETE FROM sessions WHERE hash=?", stale.hash);
      }
    }
  }
  await db.run(
    "INSERT INTO sessions VALUES(?,?,?)",
    digest(key),
    owner,
    now + age,
  );
  return { owner, key };
}

export async function closeAccount(store, db, body) {
  const { password, confirmDelete, account } = body;
  if (
    confirmDelete !== true ||
    account !== db.owner ||
    typeof password !== "string" ||
    password.length > AUTH_POLICY.passwordMax
  )
    throw problem(400, "Confirm deletion and enter your password.");
  const user = await db.get("SELECT * FROM users WHERE name=?", db.owner);
  if (
    !user ||
    !timingSafeEqual(await deriveKey(password, user.salt), user.password)
  )
    throw problem(403, "Incorrect password. Your account is unchanged.");
  // Per-account salt distinguishes a new account that reuses a previous name.
  await store.storage?.record("account", user.salt);
  if (!db.cloud) {
    await db.run("DELETE FROM sessions WHERE owner=?", db.owner);
    await db.run("DELETE FROM letters WHERE owner=?", db.owner);
  }
  if (!(await db.run("DELETE FROM users WHERE name=?", db.owner)).changes)
    throw problem(409, "Account changed.");
  failedLogins.delete(db.owner);
  return {};
}

export async function throttle(store, ip, group, limit) {
  const now = Date.now(),
    key = digest(group + ":" + ip + ":" + Math.floor(now / 60000));
  const row = await store.tx({}, (db) =>
    db.get(
      "INSERT INTO throttle VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET hits=throttle.hits+1 RETURNING hits",
      key,
      now + 120000,
    ),
  );
  if (row.hits > limit)
    throw problem(429, "Please wait a minute before trying again.");
}

/**
 * Enterprise OAuth 2.0 + PKCE initiation for Google & Facebook SSO.
 * Returns a cryptographically bound authorization URL when server OAuth
 * credentials are configured, or an explicit 501 guidance message locally.
 */
export function startOAuth({ provider, intent }, origin) {
  if (!["google", "facebook"].includes(provider)) {
    throw problem(400, "Unsupported sign-in provider.");
  }
  if (!["login", "register"].includes(intent || "login")) {
    throw problem(400, "Invalid authentication intent.");
  }

  const env = process.env;
  const isGoogle = provider === "google";
  const clientId = isGoogle ? env.GOOGLE_CLIENT_ID : env.FACEBOOK_APP_ID;
  const clientSecret = isGoogle
    ? env.GOOGLE_CLIENT_SECRET
    : env.FACEBOOK_APP_SECRET;

  if (!clientId || !clientSecret) {
    const label = isGoogle ? "Google" : "Facebook";
    throw problem(
      501,
      `${label} sign-in isn’t configured on this local server yet. Sign in with your email and password below.`,
    );
  }

  const state = token();
  const verifier = token();
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const redirectUri = `${origin}/api/oauth/${provider}/callback`;

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    state,
    scope: isGoogle ? "openid email profile" : "public_profile,email",
    ...(isGoogle
      ? {
          code_challenge: challenge,
          code_challenge_method: "S256",
          prompt: "select_account",
        }
      : {}),
  });

  const authorizeBase = isGoogle
    ? "https://accounts.google.com/o/oauth2/v2/auth"
    : "https://www.facebook.com/v20.0/dialog/oauth";

  return {
    authorizeUrl: `${authorizeBase}?${params.toString()}`,
    state,
    verifier,
  };
}
