import assert from "node:assert/strict";
import { once } from "node:events";
import { application } from "../server/app.mjs";
import { postgres } from "../server/postgres.mjs";
import { cluster } from "./helpers/pg.mjs";

// Exercise the hosted role and row policies. SQLite cannot reproduce the
// SELECT check PostgreSQL performs for an explicit ON CONFLICT target.
await cluster(async (admin, runtime) => {
  const store = postgres(runtime(), { check: async () => {} });
  const server = application(store, { secure: true }).listen(0, "127.0.0.1");
  await once(server, "listening");
  const url = "http://127.0.0.1:" + server.address().port + "/api/";
  async function post(action, data = {}, cookie = "", expected = 200) {
    const res = await fetch(url + action, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Letter": "1", cookie },
      body: JSON.stringify(data),
    });
    assert.equal(res.status, expected, action + " returned " + res.status);
    const issued = res.headers.get("set-cookie");
    if (issued) {
      assert.match(issued, /^__Host-alc_desk=/);
      assert.match(issued, /; HttpOnly; Secure; SameSite=Lax/);
    }
    return { body: await res.json(), cookie: issued?.split(";")[0] || cookie };
  }
  try {
    const guardrails = await admin.query(`
      SELECT bool_and(rowsecurity
        AND NOT has_table_privilege('anon', 'alc.' || tablename, 'SELECT,INSERT,UPDATE,DELETE')
        AND NOT has_table_privilege('authenticated', 'alc.' || tablename, 'SELECT,INSERT,UPDATE,DELETE')
      ) AS private FROM pg_tables WHERE schemaname = 'alc'`);
    assert.equal(guardrails.rows[0].private, true);
    const appRole = runtime();
    for (const query of [
      "SELECT * FROM alc.sessions",
      "SELECT * FROM alc.users",
      "UPDATE alc.users SET password = NULL WHERE false",
      "UPDATE alc.desks SET recovery_code_hash = NULL WHERE false",
      "DELETE FROM alc.environment WHERE false",
    ])
      await assert.rejects(appRole.query(query), { code: "42501" });
    const health = () => fetch(url + "health");
    assert.equal((await health()).status, 200);
    const first = await post("desk");
    assert.ok(first.cookie && first.body.desk.code);
    const draft = await post("new", { kind: "someone" }, first.cookie, 201);
    const mine = await post("list", { withDesk: true }, first.cookie);
    assert.equal(mine.body.desk.id, first.body.desk.id);
    assert.deepEqual(
      mine.body.data.letters.map((l) => l.id),
      [draft.body.id],
    );

    // A new browser may open #letters directly, without visiting home.
    const second = await post("list", { withDesk: true });
    assert.ok(second.cookie);
    assert.notEqual(second.body.desk.id, first.body.desk.id);
    assert.deepEqual(second.body.data, { letters: [], received: [] });
    await post("get", { id: draft.body.id }, second.cookie, 404);
    const restored = await post(
      "desk-restore",
      { code: first.body.desk.code },
      second.cookie,
    );
    const again = await post("list", {}, restored.cookie);
    assert.equal(again.body.letters[0].id, draft.body.id);
    const restoreHits = async () =>
      (await admin.query("SELECT sum(hits)::int AS n FROM alc.throttle")).rows[0].n;
    const before = await restoreHits();
    const summary = await fetch(url + "letters", {
      headers: { "X-Desk-Backup": first.body.desk.code },
    });
    assert.equal(summary.status, 200);
    assert.equal(summary.headers.get("cache-control"), "private, no-store");
    assert.equal((await summary.json()).letters[0].id, draft.body.id);
    assert.equal(await restoreHits(), before + 1);
    await admin.query("DELETE FROM alc.desk_tokens WHERE desk_id = $1", [
      first.body.desk.id,
    ]);
    const disconnected = await post("list", { withDesk: true }, first.cookie);
    assert.notEqual(disconnected.body.desk.id, first.body.desk.id);
    assert.equal(disconnected.body.data.letters.length, 0);

    // Simulate an incomplete migration on this disposable cluster.
    await admin.query(
      "ALTER TABLE alc.letters RENAME COLUMN open_at TO old_open_at",
    );
    const missing = await health();
    assert.equal(missing.status, 503);
    assert.deepEqual(await missing.json(), { ok: false, check: "DB_SCHEMA" });
    console.log(
      "PostgreSQL desk creation, isolation, restoration and schema checks passed.",
    );
  } finally {
    server.close();
    await store.close();
  }
});
