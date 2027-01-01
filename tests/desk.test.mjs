import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { button, click, openBrowser, withServer } from "./helpers/browser.mjs";
import { blankLetter } from "../shared/model.mjs";

const dir = await mkdtemp(join(tmpdir(), "alc-desk-"));
const dbFile = join(dir, "letters.sqlite");

// Seed a legacy pre-desk SQLite database (users + letters without desk_id column)
// to verify backwards-compatible migration never crashes on existing dev databases.
const seed = new DatabaseSync(dbFile);
seed.exec(`
  CREATE TABLE users(name TEXT PRIMARY KEY, salt TEXT, password BLOB);
  CREATE TABLE sessions(hash TEXT PRIMARY KEY, owner TEXT, expires INTEGER);
  CREATE TABLE letters(id TEXT PRIMARY KEY, owner TEXT, body TEXT, status TEXT, token TEXT UNIQUE, created INTEGER, updated INTEGER);
`);
seed
  .prepare("INSERT INTO letters VALUES(?,?,?,'draft',NULL,?,?)")
  .run(
    "a".repeat(64),
    "legacy@example.com",
    JSON.stringify(blankLetter("self")),
    Date.now() - 10000,
    Date.now() - 10000,
  );
seed.close();

async function post(page, action, data = {}, expected = 200, headers = {}) {
  const res = await page.request.post(new URL("api/" + action, page.url()).href, {
    headers: { "X-Letter": "1", ...headers },
    data,
  });
  assert.equal(res.status(), expected, `${action} returned ${res.status()}`);
  return res.json();
}

try {
  await withServer(dbFile, async (base) => {
    const browser = await openBrowser();
    try {
      // === Context A: Sender ===
      const ctxA = await browser.newContext({
        viewport: { width: 1280, height: 860 },
        reducedMotion: "reduce",
        acceptDownloads: true,
        permissions: ["clipboard-write", "clipboard-read"],
      });
      const pageA = await ctxA.newPage();

      await pageA.goto(base);
      await pageA.locator("h1").waitFor();

      // Removed auth endpoints must return 404
      for (const removed of ["login", "register", "logout", "oauth", "password", "account", "delete-account"]) {
        await post(pageA, removed, {}, 404);
      }

      // Automatic HttpOnly SameSite=Lax long-lived alc_desk cookie issued immediately
      const cookiesA = await ctxA.cookies();
      const deskCookieA = cookiesA.find((c) => c.name === "alc_desk");
      assert.ok(deskCookieA, "alc_desk cookie must be issued automatically");
      assert.equal(deskCookieA.httpOnly, true);
      assert.equal(deskCookieA.sameSite, "Lax");
      assert.ok(
        deskCookieA.expires > Math.floor(Date.now() / 1000) + 365 * 24 * 3600,
        "alc_desk cookie should be long-lived (~2 years)",
      );

      // Navbar contains only My Letters (plus theme toggle)
      const navTexts = await pageA.locator("header nav a, header nav button").allInnerTexts();
      assert.deepEqual(
        navTexts.map((t) => t.trim()),
        ["My Letters"],
      );

      // Create Draft #1
      await pageA.goto(base + "#create");
      await pageA.getByPlaceholder("Recipient name").fill("Sora");
      await pageA.getByPlaceholder("Your name").fill("Hana");
      await pageA.locator("textarea").first().fill("Draft kept safely on my anonymous desk.");
      await click(pageA, "Continue");
      await pageA.locator(".sets").waitFor();

      // Create & share Letter #2
      await pageA.goto(base + "#create");
      await pageA.getByPlaceholder("Recipient name").fill("Kenji");
      await pageA.getByPlaceholder("Your name").fill("Hana");
      await pageA.locator("textarea").first().fill("Thank you for always listening when the days felt heavy.");
      await click(pageA, "Continue");
      await pageA.locator(".sets").waitFor();
      await click(pageA, "Go to Preview");
      await pageA.locator(".step5-delivery-card").waitFor();
      const sharedId = pageA.url().split("/").pop();
      await click(pageA, "Create shareable link");
      await click(pageA, "Create link");
      const shareUrl = await pageA.getByLabel("Share link").inputValue();
      const shareToken = shareUrl.split("/").pop();

      // Reload My Letters -> Sent (1), Drafts (1), Received (0)
      await pageA.goto(base + "#letters");
      await pageA.locator(".letter-list").waitFor();
      await pageA.reload();
      await pageA.locator(".letter-list").waitFor();
      assert.equal(await pageA.locator("#count-all").innerText(), "2");
      assert.equal(await pageA.locator("#count-sent").innerText(), "1");
      assert.equal(await pageA.locator("#count-draft").innerText(), "1");
      assert.equal(await pageA.locator("#count-received").innerText(), "0");

      // Opening own shared link must NOT add it to Sender's Received tab
      await pageA.goto(shareUrl);
      await button(pageA, "Open letter").waitFor();
      await pageA.goto(base + "#letters");
      await pageA.locator(".letter-list").waitFor();
      assert.equal(await pageA.locator("#count-received").innerText(), "0");

      // Copy Desk Code from Backup desk modal
      await click(pageA, "Backup desk");
      const dialogA = pageA.locator("dialog.desk-backup-dialog[open]");
      await dialogA.waitFor();
      const codeA = (await dialogA.locator(".desk-code-value").innerText()).trim();
      assert.match(codeA, /^ALC-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/);
      await click(dialogA, "Copy code");
      assert.equal(await pageA.evaluate(() => navigator.clipboard.readText()), codeA);
      // Entering own code reports already active
      await dialogA.locator("#restore-desk-code").fill(codeA);
      await click(dialogA, "Restore");
      await dialogA.locator("#desk-restore-status").waitFor();
      await pageA.keyboard.press("Escape");

      // === Context B: Recipient (Separate Isolated Browser Profile) ===
      const ctxB = await browser.newContext({
        viewport: { width: 1280, height: 860 },
        reducedMotion: "reduce",
      });
      const pageB = await ctxB.newPage();

      await pageB.goto(shareUrl);
      await click(pageB, "Open letter");
      await pageB.locator("article.paper").waitFor();
      assert.ok((await pageB.locator("article.paper").innerText()).includes("always listening"));

      // Strict ownership enforcement: B cannot inspect, edit, revoke, or delete A's letter
      await post(pageB, "get", { id: sharedId }, 404);
      await post(pageB, "save", { id: sharedId, updated: 1, message: "tampered" }, 404);
      await post(pageB, "revoke", { id: sharedId, updated: 1 }, 404);
      await post(pageB, "delete", { id: sharedId, updated: 1, confirmDelete: true }, 404);

      // Automatically saved to B's My Letters -> Received
      await pageB.goto(base + "#letters");
      await pageB.locator(".letter-list").waitFor();
      assert.equal(await pageB.locator("#count-all").innerText(), "1");
      assert.equal(await pageB.locator("#count-sent").innerText(), "0");
      assert.equal(await pageB.locator("#count-draft").innerText(), "0");
      assert.equal(await pageB.locator("#count-received").innerText(), "1");

      await click(pageB, "Received");
      const rxCard = pageB.locator(".letter-card.is-received");
      assert.equal(await rxCard.count(), 1);
      assert.ok((await rxCard.innerText()).includes("From Hana"));
      assert.ok((await rxCard.innerText()).includes("For Kenji"));

      // Capture B's Desk Code
      await click(pageB, "Backup desk");
      const dialogB = pageB.locator("dialog.desk-backup-dialog[open]");
      await dialogB.waitFor();
      const codeB = (await dialogB.locator(".desk-code-value").innerText()).trim();
      assert.notEqual(codeB, codeA);
      await pageB.keyboard.press("Escape");

      // Removing from Received clears only B's shelf, never Sender A's original letter
      await rxCard.locator("button.letter-remove").click();
      await click(pageB.locator("dialog.confirm-dialog"), "Remove from Received");
      await pageB.locator(".collection-empty").waitFor();
      assert.equal(await pageB.locator("#count-received").innerText(), "0");

      await pageA.reload();
      await pageA.locator(".letter-list").waitFor();
      assert.equal(await pageA.locator("#count-sent").innerText(), "1");

      // Re-opening link restores B's Received entry cleanly (still 1, no duplicates)
      await pageB.goto(shareUrl);
      await button(pageB, "Open letter").waitFor();
      await pageB.goto(shareUrl);
      await button(pageB, "Open letter").waitFor();
      await pageB.goto(base + "#letters");
      await pageB.locator(".letter-list").waitFor();
      assert.equal(await pageB.locator("#count-received").innerText(), "1");

      // === Context C: Cross-Device Restore & Cookie Eviction Recovery ===
      const ctxC = await browser.newContext({
        viewport: { width: 1280, height: 860 },
        reducedMotion: "reduce",
      });
      const pageC = await ctxC.newPage();
      await pageC.goto(base + "#letters");
      await pageC.locator(".collection-empty").waitFor();

      await click(pageC, "Backup desk");
      const dialogC = pageC.locator("dialog.desk-backup-dialog[open]");
      await dialogC.waitFor();

      // Invalid format -> 400 inline error
      await dialogC.locator("#restore-desk-code").fill("BAD");
      await click(dialogC, "Restore");
      await dialogC.locator("#desk-restore-error").waitFor();

      // Unknown well-formed code -> 404 inline error
      await dialogC.locator("#restore-desk-code").fill("ALC-ZZZZ-ZZZZ");
      await click(dialogC, "Restore");
      await dialogC.locator("#desk-restore-error").waitFor();

      // Valid Desk Code A -> immediately restores Sent & Drafts
      await dialogC.locator("#restore-desk-code").fill(codeA);
      await click(dialogC, "Restore");
      await pageC.locator(".letter-list").waitFor();
      assert.equal(await pageC.locator("#count-all").innerText(), "2");
      assert.equal(await pageC.locator("#count-sent").innerText(), "1");
      assert.equal(await pageC.locator("#count-draft").innerText(), "1");

      // Sender A remains active (multi-device tokens do not kick each other out)
      await pageA.reload();
      await pageA.locator(".letter-list").waitFor();
      assert.equal(await pageA.locator("#count-all").innerText(), "2");

      // Migrate old browsers once without leaving a reusable code on disk.
      assert.equal(await pageC.evaluate(() => localStorage.getItem("alc-desk-code")), null);
      await pageC.evaluate((code) => localStorage.setItem("alc-desk-code", code), codeA);
      await ctxC.clearCookies();
      await pageC.reload();
      await pageC.locator(".letter-list").waitFor();
      assert.equal(await pageC.locator("#count-all").innerText(), "2");
      assert.ok((await ctxC.cookies()).some((c) => c.name === "alc_desk" && c.httpOnly));
      assert.equal(await pageC.evaluate(() => localStorage.getItem("alc-desk-code")), null);

      // After migration, clearing cookies disconnects this device.
      await ctxC.clearCookies();
      await pageC.reload();
      await pageC.locator(".collection-empty").waitFor();
      assert.equal(await pageC.locator("#count-all").innerText(), "0");

      // Restoring Desk Code B immediately shows Received (1)
      await click(pageC, "Backup desk");
      await dialogC.waitFor();
      await dialogC.locator("#restore-desk-code").fill(codeB);
      await click(dialogC, "Restore");
      await pageC.locator(".letter-card.is-received").waitFor();
      assert.equal(await pageC.locator("#count-received").innerText(), "1");

      // Revoking on A immediately removes it from B's Received shelf & invalidates token
      await pageA.goto(base + "#letters");
      await pageA.locator(".letter-list").waitFor();
      await pageA.locator("button.letter-revoke").click();
      await click(pageA.locator("dialog.confirm-dialog"), "Revoke link");
      await pageA.locator("#count-sent", { hasText: "0" }).waitFor();
      assert.equal(await pageA.locator("#count-sent").innerText(), "0");

      await pageB.reload();
      await pageB.locator(".collection-empty").waitFor();
      assert.equal(await pageB.locator("#count-received").innerText(), "0");
      await post(pageB, "read", { token: shareToken }, 404);

      // Rate-limit guardrail on /api/desk-restore brute-force attempts
      let hitRateLimit = false;
      for (let i = 0; i < 14; i++) {
        const res = await pageC.request.post(base + "api/desk-restore", {
          headers: { "X-Letter": "1" },
          data: { code: "ALC-ZZZZ-ZZZ9" },
        });
        if (res.status() === 429) {
          hitRateLimit = true;
          break;
        }
      }
      assert.equal(hitRateLimit, true, "desk-restore must enforce polite rate limiting");

      // === Time-Capsule Calendar Reminder + Strict Server-Side UTC Lock + Auto-Unlock ===
      await pageA.goto(base + "#create");
      await pageA.getByRole("button", { name: "Write to myself" }).click();
      await pageA.locator("textarea").first().fill("CAPSULE_SECRET: Keep moving gently forward.");
      await click(pageA, "Continue");
      await pageA.locator(".sets").waitFor();
      await click(pageA, "Go to Preview");
      await pageA.locator(".step5-delivery-card").waitFor();
      await pageA.getByRole("tab", { name: "Open later" }).click();
      await pageA.locator("#open-date").fill("2028-01-04T09:00");
      await click(pageA, "Seal for later");
      await click(pageA.locator("dialog.confirm-dialog"), "Seal letter");
      await pageA.locator(".step5-delivery-card.is-sealed-capsule").waitFor();

      // Verify Google Calendar link & RFC 5545 .ics download
      const gcalHref = await pageA.locator("a.tc-cal-btn", { hasText: "Google Calendar" }).getAttribute("href");
      const gcalUrl = new URL(gcalHref);
      const capsuleUrl = gcalUrl.searchParams.get("location");
      assert.match(capsuleUrl, /\/l\/[a-f0-9]{64}$/);
      assert.ok(gcalUrl.searchParams.get("details").includes(capsuleUrl));

      const [icsDownload] = await Promise.all([
        pageA.waitForEvent("download"),
        pageA.locator("button.tc-cal-btn", { hasText: "Apple / Outlook (.ics)" }).click(),
      ]);
      assert.equal(icsDownload.suggestedFilename(), "a-letter-closer-reminder.ics");
      const icsText = readFileSync(await icsDownload.path(), "utf8").replace(/\r\n /g, "");
      assert.ok(icsText.includes(`URL;VALUE=URI:${capsuleUrl}\r\n`));
      assert.ok(icsText.includes("BEGIN:VALARM\r\nACTION:DISPLAY\r\nTRIGGER:-PT0M\r\n"));

      // Strict server-side time-lock on GET /api/letters/public/:token and POST /api/read
      const capsuleToken = capsuleUrl.split("/l/")[1];
      const lockedPublic = await pageB.request.get(`${base}api/letters/public/${capsuleToken}`);
      assert.equal(lockedPublic.status(), 200);
      const lockedPayload = await lockedPublic.json();
      assert.equal(lockedPayload.locked, true);
      assert.equal(lockedPayload.message, undefined);
      assert.ok(!JSON.stringify(lockedPayload).includes("CAPSULE_SECRET"));
      await post(pageB, "read", { token: capsuleToken }, 403);

      // Opening /l/<token> while locked shows Waiting Stage cleanly
      await pageB.goto(capsuleUrl);
      await pageB.locator(".tc-waiting-stage").waitFor();
      assert.match(await pageB.locator(".tc-waiting-heading").innerText(), /^Sealed until /);

      // Short time-capsule auto-unlocks via /l/<token> the moment open_at passes
      const quick = await post(pageA, "new", {
        kind: "self",
        draft: { message: "AUTO_UNLOCKED_CAPSULE" },
      }, 201);
      const quickDraft = await post(pageA, "get", { id: quick.id });
      const quickSealed = await post(pageA, "finish", {
        id: quick.id,
        updated: quickDraft.updated,
        opensAt: Date.now() + 2600,
      });
      await pageB.goto(`${base}l/${quickSealed.token}`);
      await pageB.locator(".tc-waiting-stage").waitFor();
      await button(pageB, "Open letter").waitFor({ timeout: 10000 });
      await click(pageB, "Open letter");
      await pageB.locator("article.paper").waitFor();
      assert.ok((await pageB.locator("article.paper").innerText()).includes("AUTO_UNLOCKED_CAPSULE"));

      console.log(
        "Anonymous desk lifecycle, received shelf, ownership enforcement, multi-device restore, cookie recovery, revocation sync, legacy DB migration, rate limiting, and Time-Capsule calendar lock/auto-unlock passed.",
      );
    } finally {
      await browser.close();
    }
  });
} finally {
  await rm(dir, { recursive: true, force: true });
}
