import { parseUtcMs, problem, token, validId, conflict } from "./common.mjs";
import { formats, sanitize } from "./media.mjs";
import { limitsMB } from "../shared/catalog.mjs";
import {
  MAX_GIFTS,
  MAX_PHOTOBOOTH_PHOTOS,
  collectGiftAssetKeys,
} from "../shared/gifts.mjs";

const MB = 1024 * 1024;
const denied = () => problem(404, "This attachment is no longer available.");
const full = () =>
  problem(413, "Storage full. Allow 20 MB per letter and 80 MB per desk.");
const damaged = () =>
  problem(
    415,
    "This file is damaged, too large in pixels, or doesn’t match a supported format.",
  );

export async function download(db, body, { full = false } = {}) {
  const { key, id, token, offset = 0 } = body;
  if (!validId(key) || !Number.isSafeInteger(offset) || offset < 0)
    throw denied();
  const row =
    token !== undefined
      ? validId(token) &&
        (await db.get(
          "SELECT id,body,status,open_at FROM letters WHERE token=? AND status IN ('shared','private')",
          token,
        ))
      : db.deskId &&
        validId(id) &&
        (await db.get(
          "SELECT id,body,status,open_at FROM letters WHERE id=? AND desk_id=?",
          id,
          db.deskId,
        ));
  if (!row) throw denied();
  const d = JSON.parse(row.body);
  const openAtMs = parseUtcMs(row.open_at, d.opensAt);
  if (token !== undefined) {
    const validShared = row.status === "shared" && d.kind === "someone";
    const validTimeCapsule =
      row.status === "private" && d.kind === "self" && openAtMs > 0;
    if (!validShared && !validTimeCapsule) throw denied();
    if (validTimeCapsule && openAtMs > Date.now()) throw denied();
  } else if (openAtMs > 0 && !d.openedAt && openAtMs > Date.now()) {
    throw denied();
  }
  const asset = await db.get(
    db.cloud
      ? "SELECT mime,size FROM attachments WHERE key=? AND letter=?"
      : "SELECT mime,bytes FROM attachments WHERE key=? AND letter=?",
    key,
    row.id,
  );
  if (!asset) throw denied();
  if (!db.cloud) return { mime: asset.mime, bytes: Buffer.from(asset.bytes) };
  if (full) {
    return {
      mime: asset.mime,
      key,
      size: asset.size,
      range: undefined,
    };
  }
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

function normalizeMime(raw) {
  const clean =
    typeof raw === "string" ? raw.split(";")[0].trim().toLowerCase() : "";
  return clean === "image/jpg" ? "image/jpeg" : clean;
}
function checkType(mime, size, rights) {
  const clean = normalizeMime(mime);
  if (!clean || !Object.hasOwn(formats, clean))
    throw problem(415, "Use JPEG, PNG, WebP, WebM, MP4, Ogg, MP3 or PCM WAV.");
  const audio = clean.startsWith("audio/");
  if (audio && rights !== true)
    throw problem(400, "Confirm your permission to share this recording.");
  if (
    !Number.isSafeInteger(size) ||
    size <= 0 ||
    size > (audio ? limitsMB.audio : limitsMB.photo) * MB
  )
    throw problem(413, "Check the request size and format.");
}
async function quota(db, id, mime, size, purpose = "") {
  const items = await db.assets(id);
  const audio = mime.startsWith("audio/");
  if (audio) {
    if (items.filter((m) => m.mime.startsWith("audio/")).length >= 1)
      throw problem(
        422,
        `You can add up to ${MAX_PHOTOBOOTH_PHOTOS} photos and one voice note per letter.`,
      );
  } else {
    const letterRow = await db.get(
      "SELECT body FROM letters WHERE id=? AND desk_id=?",
      id,
      db.deskId,
    );
    let giftKeys = new Set();
    try {
      const parsed = letterRow?.body ? JSON.parse(letterRow.body) : null;
      giftKeys = collectGiftAssetKeys(parsed?.gifts);
    } catch {
      giftKeys = new Set();
    }
    const imageItems = items.filter((m) => m.mime.startsWith("image/"));
    if (purpose === "gift") {
      if (imageItems.length >= MAX_PHOTOBOOTH_PHOTOS + MAX_GIFTS)
        throw problem(
          422,
          `You can add up to ${MAX_PHOTOBOOTH_PHOTOS} photos and one voice note per letter.`,
        );
    } else {
      const nonGiftImages = imageItems.filter((m) => !giftKeys.has(m.key));
      if (nonGiftImages.length >= MAX_PHOTOBOOTH_PHOTOS)
        throw problem(
          422,
          `You can add up to ${MAX_PHOTOBOOTH_PHOTOS} photos and one voice note per letter.`,
        );
    }
  }
  const total = await db.get(
    "SELECT COALESCE(sum(" +
      (db.cloud ? "size" : "length(bytes)") +
      "),0) AS size FROM attachments JOIN letters ON letters.id=attachments.letter WHERE desk_id=?",
    db.deskId,
  );
  if (
    total.size + size > limitsMB.account * MB ||
    items.reduce((n, m) => n + m.size, size) > limitsMB.letter * MB
  )
    throw full();
}
async function checkDraft(db, id, revision, { allowBatch = false } = {}) {
  const row =
    validId(id) &&
    (await db.get(
      "SELECT status,updated FROM letters WHERE id=? AND desk_id=?",
      id,
      db.deskId,
    ));
  if (!row) throw denied();
  if (row.status !== "draft") throw conflict();
  if (allowBatch) {
    if (!Number.isSafeInteger(revision) || row.updated < revision) throw conflict();
    return row.updated;
  }
  if (row.updated !== revision) throw conflict();
  return row.updated;
}
export async function attach(store, db, req, action) {
  const raw = action === "upload";
  const allowBatch = raw
    ? req.get("x-batch-upload") === "1"
    : req.body?.batch === true && (action === "prepare" || action === "complete");
  const { id, updated, key } = raw
    ? { id: req.get("x-letter-id"), updated: Number(req.get("x-revision")) }
    : req.body;
  const currentUpdated = await checkDraft(db, id, updated, { allowBatch });
  let createdKey = null;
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
    const { size, rights, purpose } = req.body;
    const mime = normalizeMime(req.body.mime);
    checkType(mime, size, rights);
    if (!db.cloud) return { local: true };
    await quota(db, id, mime, size, purpose);
    const now = Date.now(),
      upload = token();
    const held = await db.get(
      "SELECT COUNT(*) AS n FROM uploads JOIN letters ON id=letter WHERE desk_id=? AND expires>?",
      db.deskId,
      now,
    );
    if (+held.n >= 8)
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
      currentUpdated,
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
    let mime, bytes, source, purpose = "";
    if (raw && !db.cloud) {
      mime = normalizeMime(req.get("content-type"));
      purpose = req.get("x-asset-purpose") || "";
      checkType(mime, req.body?.length, req.get("x-audio-rights") === "yes");
      source = req.body;
    } else if (action === "complete" && db.cloud && validId(key)) {
      const held = await db.get(
        "SELECT * FROM uploads WHERE key=? AND letter=? AND expires>?",
        key,
        id,
        Date.now(),
      );
      if (!held || (!allowBatch && held.revision !== currentUpdated)) throw denied();
      mime = held.mime;
      purpose = req.body.purpose || "";
      source = await store.storage.read("incoming/" + key, held.size);
    } else throw denied();
    try {
      [mime, bytes] = await sanitize(source, formats[mime]);
    } catch {
      throw damaged();
    }
    await quota(db, id, mime, bytes.length, purpose);
    if (db.cloud) {
      createdKey = key;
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
    } else {
      createdKey = token();
      await db.run(
        "INSERT INTO attachments VALUES(?,?,?,?)",
        createdKey,
        id,
        mime,
        bytes,
      );
    }
  }
  const version = Math.max(Date.now(), currentUpdated + 1);
  if (
    !(
      await db.run(
        "UPDATE letters SET updated=? WHERE id=? AND desk_id=? AND updated=?",
        version,
        id,
        db.deskId,
        currentUpdated,
      )
    ).changes
  )
    throw conflict();
  const payload = { updated: version, assets: await db.assets(id) };
  if (createdKey) payload.key = createdKey;
  return payload;
}
