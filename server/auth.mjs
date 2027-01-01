import { createHash, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { digest } from "./postgres.mjs";
import { token, problem } from "./common.mjs";
import {
  AUTH_POLICY,
  LEGAL_VERSION,
  normalizeEmail,
  passwordErrors,
  validateEmail,
  validateNewPassword,
} from "../shared/security.mjs";

const derive = promisify(scrypt);
const SCRYPT_V2_PREFIX = "s2:";
const SCRYPT_V2_OPTS = { N: 16384, r: 8, p: 2, maxmem: 64 * 1024 * 1024 };
const SCRYPT_PREFIX = "s3:";
const SCRYPT_OPTS = { ...SCRYPT_V2_OPTS, p: 5 };
const DUMMY_SALT = SCRYPT_PREFIX + "0".repeat(64);
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000;
const LOCKOUT_TIERS_MS = [60 * 1000, 5 * 60 * 1000, 15 * 60 * 1000];

// Loopback SQLite uses a process-local counter. Hosted instances share alc.throttle.
const failedLogins = new Map();

export const age = 7 * 24 * 60 * 60 * 1000;

async function deriveKey(password, salt) {
  if (salt.startsWith(SCRYPT_PREFIX)) {
    return derive(password, salt.slice(SCRYPT_PREFIX.length), 64, SCRYPT_OPTS);
  }
  if (typeof salt === "string" && salt.startsWith(SCRYPT_V2_PREFIX)) {
    return derive(
      password,
      salt.slice(SCRYPT_V2_PREFIX.length),
      64,
      SCRYPT_V2_OPTS,
    );
  }
  return derive(password, salt, 64);
}

async function matchesPassword(user, password) {
  const salt = user?.password && (user.password_salt || user.salt);
  const hash = await deriveKey(password, salt || DUMMY_SALT);
  return (
    Boolean(salt) &&
    user.password.length === hash.length &&
    timingSafeEqual(hash, user.password)
  );
}

async function storePassword(db, owner, password) {
  const salt = SCRYPT_PREFIX + token();
  const hash = await deriveKey(password, salt);
  const result = await db.run(
    "UPDATE users SET password_salt=?, password=? WHERE name=?",
    salt,
    hash,
    owner,
  );
  if (!result.changes)
    throw problem(409, "Your account changed. Please sign in again.");
}

const loginKey = (owner) => digest("login-failures:" + owner);

async function checkAccountLockout(db, owner, now) {
  const entry = db.cloud
    ? await db.get(
        "SELECT hits, until_ms AS expires FROM throttle WHERE key=? AND until_ms>?",
        loginKey(owner),
        now,
      )
    : failedLogins.get(owner);
  if (!entry || Number(entry.expires) <= now) return 0;
  const { hits } = entry;
  if (hits % AUTH_POLICY.maxFailedAttempts !== 0) return hits;
  const tier = Math.min(
    hits / AUTH_POLICY.maxFailedAttempts - 1,
    LOCKOUT_TIERS_MS.length - 1,
  );
  const lastFailure = Number(entry.expires) - LOCKOUT_WINDOW_MS;
  const lockedUntil = lastFailure + LOCKOUT_TIERS_MS[tier];
  if (lockedUntil > now) {
    const retryAfter = Math.ceil((lockedUntil - now) / 1000);
    const err = problem(
      429,
      `Too many failed sign-in attempts. Wait ${retryAfter}s before trying again.`,
    );
    err.retryAfter = retryAfter;
    throw err;
  }
  return hits;
}

async function recordFailedLogin(db, owner, hits) {
  const now = Date.now();
  const expires = now + LOCKOUT_WINDOW_MS;
  if (db.cloud) {
    await db.run(
      `INSERT INTO throttle(key,hits,until_ms) VALUES(?,?,?)
       ON CONFLICT(key) DO UPDATE SET hits=excluded.hits, until_ms=excluded.until_ms`,
      loginKey(owner),
      hits,
      expires,
    );
    return;
  }
  if (failedLogins.size >= 256) {
    for (const [key, entry] of failedLogins) {
      if (entry.expires <= now) failedLogins.delete(key);
    }
  }
  failedLogins.set(owner, { hits, expires });
}

async function clearFailedLogins(db, owner) {
  if (db.cloud)
    await db.run("DELETE FROM throttle WHERE key=?", loginKey(owner));
  else failedLogins.delete(owner);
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
  // Serialize attempts for the same account across serverless instances.
  if (db.cloud) await db.lock(owner);
  const now = Date.now();
  const failures = register ? 0 : await checkAccountLockout(db, owner, now);
  const user = await db.get("SELECT * FROM users WHERE name=?", owner);

  if (register) {
    const salt = SCRYPT_PREFIX + token();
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
          "INSERT INTO users(name,salt,password_salt,password,accepted_terms_at,terms_version) VALUES(?,?,?,?,?,?) ON CONFLICT(name) DO NOTHING",
          owner,
          token(),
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
    // Missing credentials still take the current scrypt path.
    if (!(await matchesPassword(user, password))) {
      await recordFailedLogin(db, owner, failures + 1);
      // The caller sends the 401 after committing the failed attempt.
      return null;
    }

    // Upgrade legacy hashes to the current scrypt parameters.
    if (!user.password_salt) {
      if (db.cloud)
        await db.get("SELECT set_config('alc.owner',?,true)", owner);
      await storePassword(db, owner, password);
    }
  }

  await clearFailedLogins(db, owner);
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

async function accountUser(db, account) {
  if (!db.owner || account !== db.owner)
    throw problem(401, "Your session changed. Please sign in again.");
  const user = await db.get("SELECT * FROM users WHERE name=?", db.owner);
  if (!user) throw problem(401, "Please sign in again.");
  return user;
}

export async function accountProfile(db) {
  const user = await db.get(
    "SELECT password IS NOT NULL AS configured FROM users WHERE name=?",
    db.owner,
  );
  if (!user) throw problem(401, "Please sign in again.");
  return { hasPassword: Boolean(user.configured) };
}

// Return false on a failed verification so the transaction can commit the
// attempt counter before the request handler reports the error.
async function verifyCurrent(db, user, password) {
  const failures = await checkAccountLockout(db, db.owner, Date.now());
  if (await matchesPassword(user, password)) return true;
  await recordFailedLogin(db, db.owner, failures + 1);
  return false;
}

export async function updatePassword(db, body, session) {
  const user = await accountUser(db, body.account);
  const hasPassword = user.password != null;
  if (hasPassword && !Object.hasOwn(body, "currentPassword"))
    throw problem(
      409,
      "A password is already set. Refresh this page to change it.",
    );
  const errors = passwordErrors(body, hasPassword);
  const field = Object.keys(errors)[0];
  if (field) throw problem(400, errors[field], field);
  if (hasPassword && !(await verifyCurrent(db, user, body.currentPassword)))
    return null;
  await storePassword(db, db.owner, body.newPassword);
  await clearFailedLogins(db, db.owner);
  if (db.cloud) await db.run("SELECT alc.end_other_sessions()");
  else
    await db.run(
      "DELETE FROM sessions WHERE owner=? AND hash<>?",
      db.owner,
      session,
    );
  return { hasPassword: true };
}

export async function closeAccount(store, db, body) {
  const { password, confirmDelete, account, confirmation } = body;
  const user = await accountUser(db, account);
  if (confirmDelete !== true) throw problem(400, "Confirm account deletion.");
  if (user.password != null) {
    if (
      typeof password !== "string" ||
      !password ||
      password.length > AUTH_POLICY.passwordMax
    )
      throw problem(400, "Enter your current password.", "currentPassword");
    if (!(await verifyCurrent(db, user, password))) return null;
  } else if (confirmation !== "DELETE") {
    throw problem(400, "Type DELETE to confirm.", "confirmation");
  }
  // Per-account salt distinguishes a new account that reuses a previous name.
  await store.storage?.record("account", user.salt);
  if (!db.cloud) {
    await db.run("DELETE FROM sessions WHERE owner=?", db.owner);
    await db.run("DELETE FROM letters WHERE owner=?", db.owner);
  }
  if (!(await db.run("DELETE FROM users WHERE name=?", db.owner)).changes)
    throw problem(409, "Account changed.");
  await clearFailedLogins(db, db.owner);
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
