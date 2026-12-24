import { scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { digest } from "./postgres.mjs";
import { token, problem } from "./common.mjs";

const derive = promisify(scrypt);
export const age = 7 * 24 * 60 * 60 * 1000;
export function loginName({ name, password }) {
  if (
    typeof name !== "string" ||
    !/^[-\w]{3,32}$/.test(name) ||
    typeof password !== "string" ||
    password.length < 10 ||
    password.length > 128
  )
    throw problem(
      400,
      "Use 3–32 letters, digits, underscores or hyphens and a 10–128 character password.",
    );
  return name.toLowerCase();
}
export async function signIn(db, ctx, password, register) {
  const owner = ctx.login;
  if (db.cloud) await db.lock(owner);
  const user = await db.get("SELECT * FROM users WHERE name=?", owner);
  const salt = user?.salt || token(),
    hash = await derive(password, salt, 64);
  if (register) {
    if (
      !(
        await db.run(
          "INSERT INTO users VALUES(?,?,?) ON CONFLICT(name) DO NOTHING",
          owner,
          salt,
          hash,
        )
      ).changes
    )
      throw problem(409, "Username taken. Choose another or sign in.");
  } else if (!user || !timingSafeEqual(hash, user.password))
    throw problem(401, "Incorrect username or password.");
  const key = token();
  await db.run("DELETE FROM sessions WHERE hash=?", ctx.session);
  if (!db.cloud)
    await db.run("DELETE FROM sessions WHERE expires<=?", Date.now());
  await db.run(
    "INSERT INTO sessions VALUES(?,?,?)",
    digest(key),
    owner,
    Date.now() + age,
  );
  return { owner, key };
}
export async function closeAccount(store, db, body) {
  const { password, confirmDelete, account } = body;
  if (
    confirmDelete !== true ||
    account !== db.owner ||
    typeof password !== "string" ||
    password.length > 128
  )
    throw problem(400, "Confirm deletion and enter your password.");
  const user = await db.get("SELECT * FROM users WHERE name=?", db.owner);
  if (
    !user ||
    !timingSafeEqual(await derive(password, user.salt, 64), user.password)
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
