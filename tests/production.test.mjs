import { fork, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { once } from "node:events";
import { randomBytes } from "node:crypto";
import assert from "node:assert/strict";
import { join, resolve } from "node:path";
import { readFile, writeFile, readdir } from "node:fs/promises";
import { cluster } from "./helpers/pg.mjs";
import { gateway } from "./helpers/objects.mjs";
import { openBrowser, click, button } from "./helpers/browser.mjs";
import { postcard, silence } from "./helpers/fixtures.mjs";
import { backup, restore, prune } from "../scripts/backup.mjs";
import { install, sqliteSnapshot, migrate } from "../scripts/migrate.mjs";
import { production, startupCode } from "../server/production.mjs";
import { local } from "../server/local.mjs";
import { token } from "../server/common.mjs";
import { blankLetter } from "../shared/model.mjs";
import { build } from "vite";
import sharp from "sharp";
import { digest, postgres, poolFor } from "../server/postgres.mjs";

assert.throws(() => production({ NODE_ENV: "production" }));
assert.throws(() => production({ VERCEL: "1", CRON_SECRET: "x".repeat(32) }));

const startupEnv = {
  VERCEL: "1",
  VERCEL_ENV: "production",
  SUPABASE_S3_ENDPOINT: "https://demo.storage.supabase.co/storage/v1/s3",
  SUPABASE_S3_REGION: "eu-west-1",
  SUPABASE_S3_ACCESS_KEY_ID: "example",
  SUPABASE_S3_SECRET_ACCESS_KEY: "example",
  CRON_SECRET: "x".repeat(32),
};
const dbUrl =
  "postgresql://alc_app.demo:dummy@aws-0-eu-west-1.pooler.supabase.com:6543/postgres";
const checkDeployment = fileURLToPath(
  new URL("../server/check-deployment.mjs", import.meta.url),
);
function checkBuild(env) {
  return spawnSync(process.execPath, [checkDeployment], {
    env: { ...startupEnv, DATABASE_URL: dbUrl, ...env },
    encoding: "utf8",
  });
}
assert.equal(checkBuild({}).status, 0);
assert.equal(checkBuild({ VERCEL_ENV: "preview", DATABASE_URL: "" }).status, 0);
for (const badUrl of [
  dbUrl.replace("alc_app", "postgres"),
  dbUrl.replace("alc_app.demo", "alc_app.another"),
]) {
  const result = checkBuild({ DATABASE_URL: badUrl });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /ALC_STARTUP DB_ROLE_OR_PROJECT/);
  assert.doesNotMatch(result.stderr + result.stdout, /dummy|postgresql:\/\//);
}
for (const [override, code] of [
  [{ DATABASE_URL: dbUrl.split("@")[0] }, "DB_URL_FORMAT"],
  [
    { DATABASE_URL: dbUrl.replace("dummy", "APP_PASSWORD") },
    "DB_PASSWORD_MISSING",
  ],
  [
    { DATABASE_URL: dbUrl.replace("alc_app", "postgres") },
    "DB_ROLE_OR_PROJECT",
  ],
  [{ DATABASE_URL: dbUrl.replace("6543", "5432") }, "DB_PORT_OR_PATH"],
  [{ DATABASE_URL: dbUrl + "?sslmode=disable" }, "DB_URL_FORMAT"],
  [{ CRON_SECRET: "short" }, "CRON_SECRET"],
  [{ SUPABASE_S3_REGION: "" }, "S3_CONFIG"],
]) {
  assert.throws(
    () => production({ ...startupEnv, ...override }),
    (error) => startupCode(error) === code && !String(error).includes("dummy"),
  );
}
assert.equal(startupCode(new Error(dbUrl)), "INITIALIZATION");
assert.doesNotThrow(() =>
  production({ ...startupEnv, DATABASE_URL: ' "' + dbUrl + '" ' }),
);
const splitEnv = {
  ...startupEnv,
  SUPABASE_DB_POOLER_HOST: new URL(dbUrl).hostname,
};
const login = dbUrl.split("@")[0];
const splitPool = poolFor(login, splitEnv);
assert.equal(splitPool.options.connectionString, dbUrl);
assert.equal(splitPool.options.ssl.rejectUnauthorized, true);
await splitPool.end();
for (const typed of ["dummy@123", "dummy%40123", "dummy#x?%@123", "A%2FB"]) {
  const testPool = poolFor(login.replace("dummy", typed), splitEnv);
  const parsed = new URL(testPool.options.connectionString);
  assert.equal(parsed.hostname, splitEnv.SUPABASE_DB_POOLER_HOST);
  assert.equal(parsed.port, "6543");
  assert.equal(parsed.pathname, "/postgres");
  assert.equal(
    decodeURIComponent(parsed.password),
    typed.replace("%40", "@").replace("%2F", "/"),
  );
  await testPool.end();
}
assert.throws(() => poolFor(dbUrl + "?sslmode=disable", splitEnv));
assert.throws(() => poolFor(login.replace(".demo:", ".other:"), splitEnv));
assert.throws(() =>
  poolFor(login, { ...splitEnv, SUPABASE_DB_POOLER_HOST: "example.org" }),
);
assert.throws(() => poolFor(login + "@example.org:6543/postgres", splitEnv));
assert.throws(() => poolFor(login, splitEnv, "alc_backup"));

await cluster(async (admin, runtime, dir, config) => {
  const edge = await gateway(),
    target = await gateway();
  let browser, child;
  async function stop() {
    if (child?.connected) {
      const exit = once(child, "exit");
      child.disconnect();
      await exit;
    }
  }
  async function deploy(dist) {
    await stop();
    child = fork(new URL("./helpers/deployment.mjs", import.meta.url), [], {
      windowsHide: true,
    });
    const ready = once(child, "message");
    child.send({ config, url: edge.url, dist });
    [edge.port] = await ready;
  }
  const url = edge.url + "/";
  async function post(page, action, data = {}, code = 200) {
    const r = await page.request.post(url + "api/" + action, {
      headers: { "X-Letter": "1" },
      data,
    });
    assert.equal(r.status(), code, action + " returned " + r.status());
    return action === "media" ? r : r.json();
  }
  async function transfer(page, d, buffer, mime = "image/jpeg") {
    const ticket = await post(page, "prepare", {
      id: d.id,
      updated: d.updated,
      mime,
      rights: mime.startsWith("audio/"),
      size: buffer.length,
    });
    const response = await fetch(ticket.url, {
      method: "PUT",
      headers: { "content-type": mime },
      body: buffer,
    });
    assert(response.ok);
    return { id: d.id, key: ticket.key, updated: d.updated };
  }
  const clean = async () =>
    admin.query("TRUNCATE alc.users, alc.desks, alc.letters, alc.cleanup, alc.throttle CASCADE");
  try {
    const db = postgres(runtime(), edge.storage);
    await assert.rejects(migrate(admin, "production"));
    await assert.rejects(
      postgres(runtime(), edge.storage, "production").tx({}, async () => {}),
    );
    const readOnly = runtime("alc_backup");
    await assert.rejects(readOnly.query("SELECT * FROM alc.sessions"));
    await assert.rejects(readOnly.query("DELETE FROM alc.letters WHERE false"));
    await admin.query("UPDATE storage.buckets SET public=true");
    await assert.rejects(db.tx({}, async () => {}));
    await admin.query("UPDATE storage.buckets SET public=false");
    const file = join(dir, "legacy.sqlite"),
      legacy = local(file);
    const firstLogin = "first-password@example.com";
    const firstSession = token();
    const id = token(),
      link = token(),
      key = token(),
      image = await sharp(await postcard())
        .webp()
        .toBuffer();
    const body = JSON.stringify({
      ...blankLetter("someone"),
      message: "A fictional imported note.",
      to: "Sam",
    });
    try {
      await legacy.tx({}, async ({ run }) => {
        run("INSERT INTO users(name,salt) VALUES(?,?)", firstLogin, token());
        run(
          "INSERT INTO sessions VALUES(?,?,?)",
          digest(firstSession),
          firstLogin,
          Date.now() + 86400000,
        );
        run(
          "INSERT INTO users(name,salt,password) VALUES(?,?,?)",
          "legacy",
          token(),
          randomBytes(64),
        );
        run(
          "INSERT INTO sessions VALUES(?,?,?)",
          token(),
          "legacy",
          Date.now() + 86400000,
        );
        run(
          "INSERT INTO letters(id,owner,body,status,token,created,updated) VALUES(?,?,?,?,?,?,?)",
          id,
          "legacy",
          body,
          "shared",
          link,
          1,
          2,
        );
        run(
          "INSERT INTO attachments VALUES(?,?,?,?)",
          key,
          id,
          "image/webp",
          image,
        );
      });
    } finally {
      legacy.close();
    }
    const snapshot = await sqliteSnapshot(file);
    try {
      assert.deepEqual(await install(admin, edge.storage, snapshot), {
        users: 2,
        desks: 0,
        received_letters: 0,
        letters: 1,
        attachments: 1,
        sessions: 2,
      });
      await assert.rejects(install(admin, edge.storage, snapshot));
    } finally {
      snapshot.close();
    }
    assert.deepEqual(
      await db.tx({}, (db) => db.all("SELECT * FROM letters")),
      [],
    );
    assert.equal(
      (await db.tx({ share: link }, (db) => db.all("SELECT * FROM letters")))
        .length,
      1,
    );
    assert.deepEqual(
      await db.tx({}, (db) => db.all("SELECT * FROM attachments")),
      [],
    );
    await assert.rejects(db.tx({}, (db) => db.all("SELECT * FROM users")), { code: "42501" });
    await assert.rejects(readOnly.query("SELECT token_hash FROM alc.desk_tokens"), { code: "42501" });
    await assert.rejects(readOnly.query("SELECT desk_token_hash FROM alc.desks"), { code: "42501" });
    await deploy(resolve("dist"));
    browser = await openBrowser();
    const page = async (width) => {
      const p = await browser.newPage({
        viewport: { width, height: 850 },
        reducedMotion: "reduce",
      });
      p.setDefaultTimeout(15000);
      return p;
    };
    const writer = await page(1280),
      reader = await page(375),
      other = await page(390);
    const migrated = await page(390);
    await migrated.context().addCookies([{ name: "alc", value: firstSession, url }]);
    for (const action of ["login", "register", "account", "password", "delete-account"])
      await post(migrated, action, {}, 404);
    assert.deepEqual(await post(migrated, "list"), { letters: [], received: [] });
    await migrated.close();
    assert.equal(
      (await post(reader, "read", { token: link })).message,
      JSON.parse(body).message,
    );
    assert(
      image.equals(
        await (await post(reader, "media", { token: link, key })).body(),
      ),
    );
    await clean();
    edge.files.clear();
    console.log(
      "PostgreSQL migrations, legacy SQLite transfer, original share and RLS checks passed.",
    );
    assert.equal((await fetch(url + "api/health")).status, 200);
    assert.equal((await fetch(url + "api/maintenance")).status, 403);
    await writer.goto(url);
    await click(writer, "Write to someone");
    await writer.getByPlaceholder("Recipient name").waitFor();
    const originalDesk = (await post(writer, "desk")).desk;
    await writer.getByPlaceholder("Recipient name").fill("Mira");
    await writer
      .locator("textarea")
      .fill("A fictional note to test a second build.");
    const postscript = "A private postscript for Mira.";
    await writer.locator(".letter-ps-inline-trigger").click();
    await writer.getByLabel("Hidden postscript").fill(postscript);
    await click(writer, "4-digit PIN");
    for (const [i, digit] of [..."2468"].entries())
      await writer.getByLabel("Set PIN digit " + (i + 1)).fill(digit);
    await click(writer, "Done editing hidden P.S.");
    await writer.getByText("Saved", { exact: true }).waitFor();
    await click(writer, "Continue");
    await click(writer, "Birthday");
    await click(writer, "Paper");
    await click(writer, "Lilac");
    await click(writer, "Go to Gifts & media");
    await writer.locator(".gift-studio-grid").getByRole("button", { name: /Flowers/ }).click();
    await click(writer, "Add to letter");
    await click(writer, "Open Photobooth Studio");
    await writer.getByLabel("Upload photobooth photos").setInputFiles({
      name: "postcard.jpg",
      mimeType: "image/jpeg",
      buffer: await postcard(),
    });
    await button(writer, "Remove photo in slot 1").waitFor();
    await click(writer, "Done");
    await writer.getByText("Saved", { exact: true }).waitFor();
    const letter = writer.url().split("/").pop();
    // The recorder uses a microphone. Exercise the signed upload with the
    // silent fixture directly, then verify playback in the current UI.
    const withPhoto = await post(writer, "get", { id: letter });
    const voice = await transfer(writer, withPhoto, silence(5 * 1024 * 1024), "audio/wav");
    await post(writer, "complete", { ...voice, purpose: "voice" });
    assert.equal(edge.direct, 2);
    await deploy(resolve("dist"));
    assert.equal((await post(writer, "desk")).desk.id, originalDesk.id);
    await writer.reload();
    await button(writer, "Play audio").waitFor();
    const draft = await post(writer, "get", { id: letter });
    assert.equal(draft.paper, "Lilac");
    assert.equal(draft.gifts[0].type, "flowers");
    assert.equal(draft.assets.length, 2);
    const [summary] = (await post(writer, "list")).letters;
    for (const key of ["envelope", "seal", "sealDesign"])
      assert.equal(summary[key], draft[key]);
    assert(summary.hasGifts && summary.hasPhotos && summary.hasAudio);
    assert(!("token" in summary || "message" in summary));
    const otherDesk = (await post(other, "desk")).desk;
    assert.notEqual(otherDesk.id, originalDesk.id);
    await post(other, "get", { id: letter }, 404);
    for (const asset of draft.assets)
      await post(other, "media", { id: letter, key: asset.key }, 404);
    await post(
      other,
      "prepare",
      { id: letter, updated: draft.updated, size: 22, mime: "image/jpeg" },
      404,
    );
    await post(
      writer,
      "prepare",
      { ...draft, size: 160, mime: "audio/wav" },
      400,
    );
    await post(
      writer,
      "prepare",
      { ...draft, size: 17000000, mime: "audio/wav", rights: true },
      413,
    );
    await click(writer, "Opening style");
    await click(writer, "Dancing Sakura Petal Heart");
    await click(writer, "Preview");
    await click(writer, "Create shareable link");
    await click(writer, "Create link");
    const sharedUrl = await writer.getByLabel("Share link").inputValue();
    const shared = await post(writer, "get", { id: letter });
    const secondBuild = join(dir, "build-b");
    await build({
      logLevel: "silent",
      build: { outDir: secondBuild, assetsDir: "second-build" },
    });
    await deploy(secondBuild);
    await reader.goto(sharedUrl);
    await button(reader, "Open letter").press("Enter");
    await reader.locator("article.Lilac").waitFor();
    await reader.locator(".pb-strip img").waitFor();
    await button(reader, "Play audio").waitFor();
    const received = await post(reader, "read", { token: shared.token });
    assert.equal(received.psLocked, true);
    assert.equal(received.ps, "");
    assert.equal(received.psPin, undefined);
    const unlock = { token: shared.token, pin: "2468" };
    await post(reader, "unlock-ps", { ...unlock, pin: "0000" }, 403);
    for (const [i, digit] of [...unlock.pin].entries())
      await reader.getByLabel("PIN digit " + (i + 1)).fill(digit);
    await reader.getByText(postscript, { exact: false }).waitFor();
    await click(reader, "Lock");
    await reader.getByLabel("PIN digit 1").waitFor();
    assert(
      await reader.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.equal(
      (await post(writer, "get", { id: letter })).token,
      shared.token,
    );
    console.log(
      "Editor, signed direct PUT, photo, 5 MiB silent WAV, draft restart, rebuild, new process and mobile link passed.",
    );
    const privateLetter = await post(other, "new", { kind: "self" }, 201);
    const privateDraft = await post(other, "get", privateLetter);
    await post(writer, "get", privateLetter, 404);
    const extra = await post(writer, "new", { kind: "self" }, 201);
    const trash = await post(writer, "get", extra);
    await post(
      other,
      "complete",
      await transfer(other, privateDraft, Buffer.from("invalid")),
      415,
    );
    const upload = await transfer(other, privateDraft, await postcard());
    await post(writer, "complete", upload, 404);
    const bob = await post(other, "complete", upload);
    await post(
      writer,
      "media",
      { ...privateLetter, key: bob.assets[0].key },
      404,
    );
    await post(writer, "delete", trash, 400);
    const vault = join(dir, "backups"),
      secret = randomBytes(32).toString("base64");
    const first = await backup(readOnly, edge.storage, vault, secret);
    assert.equal(first.attachments, 3);
    assert.equal(first.desks, 3);
    assert.equal(first.received_letters, 1);
    const manifest = join(vault, first.dir, "manifest.alc");
    const encrypted = await readFile(manifest);
    assert(!encrypted.includes("A fictional note"));
    await post(writer, "revoke", shared);
    await post(reader, "read", { token: shared.token }, 404);
    await post(reader, "unlock-ps", unlock, 404);
    for (const asset of draft.assets)
      await post(reader, "media", { key: asset.key, token: shared.token }, 404);
    const back = await post(writer, "get", { id: letter });
    const audio = back.assets[1];
    edge.fail = true;
    await post(writer, "detach", {
      id: letter,
      updated: back.updated,
      key: audio.key,
    });
    await post(writer, "media", { id: letter, key: audio.key }, 404);
    assert(edge.files.has("alc-private/media/" + audio.key));
    edge.fail = false;
    const sweep = async () =>
      assert.equal(
        (
          await fetch(url + "api/maintenance", {
            headers: { Authorization: "Bearer local-cron" },
          })
        ).status,
        200,
      );
    await sweep();
    assert(!edge.files.has("alc-private/media/" + audio.key));
    await post(writer, "delete", { ...trash, confirmDelete: true });
    await post(writer, "delete", { ...privateLetter, updated: bob.updated, confirmDelete: true }, 404);
    await post(other, "delete", { ...privateLetter, updated: bob.updated, confirmDelete: true });
    assert.deepEqual((await post(reader, "list")).received, []);
    assert(!edge.files.has("alc-private/media/" + bob.assets[0].key));
    await admin.query(
      "UPDATE alc.cleanup SET due=0; UPDATE alc.uploads SET expires=0",
    );
    await sweep();
    assert.equal(
      [...edge.files.keys()].filter((k) => k.startsWith("alc-private/")).length,
      1,
    );
    console.log(
      "Desk authorization, revocation, failed delete retry and media cleanup passed.",
    );
    await stop();
    await clean();
    const recover = () =>
      restore(admin, target.storage, edge.storage, vault, secret, first.dir);
    const tampered = Buffer.from(encrypted);
    tampered[37] ^= 1;
    await writeFile(manifest, tampered);
    await assert.rejects(recover());
    await writeFile(manifest, encrypted);
    await assert.rejects(
      restore(admin, target.storage, target.storage, vault, secret, first.dir),
    );
    assert.deepEqual(await recover(), {
      users: 0,
      desks: 3,
      received_letters: 0,
      letters: 1,
      sessions: 0,
      attachments: 1,
    });
    const result = (await admin.query("SELECT token,status FROM alc.letters"))
      .rows[0];
    assert.deepEqual(result, { token: null, status: "draft" });
    assert.equal((await admin.query("SELECT count(*) AS n FROM alc.desk_tokens")).rows[0].n, "0");
    assert(
      target.files
        .get("alc-private/media/" + draft.assets[0].key)
        .equals(edge.files.get("alc-private/media/" + draft.assets[0].key)),
    );
    await db.close();
    const restored = postgres(runtime(), target.storage);
    const { application } = await import("../server/app.mjs");
    const api = application(restored).listen(0, "127.0.0.1");
    await once(api, "listening");
    target.port = api.address().port;
    const request = async (action, data, code = 200) => {
      const r = await writer.request.post(target.url + "/api/" + action, {
        headers: { "X-Letter": "1" },
        data,
      });
      assert.equal(r.status(), code);
      return r.json();
    };
    try {
      await request("get", { id: letter }, 404);
      const recovered = await request("desk-restore", { code: originalDesk.code });
      assert.equal(recovered.desk.id, originalDesk.id);
      const current = await request("get", { id: letter });
      await request("read", { token: shared.token }, 404);
      assert.equal(current.assets.length, 1);
      await request("delete", {
        id: letter,
        updated: current.updated,
        confirmDelete: true,
      });
      assert(!target.files.has("alc-private/media/" + draft.assets[0].key));
      await request("get", { id: letter }, 404);
    } finally {
      api.close();
      api.closeAllConnections();
    }
    await prune(vault, secret, Date.now() + 31 * 86400000);
    assert.deepEqual(await readdir(vault), []);
    console.log(
      "Encrypted backup, tamper rejection, fail-closed ledger, 30-day rotation and filtered database/media recovery passed.",
    );
  } finally {
    await browser?.close();
    await stop();
    edge.close();
    target.close();
  }
});
