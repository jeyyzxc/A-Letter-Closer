import express from "express";
import { rateLimit } from "express-rate-limit";
import { hydrate } from "../shared/model.mjs";
import { problem, validId } from "./common.mjs";
import { digest } from "./postgres.mjs";
import {
  signIn,
  loginName,
  accountProfile,
  updatePassword,
  closeAccount,
  age,
  throttle,
  startOAuth,
} from "./auth.mjs";
import { attach, download } from "./attachments.mjs";
import { letters } from "./letters.mjs";
import { dispatchDueReminders } from "./notifications.mjs";
import { lookupItunesTrack, searchItunesTracks } from "./music.mjs";

const localHosts = ["127.0.0.1", "localhost"];
const denied = () => problem(403, "Request not allowed.");
export function application(store, { dist, secure = false, cronSecret } = {}) {
  const app = express();
  const cookie = secure ? "__Host-alc" : "alc";
  const opts = { httpOnly: true, sameSite: "lax", secure, path: "/" };
  const pattern = new RegExp("(?:^|;\\s*)" + cookie + "=([a-f0-9]{64})(?:;|$)");
  app.disable("x-powered-by");
  app.use((req, res, next) => {
    res.set({
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow, noarchive",
      "Referrer-Policy": "no-referrer",
      "Content-Security-Policy":
        "default-src 'self'; connect-src 'self' https://*.supabase.co https://*.storage.supabase.co; img-src 'self' blob: https://*.mzstatic.com; media-src 'self' blob: https://audio-ssl.itunes.apple.com https://*.itunes.apple.com https://*.mzstatic.com; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self'",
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
    // Vite fingerprints these assets. HTML and all private API responses
    // retain the default no-store policy.
    app.use("/assets", express.static(dist + "/assets", {
      setHeaders: (res) => {
        res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      },
    }));
    app.use(express.static(dist, { cacheControl: false }));
  }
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
        (req.get("host") ? (secure ? "https://" : "http://") + req.get("host") : "");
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
        await store.tx({}, (db) => db.get("SELECT 1"));
        check = "STORAGE";
        await store.storage.check();
      } catch (error) {
        // No raw driver errors, request data, credentials or object paths.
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
      ["/api/login", "/api/register", "/api/oauth", "/api/password", "/api/delete-account"],
      rateLimit({
        limit: 30,
        windowMs: 60000,
        message: { error: "Please wait a minute before trying again." },
      }),
    );
    app.use(
      ["/api/new", "/api/finish"],
      rateLimit({
        limit: 60,
        windowMs: 60000,
        message: { error: "Too many letter requests. Please pause a moment." },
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
      const ip = secure
        ? req.get("x-vercel-forwarded-for")?.split(",")[0] || req.ip
        : req.ip;
      await throttle(store, ip, "music", 30);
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
      const ip = secure
        ? req.get("x-vercel-forwarded-for")?.split(",")[0] || req.ip
        : req.ip;
      await throttle(store, ip, "music", 30);
    }
    const id = typeof req.query.id === "string" ? req.query.id : "";
    try {
      const { track } = await lookupItunesTrack(id);
      if (!track) return res.status(404).json({ error: "Track unavailable.", track: null });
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
    const { action } = req.params,
      body = req.body;
    if (!body || Array.isArray(body) || typeof body !== "object")
      throw problem(400, "Missing request data.");
    const auth = ["register", "login"].includes(action);
    if (action === "oauth") {
      const origin = (secure ? "https://" : "http://") + req.get("host");
      const flow = startOAuth(body, origin);
      return res.json({ authorizeUrl: flow.authorizeUrl });
    }
    const share =
      ["read", "seal", "media", "unlock-ps"].includes(action) &&
      validId(body.token)
        ? body.token
        : "";
    const session = req.headers.cookie?.match(pattern)?.[1];
    if (action === "session" && !session) return res.json({ owner: null });
    const ctx = {
      session: session ? digest(session) : "",
      login: auth ? loginName(body, { register: action === "register" }) : "",
      share,
      write:
        !auth &&
        !["session", "account", "get", "read", "seal", "list", "media", "unlock-ps"].includes(
          action,
        ),
    };
    if (
      store.cloud &&
      (auth ||
        action === "unlock-ps" ||
        action === "password" ||
        action === "delete-account" ||
        action === "prepare" ||
        action === "new" ||
        action === "finish")
    ) {
      const ip = secure
        ? req.get("x-vercel-forwarded-for")?.split(",")[0] || req.ip
        : req.ip;
      if (action === "unlock-ps") {
        await throttle(store, ip, "ps-ip", 20);
        if (share) await throttle(store, share, "ps-link", 8);
      } else {
        const bucket =
          action === "prepare"
            ? "media"
            : action === "new" || action === "finish"
              ? "write"
              : "auth";
        const cap = bucket === "write" ? 60 : 30;
        await throttle(store, ip, bucket, cap);
      }
    }
    const withSession = body.withSession === true && ["get", "list", "seal", "new", "account"].includes(action);
    const result = await store.tx(ctx, async (db) => {
      const page = (data) => withSession ? { owner: db.owner || null, data } : data;
      if (auth)
        return signIn(db, ctx, body.password, action === "register", {
          termsVersion: body.termsVersion,
        });
      if (action === "session") return { owner: db.owner || null };
      if (action === "logout") {
        await db.run("DELETE FROM sessions WHERE hash=?", ctx.session);
        return {};
      }
      if (action === "media") return download(db, body);
      if (action === "seal" || action === "read" || action === "unlock-ps") {
        const row =
          share &&
          (await db.get(
            "SELECT id,body FROM letters WHERE token=? AND status='shared'",
            share,
          ));
        if (!row || JSON.parse(row.body).kind !== "someone")
          throw problem(
            404,
            "This link is invalid, revoked or the letter was deleted.",
          );
        const data = hydrate(row.body);
        const { opening, envelope, seal, sealDesign } = data;
        if (action === "seal") {
          const sealedPayload = { sealed: true, opening, envelope, seal, sealDesign };
          if (data.soundtrack)
            return page({ ...sealedPayload, paper: data.paper, soundtrack: data.soundtrack });
          if (data.musicId)
            return page({ ...sealedPayload, paper: data.paper, musicId: data.musicId });
          const allAssets = await db.assets(row.id);
          const audioAsset = allAssets.find((m) => m.mime?.startsWith("audio/"));
          const musicBoxGift = (data.gifts || []).find((g) => g?.type === "musicBox");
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
        // Recipients only receive a PIN-protected note after server verification.
        const { psPin, ps, ...letter } = data;
        return {
          ...letter,
          psLocked,
          ps: psLocked ? "" : ps,
          assets: await db.assets(row.id),
        };
      }
      if (!db.owner || (body.account && body.account !== db.owner))
        throw problem(401, "Your session changed. Please sign in again.");
      if (action === "account") return page(await accountProfile(db));
      if (action === "password") return updatePassword(db, body, ctx.session);
      if (action === "delete-account") return closeAccount(store, db, body);
      if (["prepare", "upload", "complete", "detach"].includes(action))
        return attach(store, db, req, action);
      const data = await letters(store, db, req, action);
      return page(data);
    });
    if (auth) {
      if (!result) throw problem(401, "Incorrect email or password.");
      res.cookie(cookie, result.key, { ...opts, maxAge: age });
      return res.json({ owner: result.owner });
    }
    if (!result && (action === "password" || action === "delete-account")) {
      throw problem(403, "Your current password is incorrect.", "currentPassword");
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
    if (["logout", "delete-account"].includes(action))
      res.clearCookie(cookie, opts);
    if (store.cloud) {
      if (action === "complete")
        await store.storage
          .remove("incoming/" + body.key)
          .catch(() => console.warn("Staging cleanup queued."));
      if (["delete", "delete-account", "detach", "prepare"].includes(action)) {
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
      return res.status(error.status).json({ error: error.message, field: error.field });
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
