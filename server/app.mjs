import express from "express";
import { rateLimit } from "express-rate-limit";
import { hydrate } from "../shared/model.mjs";
import { digest, parseUtcMs, problem, validId } from "./common.mjs";
import { compress } from "./compress.mjs";
import {
  DESK_AGE,
  createDesk,
  hashDeskCode,
  hashDeskToken,
  normalizeDeskCode,
  recordReceivedLetter,
  restoreDeskByCode,
  throttle,
} from "./desk.mjs";
import { attach, download } from "./attachments.mjs";
import { letters } from "./letters.mjs";
import { dispatchDueReminders } from "./notifications.mjs";
import { lookupItunesTrack, searchItunesTracks } from "./music.mjs";

const localHosts = ["127.0.0.1", "localhost"];
const denied = () => problem(403, "Request not allowed.");

function clientIp(req, secure) {
  return (
    (secure
      ? req.get("x-vercel-forwarded-for")?.split(",")[0]?.trim()
      : "") ||
    req.ip ||
    "unknown"
  );
}

export function application(store, { dist, secure = false, cronSecret } = {}) {
  const app = express();
  const cookie = secure ? "__Host-alc_desk" : "alc_desk";
  const opts = { httpOnly: true, sameSite: "lax", secure, path: "/" };
  const pattern = new RegExp("(?:^|;\\s*)" + cookie + "=([a-f0-9]{64})(?:;|$)");
  app.disable("x-powered-by");
  app.use(compress());
  app.use((req, res, next) => {
    res.set({
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow, noarchive",
      "Referrer-Policy": "no-referrer",
      "Content-Security-Policy":
        "default-src 'self'; worker-src 'self' blob:; connect-src 'self' https://*.supabase.co https://*.storage.supabase.co; img-src 'self' blob: https://*.mzstatic.com; media-src 'self' blob: https://audio-ssl.itunes.apple.com https://*.itunes.apple.com https://*.mzstatic.com; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self'",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Cross-Origin-Opener-Policy": "same-origin",
      "Permissions-Policy": "camera=(), microphone=(self), geolocation=()",
      "Cross-Origin-Resource-Policy": "same-origin",
    });
    if (!secure && !localHosts.includes(req.hostname)) throw denied();
    if (req.method === "POST") {
      const origin = (secure ? "https://" : "http://") + req.get("host");
      const site = req.get("sec-fetch-site");
      if (
        (site && site !== "same-origin") ||
        (req.get("origin") && req.get("origin") !== origin) ||
        req.get("x-letter") !== "1" ||
        (req.path !== "/api/upload" && !req.is("application/json"))
      )
        throw denied();
      if (
        store.cloud &&
        (req.path === "/api/upload" ||
          Number(req.get("content-length")) > 163840)
      )
        throw problem(413, "Use direct upload for attachments.");
    }
    next();
  });
  if (dist) {
    app.use(
      "/assets",
      express.static(dist + "/assets", {
        etag: true,
        lastModified: true,
        setHeaders: (res) => {
          res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        },
      }),
    );
    app.use(
      express.static(dist, {
        etag: true,
        lastModified: true,
        cacheControl: false,
        setHeaders: (res, filePath) => {
          if (filePath.endsWith(".html")) {
            res.setHeader("Cache-Control", "no-cache");
          } else {
            res.setHeader(
              "Cache-Control",
              "public, max-age=86400, stale-while-revalidate=604800",
            );
          }
        },
      }),
    );
  }

  // Lightweight My Letters summary DTO endpoint (with weak ETag revalidation)
  app.get("/api/letters", async (req, res) => {
    const site = req.get("sec-fetch-site");
    if (site && site !== "same-origin" && site !== "none") throw denied();
    const rawCookieToken = req.headers.cookie?.match(pattern)?.[1] || "";
    const backupCodeRaw = !rawCookieToken ? req.get("x-desk-backup") || "" : "";
    const restoreCodeNorm = backupCodeRaw ? normalizeDeskCode(backupCodeRaw) : null;
    const ctx = {
      deskTokenHash: rawCookieToken ? hashDeskToken(rawCookieToken) : "",
      deskCodeHash: restoreCodeNorm ? hashDeskCode(restoreCodeNorm) : "",
      share: "",
      write: false,
    };
    let mintedToken = null;
    const result = await store.tx(ctx, async (db) => {
      if (!db.deskId) {
        let recovered = null;
        if (restoreCodeNorm) {
          recovered = await restoreDeskByCode(db, restoreCodeNorm, { silent: true });
        }
        const active = recovered ?? (await createDesk(db));
        mintedToken = active.rawToken;
      }
      const data = await letters(store, db, { body: {} }, "list");
      return {
        desk: db.deskId ? { id: db.deskId, code: db.deskCode } : null,
        ...data,
      };
    });
    if (mintedToken) {
      res.cookie(cookie, mintedToken, { ...opts, maxAge: DESK_AGE });
    }
    const maxOwn = result.letters.reduce((m, l) => Math.max(m, Number(l.updated || 0)), 0);
    const maxRx = result.received.reduce((m, l) => Math.max(m, Number(l.lastOpenedAt || l.updated || 0)), 0);
    const etag = `W/"${digest(`list:${result.desk?.id || ""}:${result.letters.length}:${maxOwn}:${result.received.length}:${maxRx}`).slice(0, 24)}"`;
    res.set("Cache-Control", "private, no-cache");
    res.set("ETag", etag);
    if (!mintedToken && req.get("if-none-match") === etag) {
      return res.status(304).end();
    }
    res.json(result);
  });

  // Direct permanent Time-Capsule & shared letter path: /l/<token> -> /#read/<token>
  app.get("/l/:token", (req, res) => {
    const t = req.params.token;
    if (!validId(t)) return res.redirect(302, "/#read/invalid");
    const suffix = req.query.src === "cal" ? "?src=cal" : "";
    res.redirect(302, "/#read/" + t + suffix);
  });

  // Cached binary media GET endpoint for instant, browser-cached image loading
  // (256-bit random immutable keys; enforces exact ownership, share & UTC time-lock rules).
  app.get("/api/media/:key", async (req, res) => {
    const site = req.get("sec-fetch-site");
    if (site && site !== "same-origin" && site !== "none") throw denied();
    const key = validId(req.params.key) ? req.params.key : "";
    const shareToken =
      typeof req.query.token === "string" && validId(req.query.token)
        ? req.query.token
        : undefined;
    const letterId =
      typeof req.query.id === "string" && validId(req.query.id)
        ? req.query.id
        : undefined;
    if (!key || (!shareToken && !letterId)) {
      throw problem(404, "This attachment is no longer available.");
    }
    const rawCookieToken = req.headers.cookie?.match(pattern)?.[1] || "";
    const ctx = {
      deskTokenHash:
        !shareToken && rawCookieToken ? hashDeskToken(rawCookieToken) : "",
      share: shareToken || "",
      write: false,
    };
    const result = await store.tx(ctx, (db) =>
      download(
        db,
        shareToken ? { key, token: shareToken, offset: 0 } : { key, id: letterId, offset: 0 },
        { full: true },
      ),
    );
    const etag = `"${key}"`;
    const isImage = typeof result.mime === "string" && result.mime.startsWith("image/");
    if (isImage) {
      res.set("Cache-Control", "public, max-age=31536000, immutable");
      res.set("ETag", etag);
      if (req.get("if-none-match") === etag) {
        return res.status(304).end();
      }
    }
    const bytes =
      result.bytes ||
      (await store.storage.read("media/" + result.key, result.size));
    res.set("Content-Type", result.mime).send(bytes);
  });

  // Public read endpoint with strict server-side UTC time-lock enforcement
  app.get("/api/letters/public/:token", async (req, res) => {
    const site = req.get("sec-fetch-site");
    if (site && site !== "same-origin" && site !== "none") throw denied();
    const share = validId(req.params.token) ? req.params.token : "";
    if (!share)
      throw problem(
        404,
        "This link is invalid, revoked or the letter was deleted.",
      );
    const payload = await store.tx({ share, write: false }, async (db) => {
      const row = await db.get(
        "SELECT id,status,body,open_at,is_time_capsule,updated FROM letters WHERE token=? AND status IN ('shared','private')",
        share,
      );
      if (!row)
        throw problem(
          404,
          "This link is invalid, revoked or the letter was deleted.",
        );
      const data = hydrate(row.body);
      const openAtMs = parseUtcMs(row.open_at, data.opensAt);
      const isTimeCapsule =
        row.status === "private" && data.kind === "self" && openAtMs > 0;
      const isShared = row.status === "shared" && data.kind === "someone";
      if (!isShared && !isTimeCapsule)
        throw problem(
          404,
          "This link is invalid, revoked or the letter was deleted.",
        );

      const now = Date.now();
      if (isTimeCapsule && openAtMs > now) {
        return {
          _etag: null,
          body: {
            locked: true,
            isTimeCapsule: true,
            openAt: new Date(openAtMs).toISOString(),
            opensAt: openAtMs,
            serverNow: now,
            recipientName: data.to || "Myself",
            senderName: data.sender || "",
            envelopeStyle: {
              envelope: data.envelope,
              seal: data.seal,
              sealDesign: data.sealDesign,
              opening: data.opening,
            },
          },
        };
      }

      const psLocked = data.psMode === "pin" && Boolean(data.ps?.trim());
      const {
        psPin,
        ps,
        notifyOrigin,
        reminderSentAt,
        reminderClaimedAt,
        reminderAttempts,
        reminderNextTryAt,
        ...letter
      } = data;
      const etag = `W/"${digest(`pub:${row.id}:${row.updated}:${row.status}`).slice(0, 24)}"`;
      return {
        _etag: etag,
        body: {
          locked: false,
          isTimeCapsule,
          ...(isTimeCapsule && {
            openAt: new Date(openAtMs).toISOString(),
            opensAt: openAtMs,
          }),
          ...letter,
          psLocked,
          ps: psLocked ? "" : ps,
          assets: await db.assets(row.id),
        },
      };
    });
    if (payload._etag) {
      res.set("Cache-Control", "private, max-age=60, must-revalidate");
      res.set("ETag", payload._etag);
      if (req.get("if-none-match") === payload._etag) {
        return res.status(304).end();
      }
    }
    res.json(payload.body);
  });
  if (store.cloud) {
    app.get("/api/maintenance", async (req, res) => {
      if (!cronSecret || req.get("authorization") !== "Bearer " + cronSecret)
        throw denied();
      await store.tx({}, (db) => db.run("SELECT alc.expire_transient()"));
      await store.storage.check();
      const removed = await store.sweep(50);
      const origin =
        process.env.APP_URL ||
        process.env.PUBLIC_APP_URL ||
        (req.get("host")
          ? (secure ? "https://" : "http://") + req.get("host")
          : "");
      const reminders = await dispatchDueReminders(store, {
        appUrl: origin,
      }).catch((err) => {
        console.error("ALC_REMINDERS", err?.message || "failed");
        return { checked: 0, sent: 0, skipped: 0, failed: 1 };
      });
      res.json({ removed, reminders });
    });
    app.get("/api/health", async (req, res) => {
      let check = "POSTGRES";
      try {
        // Validate the relations and columns used on first load without
        // creating a desk or reading any visitor's data.
        await store.tx({}, (db) =>
          db.get(`SELECT d.desk_token_hash, d.recovery_code_hash, d.recovery_code_cipher,
                         t.token_hash, r.letter_id, l.desk_id, l.open_at, l.is_time_capsule
                  FROM desks d, desk_tokens t, received_letters r, letters l
                  LIMIT 0`),
        );
        check = "STORAGE";
        await store.storage.check();
      } catch (error) {
        if (check === "POSTGRES" && ["42P01", "42703"].includes(error.code)) {
          console.error("ALC_HEALTH", "DB_SCHEMA");
          return res.status(503).json({ ok: false, check: "DB_SCHEMA" });
        }
        if (check === "POSTGRES" && error.code === "28P01") check = "DB_AUTH";
        if (check === "STORAGE" && error.$metadata?.httpStatusCode === 403)
          check = "S3_AUTH";
        console.error("ALC_HEALTH", check);
        throw error;
      }
      res.json({ ok: true });
    });
  } else {
    app.use(
      "/api/desk-restore",
      rateLimit({
        limit: 12,
        windowMs: 60000,
        message: { error: "Too many restore attempts. Please wait a minute." },
      }),
    );
    app.use(
      ["/api/new", "/api/finish"],
      rateLimit({
        limit: 45,
        windowMs: 60000,
        message: { error: "Too many letter requests. Please pause a moment." },
      }),
    );
    app.use(
      ["/api/prepare", "/api/upload", "/api/complete"],
      rateLimit({
        limit: 60,
        windowMs: 60000,
        message: { error: "Too many media uploads. Please pause a moment." },
      }),
    );
    app.use(
      "/api/save",
      rateLimit({
        limit: 240,
        windowMs: 60000,
        message: { error: "Too many rapid save requests. Please pause a moment." },
      }),
    );
    app.use(
      "/api/unlock-ps",
      rateLimit({
        limit: 8,
        windowMs: 60000,
        message: { error: "Too many PIN attempts. Try again in a minute." },
      }),
    );
    app.use(
      "/api/music",
      rateLimit({
        limit: 30,
        windowMs: 60000,
        message: { error: "Too many song searches. Please pause a moment." },
      }),
    );
    app.use(
      "/api/upload",
      express.raw({ type: () => true, inflate: false, limit: "25mb" }),
    );
  }

  app.get("/api/music/search", async (req, res) => {
    const site = req.get("sec-fetch-site");
    if (site && site !== "same-origin" && site !== "none") throw denied();
    if (store.cloud) {
      await throttle(store, clientIp(req, secure), "music", 30);
    }
    const q = typeof req.query.q === "string" ? req.query.q : "";
    try {
      const { results } = await searchItunesTracks(q);
      res.json({ results });
    } catch (err) {
      res.status(err?.status || 503).json({
        error: err?.message || "Song search is temporarily unavailable.",
        results: [],
      });
    }
  });

  app.get("/api/music/lookup", async (req, res) => {
    const site = req.get("sec-fetch-site");
    if (site && site !== "same-origin" && site !== "none") throw denied();
    if (store.cloud) {
      await throttle(store, clientIp(req, secure), "music", 30);
    }
    const id = typeof req.query.id === "string" ? req.query.id : "";
    try {
      const { track } = await lookupItunesTrack(id);
      if (!track)
        return res.status(404).json({ error: "Track unavailable.", track: null });
      res.json({ track });
    } catch (err) {
      res.status(err?.status || 503).json({
        error: err?.message || "Track refresh is temporarily unavailable.",
        track: null,
      });
    }
  });

  app.use(express.json({ limit: "64kb", inflate: false }));

  app.post("/api/:action", async (req, res) => {
    const { action } = req.params;
    const body = req.body;
    if (!body || Array.isArray(body) || typeof body !== "object")
      throw problem(400, "Missing request data.");

    const allowedActions = new Set([
      "desk",
      "desk-restore",
      "list",
      "new",
      "get",
      "save",
      "save-qr",
      "finish",
      "revoke",
      "edit",
      "open",
      "delete",
      "remove-received",
      "seal",
      "read",
      "unlock-ps",
      "media",
      "prepare",
      "upload",
      "complete",
      "detach",
    ]);
    if (!allowedActions.has(action))
      throw problem(404, "Endpoint not found.");

    const ip = clientIp(req, secure);
    const share =
      ["read", "seal", "media", "unlock-ps"].includes(action) &&
      validId(body.token)
        ? body.token
        : "";
    const rawCookieToken = req.headers.cookie?.match(pattern)?.[1] || "";
    const backupCodeRaw = !rawCookieToken ? req.get("x-desk-backup") || "" : "";
    const restoreCodeNorm =
      action === "desk-restore"
        ? normalizeDeskCode(body.code)
        : backupCodeRaw
          ? normalizeDeskCode(backupCodeRaw)
          : null;

    // Quiet anti-spam guardrails (always run outside store.tx to prevent nested pool checkouts)
    const deskThrottleKey = rawCookieToken ? hashDeskToken(rawCookieToken) : ip;
    // Automatic recovery must consume the same budget as manual restoration,
    // including when the original request also has its own rate limit.
    if (action === "desk-restore" || restoreCodeNorm) {
      await throttle(
        store,
        ip,
        "desk-restore",
        10,
        60000,
        "Too many restore attempts. Please wait a minute.",
      );
    }
    if (action === "unlock-ps") {
      if (store.cloud) {
        await throttle(store, ip, "ps-ip", 20, 60000, "Too many PIN attempts. Try again in a minute.");
      }
      if (share) {
        await throttle(store, share, "ps-link", 8, 60000, "Too many PIN attempts. Try again in a minute.");
      }
    } else if (["new", "finish"].includes(action)) {
      if (store.cloud) {
        await throttle(
          store,
          ip,
          "publish-ip",
          40,
          60000,
          "Too many letter requests. Please pause a moment.",
        );
      }
      await throttle(
        store,
        deskThrottleKey,
        "publish-desk",
        30,
        60000,
        "You’ve created or sealed several letters quickly. Please pause a moment.",
      );
    } else if (["prepare", "upload", "complete"].includes(action)) {
      if (store.cloud) {
        await throttle(
          store,
          ip,
          "media-ip",
          45,
          60000,
          "Too many media uploads. Please pause a moment.",
        );
      }
      await throttle(
        store,
        deskThrottleKey,
        "media-desk",
        40,
        60000,
        "Too many media uploads in a short moment. Please pause briefly.",
      );
    }

    const needsNewDeskCheck =
      !rawCookieToken &&
      !restoreCodeNorm &&
      action !== "desk-restore" &&
      !(action === "media" && Boolean(share));
    if (needsNewDeskCheck) {
      const deskLimit =
        process.env.NODE_ENV === "test" ? 120 : store.cloud ? 25 : 80;
      await throttle(
        store,
        ip,
        "desk-create",
        deskLimit,
        10 * 60 * 1000,
        "Too many new desks created recently. Please wait a few minutes.",
      );
    }

    const ctx = {
      deskTokenHash: rawCookieToken ? hashDeskToken(rawCookieToken) : "",
      deskCodeHash: restoreCodeNorm ? hashDeskCode(restoreCodeNorm) : "",
      share,
      write: !["desk", "get", "read", "seal", "list", "media", "unlock-ps"].includes(action),
    };

    const withDesk =
      body.withDesk === true &&
      ["get", "list", "seal", "new"].includes(action);

    let mintedToken = null;

    const result = await store.tx(ctx, async (db) => {
      // Auto-provision anonymous desk on first visitor request (except anonymous share media fetch)
      const needsDesk =
        action !== "desk-restore" && !(action === "media" && Boolean(share));

      if (needsDesk && !db.deskId) {
        // First try silent backup recovery if the browser sent a backup code after cookie eviction
        let recovered = null;
        if (restoreCodeNorm) {
          recovered = await restoreDeskByCode(db, restoreCodeNorm, {
            silent: true,
          });
        }
        const active = recovered ?? (await createDesk(db));
        mintedToken = active.rawToken;
      }

      const deskPayload = () =>
        db.deskId ? { id: db.deskId, code: db.deskCode } : null;
      const page = (data) =>
        withDesk ? { desk: deskPayload(), data } : data;

      if (action === "desk") {
        return { desk: deskPayload() };
      }

      if (action === "desk-restore") {
        const restored = await restoreDeskByCode(db, body.code, {
          currentDeskId: db.deskId,
        });
        if (restored.rawToken) mintedToken = restored.rawToken;
        return {
          desk: { id: restored.id, code: restored.code },
          restored: Boolean(restored.restored),
          alreadyActive: Boolean(restored.alreadyActive),
        };
      }

      if (action === "media") return download(db, body);

      if (action === "seal" || action === "read" || action === "unlock-ps") {
        const row =
          share &&
          (await db.get(
            "SELECT id,desk_id,owner,status,body,open_at,is_time_capsule,updated FROM letters WHERE token=? AND status IN ('shared','private')",
            share,
          ));
        if (!row)
          throw problem(
            404,
            "This link is invalid, revoked or the letter was deleted.",
          );
        const data = hydrate(row.body);
        const openAtMs = parseUtcMs(row.open_at, data.opensAt);
        const isTimeCapsule =
          row.status === "private" && data.kind === "self" && openAtMs > 0;
        const isShared = row.status === "shared" && data.kind === "someone";
        if (!isShared && !isTimeCapsule)
          throw problem(
            404,
            "This link is invalid, revoked or the letter was deleted.",
          );

        // Automatically record shared letters opened from a different desk into this visitor's Received shelf
        const senderDesk = row.desk_id || row.owner;
        if (
          isShared &&
          (action === "seal" || action === "read") &&
          db.deskId &&
          senderDesk &&
          senderDesk !== db.deskId
        ) {
          await recordReceivedLetter(db, {
            deskId: db.deskId,
            letterId: row.id,
          });
        }

        const now = Date.now();
        // Strict server-side UTC time-lock enforcement for sealed Time Capsules
        if (isTimeCapsule && openAtMs > now) {
          if (action === "seal") {
            return page({
              locked: true,
              sealed: true,
              isTimeCapsule: true,
              openAt: new Date(openAtMs).toISOString(),
              opensAt: openAtMs,
              serverNow: now,
              recipientName: data.to || "Myself",
              senderName: data.sender || "",
              opening: data.opening,
              envelope: data.envelope,
              seal: data.seal,
              sealDesign: data.sealDesign,
            });
          }
          throw problem(
            403,
            "This letter is still sealed until its scheduled opening time.",
          );
        }

        const { opening, envelope, seal, sealDesign } = data;
        if (action === "seal") {
          const sealedPayload = {
            sealed: true,
            opening,
            envelope,
            seal,
            sealDesign,
            ...(isTimeCapsule && {
              locked: false,
              isTimeCapsule: true,
              openAt: new Date(openAtMs).toISOString(),
              opensAt: openAtMs,
            }),
          };
          if (data.soundtrack)
            return page({
              ...sealedPayload,
              paper: data.paper,
              soundtrack: data.soundtrack,
            });
          if (data.musicId)
            return page({
              ...sealedPayload,
              paper: data.paper,
              musicId: data.musicId,
            });
          const allAssets = await db.assets(row.id);
          const audioAsset = allAssets.find((m) =>
            m.mime?.startsWith("audio/"),
          );
          const musicBoxGift = (data.gifts || []).find(
            (g) => g?.type === "musicBox",
          );
          if (audioAsset || musicBoxGift) {
            sealedPayload.paper = data.paper;
            sealedPayload.turntable = musicBoxGift
              ? {
                  kind: "musicBox",
                  melody: musicBoxGift.config?.melody || "canon-in-d",
                }
              : {
                  kind: "audio",
                  key: audioAsset.key,
                  size: audioAsset.size,
                  mime: audioAsset.mime,
                  duration: data.voiceNote?.durationSeconds || 0,
                };
          }
          return page(sealedPayload);
        }

        const psLocked = data.psMode === "pin" && Boolean(data.ps?.trim());
        if (action === "unlock-ps") {
          if (!psLocked || !/^\d{4}$/.test(data.psPin))
            throw problem(404, "This postscript is unavailable.");
          if (typeof body.pin !== "string" || body.pin !== data.psPin)
            throw problem(403, "Incorrect PIN. Try again.");
          return { ps: data.ps };
        }
        // If the desk owner opens their unlocked time capsule via direct link, mark openedAt cleanly
        if (
          isTimeCapsule &&
          !data.openedAt &&
          db.deskId &&
          senderDesk === db.deskId
        ) {
          data.openedAt = now;
          await db.run(
            "UPDATE letters SET body=?, updated=? WHERE id=? AND desk_id=?",
            JSON.stringify(data),
            Math.max(now, Number(row.updated) + 1),
            row.id,
            db.deskId,
          );
        }
        const {
          psPin,
          ps,
          notifyOrigin,
          reminderSentAt,
          reminderClaimedAt,
          reminderAttempts,
          reminderNextTryAt,
          ...letter
        } = data;
        return {
          ...letter,
          psLocked,
          ps: psLocked ? "" : ps,
          assets: await db.assets(row.id),
        };
      }

      if (!db.deskId)
        throw problem(503, "Unable to initialize your desk. Please refresh.");
      if (["prepare", "upload", "complete", "detach"].includes(action))
        return attach(store, db, req, action);
      const data = await letters(store, db, req, action);
      return page(data);
    });

    if (mintedToken) {
      res.cookie(cookie, mintedToken, { ...opts, maxAge: DESK_AGE });
    }

    if (action === "media") {
      const bytes =
        result.bytes ||
        (await store.storage.read(
          "media/" + result.key,
          result.size,
          result.range,
        ));
      return res.set("Content-Type", result.mime).send(bytes);
    }

    if (store.cloud) {
      if (action === "complete")
        await store.storage
          .remove("incoming/" + body.key)
          .catch(() => console.warn("Staging cleanup queued."));
      if (["delete", "detach", "prepare"].includes(action)) {
        try {
          await store.sweep(action === "prepare" ? 3 : 15);
        } catch {
          console.warn("Media cleanup queued for retry.");
        }
      }
    }

    res.status(action === "new" ? 201 : 200).json(result);
  });

  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.display) {
      if (error.retryAfter) res.set("Retry-After", String(error.retryAfter));
      return res
        .status(error.status)
        .json({ error: error.message, field: error.field });
    }
    if (
      error.type === "entity.too.large" ||
      error.type === "entity.parse.failed"
    )
      return res
        .status(error.status)
        .json({ error: "Check the request size and format." });
    console.error("Application request failed.");
    res
      .status(503)
      .json({ error: "Unable to complete the request. Try again." });
  });
  return app;
}
