import { application } from "../../server/app.mjs";
import { postgres } from "../../server/postgres.mjs";
import { client } from "./objects.mjs";
import pg from "pg";
process.once("message", ({ config, url, dist }) => {
  const pool = new pg.Pool(config);
  const store = postgres(pool, client(url));
  const app = application(store, { dist, cronSecret: "local-cron" });
  const server = app.listen(0, "127.0.0.1", () =>
    process.send(server.address().port),
  );
  process.once("disconnect", async () => {
    server.close();
    server.closeAllConnections();
    await pool.end();
  });
});
