import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  randomUUID,
} from "node:crypto";
import {
  readFile,
  writeFile,
  mkdir,
  readdir,
  unlink,
  rmdir,
} from "node:fs/promises";
import { join, isAbsolute, relative } from "node:path";
import { marker, ledgerBucket } from "../server/storage.mjs";
import { digest } from "../server/postgres.mjs";
import {
  transaction,
  records,
  install,
  counts,
  normalizeRecords,
} from "./migrate.mjs";

const day = 86400000,
  pattern = /^alc-(\d{13})-[a-f0-9-]{36}$/;
function vault(path, secret) {
  if (
    !isAbsolute(path) ||
    (!relative(process.cwd(), path).startsWith("..") &&
      !isAbsolute(relative(process.cwd(), path)))
  )
    throw Error("Use a separate backup volume");
  const key = Buffer.from(secret || "", "base64");
  if (key.length !== 32) throw Error("Supply a 256-bit backup key");
  function file(dir, name) {
    if (!pattern.test(dir) || !/^([0-9a-f]{64}|manifest)$/.test(name))
      throw Error("Invalid backup name");
    return join(path, dir, name + ".alc");
  }
  async function read(dir, name) {
    const data = await readFile(file(dir, name));
    const dec = createDecipheriv("aes-256-gcm", key, data.subarray(0, 12));
    dec.setAAD(Buffer.from(dir + "/" + name));
    dec.setAuthTag(data.subarray(12, 28));
    return Buffer.concat([dec.update(data.subarray(28)), dec.final()]);
  }
  async function write(dir, name, bytes) {
    const iv = randomBytes(12),
      enc = createCipheriv("aes-256-gcm", key, iv);
    enc.setAAD(Buffer.from(dir + "/" + name));
    const data = Buffer.concat([enc.update(bytes), enc.final()]);
    await writeFile(
      file(dir, name),
      Buffer.concat([iv, enc.getAuthTag(), data]),
      { mode: 0o600, flag: "wx" },
    );
    if (!bytes.equals(await read(dir, name)))
      throw Error("Backup read-back failed");
  }
  return { read, write };
}
export async function prune(path, secret, now = Date.now()) {
  vault(path, secret);
  for (const d of await readdir(path, { withFileTypes: true })) {
    const match = pattern.exec(d.name);
    if (!match || !d.isDirectory() || Number(match[1]) > now - 30 * day)
      continue;
    const folder = join(path, d.name);
    for (const f of await readdir(folder, { withFileTypes: true })) {
      if (f.isFile() && /^(manifest|[0-9a-f]{64})\.alc$/.test(f.name))
        await unlink(join(folder, f.name));
    }
    await rmdir(folder);
  }
}
async function ledger(storage) {
  const result = new Set();
  for await (const item of storage.list(ledgerBucket, "deleted/"))
    result.add(item.Key);
  return result;
}
export async function backup(pool, storage, path, secret) {
  const box = vault(path, secret),
    dir = "alc-" + Date.now() + "-" + randomUUID();
  await mkdir(path, { recursive: true, mode: 0o700 });
  await prune(path, secret);
  await mkdir(join(path, dir), { mode: 0o700 });
  await storage.check();
  const { stage, rows } = await transaction(
    pool,
    async (c) => {
      const state = (
        await c.query(
          "SELECT stage,alc.storage_ready() AS ready FROM alc.environment",
        )
      ).rows[0];
      if (!state?.ready) throw Error("Check private buckets");
      return { stage: state.stage, rows: await records(c, false) };
    },
    "ISOLATION LEVEL REPEATABLE READ READ ONLY",
  );
  // Sessions and transient work are never restored after disaster recovery.
  rows.sessions = [];
  const checksums = {};
  for (const a of rows.attachments) {
    const bytes = await storage.read("media/" + a.key, a.size);
    checksums[a.key] = digest(bytes);
    await box.write(dir, a.key, bytes);
  }
  const markers = Array.from(await ledger(storage));
  // A missing, recreated or wrong ledger must not look like zero deletions.
  const witness = "snapshots/" + dir;
  await storage.put(
    witness,
    Buffer.from("1"),
    "application/octet-stream",
    ledgerBucket,
  );
  const manifest = { version: 2, stage, dir, rows, checksums, markers };
  await box.write(dir, "manifest", Buffer.from(JSON.stringify(manifest)));
  return { dir, ...counts(rows) };
}

export async function restore(pool, target, live, path, secret, dir) {
  const box = vault(path, secret);
  const snapshot = JSON.parse((await box.read(dir, "manifest")).toString());
  const stage = (await pool.query("SELECT stage FROM alc.environment")).rows[0]
    .stage;
  if (stage !== snapshot.stage) throw Error("Wrong recovery environment");
  if (
    ![1, 2].includes(snapshot.version) ||
    snapshot.dir !== dir ||
    Number(pattern.exec(dir)[1]) < Date.now() - 30 * day
  )
    throw Error("Expired or incompatible backup");
  const witness = await live.read(
    "snapshots/" + dir,
    1,
    undefined,
    ledgerBucket,
  );
  if (witness.toString() !== "1")
    throw Error("Source deletion register is missing");
  const deleted = await ledger(live);
  if (!snapshot.markers.every((k) => deleted.has(k)))
    throw Error("Incomplete deletion register");
  const gone = (type, value) => deleted.has(marker(type, value));
  const { rows, checksums } = snapshot;
  normalizeRecords(rows);
  const known = new Set([
    ...rows.users.map((u) => u.name),
    ...rows.desks.map((d) => d.id),
  ]);
  if (rows.letters.some((l) => !known.has(l.owner) || l.desk_id !== l.owner))
    throw Error("Archive is missing desk ownership data");
  rows.users = rows.users.filter((u) => !gone("account", u.salt));
  rows.sessions = [];
  const owners = new Set([
    ...rows.users.map((u) => u.name),
    ...rows.desks.map((d) => d.id),
  ]);
  rows.letters = rows.letters.filter(
    (l) => owners.has(l.owner) && !gone("letter", l.id),
  );
  for (const l of rows.letters) {
    if (l.token && gone("share", l.token)) {
      if (l.is_time_capsule) {
        const data = JSON.parse(l.body);
        delete data.opensAt;
        delete data.openedAt;
        l.body = JSON.stringify(data);
      }
      l.status = "draft";
      l.token = null;
      l.is_time_capsule = false;
      l.open_at = null;
    }
  }
  const ids = new Set(rows.letters.map((l) => l.id));
  const shared = new Set(
    rows.letters.filter((l) => l.status === "shared").map((l) => l.id),
  );
  rows.received_letters = rows.received_letters.filter((r) =>
    shared.has(r.letter_id),
  );
  rows.attachments = rows.attachments.filter(
    (a) => ids.has(a.letter) && !gone("asset", a.key),
  );
  const read = async (key) => {
    const data = await box.read(dir, key);
    if (digest(data) !== checksums[key]) throw Error("Media checksum mismatch");
    return data;
  };
  for (const a of rows.attachments) await read(a.key);
  // Copy tombstones forward. Never use an older backup's embedded marker set
  // as the authority. Writes on the source must remain frozen for cutover.
  for (const key of deleted)
    await target.put(
      key,
      Buffer.from("1"),
      "application/octet-stream",
      ledgerBucket,
    );
  return install(pool, target, { rows, read });
}
