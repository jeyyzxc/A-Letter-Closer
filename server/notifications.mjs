import { hydrate } from "../shared/model.mjs";
import { validateEmail } from "../shared/security.mjs";
import { buildScheduledLetterEmail, createMailer } from "./mailer.mjs";

const CLAIM_STALE_MS = 5 * 60 * 1000;
const MAX_ATTEMPTS = 5;

function normalizeOrigin(value) {
  if (!value || typeof value !== "string") return "";
  try {
    const u = new URL(value.trim());
    if (!["http:", "https:"].includes(u.protocol)) return "";
    return u.origin;
  } catch {
    return "";
  }
}

function isDeliverableEmail(owner) {
  return (
    typeof owner === "string" &&
    owner.includes("@") &&
    !validateEmail(owner)
  );
}

async function claimDueSqlite(store, now, limit) {
  return store.tx({}, (db) => {
    const rows = db.all(
      `SELECT id, owner, body, created, updated
       FROM letters
       WHERE status = 'private'
         AND json_extract(body, '$.kind') = 'self'
         AND json_extract(body, '$.opensAt') IS NOT NULL
         AND CAST(json_extract(body, '$.opensAt') AS INTEGER) <= ?
         AND json_extract(body, '$.openedAt') IS NULL
         AND json_extract(body, '$.reminderSentAt') IS NULL
         AND COALESCE(CAST(json_extract(body, '$.reminderAttempts') AS INTEGER), 0) < ?
         AND COALESCE(CAST(json_extract(body, '$.reminderNextTryAt') AS INTEGER), 0) <= ?
         AND COALESCE(CAST(json_extract(body, '$.reminderClaimedAt') AS INTEGER), 0) <= ?
       ORDER BY CAST(json_extract(body, '$.opensAt') AS INTEGER) ASC
       LIMIT ?`,
      now,
      MAX_ATTEMPTS,
      now,
      now - CLAIM_STALE_MS,
      limit,
    );
    const claimed = [];
    for (const row of rows) {
      const data = hydrate(row.body);
      if (!isDeliverableEmail(row.owner)) {
        // Legacy non-email username: mark skipped so it isn't scanned repeatedly.
        data.reminderSentAt = -1;
        delete data.reminderClaimedAt;
        db.run(
          "UPDATE letters SET body=? WHERE id=? AND updated=?",
          JSON.stringify(data),
          row.id,
          row.updated,
        );
        continue;
      }
      data.reminderClaimedAt = now;
      const res = db.run(
        "UPDATE letters SET body=? WHERE id=? AND updated=?",
        JSON.stringify(data),
        row.id,
        row.updated,
      );
      if (res.changes) {
        claimed.push({
          id: row.id,
          owner: row.owner,
          created: row.created,
          opensAt: Number(data.opensAt),
          notifyOrigin: data.notifyOrigin || "",
        });
      }
    }
    return claimed;
  });
}

async function finishSqlite(store, letterId, { delivered, skipped, now }) {
  return store.tx({}, (db) => {
    const row = db.get("SELECT id, body, status, updated FROM letters WHERE id=?", letterId);
    if (!row || row.status !== "private") return;
    const data = hydrate(row.body);
    delete data.reminderClaimedAt;
    if (delivered) {
      data.reminderSentAt = now;
      delete data.reminderNextTryAt;
    } else if (!skipped) {
      const attempts = Number(data.reminderAttempts || 0) + 1;
      data.reminderAttempts = attempts;
      const backoffMs = Math.min(3600_000, 60_000 * Math.pow(2, attempts - 1));
      data.reminderNextTryAt = now + backoffMs;
    }
    db.run(
      "UPDATE letters SET body=? WHERE id=? AND updated=?",
      JSON.stringify(data),
      row.id,
      row.updated,
    );
  });
}

async function claimDuePostgres(store, now, limit) {
  try {
    const rows = await store.tx({}, (db) =>
      db.all("SELECT * FROM alc.claim_due_reminders(?, ?)", now, limit),
    );
    return rows.map((row) => ({
      id: row.id,
      owner: row.owner,
      created: Number(row.created),
      opensAt: Number(row.opens_at),
      notifyOrigin: row.notify_origin || "",
    }));
  } catch (err) {
    // Gracefully skip if migration 008 has not been applied yet on a remote cluster.
    if (err?.code === "42883") return [];
    throw err;
  }
}

async function finishPostgres(store, letterId, { delivered, skipped, now }) {
  const sentMs = delivered ? now : null;
  const retryMs = !delivered && !skipped ? now + 120_000 : null;
  await store.tx({}, (db) =>
    db.run(
      "SELECT alc.finish_due_reminder(?, ?, ?)",
      letterId,
      sentMs,
      retryMs,
    ),
  );
}

/**
 * Finds sealed self-letters whose scheduled opening date/time has arrived
 * and dispatches one notification email per letter to the owner's sign-in email
 * with a direct link (`/#preview/<id>`) that opens their letter automatically.
 */
export async function dispatchDueReminders(
  store,
  {
    mailer = createMailer(process.env, { hosted: Boolean(store.cloud) }),
    appUrl = process.env.APP_URL || process.env.PUBLIC_APP_URL || "",
    now = Date.now(),
    limit = 25,
  } = {},
) {
  const fallbackOrigin = normalizeOrigin(appUrl) || "http://127.0.0.1:4175";
  const due = store.cloud
    ? await claimDuePostgres(store, now, limit)
    : await claimDueSqlite(store, now, limit);

  let sent = 0;
  let skipped = 0;
  let failed = 0;

  for (const item of due) {
    if (!isDeliverableEmail(item.owner)) {
      if (store.cloud) {
        await finishPostgres(store, item.id, { delivered: true, skipped: false, now: -1 });
      }
      skipped++;
      continue;
    }
    const baseOrigin = normalizeOrigin(appUrl) || normalizeOrigin(item.notifyOrigin) || fallbackOrigin;
    const directLink = `${baseOrigin}/#preview/${item.id}`;
    const email = buildScheduledLetterEmail({
      to: item.owner,
      link: directLink,
      createdAt: item.created,
      opensAt: item.opensAt,
    });
    try {
      const outcome = await mailer.send(email, { letterId: item.id });
      const finishedAt = Date.now();
      if (outcome?.delivered) {
        if (store.cloud) {
          await finishPostgres(store, item.id, { delivered: true, skipped: false, now: finishedAt });
        } else {
          await finishSqlite(store, item.id, { delivered: true, skipped: false, now: finishedAt });
        }
        sent++;
      } else {
        if (store.cloud) {
          await finishPostgres(store, item.id, { delivered: false, skipped: true, now: finishedAt });
        } else {
          await finishSqlite(store, item.id, { delivered: false, skipped: true, now: finishedAt });
        }
        skipped++;
      }
    } catch (err) {
      const finishedAt = Date.now();
      console.error("[MAIL] Failed to deliver scheduled reminder:", err?.message || "unknown error");
      if (store.cloud) {
        await finishPostgres(store, item.id, { delivered: false, skipped: false, now: finishedAt }).catch(() => {});
      } else {
        await finishSqlite(store, item.id, { delivered: false, skipped: false, now: finishedAt }).catch(() => {});
      }
      failed++;
    }
  }

  return { checked: due.length, sent, skipped, failed };
}

/**
 * Starts a lightweight, overlap-safe background poller for long-running Node servers
 * so scheduled self-letters dispatch their email promptly when opensAt arrives.
 */
export function startReminderPoller(
  store,
  {
    mailer,
    appUrl,
    intervalMs = 15_000,
    initialDelayMs = 2_000,
  } = {},
) {
  let active = true;
  let running = false;
  const runTick = async () => {
    if (!active || running) return;
    running = true;
    try {
      await dispatchDueReminders(store, { mailer, appUrl });
    } catch (err) {
      console.error("[MAIL] Reminder sweep failed:", err?.message || "unknown error");
    } finally {
      running = false;
    }
  };
  const boot = setTimeout(runTick, initialDelayMs);
  boot.unref?.();
  const timer = setInterval(runTick, intervalMs);
  timer.unref?.();
  return () => {
    active = false;
    clearTimeout(boot);
    clearInterval(timer);
  };
}
