import {
  blankLetter,
  MAX_LETTERS_PER_ACCOUNT,
  sanitizeMultiLine,
  sanitizeSingleLine,
  SINGLE_LINE_FIELDS,
  unfinished,
  validateFields,
  hydrate,
  limits,
} from "../shared/model.mjs";
import { normalizeQrCard, validateQrCardConfig } from "../shared/gifts.mjs";
import { problem, conflict, token, validId } from "./common.mjs";
import { defaults, selectOccasion } from "../shared/catalog.mjs";

function applyDraft(letter, changes) {
  const fields = { ...letter, ...changes };
  const error = validateFields(fields);
  if (error) throw problem(400, error);
  // Only known draft fields can change. The recipient type belongs to the letter.
  for (const key of Object.keys(blankLetter(letter.kind))) {
    if (key !== "kind") letter[key] = fields[key];
  }
  if (letter.kind === "self") letter.to = "Myself";
}

async function unpack(db, { id, body, status, token, created, updated }) {
  const data = hydrate(body);
  if (status === "private" && data.opensAt && !data.openedAt)
    return {
      id,
      status,
      created,
      updated,
      kind: "self",
      sealed: true,
      envelope: data.envelope,
      seal: data.seal,
      sealDesign: data.sealDesign,
      opening: data.opening,
      opensAt: data.opensAt,
      reminderSent: Number(data.reminderSentAt) > 0,
      ...(data.soundtrack && data.opensAt <= Date.now() && { soundtrack: data.soundtrack }),
      ...(data.musicId && data.opensAt <= Date.now() && { musicId: data.musicId }),
    };
  const {
    notifyOrigin,
    reminderSentAt,
    reminderClaimedAt,
    reminderAttempts,
    reminderNextTryAt,
    ...cleanData
  } = data;
  return {
    ...cleanData,
    id,
    status,
    token,
    created,
    updated,
    assets: await db.assets(id),
  };
}

export async function letters(store, db, req, action) {
  const { id, updated } = req.body;
  const owner = db.owner;
  if (action === "list") {
    const rows = await db.list(owner);
    return rows.map((row) => ({
      ...row,
      envelope: row.envelope ?? defaults.envelope,
      seal: row.seal ?? defaults.seal,
      sealDesign: row.sealDesign ?? defaults.sealDesign,
      hasGifts: !row.opensAt && Boolean(row.hasGifts),
      hasPs: !row.opensAt && Boolean(row.hasPs),
      hasPhotos: !row.opensAt && Boolean(row.hasPhotos),
      hasAudio: !row.opensAt && Boolean(row.hasAudio),
    }));
  }
  if (action === "new") {
    const { kind, occasion, draft, withSession } = req.body;
    if (!["someone", "self"].includes(kind))
      throw problem(400, "Choose a recipient type.");
    const letter = blankLetter(kind);
    if (occasion) Object.assign(letter, selectOccasion(letter, occasion));
    if (draft !== undefined) {
      if (!draft || typeof draft !== "object" || Array.isArray(draft))
        throw problem(400, "Check the letter details.");
      applyDraft(letter, draft);
    }
    const existing = await db.get(
      "SELECT COUNT(*) AS n FROM letters WHERE owner=?",
      owner,
    );
    if (Number(existing?.n || 0) >= MAX_LETTERS_PER_ACCOUNT)
      throw problem(
        429,
        `You can keep up to ${MAX_LETTERS_PER_ACCOUNT} letters per account. Delete an older letter to write a new one.`,
      );
    const id = token(),
      now = Date.now();
    await db.run(
      "INSERT INTO letters VALUES(?,?,?,'draft',NULL,?,?)",
      id,
      owner,
      JSON.stringify(letter),
      now,
      now,
    );
    if (withSession === true)
      return { ...letter, id, created: now, updated: now, status: "draft", token: null, assets: [] };
    return { id };
  }
  const find = () =>
    db.get("SELECT * FROM letters WHERE id=? AND owner=?", id, owner);
  const row = validId(id) && (await find());
  if (!row) throw problem(404, "Letter deleted or unavailable.");
  if (action === "get") return unpack(db, row);
  if (updated !== row.updated) throw conflict();
  const match = [id, owner, row.updated];
  if (action === "delete") {
    if (req.body.confirmDelete !== true)
      throw problem(400, "Confirm before deleting this letter.");
    await store.storage?.record("letter", id);
    if (
      !(
        await db.run(
          "DELETE FROM letters WHERE id=? AND owner=? AND updated=?",
          ...match,
        )
      ).changes
    )
      throw conflict();
    return {};
  }
  const letter = hydrate(row.body);
  let status = row.status,
    shareKey = null;
  if (action === "revoke" && status === "shared") {
    await store.storage?.record("share", row.token);
    status = "draft";
  } else if (
    action === "edit" &&
    status === "private" &&
    (!letter.opensAt || letter.openedAt)
  ) {
    status = "draft";
    delete letter.opensAt;
    delete letter.openedAt;
    delete letter.notifyOrigin;
    delete letter.reminderSentAt;
    delete letter.reminderClaimedAt;
    delete letter.reminderAttempts;
    delete letter.reminderNextTryAt;
  } else if (status === "draft" && action === "save") {
    // Older tabs can still submit text without dropping any new fields.
    applyDraft(letter, req.body);
  } else if (status === "shared" && action === "save-qr") {
    const nextQr = req.body.qrCard;
    if (
      !validateQrCardConfig(nextQr, {
        hasUnsafeCtrl: (s) => /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F\u202A-\u202E\u2066-\u2069]/.test(s),
        hasLineBreak: (s) => /[\r\n\u2028\u2029]/.test(s),
      })
    )
      throw problem(400, "Check your QR keepsake card settings.");
    letter.qrCard = normalizeQrCard(nextQr);
    shareKey = row.token;
  } else if (status === "draft" && action === "finish") {
    // Trim edge whitespace on single-line fields and normalize multi-line endings before sealing
    for (const key of SINGLE_LINE_FIELDS) {
      if (typeof letter[key] === "string") {
        letter[key] = sanitizeSingleLine(letter[key], limits[key]).trim();
      }
    }
    if (letter.kind === "self") letter.to = "Myself";
    if (typeof letter.message === "string") {
      letter.message = sanitizeMultiLine(letter.message, limits.message);
    }
    if (typeof letter.ps === "string") {
      letter.ps = sanitizeMultiLine(letter.ps, limits.ps);
    }
    if (Array.isArray(letter.gifts)) {
      letter.gifts = letter.gifts.map((g) => {
        const nextConfig = g.config && typeof g.config === "object" ? { ...g.config } : g.config;
        if (g.type === "balloons" && typeof nextConfig?.customName === "string") {
          nextConfig.customName = sanitizeSingleLine(nextConfig.customName, 32).trim();
        }
        if (g.type === "cake" && typeof nextConfig?.inscription === "string") {
          nextConfig.inscription = sanitizeSingleLine(nextConfig.inscription, 36).trim();
        }
        if (g.type === "book") {
          if (typeof nextConfig?.hiddenQuote === "string") {
            nextConfig.hiddenQuote = sanitizeMultiLine(nextConfig.hiddenQuote, 240).trim();
          }
          if (typeof nextConfig?.author === "string") {
            nextConfig.author = sanitizeSingleLine(nextConfig.author, 60).trim();
          }
        }
        return {
          ...g,
          note: sanitizeSingleLine(g.note || "", limits.giftNote).trim(),
          config: nextConfig,
        };
      });
    }
    if (letter.photobooth) {
      letter.photobooth = {
        ...letter.photobooth,
        caption:
          typeof letter.photobooth.caption === "string"
            ? sanitizeSingleLine(letter.photobooth.caption, 80).trim()
            : "",
        dateText:
          typeof letter.photobooth.dateText === "string"
            ? sanitizeSingleLine(letter.photobooth.dateText, 24).trim()
            : "",
      };
    }
    if (letter.qrCard) {
      letter.qrCard = {
        ...normalizeQrCard(letter.qrCard),
        caption: sanitizeSingleLine(letter.qrCard.caption || "", 48).trim(),
      };
    }
    const error = unfinished(letter);
    if (error) throw problem(400, error);
    if (letter.kind === "self") {
      status = "private";
      const { opensAt } = req.body;
      if (opensAt !== undefined) {
        if (
          !Number.isSafeInteger(opensAt) ||
          opensAt <= Date.now() ||
          opensAt > 253402300799999
        )
          throw problem(400, "Choose a date and time in the future.");
        letter.opensAt = opensAt;
        const envOrigin = process.env.APP_URL || process.env.PUBLIC_APP_URL;
        const rawOrigin =
          envOrigin ||
          ((req.secure || req.get("x-forwarded-proto") === "https"
            ? "https://"
            : "http://") +
            (req.get("host") || ""));
        try {
          const parsed = new URL(rawOrigin);
          if (parsed.protocol === "http:" || parsed.protocol === "https:") {
            letter.notifyOrigin = parsed.origin;
          }
        } catch {
          /* Fallback origin will be resolved during reminder dispatch. */
        }
        delete letter.reminderSentAt;
        delete letter.reminderClaimedAt;
        delete letter.reminderAttempts;
        delete letter.reminderNextTryAt;
      }
    } else if (req.body.confirmShare === true) {
      status = "shared";
      shareKey = token();
    } else throw problem(400, "Confirm before creating a link.");
  } else if (
    status === "private" &&
    action === "open" &&
    letter.kind === "self" &&
    letter.opensAt &&
    !letter.openedAt
  ) {
    if (letter.opensAt > Date.now())
      throw problem(403, "This letter is still sealed.");
    letter.openedAt = Date.now();
  } else throw problem(400, "This letter cannot be changed.");
  const version = Math.max(Date.now(), updated + 1);
  if (
    !(
      await db.run(
        `UPDATE letters SET body=?, status=?, token=?, updated=?
      WHERE id=? AND owner=? AND updated=?`,
        JSON.stringify(letter),
        status,
        shareKey,
        version,
        ...match,
      )
    ).changes
  )
    throw conflict();
  return action === "save"
    ? { updated: version }
    : action === "save-qr"
      ? { updated: version, qrCard: letter.qrCard }
      : unpack(db, await find());
}
