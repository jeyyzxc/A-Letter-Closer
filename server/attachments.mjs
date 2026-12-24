import { problem, token, validId, conflict } from "./common.mjs";
import { formats, sanitize } from "./media.mjs";
import { limitsMB } from "../shared/catalog.mjs";

const MB = 1024 * 1024;
const denied = () => problem(404, "This attachment is no longer available.");
const full = () =>
  problem(413, "Storage full. Allow 20 MB per letter and 80 MB per account.");
const damaged = () =>
  problem(
    415,
    "This file is damaged, too large in pixels, or doesn’t match a supported format.",
  );

export async function download(db, body) {
  const { key, id, token, offset = 0 } = body;
  if (!validId(key) || !Number.isSafeInteger(offset) || offset < 0)
    throw denied();
  const row =
    token !== undefined
      ? validId(token) &&
        (await db.get(
          "SELECT id,body FROM letters WHERE token=? AND status='shared'",
          token,
        ))
      : db.owner &&
        validId(id) &&
        (await db.get(
          "SELECT id,body FROM letters WHERE id=? AND owner=?",
          id,
          db.owner,
        ));
  if (!row) throw denied();
  const d = JSON.parse(row.body);
  if (
    (token !== undefined && d.kind !== "someone") ||
    (d.opensAt && !d.openedAt)
  )
    throw denied();
  const asset = await db.get(
    db.cloud
      ? "SELECT mime,size FROM attachments WHERE key=? AND letter=?"
      : "SELECT mime,bytes FROM attachments WHERE key=? AND letter=?",
    key,
    row.id,
  );
  if (!asset) throw denied();
  if (!db.cloud) return { mime: asset.mime, bytes: Buffer.from(asset.bytes) };
  if (offset >= asset.size) throw denied();
  // Each new block needs a live session or a still-valid share. No read URL.
  const end = Math.min(asset.size, offset + 2 * MB);
  return {
    mime: asset.mime,
    key,
    size: end - offset,
    range: "bytes=" + offset + "-" + (end - 1),
  };
}

function checkType(mime, size, rights) {
  if (typeof mime !== "string" || !Object.hasOwn(formats, mime))
    throw problem(415, "Use JPEG, PNG, WebP, MP3 or PCM WAV.");
  const audio = mime.startsWith("audio/");
  if (audio && rights !== true)
    throw problem(400, "Confirm your permission to share this recording.");
  if (
    !Number.isSafeInteger(size) ||
    size <= 0 ||
    size > (audio ? limitsMB.audio : limitsMB.photo) * MB
  )
    throw problem(413, "Check the request size and format.");
}
async function quota(db, id, mime, size) {
  const items = await db.assets(id);
  const audio = mime.startsWith("audio/");
  if (
    items.filter((m) => m.mime.startsWith("audio/") === audio).length >=
    (audio ? 1 : 4)
  )
    throw problem(422, "You can add four photos and one song per letter.");
  const total = await db.get(
    "SELECT COALESCE(sum(" +
      (db.cloud ? "size" : "length(bytes)") +
      "),0) AS size FROM attachments JOIN letters ON letters.id=attachments.letter WHERE owner=?",
    db.owner,
  );
  if (
    total.size + size > limitsMB.account * MB ||
    items.reduce((n, m) => n + m.size, size) > limitsMB.letter * MB
  )
    throw full();
}
async function checkDraft(db, id, revision) {
  const row =
    validId(id) &&
    (await db.get(
      "SELECT status,updated FROM letters WHERE id=? AND owner=?",
      id,
      db.owner,
    ));
  if (!row) throw denied();
  if (row.status !== "draft" || row.updated !== revision) throw conflict();
}
export async function attach(store, db, req, action) {
  const raw = action === "upload";
  const { id, updated, key } = raw
    ? { id: req.get("x-letter-id"), updated: Number(req.get("x-revision")) }
    : req.body;
  await checkDraft(db, id, updated);
  if (action === "detach") {
    if (
      !validId(key) ||
      !(await db.get(
        "SELECT key FROM attachments WHERE letter=? AND key=?",
        id,
        key,
      ))
    )
      throw denied();
    await store.storage?.record("asset", key);
    await db.run("DELETE FROM attachments WHERE letter=? AND key=?", id, key);
  } else if (action === "prepare") {
    const { mime, size, rights } = req.body;
    checkType(mime, size, rights);
    if (!db.cloud) return { local: true };
    await quota(db, id, mime, size);
    const now = Date.now(),
      upload = token();
    const held = await db.get(
      "SELECT COUNT(*) AS n FROM uploads JOIN letters ON id=letter WHERE owner=? AND expires>?",
      db.owner,
      now,
    );
    if (+held.n >= 5)
      throw problem(
        429,
        "Finish your current uploads or try again in a few minutes.",
      );
    await db.run(
      "INSERT INTO uploads VALUES (?,?,?,?,?,?)",
      upload,
      id,
      mime,
      size,
      updated,
      now + 600000,
    );
    // Reserve both random paths before signing. A crash before commit can
    // therefore orphan neither the raw upload nor its normalized replacement.
    await db.run(
      "INSERT INTO cleanup VALUES (?,?),(?,?)",
      "incoming/" + upload,
      now + 1800000,
      "media/" + upload,
      now + 1800000,
    );
    return { key: upload, url: await store.storage.sign(upload, mime, size) };
  } else {
    let mime, bytes, source;
    if (raw && !db.cloud) {
      mime = req.get("content-type")?.split(";")[0].toLowerCase();
      checkType(mime, req.body?.length, req.get("x-audio-rights") === "yes");
      source = req.body;
    } else if (action === "complete" && db.cloud && validId(key)) {
      const held = await db.get(
        "SELECT * FROM uploads WHERE key=? AND letter=? AND expires>?",
        key,
        id,
        Date.now(),
      );
      if (!held || held.revision !== updated) throw denied();
      mime = held.mime;
      source = await store.storage.read("incoming/" + key, held.size);
    } else throw denied();
    try {
      [mime, bytes] = await sanitize(source, formats[mime]);
    } catch {
      throw damaged();
    }
    await quota(db, id, mime, bytes.length);
    if (db.cloud) {
      await store.storage.put("media/" + key, bytes, mime);
      await db.run(
        "INSERT INTO attachments(key,letter,mime,size) VALUES(?,?,?,?)",
        key,
        id,
        mime,
        bytes.length,
      );
      await db.run("DELETE FROM cleanup WHERE path=?", "media/" + key);
      await db.run("DELETE FROM uploads WHERE key=?", key);
    } else
      await db.run(
        "INSERT INTO attachments VALUES(?,?,?,?)",
        token(),
        id,
        mime,
        bytes,
      );
  }
  const version = Math.max(Date.now(), updated + 1);
  if (
    !(
      await db.run(
        "UPDATE letters SET updated=? WHERE id=? AND owner=? AND updated=?",
        version,
        id,
        db.owner,
        updated,
      )
    ).changes
  )
    throw conflict();
  return { updated: version, assets: await db.assets(id) };
}
