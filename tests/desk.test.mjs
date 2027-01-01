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

      // === Time-Capsule Calendar Timezone Sync + Option B Smart Hide + Anti-Duplicate + Auto-Unlock ===
      const ctxManila = await browser.newContext({
        viewport: { width: 1280, height: 860 },
        timezoneId: "Asia/Manila",
        reducedMotion: "reduce",
        acceptDownloads: true,
        permissions: ["clipboard-write", "clipboard-read"],
      });
      const pageManila = await ctxManila.newPage();

      await pageManila.goto(base + "#create");
      await pageManila.getByRole("button", { name: "Write to myself" }).click();
      await pageManila.locator("textarea").first().fill("CAPSULE_SECRET: Keep moving gently forward.");
      await click(pageManila, "Continue");
      await pageManila.locator(".sets").waitFor();
      await click(pageManila, "Go to Preview");
      await pageManila.locator(".step5-delivery-card").waitFor();
      await pageManila.getByRole("tab", { name: "Open later" }).click();
      // Exact sanity check: Feb 1, 2027 · 9:00 AM in Asia/Manila (GMT+8) -> 2027-02-01T01:00:00.000Z
      await pageManila.locator("#open-date").fill("2027-02-01T09:00");
      await click(pageManila, "Seal for later");
      await click(pageManila.locator("dialog.confirm-dialog"), "Seal letter");
      await pageManila.locator(".step5-delivery-card.is-sealed-capsule").waitFor();

      const sealedHeading = await pageManila.locator(".tc-sealed-heading").innerText();
      assert.ok(
        sealedHeading.includes("Feb 1, 2027") && sealedHeading.includes("9:00 AM"),
        `Unexpected sealed heading: ${sealedHeading}`,
      );

      // Verify OS-aware Google Calendar primary + Outlook & Apple secondary on non-Apple desktop
      const sealedText = await pageManila.locator(".step5-delivery-card.is-sealed-capsule").innerText();
      assert.ok(!sealedText.includes("(.ics)"), "Button labels must not show technical (.ics) text");
      const gcalBtn = pageManila.locator("a.tc-cal-btn.primary", { hasText: "Add to Google Calendar" });
      const gcalHref = await gcalBtn.getAttribute("href");
      const gcalUrl = new URL(gcalHref);
      assert.equal(gcalUrl.searchParams.get("dates"), "20270201T010000Z/20270201T011500Z");
      assert.equal(gcalUrl.searchParams.get("ctz"), "Asia/Manila");
      const calTaggedUrl = gcalUrl.searchParams.get("location");
      assert.match(calTaggedUrl, /\/#read\/[a-f0-9]{64}\?src=cal$/);
      assert.ok(gcalUrl.searchParams.get("details").includes(calTaggedUrl));

      const capsuleToken = calTaggedUrl.match(/#read\/([a-f0-9]{64})\?src=cal$/)[1];
      const cleanCapsuleUrl = `${base}#read/${capsuleToken}`;

      // Copy letter link must remain completely clean (no ?src=cal)
      await pageManila.locator("button.tc-copy-link-btn").click();
      assert.equal(
        await pageManila.evaluate(() => navigator.clipboard.readText()),
        cleanCapsuleUrl,
      );

      // Verify .ics download has true UTC DTSTART/DTEND, deterministic UID + SEQUENCE:0, and ?src=cal link
      const [icsDownload] = await Promise.all([
        pageManila.waitForEvent("download"),
        pageManila.locator("button.tc-cal-btn", { hasText: "Outlook & Apple" }).click(),
      ]);
      assert.equal(icsDownload.suggestedFilename(), "a-letter-closer-reminder.ics");
      const icsText = readFileSync(await icsDownload.path(), "utf8").replace(/\r\n /g, "");
      assert.ok(icsText.includes(`UID:alc-letter-${capsuleToken}@alettercloser\r\n`));
      assert.ok(icsText.includes("SEQUENCE:0\r\n"));
      assert.ok(icsText.includes("DTSTART:20270201T010000Z\r\n"));
      assert.ok(icsText.includes("DTEND:20270201T011500Z\r\n"));
      assert.ok(icsText.includes(`URL;VALUE=URI:${calTaggedUrl}\r\n`));
      assert.ok(icsText.includes("BEGIN:VALARM\r\nACTION:DISPLAY\r\nTRIGGER:-PT0M\r\n"));

      // Clicking calendar action in Step 5 must persist alc_cal_added_<token> = "1"
      assert.equal(
        await pageManila.evaluate((t) => localStorage.getItem("alc_cal_added_" + t), capsuleToken),
        "1",
      );

      // My Letters keeps Add to Calendar accessible for the sender on another device
      await pageManila.goto(base + "#letters");
      await pageManila.locator("button.letter-cal").click();
      const myLettersCalDialog = pageManila.locator("dialog.tc-cal-dialog[open]");
      await myLettersCalDialog.waitFor();
      assert.ok(!(await myLettersCalDialog.innerText()).includes("(.ics)"));
      await pageManila.keyboard.press("Escape");

      // Strict server-side UTC storage & time-lock on GET /api/letters/public/:token and POST /api/read
      const lockedPublic = await pageB.request.get(`${base}api/letters/public/${capsuleToken}`);
      assert.equal(lockedPublic.status(), 200);
      const lockedPayload = await lockedPublic.json();
      assert.equal(lockedPayload.locked, true);
      assert.equal(lockedPayload.openAt, "2027-02-01T01:00:00.000Z");
      assert.equal(lockedPayload.message, undefined);
      assert.ok(!JSON.stringify(lockedPayload).includes("CAPSULE_SECRET"));
      await post(pageB, "read", { token: capsuleToken }, 403);

      // Option B Test 1: Opening calendar-tagged link (#read/<token>?src=cal) in fresh context
      // loads cleanly (zero 404), cleans ?src=cal from URL bar, persists flag, and HIDES calendar button
      const ctxFromCal = await browser.newContext({
        viewport: { width: 1280, height: 860 },
        timezoneId: "Asia/Manila",
        reducedMotion: "reduce",
      });
      const pageFromCal = await ctxFromCal.newPage();
      await pageFromCal.goto(calTaggedUrl);
      await pageFromCal.locator(".tc-waiting-stage").waitFor();
      assert.equal(pageFromCal.url(), cleanCapsuleUrl);
      assert.ok((await pageFromCal.locator(".tc-waiting-heading").innerText()).includes("Feb 1, 2027 · 9:00 AM"));
      assert.equal(await pageFromCal.locator(".tc-waiting-cal-btn").count(), 0);
      assert.equal(await pageFromCal.locator(".tc-waiting-saved").count(), 0);
      assert.equal(
        await pageFromCal.evaluate((t) => localStorage.getItem("alc_cal_added_" + t), capsuleToken),
        "1",
      );
      await ctxFromCal.close();

      // Option B Test 2: Also support query-before-hash (/?src=cal#read/<token>)
      const ctxSearchCal = await browser.newContext({
        viewport: { width: 1280, height: 860 },
        timezoneId: "Asia/Manila",
        reducedMotion: "reduce",
      });
      const pageSearchCal = await ctxSearchCal.newPage();
      await pageSearchCal.goto(`${base}?src=cal#read/${capsuleToken}`);
      await pageSearchCal.locator(".tc-waiting-stage").waitFor();
      assert.equal(pageSearchCal.url(), cleanCapsuleUrl);
      assert.equal(await pageSearchCal.locator(".tc-waiting-cal-btn").count(), 0);
      await ctxSearchCal.close();

      // Option B Test 3: Plain link in fresh Incognito context (non-Apple) shows OS-aware button once,
      // transitions to "Reminder saved to calendar" on click, and stays hidden on refresh
      const ctxFreshWin = await browser.newContext({
        viewport: { width: 1280, height: 860 },
        timezoneId: "Asia/Manila",
        reducedMotion: "reduce",
      });
      const pageFreshWin = await ctxFreshWin.newPage();
      await pageFreshWin.goto(cleanCapsuleUrl);
      await pageFreshWin.locator(".tc-waiting-stage").waitFor();
      const winWaitBtn = pageFreshWin.locator("a.tc-waiting-cal-btn", {
        hasText: "Add to Google Calendar",
      });
      await winWaitBtn.waitFor();
      const winWaitHref = new URL(await winWaitBtn.getAttribute("href"));
      assert.equal(winWaitHref.searchParams.get("dates"), "20270201T010000Z/20270201T011500Z");
      assert.equal(winWaitHref.searchParams.get("ctz"), "Asia/Manila");
      // Click without letting popup close test context
      const [popupWin] = await Promise.all([
        pageFreshWin.waitForEvent("popup").catch(() => null),
        winWaitBtn.click(),
      ]);
      if (popupWin) await popupWin.close().catch(() => {});
      await pageFreshWin.locator(".tc-waiting-saved", { hasText: "Reminder saved to calendar" }).waitFor();
      assert.equal(await pageFreshWin.locator(".tc-waiting-cal-btn").count(), 0);
      await pageFreshWin.reload();
      await pageFreshWin.locator(".tc-waiting-stage").waitFor();
      assert.equal(await pageFreshWin.locator(".tc-waiting-cal-btn").count(), 0);
      assert.equal(await pageFreshWin.locator(".tc-waiting-saved").count(), 0);
      await ctxFreshWin.close();

      // Option B Test 4: Plain link in fresh Apple iPhone context shows Add to Apple Calendar once,
      // downloads deterministic .ics on click, transitions to calm note, and hides on reload
      const ctxApple = await browser.newContext({
        viewport: { width: 390, height: 844 },
        timezoneId: "Asia/Manila",
        userAgent:
          "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
        acceptDownloads: true,
        reducedMotion: "reduce",
      });
      const pageApple = await ctxApple.newPage();
      await pageApple.goto(cleanCapsuleUrl);
      await pageApple.locator(".tc-waiting-stage").waitFor();
      const appleWaitBtn = pageApple.locator("button.tc-waiting-cal-btn", {
        hasText: "Add to Apple Calendar",
      });
      await appleWaitBtn.waitFor();
      const [appleIcs] = await Promise.all([
        pageApple.waitForEvent("download"),
        appleWaitBtn.click(),
      ]);
      assert.equal(appleIcs.suggestedFilename(), "a-letter-closer-reminder.ics");
      const appleIcsText = readFileSync(await appleIcs.path(), "utf8").replace(/\r\n /g, "");
      assert.ok(appleIcsText.includes(`UID:alc-letter-${capsuleToken}@alettercloser\r\n`));
      assert.ok(appleIcsText.includes("DTSTART:20270201T010000Z\r\n"));
      await pageApple.locator(".tc-waiting-saved", { hasText: "Reminder saved to calendar" }).waitFor();
      await pageApple.reload();
      await pageApple.locator(".tc-waiting-stage").waitFor();
      assert.equal(await pageApple.locator(".tc-waiting-cal-btn").count(), 0);
      await ctxApple.close();
      await ctxManila.close();

      // Legacy /l/<token> redirect continues to work seamlessly & auto-unlocks on schedule
      const quick = await post(pageA, "new", {
        kind: "self",
        draft: { message: "AUTO_UNLOCKED_CAPSULE" },
      }, 201);
      const quickDraft = await post(pageA, "get", { id: quick.id });
      const quickSealed = await post(pageA, "finish", {
        id: quick.id,
        updated: quickDraft.updated,
        openAt: new Date(Date.now() + 2600).toISOString(),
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
