import {
  withTestSite,
  click,
  button,
  openMenu,
} from "./helpers/browser.mjs";
import { postcard, silence, silentMp3 } from "./helpers/fixtures.mjs";
import {
  collections,
  openings,
  choices,
  selectOccasion,
  customize,
  defaults,
  gifts as legacyGifts,
  styleKeys,
} from "../shared/catalog.mjs";
import { validateFields, blankLetter, hydrate } from "../shared/model.mjs";
import {
  GIFT_STUDIOS,
  createGiftEntry,
  MAX_PHOTOBOOTH_PHOTOS,
} from "../shared/gifts.mjs";
import { DatabaseSync } from "node:sqlite";
import { migrate } from "../server/media.mjs";
import { readFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import assert from "node:assert/strict";

const db = new DatabaseSync(":memory:");
db.exec("CREATE TABLE letters(id TEXT PRIMARY KEY,body TEXT)");
const old = '{"kind":"self","message":"My old letter."}';
db.prepare("INSERT INTO letters VALUES(?,?)").run("legacy", old);
migrate(db);
migrate(db);
assert.equal(db.prepare("SELECT body FROM letters").get().body, old);
assert.equal(hydrate(old).occasion, "No occasion");
assert.equal(hydrate(old).opening, "Classic");
assert.equal(hydrate(old).message, "My old letter.");
db.prepare("INSERT INTO attachments VALUES(?,?,?,?)").run(
  "one",
  "legacy",
  "image/webp",
  Buffer.alloc(2),
);
db.exec("DELETE FROM letters");
assert.equal(db.prepare("SELECT count(*) AS n FROM attachments").get().n, 0);
db.close();
const initial = blankLetter("someone");
assert.equal(collections.length, 8);
assert.equal(
  collections.reduce((sum, c) => sum + c.sets.length, 0),
  40,
);
assert.equal(
  hydrate('{"kind":"someone","occasion":"Just because","paper":"Sand","message":"Legacy."}').occasion,
  "No occasion",
);
assert.equal(
  hydrate('{"kind":"someone","occasion":"Just because","paper":"Sand","message":"Legacy."}').paper,
  "Sand",
);
for (const c of collections) {
  assert.equal(c.sets.length, 5);
  for (let i = 0; i < c.sets.length; i++)
    assert.equal(
      validateFields({ ...initial, ...selectOccasion(initial, c.name, i) }),
      null,
    );
  for (const k of [...styleKeys, "opening"]) {
    const v = choices[k].at(-1);
    const custom = { ...initial, ...customize(initial, { [k]: v }) };
    assert.equal({ ...custom, ...selectOccasion(custom, c.name) }[k], v);
  }
}
console.log(
  "Idempotent schema upgrade, cascade deletion, 40 curated sets across 8 occasions and all pinned finishes passed.",
);
assert.equal(GIFT_STUDIOS.length, 9);
for (const studio of GIFT_STUDIOS) {
  assert.equal(
    validateFields({
      ...initial,
      gifts: [createGiftEntry(studio.type, { note: "For you" })],
    }),
    null,
    `Default gift studio ${studio.type} should pass validation`,
  );
}
assert.equal(legacyGifts.length, 16);
for (const legacyType of legacyGifts) {
  const hydrated = hydrate(
    JSON.stringify({
      ...initial,
      message: "Legacy gift letter.",
      gifts: [{ type: legacyType, tone: "Lilac", note: "Legacy note" }],
    }),
  );
  assert.equal(hydrated.gifts.length, 1);
  assert.equal(hydrated.gifts[0].note, "Legacy note");
  assert.equal(
    validateFields(hydrated),
    null,
    `Legacy gift ${legacyType} must hydrate into valid structured entry`,
  );
}
assert.notEqual(
  validateFields({
    ...initial,
    photobooth: { ...initial.photobooth, layout: 99 },
  }),
  null,
);
assert.notEqual(
  validateFields({
    ...initial,
    voiceNote: { blobId: "v1", audioUrl: "", durationSeconds: 121, mimeType: "audio/webm" },
  }),
  null,
);
console.log(
  "All 9 Gift Studios, 16 legacy gift migrations, photobooth and voice note schemas passed.",
);
const axe = readFileSync(
  new URL("../node_modules/axe-core/axe.min.js", import.meta.url),
  "utf8",
);
const output = new URL("../screenshots/", import.meta.url);
const snapshots = process.argv.includes("--screenshots");
if (snapshots) mkdirSync(output, { recursive: true });
async function check(p, name) {
  assert.equal(await p.locator("h1:visible").count(), 1);
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    name + " overflows",
  );
  const viewport = p.viewportSize();
  if (name.startsWith("0") && Number(name.slice(0, 2)) <= 5) {
    for (const width of [320, 768, 860, 1024]) {
      await p.setViewportSize({ width, height: 820 });
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        name + " overflows at " + width,
      );
    }
    await p.setViewportSize(viewport);
  }
  if (!(await p.evaluate(() => !!window.axe))) await p.evaluate(axe);
  const issues = await p.evaluate(async () => {
    const r = await window.axe.run({
      runOnly: {
        type: "tag",
        values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
      },
    });
    return r.violations.flatMap((v) =>
      v.nodes.map((n) => [v.id, n.target, n.failureSummary]),
    );
  });
  if (issues.length) console.log(name, issues.slice(0, 3));
  violations.push(...issues);
  if (!snapshots) return;
  await p.mouse.move(0, 0);
  await p.evaluate(async () => {
    document.activeElement?.blur();
    await document.fonts.ready;
    window.scrollTo(0, 0);
    await Promise.all([...document.images].map((i) => i.decode()));
  });
  await p.screenshot({
    path: fileURLToPath(new URL(name + ".png", output)),
    fullPage: true,
    animations: "disabled",
  });
}
const violations = [];
const saved = (p) => p.getByText("Saved", { exact: true }).waitFor();
const photo = await postcard();
const audio = silence();
await withTestSite(async (browser, base) => {
  const errors = [];
  const page = async (width, reduce = true) => {
    const p = await browser.newPage({
      viewport: { width, height: 915 },
      isMobile: width < 500,
      hasTouch: width < 500,
      reducedMotion: reduce ? "reduce" : "no-preference",
    });
    p.setDefaultTimeout(13000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("request", (r) => {
      if (!r.url().startsWith(base) && !r.url().startsWith("blob:"))
        errors.push("Nonlocal request");
    });
    return p;
  };
  const post = (p, action, data, headers = {}) =>
    p.request.post(base + "api/" + action, {
      headers: { "X-Letter": "1", ...headers },
      data,
    });
  const request = async (p, action, data, status = 200) => {
    const r = await post(p, action, data);
    assert.equal(r.status(), status, action + " returned " + r.status());
    if (action === "media") return r;
    return r.json();
  };
  const writer = await page(1360),
    reader = await page(390),
    other = await page(375),
    animated = await page(1100, false);
  await writer.goto(base);
  await click(writer, "Write to someone");
  // Step 1 starts straight on writing with zero login wall
  await writer.getByPlaceholder("Recipient name").fill("Mira");
  await writer.getByPlaceholder("Your name").fill("Luna");
  const message =
    "Here’s to the day we took the long way home and found that little beach. I saved the sunset for you.\n\nHappy birthday, my friend.";
  await writer.locator("textarea").fill(message);
  await writer.locator("[name=signature]").fill("All my love,");
  await saved(writer);
  await click(writer, "Continue");
  await writer.locator(".sets").waitFor();
  await click(writer, "Birthday");
  await saved(writer);
  await check(writer, "01-occasions");
  await check(writer, "02-stationery");
  await click(writer, "Paper");
  await click(writer, "Lilac");
  const texSamples = new Set();
  for (const tex of ["Smooth", "Cotton", "Watercolor", "Ruled", "Linen"]) {
    await click(writer, tex);
    const bgImg = await writer.evaluate(
      () => getComputedStyle(document.querySelector("article.paper")).backgroundImage,
    );
    assert.notEqual(bgImg, "none", `Texture ${tex} must apply background-image on article.paper`);
    assert.ok(!texSamples.has(bgImg), `Texture ${tex} must render a distinct background-image`);
    texSamples.add(bgImg);
  }
  await click(writer, "Accents");
  const group = (p, label) => p.getByRole("group", { name: label });
  async function checkNoneFirst(label) {
    const first = group(writer, label).getByRole("button").first();
    assert.equal(await first.innerText(), "None");
    assert.equal(await first.locator(".sample-none").textContent(), "");
  }
  await checkNoneFirst("Border");
  await checkNoneFirst("Corner flourishes");
  await checkNoneFirst("Postage stamp");
  const catalogSearch = writer.getByLabel("Search the catalog");
  await catalogSearch.fill("Flower");
  await checkNoneFirst("Postage stamp");
  await catalogSearch.clear();
  await group(writer, "Border")
    .getByRole("button", { name: "Double", exact: true })
    .click();
  await group(writer, "Stickers")
    .getByRole("button", { name: "Butterfly", exact: true })
    .click();
  await click(writer, "Envelope");
  await checkNoneFirst("Wax seal color");
  await click(writer, "Pine");
  await click(writer, "Copper");
  await saved(writer);
  const envelope = writer.locator(".env-view .folds");
  const liner = envelope.locator(".envelope-liner");
  await liner.waitFor();
  const pixels = async () =>
    sharp(await envelope.screenshot({ animations: "disabled" })).raw().toBuffer();
  const closed = await pixels();
  // Toggle the SVG attribute directly. The site's CSP blocks injected styles.
  await liner.evaluate((el) => el.setAttribute("visibility", "hidden"));
  const withoutLiner = await pixels();
  await liner.evaluate((el) => el.removeAttribute("visibility"));
  // Allow minor rasterization differences in the paper grain between frames.
  assert(
    closed.length === withoutLiner.length &&
      closed.every((value, i) => Math.abs(value - withoutLiner[i]) <= 5),
    "Liner visible through the closed flap",
  );
  await click(writer, "Typography");
  await click(writer, "Script");
  // Switch occasions right inside Stationery's Themes tab while preserving handpicked finishes
  await click(writer, "Themes");
  await click(writer, "Anniversary");
  await writer.locator("article.Lilac.Script.tex-Linen.edge-Double").waitFor();
  assert.equal(await writer.locator("article p").textContent(), message);
  assert.equal(await writer.locator(".stickers span").count(), 1);
  // Clicking a ready-made set while customized checks it; clicking the same set again unchecks it and restores the customized design.
  const goldenYears = writer.locator(".sets button.set-card", {
    hasText: "Golden Years",
  });
  await goldenYears.click();
  assert.equal(await goldenYears.getAttribute("aria-pressed"), "true");
  await writer.locator("article.Butter.Script").waitFor();
  assert.equal(await writer.locator(".studio-recovery-bar").count(), 0);
  await goldenYears.click();
  assert.equal(await goldenYears.getAttribute("aria-pressed"), "false");
  await writer.locator("article.Lilac.Script.tex-Linen.edge-Double").waitFor();
  assert.equal(await writer.locator(".stickers span").count(), 1);
  // Reset shows the standard toast ("Stationery reset" + X only) and swaps Reset stationery -> Undo in place.
  await button(writer, "Reset stationery").press("Enter");
  const resetNotice = writer
    .locator(".toast-card")
    .filter({ hasText: "Stationery reset" });
  await resetNotice.waitFor();
  assert.equal(await resetNotice.locator(".toast-time").count(), 0);
  assert.equal(await resetNotice.locator(".toast-action").count(), 0);
  assert.equal(
    (await resetNotice.innerText()).includes("Your text is unchanged"),
    false,
  );
  const inPlaceUndo = writer
    .locator(".catalog-head")
    .getByRole("button", { name: "Undo", exact: true });
  await inPlaceUndo.waitFor();
  assert(await inPlaceUndo.evaluate((el) => el === document.activeElement));
  assert.equal(await writer.locator(".studio-recovery-bar").count(), 0);
  await writer.locator("article.Cream.Serif").waitFor();
  await writer.keyboard.press("Enter");
  await writer.getByText("Stationery restored", { exact: true }).waitFor();
  await writer.locator("article.Lilac.Script.tex-Linen.edge-Double").waitFor();
  assert.equal(await writer.locator(".stickers span").count(), 1);
  assert.equal(await writer.locator("article p").textContent(), message);
  await click(writer, "Birthday");
  await click(writer, "Go to Gifts & media");
  await writer.locator(".gift-studio-grid").waitFor();
  assert.equal(await writer.locator(".gift-studio-card").count(), 9);
  await writer
    .locator(".gift-studio-grid")
    .getByRole("button", { name: /Flowers/ })
    .click();
  const giftDialog = writer.locator("dialog.gift-studio-dialog[open]");
  await giftDialog.waitFor();
  await giftDialog.getByRole("button", { name: "Focal Blooms" }).click();
  await giftDialog
    .getByRole("button", { name: "Add Stargazer Lily stem" })
    .click();
  await giftDialog.getByRole("button", { name: "Soft Linen" }).click();
  await giftDialog
    .getByRole("group", { name: "Wrapper color" })
    .getByRole("button", { name: "Sage", exact: true })
    .click();
  await giftDialog
    .getByLabel(/Little note/)
    .fill("Wildflowers from the coast");
  await giftDialog.getByRole("button", { name: "Add to letter" }).click();
  await writer
    .locator(".gift-tray-card")
    .filter({ hasText: "Wildflowers from the coast" })
    .waitFor();
  await writer
    .locator(".gift-studio-grid")
    .getByRole("button", { name: /Teddy Bear/ })
    .click();
  await giftDialog.waitFor();
  await giftDialog.getByRole("button", { name: "Add to letter" }).click();
  await button(writer, "Remove Teddy Bear").click();
  await button(writer, "Undo remove").waitFor();
  assert.equal(await writer.locator(".gift-tray-card").count(), 1);
  await writer.locator(".gift-studio-grid").getByRole("button", { name: /Book/ }).click();
  const dedication = "For a quiet afternoon.";
  await giftDialog.locator("textarea").fill(dedication);
  await click(writer, "Add to letter");
  await button(writer, "Edit Book").waitFor();
  // Configure Photobooth Strip settings inside the full Photobooth Studio modal
  await click(writer, "Open Photobooth Studio");
  const pbDialog = writer.locator("dialog.pb-studio-dialog[open]");
  await pbDialog.waitFor();
  const pbAccept = await pbDialog
    .getByLabel("Upload photobooth photos")
    .getAttribute("accept");
  for (const ext of [".jpg", ".jfif", ".png", ".webp", ".avif", ".bmp", ".gif", ".heic", ".heif"]) {
    assert.ok(pbAccept?.includes(ext), `Photobooth accept missing ${ext}`);
  }
  await pbDialog.getByRole("button", { name: "8 Double" }).click();
  await pbDialog.getByRole("button", { name: "Blush Pink" }).click();
  await pbDialog.getByRole("button", { name: "Classic Booth Frame Marks" }).click();
  await pbDialog
    .getByLabel(/Little note on strip/)
    .fill("Coastline memories");
  await pbDialog.getByRole("button", { name: "Done" }).click();
  await button(writer, "Record voice note").waitFor();
  await saved(writer);
  const id = writer.url().split("/").pop();
  let d = await request(writer, "get", { id });
  const send = (p, data, type, rights = "yes", letter = d) =>
    post(p, "upload", data, {
      "Content-Type": type,
      "X-Letter-Id": letter.id,
      "X-Revision": String(letter.updated),
      "X-Audio-Rights": rights,
    });
  const photoUpload = await send(writer, photo, "image/jpeg");
  assert.equal(photoUpload.status(), 200);
  d = { ...d, ...(await photoUpload.json()) };
  const audioUpload = await send(writer, audio, "audio/wav", "yes", d);
  assert.equal(audioUpload.status(), 200);
  d = { ...d, ...(await audioUpload.json()) };
  await writer.reload();
  await button(writer, "Customize Photobooth").waitFor();
  await button(writer, "Play audio").waitFor();
  await check(writer, "03-gifts-and-media");
  d = await request(writer, "get", { id });
  assert.equal(d.assets.length, 2);
  assert.equal(d.gifts[0].type, "flowers");
  assert.equal(d.gifts[0].config.mode, "custom");
  assert.equal(d.gifts[0].config.wrapStyle, "linen");
  assert.equal(d.gifts[0].config.wrapColor, "sage");
  assert(
    d.gifts[0].config.stems.some((s) => s.stemId === "stargazer-lily") &&
      d.gifts[0].config.stems.some((s) => s.stemId === "blush-peony"),
  );
  assert.equal(d.gifts[0].note, "Wildflowers from the coast");
  assert.equal(d.gifts[1].config.hiddenQuote, dedication);
  assert.equal(d.photobooth.layout, 8);
  assert.equal(d.photobooth.frameColor, "blush");
  assert(d.photobooth.decorations.includes("booth-marks"));
  assert.equal(d.photobooth.caption, "Coastline memories");
  assert.equal(d.opening, "Fireworks");
  const [imageKey, songKey] = d.assets.map((a) => a.key);
  const binary = await request(writer, "media", { key: imageKey, id });
  const meta = await sharp(await binary.body()).metadata();
  assert.equal(meta.format, "webp");
  assert(!meta.exif);
  assert.equal(binary.headers()["content-type"], "image/webp");
  const cachedGet = await writer.request.get(
    `${base}api/media/${encodeURIComponent(imageKey)}?id=${encodeURIComponent(id)}`,
  );
  assert.equal(cachedGet.status(), 200);
  assert.equal(cachedGet.headers()["content-type"], "image/webp");
  assert.equal(
    cachedGet.headers()["cache-control"],
    "private, no-store",
  );
  const etag = cachedGet.headers()["etag"];
  assert.ok(etag, "GET /api/media/:key must include ETag");
  const notModified = await writer.request.get(
    `${base}api/media/${encodeURIComponent(imageKey)}?id=${encodeURIComponent(id)}`,
    { headers: { "If-None-Match": etag } },
  );
  assert.equal(notModified.status(), 304);
  await request(other, "desk", {});
  for (const key of [imageKey, songKey]) {
    await request(reader, "media", { key, id }, 404);
    await request(other, "media", { key, id }, 404);
    const unauthGet = await other.request.get(
      `${base}api/media/${encodeURIComponent(key)}?id=${encodeURIComponent(id)}`,
    );
    assert.equal(unauthGet.status(), 404);
    assert.ok(unauthGet.headers()["cache-control"]?.includes("no-store"));
    await request(other, "detach", { key, id, updated: d.updated }, 404);
  }
  assert.equal((await send(other, photo, "image/jpeg")).status(), 404);
  assert.equal((await send(writer, photo, "image/png")).status(), 415);
  assert.equal(
    (await send(writer, Buffer.from("<svg/>"), "image/svg+xml")).status(),
    415,
  );
  assert.equal(
    (await send(writer, Buffer.from("fake"), "audio/mpeg")).status(),
    415,
  );
  assert.equal(
    (await send(writer, Buffer.from("fake-webm"), "audio/webm")).status(),
    415,
  );
  assert.equal(
    (await send(writer, Buffer.from("fake-mp4"), "audio/mp4")).status(),
    415,
  );
  assert.equal(
    (await send(writer, Buffer.from("fake-ogg"), "audio/ogg")).status(),
    415,
  );
  assert.equal((await send(writer, audio, "audio/wav", "no")).status(), 400);
  assert.equal((await send(writer, audio, "audio/wav")).status(), 422);
  assert.equal(
    (
      await send(writer, Buffer.alloc(6 * 1024 * 1024 + 1), "image/jpeg")
    ).status(),
    413,
  );
  await request(
    writer,
    "save",
    { ...d, gifts: [{ type: "Fake", note: "Hi" }] },
    400,
  );
  await request(
    writer,
    "save",
    { ...d, photobooth: { ...d.photobooth, layout: 99 } },
    400,
  );
  await request(
    writer,
    "save",
    { ...d, voiceNote: { blobId: "v", audioUrl: "", durationSeconds: 200, mimeType: "audio/webm" } },
    400,
  );
  await request(writer, "save", { ...d, opening: "Fake" }, 400);
  await request(writer, "save", { ...d, stamp: "../../x" }, 400);
  console.log(
    "Birthday draft, pinned choices, 9 gift studios, photobooth config, media permissions, metadata, signature and size checks passed.",
  );
  await click(writer, "Opening style");
  const sakura = button(writer, "Dancing Sakura Petal Heart");
  const openingPreview = writer.getByRole("dialog", { name: "Opening preview" });
  await sakura.click();
  await click(writer, "Rose Petal Cascade");
  await sakura.click();
  assert.equal(await openingPreview.isVisible(), false);
  await saved(writer);
  await check(writer, "04-opening-styles");
  await sakura.click();
  await button(openingPreview, "Open letter").waitFor();
  assert.equal(await openingPreview.locator(".opening-fx-overlay, article").count(), 0);
  await click(writer, "Open letter");
  await openingPreview.locator("article").waitFor();
  await writer.keyboard.press("Escape");
  await sakura.click();
  assert.equal(await openingPreview.isVisible(), false);
  await click(writer, "Preview opening");
  await click(writer, "Open letter");
  await writer.getByRole("dialog").locator("article").waitFor();
  await writer.keyboard.press("Escape");
  assert.equal((await request(writer, "get", { id })).token, null);
  await click(writer, "Preview");
  await writer.locator(".delivery").waitFor();
  await writer.locator(".pb-strip img").waitFor();
  await check(writer, "05-birthday-preview");
  await click(writer, "Create shareable link");
  await click(writer, "Create link");
  const url = await writer.getByLabel("Share link").inputValue();
  const token = url.split("/").pop();
  await reader.goto(url);
  await button(reader, "Open letter").waitFor();
  await check(reader, "06-mobile-envelope");
  await button(reader, "Open letter").press("Enter");
  await reader.locator(".pb-strip img").waitFor();
  await button(reader, "Play audio").waitFor();
  assert(await reader.locator("audio").evaluate((el) => el.paused));
  await check(reader, "07-mobile-letter");
  await reader.locator(".kbox-trigger").click();
  await click(reader, "Open book");
  await reader.getByRole("region", { name: "Book dedication page" }).getByText(dedication, { exact: false }).waitFor();
  await click(reader, "Close book");
  await click(reader, "Play audio");
  await button(reader, "Pause audio").waitFor();
  await click(reader, "Mute audio");
  assert(await reader.locator("audio").evaluate((el) => el.muted));
  await click(reader, "Unmute audio");
  await click(reader, "Pause audio");
  await animated.goto(url);
  await button(animated, "Open letter").hover();
  assert.equal(
    await animated
      .locator(".open .scene")
      .evaluate((el) => getComputedStyle(el).backgroundColor),
    "rgba(0, 0, 0, 0)",
  );
  await click(animated, "Open letter");
  await click(animated, "Skip animation");
  await animated.locator("article").waitFor();
  const access = await request(reader, "read", { token });
  assert.equal(access.message, message);
  assert.equal(access.opening, "Sakura");
  assert.deepEqual(access.stickers, ["Butterfly"]);
  assert.deepEqual(access.gifts, d.gifts);
  assert.equal(access.seal, "Copper");
  assert.equal(access.envelope, "Pine");
  assert.equal(access.assets.length, 2);
  const rxCachedGet = await reader.request.get(
    `${base}api/media/${encodeURIComponent(imageKey)}?token=${encodeURIComponent(token)}`,
  );
  assert.equal(rxCachedGet.status(), 200);
  assert.equal(
    rxCachedGet.headers()["cache-control"],
    "private, no-store",
  );
  for (const key of [imageKey, songKey])
    await request(reader, "media", { key, token });
  await writer.locator("header nav").getByRole("link", { name: "My Letters" }).click();
  await click(writer, "Revoke link");
  await writer
    .getByRole("dialog")
    .getByRole("button", { name: "Revoke link" })
    .click();
  await button(writer, "Edit draft").waitFor();
  await request(reader, "read", { token }, 404);
  const revokedPhoto = await reader.request.get(rxCachedGet.url(), {
    headers: { "If-None-Match": rxCachedGet.headers().etag },
  });
  assert.equal(revokedPhoto.status(), 404);
  assert.equal(revokedPhoto.headers()["cache-control"], "private, no-store");
  for (const key of [imageKey, songKey])
    await request(reader, "media", { key, token }, 404);
  await click(writer, "Edit draft");
  await click(writer, "Go to Gifts & media");
  await click(writer, "Customize Photobooth");
  const pbEditDialog = writer.locator("dialog.pb-studio-dialog[open]");
  await pbEditDialog.waitFor();
  await pbEditDialog
    .getByRole("button", { name: "Remove photo in slot 1" })
    .click();
  await pbEditDialog
    .getByRole("button", { name: "Remove photo in slot 1" })
    .waitFor({ state: "detached" });
  await pbEditDialog.getByRole("button", { name: "Done" }).click();
  await request(writer, "media", { id, key: imageKey }, 404);
  d = await request(writer, "get", { id });
  await request(writer, "delete", {
    id,
    confirmDelete: true,
    updated: d.updated,
  });
  await request(writer, "media", { id, key: songKey }, 404);
  const extra = await request(writer, "new", { kind: "self" }, 201);
  let limitTest = await request(writer, "get", extra);
  for (let i = 0; i < MAX_PHOTOBOOTH_PHOTOS; i++) {
    const response = await send(writer, photo, "image/jpeg", "no", limitTest);
    assert.equal(response.status(), 200);
    limitTest = { ...limitTest, ...(await response.json()) };
  }
  assert.equal(
    (await send(writer, photo, "image/jpeg", "no", limitTest)).status(),
    422,
  );
  const silent = await send(
    writer,
    silentMp3(),
    "audio/mpeg",
    "yes",
    limitTest,
  );
  assert.equal(silent.status(), 200);
  const record = await silent.json();
  const mp3 = await request(writer, "media", {
    ...extra,
    key: record.assets.at(-1).key,
  });
  assert.equal(mp3.headers()["content-type"], "audio/mpeg");
  assert.equal((await mp3.body()).length, 417 * 160);
  const rev = await request(writer, "save", {
    ...limitTest,
    updated: record.updated,
    message: "A private test.",
  });
  await writer.goto(base + "#extras/" + extra.id);
  await click(writer, "Play audio");
  await button(writer, "Pause audio").waitFor();
  await click(writer, "Pause audio");
  const locked = await request(writer, "finish", {
    ...extra,
    ...rev,
    opensAt: Date.now() + 60000,
  });
  await request(writer, "media", { ...extra, key: record.assets[0].key }, 404);
  await request(writer, "delete", { ...locked, confirmDelete: true });
  console.log(
    "Eight-photo photobooth limit, silent MP3 playback and scheduled attachment lock passed.",
  );
  console.log(
    "Isolated receiver, manual silent audio, reduced motion, skip, asset revocation and cleanup passed.",
  );
  for (const [occasion, style] of [
    ["Anniversary", "Butterflies"],
    ["Wedding", "Classic"],
    ["Valentine’s Day", "Sakura"],
    ["Christmas", "Snow"],
    ["New Year", "Aurora"],
    ["Graduation", "Lanterns"],
    ["Debut", "Wildflowers"],
    ["Birthday", "Fireworks"],
    ["No occasion", "Classic"],
  ]) {
    await other.goto(base);
    const self = occasion === "No occasion";
    await click(other, self ? "Write to myself" : "Write to someone");
    if (!self) await other.getByPlaceholder("Recipient name").fill("Theo");
    await other.locator("textarea").fill("A quiet afternoon by the sea.");
    await click(other, "Continue");
    await other.locator(".sets").waitFor();
    if (!self) {
      // Pick the occasion right inside Step 2's compact occasion switcher
      await click(other, occasion);
      assert.equal(await other.locator(".sets button.set-card").count(), 5);
    }
    if (occasion === "Christmas") await check(other, "08-mobile-occasions");
    if (occasion === "Anniversary") {
      await other.getByLabel("Search the catalog").fill("Golden years");
      await other.locator(".sets button").click();
      await other.locator("article.Butter.Script").waitFor();
      await click(other, "Reset stationery");
      await other.locator("article.Cream.Serif").waitFor();
      const notice = other
        .locator(".toast-card")
        .filter({ hasText: "Stationery reset" });
      await notice.waitFor();
      await notice.getByRole("button", { name: "Dismiss notification" }).tap();
      await button(other, "Undo").tap();
      await other.locator("article.Butter.Script").waitFor();
      await button(other, "Reset stationery").tap();
      await other.locator("article.Cream.Serif").waitFor();
      await button(other, "Undo").waitFor();
      await click(other, "Anniversary");
      await other.locator("article.Rose.Serif").waitFor();
      assert.equal(await button(other, "Undo").count(), 0);
      await button(other, "Reset stationery").waitFor();
    }
    if (occasion === "Christmas") await check(other, "09-mobile-christmas");
    if (occasion === "New Year") {
      const search = other.getByLabel("Search the catalog");
      await search.fill("Crescent");
      const corners = group(other, "Corner flourishes");
      assert.equal(await corners.getByRole("button").first().innerText(), "None");
      await button(corners, "Crescent").tap();
      await button(group(other, "Wax seal design"), "Crescent").tap();
      await search.clear();
      await click(other, "Envelope");
      await button(group(other, "Wax seal color"), "Azure").tap();
      await saved(other);
      await other.reload();
      await other.locator('article[data-corner="Crescent"]').waitFor();
      await click(other, "Envelope");
      for (const [label, choice] of [
        ["Wax seal color", "Azure"],
        ["Wax seal design", "Crescent"],
      ]) {
        const selected = button(group(other, label), choice);
        assert.equal(await selected.getAttribute("aria-pressed"), "true");
      }
    }
    await click(other, "Gifts & media");
    if (occasion === "Debut") {
      await other
        .locator(".gift-studio-grid")
        .getByRole("button", { name: /Balloons/ })
        .click();
      await other
        .locator("dialog.gift-studio-dialog[open]")
        .getByRole("button", { name: "Add to letter" })
        .click();
      await check(other, "10-mobile-gifts");
    }
    await click(other, "Opening style");
    await button(other, openings[style][0]).waitFor();
    assert.equal(
      await button(other, openings[style][0]).getAttribute("aria-pressed"),
      "true",
    );
    if (occasion === "New Year") await check(other, "11-mobile-openings");
    await click(other, "Preview");
    await other.locator(".delivery").waitFor();
    if (self) {
      await click(other, "Save to My Letters");
      await other.getByText("Saved privately").waitFor();
    } else {
      await click(other, "Create shareable link");
      await click(other, "Create link");
      const link = await other.getByLabel("Share link").inputValue();
      await animated.goto(link);
      if (occasion === "New Year")
        await animated.locator('.open [data-seal-design="Crescent"]').waitFor();
      if (occasion === "Wedding") {
        const rect = await button(animated, "Open letter").boundingBox();
        await animated.mouse.move(rect.x + 50, rect.y + 100);
        await animated.mouse.down();
        await animated.mouse.move(rect.x + 180, rect.y + 100, { steps: 8 });
        await animated.mouse.up();
      } else await click(animated, "Open letter");
      await animated.locator("article").waitFor();
      const value = await request(reader, "read", {
        token: link.split("/").pop(),
      });
      assert.equal(value.occasion, occasion);
      assert.equal(value.opening, style);
      if (occasion === "New Year") {
        assert.equal(value.seal, "Azure");
        assert.equal(value.sealDesign, "Crescent");
        assert.equal(value.corner, "Crescent");
        assert.equal(await animated.locator(".corners svg").count(), 4);
      }
    }
    console.log(occasion, "passed");
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(violations, []);
});
