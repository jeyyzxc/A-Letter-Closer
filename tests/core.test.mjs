import assert from "node:assert/strict";
import { readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import {
  button,
  click,
  openMenu,
  withTestSite,
  withServer,
} from "./helpers/browser.mjs";
import { blankLetter } from "../shared/model.mjs";
const axe = readFileSync(
  new URL("../node_modules/axe-core/axe.min.js", import.meta.url),
  "utf8",
);
const violations = new Set();
async function accessibility(p) {
  if (!(await p.evaluate(() => !!window.axe))) await p.evaluate(axe);
  const results = await p.evaluate(async () => {
    const report = await window.axe.run({
      runOnly: {
        type: "tag",
        values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
      },
    });
    return report.violations.flatMap((v) =>
      v.nodes.map(
        (n) => v.id + " " + n.target.join(" ") + " " + n.failureSummary,
      ),
    );
  });
  results.forEach((message) => violations.add(message));
}

const text = (p, name) => p.getByText(name, { exact: true }).waitFor();
const saved = (p) => text(p, "Saved");
async function check(p) {
  if (
    !p.url().endsWith("/") ||
    p.viewportSize().width === 390 ||
    p.viewportSize().width === 1440
  )
    await accessibility(p);
  assert.equal(await p.locator("header").count(), 1);
  assert.equal(await p.locator("main").count(), 1);
  assert.equal(await p.locator("h1").count(), 1);
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    "Horizontal overflow at " + p.viewportSize().width,
  );
}
async function library(p) {
  await openMenu(p);
  await p.locator("nav").getByRole("link", { name: "My Letters" }).click();
  await p.locator(".collection").waitFor();
  await check(p);
}
const tests = async (browser, base) => {
  const errors = [];
  const page = async (width, extra = {}) => {
    const p = await browser.newPage({
      viewport: { width, height: 850 },
      hasTouch: width < 500,
      isMobile: width < 500,
      reducedMotion: "reduce",
      permissions: ["clipboard-write", "clipboard-read"],
      ...extra,
    });
    p.setDefaultTimeout(10000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (
        m.text().includes("Content Security Policy") ||
        m.text().includes("invalid regular expression")
      )
        errors.push(m.text());
    });
    p.on("request", (r) => {
      if (
        new URL(r.url()).hostname !== "127.0.0.1" ||
        r.url().includes("private-text") ||
        r.url().includes("dear-friend")
      )
        errors.push("Unexpected outbound request or content in URL");
    });
    return p;
  };
  const request = async (p, action, data = {}, status = 200, headers = {}) => {
    const response = await p.request.post(base + "api/" + action, {
      data,
      headers: { "X-Letter": "1", ...headers },
    });
    assert.equal(
      response.status(),
      status,
      action + " returned " + response.status(),
    );
    assert.match(response.headers()["cache-control"], /no-store/);
    assert.match(response.headers()["x-robots-tag"], /noindex/);
    return response.json();
  };
  const desktop = await page(1360);
  const mobile = await page(375);
  const reader = await page(390);
  const later = await page(930, { reducedMotion: "no-preference" });
  const msg =
    "dear-friend <i>Hello</i> & <script>never()</script>\nA new line.";

  await request(reader, "desk", {}, 403, { "Sec-Fetch-Site": "cross-site" });
  await request(reader, "desk", {}, 403, { "Sec-Fetch-Site": "same-site" });
  await request(reader, "desk", {}, 403, { Origin: "https://example.org" });
  await request(reader, "desk", {}, 200, { "Sec-Fetch-Site": "same-origin" });

  const landingRequests = [];
  const recordLanding = (r) => landingRequests.push(new URL(r.url()).pathname);
  desktop.on("request", recordLanding);
  await desktop.goto(base);
  await desktop.locator("h1").waitFor();
  await desktop.evaluate(() => document.fonts.ready);
  await button(desktop, "Write to someone").click({ trial: true });
  desktop.off("request", recordLanding);
  assert.deepEqual(landingRequests.filter((path) => path.startsWith("/api/")), ["/api/desk"]);
  assert(!landingRequests.some((path) => /\/assets\/(Compose|Auth|Letters|Schedule|workspace)-/.test(path)));
  const script = landingRequests.find((path) => path.endsWith(".js"));
  const assetResponse = await desktop.request.get(base + script.slice(1));
  assert.match(assetResponse.headers()["cache-control"], /immutable/);
  for (const width of [
    320, 360, 390, 490, 500, 620, 670, 760, 820, 835, 920, 1024, 1280, 1440,
    1920,
  ]) {
    await desktop.setViewportSize({ width, height: 900 });
    await check(desktop);
  }
  assert.equal(
    await desktop
      .locator("header")
      .getByRole("link", { name: "How it works" })
      .count(),
    0,
  );
  await desktop
    .locator("#how")
    .getByRole("heading", { name: "How it works" })
    .waitFor();
  // Navigating to #how or reloading after scrolling down always lands at the top of the landing page.
  await desktop.goto(base + "#how");
  await desktop.locator("h1").waitFor();
  await desktop.waitForFunction(
    () => location.hash === "" && window.scrollY === 0,
  );
  await desktop.evaluate(() =>
    document.getElementById("how").scrollIntoView({ behavior: "instant" }),
  );
  await desktop.reload();
  await desktop.locator("h1").waitFor();
  await desktop.waitForFunction(() => window.scrollY === 0);
  await desktop.locator(".brand").click();
  await desktop.waitForURL(base + "#");
  await click(desktop, "Write to someone");
  await desktop.locator("textarea").waitFor();
  await check(desktop);
  const id = desktop.url().split("/").pop();
  await request(
    desktop,
    "finish",
    {
      id,
      updated: (await request(desktop, "get", { id })).updated,
      confirmShare: true,
    },
    400,
  );
  await click(desktop, "Continue");
  assert(await desktop.locator("textarea").isVisible());
  // Stepper gating: validation failure must keep Letter active and draw 0 connecting lines
  assert.equal(
    await desktop.locator('nav[aria-label="Letter progress"] > ol.stepper-list > li.stepper-item').count(),
    5,
  );
  assert.equal(
    await desktop.locator('li.stepper-item[aria-current="step"] .stepper-label').innerText(),
    "Letter",
  );
  assert.equal(await desktop.locator(".stepper-rail-fill.is-drawn").count(), 0);
  // Editor inline field validation: highlights invalid fields, sets aria attributes, focuses first invalid, never toasts
  await desktop.locator("#letter-to-error").waitFor();
  await desktop.locator("#letter-message-error").waitFor();
  assert.equal(
    await desktop.locator("#letter-to").getAttribute("aria-invalid"),
    "true",
  );
  assert.equal(
    await desktop.locator("#letter-to").getAttribute("aria-describedby"),
    "letter-to-error",
  );
  assert.equal(
    await desktop.evaluate(() => document.activeElement?.id),
    "letter-to",
  );
  assert.equal(await desktop.locator(".toast-card.toast-error").count(), 0);
  await desktop.getByPlaceholder("Recipient name").fill("Alex");
  assert.equal(await desktop.locator("#letter-to-error").count(), 0);
  // Reactive data binding: Recipient name immediately syncs salutation
  assert.equal(await desktop.locator("[name=greeting]").inputValue(), "Dear Alex,");
  await desktop.getByPlaceholder("Your name").fill("Jules");
  // Signature pulls exclusively from the Signature input (not From) and allows direct inline click-to-type
  assert.equal(await desktop.locator("#letter-inline-sign").inputValue(), "");
  assert.equal(
    await desktop.locator("#letter-sign-text").getAttribute("placeholder"),
    "e.g., Juan or J.D.C.",
  );
  assert.equal(
    await desktop.locator("#letter-inline-sign").getAttribute("placeholder"),
    "Your signature",
  );
  assert.equal(await desktop.locator(".editor-cursive-preview").count(), 0);
  // Date sits cleanly above To, and "Samples" is removed in favor of Quick Phrases
  assert.equal(await desktop.locator(".occasion-bar").count(), 0);
  assert(!/\bsamples\b/i.test(await desktop.locator("main").innerText()));
  const dateRect = await desktop.locator(".letter-date-line").boundingBox();
  const toRect = await desktop.locator("#letter-to").boundingBox();
  assert(dateRect.y + dateRect.height < toRect.y);
  // Context-aware Quick Phrases auto-switching (Salutation -> Letter Body -> Closing)
  await desktop.locator("#letter-greeting").focus();
  assert.equal(
    await desktop.getByRole("tab", { name: "Salutation" }).getAttribute("aria-selected"),
    "true",
  );
  assert.equal(await desktop.getByText("Jump to:", { exact: true }).count(), 0);
  const salutation = desktop.getByRole("group", { name: "Salutation presets" })
    .getByRole("button", { name: "Dearest Alex,", exact: true });
  await salutation.click();
  assert.equal(await desktop.locator("[name=greeting]").inputValue(), "Dearest Alex,");
  const undo = button(desktop, "Undo");
  assert(await undo.locator("svg").isVisible());
  await undo.press("Enter");
  await text(desktop, "Undone");
  assert.equal(await desktop.locator("[name=greeting]").inputValue(), "Dear Alex,");
  assert.equal(await undo.count(), 0);
  await salutation.click();
  const penBefore = await desktop.locator(".writing-pen-layer").evaluate((el) => ({
    x: parseFloat(el.dataset.penTargetX || el.dataset.penX || "0"),
    y: parseFloat(el.dataset.penTargetY || el.dataset.penY || "0"),
  }));
  await desktop.locator("textarea").click();
  assert.equal(
    await desktop.getByRole("tab", { name: "Letter Body" }).getAttribute("aria-selected"),
    "true",
  );
  // Hovering a Letter Body Quick Phrase shows non-mutating ghost text preview
  const bodyPresetBtn = desktop.getByRole("group", { name: "Letter body presets" }).getByRole("button").first();
  await bodyPresetBtn.hover();
  await desktop.locator(".letter-ghost-overlay .letter-ghost-text").waitFor();
  assert.equal(await desktop.locator("textarea").inputValue(), "");
  await desktop.locator("textarea").fill(msg);
  assert.equal(await desktop.locator(".letter-ghost-overlay").count(), 0);
  const penAfter = await desktop.locator(".writing-pen-layer").evaluate((el) => ({
    x: parseFloat(el.dataset.penTargetX || el.dataset.penX || "0"),
    y: parseFloat(el.dataset.penTargetY || el.dataset.penY || "0"),
  }));
  assert(
    penAfter.x !== penBefore.x || penAfter.y !== penBefore.y,
    "Expected writing pen to track caret while typing",
  );
  await desktop.locator("#letter-signature").click();
  assert.equal(
    await desktop.getByRole("tab", { name: "Closing" }).getAttribute("aria-selected"),
    "true",
  );
  await desktop.getByRole("group", { name: "Closing presets" }).getByRole("button", { name: "Always yours,", exact: true }).click();
  assert.equal(await desktop.locator("[name=signature]").inputValue(), "Always yours,");
  await desktop.locator("[name=signature]").fill("Always,");
  // Selecting an emblem in Edit Mode keeps the inline signature directly clickable & unobstructed!
  await desktop.getByRole("group", { name: "Personal mark" }).getByRole("button", { name: "Teddy Bear" }).click();
  await desktop.locator(".letter-emblem-slot").waitFor();
  await desktop.locator("#letter-inline-sign").click();
  assert.equal(await desktop.evaluate(() => document.activeElement?.id), "letter-inline-sign");
  await desktop.locator("#letter-inline-sign").fill("Jules M.");
  assert.equal(await desktop.locator("#letter-sign-text").inputValue(), "Jules M.");
  await desktop.getByRole("group", { name: "Signature style" }).getByRole("button", { name: /Fountain/ }).click();
  await desktop.locator(".editor-cursive-preview.sig-fountain").waitFor();
  assert.equal(await desktop.locator(".letter-signoff-name").count(), 0);
  assert.equal(await desktop.locator(".letter-emblem-slot").count(), 1);
  // These secondary actions affect only their own part of the letter.
  const plainText = button(desktop, "Plain text");
  const removeMark = button(desktop, "Remove");
  assert(await plainText.locator("svg").isVisible());
  assert(await removeMark.locator("svg").isVisible());
  await plainText.press("Enter");
  await text(desktop, "Style cleared");
  assert.equal(await desktop.locator("#letter-sign-text").inputValue(), "Jules M.");
  assert.equal(await desktop.locator(".letter-emblem-slot").count(), 1);
  assert.equal(await plainText.count(), 0);
  await desktop.getByRole("group", { name: "Signature style" }).getByRole("button", { name: /Fountain/ }).click();
  await removeMark.click();
  await text(desktop, "Removed");
  assert.equal(await desktop.locator(".letter-emblem-slot").count(), 0);
  assert.equal(await removeMark.count(), 0);
  await desktop.locator(".editor-cursive-preview.sig-fountain").waitFor();
  await desktop.getByRole("group", { name: "Personal mark" }).getByRole("button", { name: "Teddy Bear" }).click();
  // Direct click-to-type on Hidden P.S. placeholder + icon-only Done action
  await desktop.locator(".letter-ps-inline-trigger").click();
  assert.equal(await desktop.evaluate(() => document.activeElement?.id), "letter-ps");
  await desktop.locator("#letter-ps").fill("Check the pocket of your blue coat.");
  await desktop.getByRole("button", { name: "4-digit PIN" }).click();
  await desktop.getByLabel("Set PIN digit 1").fill("2");
  await desktop.getByLabel("Set PIN digit 2").fill("4");
  await desktop.getByLabel("Set PIN digit 3").fill("6");
  await desktop.getByLabel("Set PIN digit 4").fill("8");
  await desktop.getByRole("button", { name: "Done editing hidden P.S." }).click();
  await saved(desktop);
  await text(desktop, `${msg.length} / 4,000 characters`);
  await desktop.reload();
  assert.equal(await desktop.locator("textarea").inputValue(), msg);
  assert.equal(
    await desktop.locator("[name=signature]").inputValue(),
    "Always,",
  );
  assert.equal(
    await desktop.locator("#letter-sign-text").inputValue(),
    "Jules M.",
  );
  await desktop.locator(".editor-cursive-preview.sig-fountain").waitFor();
  // Recover from a failed save using the visible Retry action.
  await desktop.route("**/api/save", (r) => r.abort(), { times: 1 });
  await desktop.locator("[name=signature]").fill("With love,");
  await text(desktop, "Unsaved");
  await click(desktop, "Retry");
  await saved(desktop);
  await click(desktop, "Continue");
  // Cursive signature (without redundant printed text), Teddy Bear emblem, and PIN-locked hidden P.S.
  await desktop.locator("article .paper-cursive-sign.sig-fountain").waitFor();
  assert.equal(await desktop.locator("article .paper-signoff-owner").count(), 0);
  await desktop.locator("article [aria-label='Teddy Bear personal mark']").waitFor();
  await desktop.locator("article").getByLabel("PIN digit 1").fill("1");
  await desktop.locator("article").getByLabel("PIN digit 2").fill("1");
  await desktop.locator("article").getByLabel("PIN digit 3").fill("1");
  await desktop.locator("article").getByLabel("PIN digit 4").fill("1");
  await desktop.locator("article .ps-pin-error").getByText(/Incorrect PIN/).waitFor();
  await desktop.locator("article").getByLabel("PIN digit 1").fill("2");
  await desktop.locator("article").getByLabel("PIN digit 2").fill("4");
  await desktop.locator("article").getByLabel("PIN digit 3").fill("6");
  await desktop.locator("article").getByLabel("PIN digit 4").fill("8");
  await desktop.locator("article .paper-ps-text").getByText(/Check the pocket of your blue coat/).waitFor();
  await click(desktop, "Paper");
  await click(desktop, "Rose");
  assert.equal(
    await desktop
      .locator("article")
      .evaluate((el) => getComputedStyle(el).backgroundColor),
    "rgb(248, 223, 220)",
  );
  await click(desktop, "Accents");
  const stamp = desktop.getByRole("group", { name: "Postage stamp" });
  await stamp.getByRole("button", { name: "None" }).click();
  assert.equal(await desktop.locator("article .stamp").count(), 0);
  assert(
    (
      await stamp
        .getByRole("button", { name: "Flower", exact: true })
        .boundingBox()
    ).width > 70,
  );
  await stamp.getByRole("button", { name: "Flower", exact: true }).click();
  for (const choice of ["Typography", "Script", "Black"])
    await click(desktop, choice);
  await desktop.locator("article.Rose.Script.Black .stamp svg").waitFor();

  await check(desktop);
  await click(desktop, "Go to Preview");
  await desktop.locator(".delivery").waitFor();
  await click(desktop, "Go to Letter");
  await click(desktop, "Continue");
  await click(desktop, "Go to Preview");
  await desktop.locator(".delivery").waitFor();
  await desktop.locator("article.Rose.Script.Black").waitFor();
  await check(desktop);
  await click(desktop, "Create shareable link");
  await click(desktop, "Cancel");
  const draft = await request(desktop, "get", { id });
  assert.equal(draft.status, "draft");
  assert.equal(draft.token, null);
  await request(desktop, "finish", { id, updated: draft.updated }, 400);
  await request(desktop, "save", { ...draft, paper: "forged" }, 400);
  await request(desktop, "save", { ...draft, message: "x".repeat(4001) }, 400);
  await request(desktop, "save", { ...draft, ps: "x".repeat(301) }, 400);
  await request(desktop, "save", { ...draft, greeting: "x".repeat(81) }, 400);
  await request(desktop, "save", { ...draft, signature: "x".repeat(101) }, 400);
  await request(desktop, "save", { ...draft, signText: "x".repeat(101) }, 400);
  await request(desktop, "save", { ...draft, to: "Line1\nLine2" }, 400);
  await request(desktop, "save", { ...draft, sender: "Bad\u202ESpoof" }, 400);
  await request(desktop, "save", { ...draft, to: 123 }, 400);
  await request(desktop, "save", { ...draft, updated: 1 }, 409);
  await click(desktop, "Create shareable link");
  await click(desktop, "Create link");
  await click(desktop, "Copy link");
  await text(desktop, "Copied!");
  const link = await desktop.evaluate(() => navigator.clipboard.readText());
  assert.equal(link, await desktop.getByLabel("Share link").inputValue());
  assert.match(link.slice(base.length), /^#read\/[a-f0-9]{64}$/);
  const key = link.split("/").pop();
  assert.deepEqual(await request(reader, "seal", { token: key }), {
    sealed: true,
    opening: "Classic",
    envelope: "Ivory",
    seal: "Bordeaux",
    sealDesign: "Heart",
  });
  const received = await request(reader, "read", { token: key });
  assert.equal(received.owner, undefined);
  assert.equal(received.psLocked, true);
  assert.equal(received.ps, "");
  assert.equal(received.psPin, undefined);
  await request(reader, "unlock-ps", { token: key, pin: "0000" }, 403);
  await request(reader, "get", { id }, 404);
  await request(desktop, "list", {}, 403, { Origin: "https://other.invalid" });
  const receiverRequests = [];
  reader.on("request", (r) => {
    const path = new URL(r.url()).pathname;
    if (path.startsWith("/api/")) receiverRequests.push(path);
  });
  await reader.goto(link);
  await later.goto(link);
  await button(later, "Open letter").waitFor();
  await button(reader, "Open letter").waitFor();
  assert.deepEqual(receiverRequests, ["/api/seal"]);
  await check(reader);
  assert(!(await reader.locator("body").innerText()).includes("dear-friend"));
  await button(reader, "Open letter").press("Enter");
  const article = reader.locator("article");
  await article.waitFor();
  assert.equal(await article.locator("p").textContent(), msg);
  assert.equal(await article.locator("script,i").count(), 0);
  assert.equal(await article.getByText(/Check the pocket/).count(), 0);
  for (const [i, digit] of [..."2468"].entries())
    await article.getByLabel("PIN digit " + (i + 1)).fill(digit);
  await article.getByText("P.S. Check the pocket of your blue coat.").waitFor();
  await click(reader, "Lock");
  assert.equal(await article.getByText(/Check the pocket/).count(), 0);
  assert.equal(
    await article.evaluate((el) => getComputedStyle(el).animationName),
    "none",
  );
  await check(reader);
  await click(reader, "Close letter");
  await button(reader, "Open letter").tap();
  await article.waitFor();
  console.log(
    "Desktop writing, validation, autosave recovery, explicit sharing, clipboard, keyboard and tap reveal passed.",
  );

  await library(desktop);
  await click(desktop, "Sent");
  assert.equal(await desktop.locator("#count-sent").textContent(), "1");
  assert.equal(
    await desktop.locator(".mini-envelope .wax-press").getAttribute("data-seal-design"),
    draft.sealDesign,
  );
  await click(desktop, "Edit");
  await button(desktop, "Revoke & edit").waitFor();
  await click(desktop, "Cancel");
  await request(reader, "seal", { token: key });
  await click(desktop, "Revoke link");
  await desktop
    .getByRole("dialog")
    .getByRole("button", { name: "Revoke link" })
    .click();
  await button(desktop, "Edit draft").waitFor();
  assert.equal(await desktop.locator("#count-sent").textContent(), "0");
  assert.equal(await desktop.locator("#count-draft").textContent(), "1");
  await click(later, "Open letter");
  await later.getByText(/invalid, revoked/).waitFor();
  await reader.reload();
  await reader.getByText(/invalid, revoked/).waitFor();
  await request(reader, "read", { token: key }, 404);
  await request(reader, "unlock-ps", { token: key, pin: "2468" }, 404);
  await reader.goto(base + "#read/not-a-link");
  await reader.getByText(/invalid, revoked/).waitFor();
  await click(desktop, "Edit draft");
  assert.equal(await desktop.locator("textarea").inputValue(), msg);
  console.log(
    "Revocation invalidates unopened envelopes and refreshed links. Draft restored.",
  );

  await mobile.goto(base);
  await button(mobile, "Write to myself").tap();
  await mobile.locator("textarea").waitFor();
  await mobile.locator("textarea").fill("private-text only for me");
  await saved(mobile);
  await mobile.reload();
  assert.equal(
    await mobile.locator("textarea").inputValue(),
    "private-text only for me",
  );
  await check(mobile);
  const privateId = mobile.url().split("/").pop();
  const other = await request(mobile, "get", { id: privateId });
  const update = await request(mobile, "save", {
    ...other,
    kind: "someone",
    to: "Someone else",
  });
  await request(mobile, "save", { ...other, message: "stale" }, 409);
  assert.equal((await request(mobile, "get", { id: privateId })).kind, "self");
  assert(update.updated > other.updated);
  await mobile.reload();
  await click(mobile, "Continue");
  await click(mobile, "Paper");
  await click(mobile, "Sage");
  await click(mobile, "Typography");
  await click(mobile, "Sans");
  await check(mobile);
  await click(mobile, "Go to Preview");
  await mobile.locator(".delivery").waitFor();
  await mobile.locator("article.Sage.Sans").waitFor();
  await check(mobile);
  assert.equal(await button(mobile, "Create shareable link").count(), 0);
  await click(mobile, "Save to My Letters");
  await text(mobile, "Saved privately");
  const priv = await request(mobile, "get", { id: privateId });
  assert.equal(priv.token, null);
  assert.equal(priv.status, "private");
  for (const action of ["get", "save", "finish", "revoke", "delete"])
    await request(
      desktop,
      action,
      { id: privateId, updated: priv.updated },
      404,
    );
  const listing = await request(desktop, "list");
  assert.equal(listing.letters.length, 1);
  assert.equal(listing.letters[0].message, undefined);
  await desktop.goto(mobile.url());
  await desktop.getByText(/deleted or unavailable/).waitFor();
  assert(!(await desktop.locator("body").innerText()).includes("private-text"));
  await library(mobile);
  await click(mobile, "Sent");
  await click(mobile, "View");
  await mobile.locator("article").waitFor();
  // My Letters -> Write a letter opens #create cleanly without creating phantom drafts
  await library(mobile);
  await mobile.locator(".collection-top").getByRole("link", { name: "Write a letter" }).tap();
  const recipientChoice = mobile.getByRole("group", { name: "Who is this letter for" });
  await recipientChoice.waitFor();
  assert.match(mobile.url(), /#create$/);
  await button(recipientChoice, "Write to myself").tap();
  await mobile.getByRole("heading", { name: "A letter to myself" }).waitFor();
  await button(recipientChoice, "Write to someone").tap();
  await mobile.getByPlaceholder("Recipient name").waitFor();
  await library(mobile);
  const remove = button(mobile, "Remove To myself");
  await remove.click();
  await mobile.getByRole("dialog", { name: "Remove “To myself”?" }).waitFor();
  await mobile.keyboard.press("Escape");
  assert(await remove.evaluate((el) => el === document.activeElement));
  await remove.click();
  // While modal dialog is active, background is static, unscrollable, and inaccessible
  await mobile.locator("dialog[open]").waitFor();
  assert.deepEqual(
    await mobile.evaluate(() => ({
      modalClass: document.documentElement.classList.contains("modal-open"),
      htmlOverflow: getComputedStyle(document.documentElement).overflow,
      bodyPosition: getComputedStyle(document.body).position,
    })),
    { modalClass: true, htmlOverflow: "hidden", bodyPosition: "fixed" },
  );
  await mobile.mouse.wheel(0, 400);
  assert.equal(await mobile.evaluate(() => window.scrollY), 0);
  await click(mobile, "Remove letter");
  assert.equal(
    await mobile.evaluate(() =>
      document.documentElement.classList.contains("modal-open"),
    ),
    false,
  );
  await text(mobile, "Letter removed.");
  assert.equal(await mobile.locator("#count-all").textContent(), "0");
  await mobile.getByText(/Your desk is quiet/).waitFor();
  await request(mobile, "get", { id: privateId }, 404);
  await check(mobile);
  console.log(
    "Mobile self flow, concurrent updates, owner isolation and deletion passed.",
  );

  const second = await request(desktop, "get", { id });
  const shared = await request(desktop, "finish", {
    id,
    updated: second.updated,
    confirmShare: true,
  });
  assert.notEqual(shared.token, key);
  await request(reader, "read", { token: key }, 404);
  await later.goto(base + "#read/" + shared.token);
  await click(later, "Open letter");
  await later.locator("article").waitFor();
  assert.equal(
    await later
      .locator("article")
      .evaluate((el) => getComputedStyle(el).animationName),
    "unfold",
  );
  await request(desktop, "delete", {
    id,
    confirmDelete: true,
    updated: shared.updated,
  });
  await request(reader, "read", { token: shared.token }, 404);
  await request(desktop, "new", { kind: "invalid" }, 400);
  await request(desktop, "new", { kind: "someone", draft: { message: "x".repeat(4001) } }, 400);
  // Standalone Terms of Service and Privacy Policy pages are accessible via footer links
  await desktop.goto(base);
  await desktop.locator("footer.site-footer").getByRole("link", { name: "Terms of Service" }).click();
  await desktop.locator(".legal-sheet").getByRole("heading", { name: "Terms of Service" }).waitFor();
  await check(desktop);
  await desktop.locator("footer.site-footer").getByRole("link", { name: "Privacy Policy" }).click();
  await desktop.locator(".legal-sheet").getByRole("heading", { name: "Privacy Policy" }).waitFor();
  await check(desktop);
  await click(mobile, "Write to myself");
  await mobile.locator("textarea").fill("For tomorrow.");
  await click(mobile, "Continue");
  await click(mobile, "Paper");
  await click(mobile, "Sky");
  await click(mobile, "Accents");
  await mobile
    .getByRole("group", { name: "Postage stamp" })
    .getByRole("button", { name: "Moon" })
    .click();
  await click(mobile, "Go to Preview");
  await mobile.locator("article.Sky [aria-label='Moon stamp']").waitFor();
  await mobile.getByRole("tab", { name: "Open later" }).click();
  await mobile.locator("#open-date").fill("2099-05-06T09:00");
  await click(mobile, "Seal for later");
  await click(mobile, "Seal letter");
  await text(mobile, "Sealed for your future self");
  await check(mobile);
  const scheduled = await request(mobile, "get", {
    id: mobile.url().split("/").pop(),
  });
  assert.equal(scheduled.message, undefined);
  assert.equal(scheduled.sealed, true);
  await request(mobile, "open", scheduled, 403);
  await request(desktop, "open", scheduled, 404);
  const created = await request(mobile, "new", { kind: "self" }, 201);
  const original = await request(mobile, "get", created);
  const version = await request(mobile, "save", {
    ...original,
    ...blankLetter("self"),
    message: "Ready now.",
  });
  await request(
    mobile,
    "finish",
    { ...created, ...version, opensAt: Date.now() - 10 },
    400,
  );
  await request(mobile, "finish", {
    ...created,
    ...version,
    opensAt: Date.now() + 2500,
  });
  await library(mobile);
  await click(mobile, "View letter");
  await click(mobile, "Open letter");
  await text(mobile, "Ready now.");
  await library(mobile);
  assert.equal(await button(mobile, "View letter").count(), 0);
  console.log(
    "Future self scheduling, early access denial and due reminders passed.",
  );
  for (const [width, label, kind] of [
    [1360, "Write to someone", "someone"],
    [375, "Write to myself", "self"],
  ]) {
    const fresh = await page(width);
    await fresh.goto(base);
    await click(fresh, label);
    await fresh.locator("textarea").waitFor();
    const draft = await request(fresh, "get", {
      id: fresh.url().split("/").pop(),
    });
    assert.equal(draft.kind, kind);
    await fresh.close();
  }
  console.log("Both writing choices open the composer immediately with zero auth wall.");
  const db = join(tmpdir(), "alc-" + randomUUID() + ".sqlite");
  try {
    const persistent = await page(1024);
    let route;
    await withServer(db, async (url) => {
      await persistent.goto(url);
      await click(persistent, "Write to myself");
      await persistent
        .locator("textarea")
        .fill("Remember this after a restart.");
      await saved(persistent);
      route = new URL(persistent.url()).hash;
      await persistent.goto("about:blank");
    });
    await withServer(db, async (url) => {
      await persistent.goto(url + route);
      assert.equal(
        await persistent.locator("textarea").inputValue(),
        "Remember this after a restart.",
      );
    });
  } finally {
    rmSync(db, { force: true });
  }
  console.log("Draft and anonymous desk survived a file-backed SQLite restart.");
  assert.deepEqual([...violations], []);
  assert.deepEqual(errors, []);
  console.log(
    "No browser errors or automated WCAG A/AA violations found in the tested states.",
  );
  console.log(
    "Link rotation, motion preference, deletion of shared letters and error checks passed.",
  );
};

await withTestSite(tests);
