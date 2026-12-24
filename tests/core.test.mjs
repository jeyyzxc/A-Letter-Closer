import assert from "node:assert/strict";
import { readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import {
  account,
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

  await desktop.goto(base);
  await desktop.locator("h1").waitFor();
  await desktop.evaluate(() => document.fonts.ready);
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
  await account(desktop, "first-user");
  await click(desktop, "Write your letter");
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
  await desktop.getByPlaceholder("Recipient name").fill("Alex");
  await desktop.getByPlaceholder("Your name").fill("Jules");
  await desktop.locator("[name=greeting]").fill("Dearest Alex,");
  await desktop.locator("textarea").fill(msg);
  await desktop.locator("[name=signature]").pressSequentially("Always,");
  await saved(desktop);
  await text(desktop, "7 words");
  await desktop.reload();
  assert.equal(await desktop.locator("textarea").inputValue(), msg);
  assert.equal(
    await desktop.locator("[name=signature]").inputValue(),
    "Always,",
  );
  // Recover from a failed save using the visible Retry action.
  await desktop.route("**/api/save", (r) => r.abort(), { times: 1 });
  await desktop.locator("[name=signature]").fill("With love,");
  await text(desktop, "Unsaved");
  await click(desktop, "Retry");
  await saved(desktop);
  await click(desktop, "Continue");
  await click(desktop, "Paper");
  await click(desktop, "Rose");
  assert.equal(
    await desktop
      .locator("article")
      .evaluate((el) => getComputedStyle(el).backgroundColor),
    "rgb(248, 223, 220)",
  );
  await click(desktop, "Details");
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
  for (const choice of ["Lettering", "Script", "Black"])
    await click(desktop, choice);
  await desktop.locator("article.Rose.Script.Black .stamp svg").waitFor();

  await check(desktop);
  await click(desktop, "Go to Preview");
  await click(desktop, "Edit letter");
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
  await request(desktop, "save", { ...draft, message: "x".repeat(12001) }, 400);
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
  });
  assert.equal(
    (await request(reader, "read", { token: key })).owner,
    undefined,
  );
  await request(reader, "get", { id }, 401);
  await request(reader, "list", {}, 401);
  await request(desktop, "list", {}, 403, { Origin: "https://other.invalid" });
  await reader.goto(link);
  await later.goto(link);
  await button(later, "Open letter").waitFor();
  await button(reader, "Open letter").waitFor();
  await check(reader);
  assert(!(await reader.locator("body").innerText()).includes("dear-friend"));
  await button(reader, "Open letter").press("Enter");
  const article = reader.locator("article");
  await article.waitFor();
  assert.equal(await article.locator("p").textContent(), msg);
  assert.equal(await article.locator("script,i").count(), 0);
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
  await click(desktop, "Shared");
  await click(desktop, "Revoke link");
  await desktop
    .getByRole("dialog")
    .getByRole("button", { name: "Revoke link" })
    .click();
  await button(desktop, "Edit draft").waitFor();
  await click(later, "Open letter");
  await later.getByText(/invalid, revoked/).waitFor();
  await reader.reload();
  await reader.getByText(/invalid, revoked/).waitFor();
  await request(reader, "read", { token: key }, 404);
  await reader.goto(base + "#read/not-a-link");
  await reader.getByText(/invalid, revoked/).waitFor();
  await click(desktop, "Edit draft");
  assert.equal(await desktop.locator("textarea").inputValue(), msg);
  console.log(
    "Revocation invalidates unopened envelopes and refreshed links. Draft restored.",
  );

  await mobile.goto(base);
  await button(mobile, "Write to myself").tap();
  await mobile.locator("form").waitFor();
  await check(mobile);
  await account(mobile, "second-user");
  await click(mobile, "Write your letter");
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
  await click(mobile, "Lettering");
  await click(mobile, "Sans");
  await check(mobile);
  await click(mobile, "Go to Preview");
  await mobile.locator(".delivery").waitFor();
  await mobile.locator("article.Sage.Sans").waitFor();
  await check(mobile);
  assert.equal(await button(mobile, "Create shareable link").count(), 0);
  await click(mobile, "Save privately");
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
  assert.equal(listing.length, 1);
  assert.equal(listing[0].message, undefined);
  await desktop.goto(mobile.url());
  await desktop.getByText(/deleted or unavailable/).waitFor();
  assert(!(await desktop.locator("body").innerText()).includes("private-text"));
  await library(mobile);
  await click(mobile, "Private");
  await click(mobile, "View");
  await mobile.locator("article").waitFor();
  await openMenu(mobile);
  await click(mobile, "Sign out");
  await button(mobile, "Write to someone").waitFor();
  await request(mobile, "get", { id: privateId }, 401);
  await openMenu(mobile);
  await click(mobile, "Sign in");
  await account(mobile, "second-user", "Sign in");
  await click(mobile, "Delete");
  await click(mobile, "Delete letter");
  await text(mobile, "Letter deleted.");
  await mobile.getByText(/haven’t written/).waitFor();
  await request(mobile, "get", { id: privateId }, 404);
  await check(mobile);
  console.log(
    "Mobile self flow, concurrent updates, owner isolation, sign-out, sign-in and deletion passed.",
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
  await request(desktop, "register", { name: "ab", password: "short" }, 400);
  await click(mobile, "Write to myself");
  await click(mobile, "Write your letter");
  await mobile.locator("textarea").fill("For tomorrow.");
  await click(mobile, "Continue");
  await click(mobile, "Paper");
  await click(mobile, "Sky");
  await click(mobile, "Details");
  await mobile
    .getByRole("group", { name: "Postage stamp" })
    .getByRole("button", { name: "Moon" })
    .click();
  await click(mobile, "Go to Preview");
  await mobile.locator("article.Sky [aria-label='Moon stamp']").waitFor();
  await mobile.getByLabel("Open on a future date").check();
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
  const db = join(tmpdir(), "alc-" + randomUUID() + ".sqlite");
  try {
    const persistent = await page(1024);
    let route;
    await withServer(db, async (url) => {
      await persistent.goto(url);
      await click(persistent, "Write to myself");
      await account(persistent, "returning_writer");
      await click(persistent, "Write your letter");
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
  console.log("Draft and session survived a file-backed SQLite restart.");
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
