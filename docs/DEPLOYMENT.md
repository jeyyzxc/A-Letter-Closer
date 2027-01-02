# Vercel and Supabase setup

The A Letter Closer launch uses an empty production database. Keep the existing SQLite records local and skip section 4. Never copy the local database, backups or credentials to GitHub or include them in the Vercel source upload.

## 1. Check the source locally

Use Node.js 26.x, npm and a current PostgreSQL `psql` client. From a clean extraction use the following commands.

```sh
npm ci --include=optional
npm run build
npm test
npm run test:production
```

Keep optional packages enabled for Sharp, Vite and test PostgreSQL binaries. Run tests as an ordinary user. For a local SQLite preview, use `npm start` without cloud variables. The runtime selects SQLite only in the loopback development process. The production handler cannot import the SQLite adapter.

## 2. Isolate the three environments

Use **three separate dedicated Supabase projects** and three distinct credential sets. Keep a stable project and domain for production through all deployments. Never clone real accounts into preview. Create and test development first.

| Supabase stage | Vercel variable scope | Intended records |
|---|---|---|
| `development` | Development or local server | Synthetic |
| `preview` | Preview, trusted branches only | Synthetic |
| `production` | Production only | Approved live import |

For each project use the following sequence.

1. Create a database in the desired region. Choose a Vercel function region near it. Enable database SSL enforcement. Leave `alc` out of exposed API schemas. Do not enable public Storage access or automatic object expiry.
2. In Storage create two **private** buckets named `alc-private` and `alc-ledger`. Set the project upload limit to at least 16 MiB and the first bucket limit to 16 MiB. Allow JPEG, PNG, WebP, MP3 and PCM WAV including `audio/x-wav` and `audio/wave` if setting MIME restrictions. Allow `application/octet-stream` on the ledger. No public policies. The migration checks both buckets and blocks anonymous and authenticated Supabase object clients. Inspect existing policies before using any previously configured project.
3. Enable [Supabase Storage S3 interoperability](https://supabase.com/docs/guides/storage/s3/authentication). Generate dedicated server credentials. Copy the endpoint, including `/storage/v1/s3`, region, access key ID and secret. These credentials can address every bucket in the project. Use a separate pair for the backup machine. There is no AWS account requirement.
4. From Connect copy the **shared session pooler** URL on port 5432 with the administrator login. Use the exact host for the project. URL-encode usernames and passwords as appropriate. Remove URL query parameters. The app enforces TLS with certificate validation. When the system trust store needs the dashboard CA, set optional `DATABASE_CA_BASE64` to the base64 of the PEM in the affected process. Never turn off certificate checks. See [connection modes](https://supabase.com/docs/guides/database/connecting-to-postgres) and [SSL enforcement](https://supabase.com/docs/guides/platform/ssl-enforcement).
5. On a trusted operator machine create an owner-only file outside the repository called `migration.env`. Set `ADMIN_DATABASE_URL` to `postgresql://postgres.REF:ENCODED_PASSWORD@POOLER_HOST:5432/postgres` and add the four `SUPABASE_S3_*` values from the next section. Replace uppercase placeholders throughout. Run with a clean shell so inherited variables cannot override the selected file.

```sh
node --env-file=/secure/migration.env scripts/ops.mjs migrate REF development
```

Substitute `preview` or `production` for the other environments. The command checks both buckets, applies the ordered SQL files in one transaction, stores checksums and binds the stage once. Repeating it checks previous checksums. Add a new numbered file for later changes. Never edit an applied migration or run migrations during Vercel cold starts.

6. Connect through the session pooler using `psql` as `postgres.REF`. Use an interactive password prompt and verified TLS. In that session run the two password commands. Use different random passwords from your secret manager. Do not paste passwords into SQL history.

```text
\password alc_app
\password alc_backup
SELECT file, applied FROM alc.migrations ORDER BY file;
SELECT stage, alc.storage_ready() FROM alc.environment;
```

Expect twelve files through `012_perf_indexes.sql`, the correct stage and `true`. The app uses anonymous desks. Browser roles do not have direct access to the `alc` schema.

**Upgrading an existing installation for anonymous desks**

Pause traffic during an upgrade from the account-based app. Apply the ordered migrations from step 5 and deploy the matching server together. Migration 009 adds desks and the Received shelf, 010 adds time capsules and 011 requires the server to bind the desk before issuing a device token. Legacy letters retain their original owner. Never assign old accounts to new visitors based on browser state.

Before restoring traffic, check `GET /api/health`, open the homepage, navigate to My Letters and reload. A `DB_SCHEMA` health response means a required relation or column is missing. Compare `alc.migrations` with the checked-out SQL files. Redeploying Vercel does not migrate PostgreSQL. Keep admin credentials off Vercel.

## 3. Set runtime secrets

Use [.env.example](../.env.example) as the list of required names. In Vercel Project Settings → Environment Variables add each value separately for each scope. Enable system environment variables, especially `VERCEL_ENV`. Disable access by untrusted preview branches. Do not prefix secrets with `VITE_`. Avoid logs, screenshots, repository files and client code.

| Name | Value |
|---|---|
| `DATABASE_URL` | `postgresql://alc_app.REF:ENCODED_APP_PASSWORD@POOLER_HOST:6543/postgres` using the shared transaction pooler |
| `SUPABASE_S3_ENDPOINT` | Dashboard endpoint such as `https://REF.storage.supabase.co/storage/v1/s3` |
| `SUPABASE_S3_REGION` | Exact S3 region from the dashboard |
| `SUPABASE_S3_ACCESS_KEY_ID` | Server Storage key ID |
| `SUPABASE_S3_SECRET_ACCESS_KEY` | Corresponding server secret |
| `CRON_SECRET` | A separate random secret of at least 32 characters per stage |

If the saved `DATABASE_URL` contains only `postgresql://alc_app.REF:ENCODED_APP_PASSWORD`, set the optional server variable `SUPABASE_DB_POOLER_HOST` to the exact shared pooler hostname from Supabase Connect for that environment. The app completes the address with port 6543 and database `postgres`. Full URLs remain authoritative. Use full URLs for admin and backup jobs.

The stage must match the database. The DB username suffix must match the Storage project reference. The function returns a generic 503 if configuration, database permissions or bucket privacy fail. Look for `ALC_STARTUP` or `ALC_HEALTH` in private function logs to identify the failed check. Preview and production always use HTTPS-only host cookies. Never add administrator, backup or recovery credentials to Vercel.

### Recover from a production configuration error

The production build runs [the startup check](../server/check-deployment.mjs) before Vite. It validates the runtime configuration without connecting to either service or printing credentials. A successful build alone cannot confirm that a password still works.

1. If a deployment fails, check the latest `ALC_STARTUP` label. For `DB_ROLE_OR_PROJECT`, verify that the username is `alc_app.REF` and that `REF` matches the Storage endpoint. Use the application role’s password. The default administrator connection string will be rejected.
2. If production is down, check `GET /api/health` on the last known good deployment. If healthy and compatible with the current schema, use [Instant Rollback](https://vercel.com/docs/instant-rollback) to restore service. This pauses automatic promotion. It leaves the project's saved environment variables unchanged.
3. Correct the **Production** secret in Vercel and build a new production deployment. Keep the rollback active while checking the new deployment’s own URL. Verify `GET /api/health`, then open the homepage, visit **My Letters** and reload. Testing only the public domain at this stage checks the previous build.
4. Promote the verified replacement to resume automatic deployments. Repeat the checks on the public domain. Keep connection strings out of chat, issue reports and logs.

For a local test against the development Supabase project use `node --env-file=/secure/development.env server/index.mjs` with the six development values. Open `http://127.0.0.1:4175/`. Run this separately from the SQLite preview or set `PORT` to an unused port. Do not set `NODE_ENV=production` for plain HTTP loopback testing.

## 4. Transfer SQLite once at the approved cutover

Keep the source private. Stop all old writers and freeze changes until verification finishes. Use the existing local project folder with the real `letters.sqlite`. The source archive excludes it.

```sh
node scripts/ops.mjs audit-sqlite letters.sqlite
node scripts/windows-snapshot.mjs
node --env-file=/secure/migration.env scripts/ops.mjs import letters.sqlite REF
```

The Windows command uses PowerShell 7 and CurrentUser DPAPI. See [recovery](SECURITY-RECOVERY.md) for portable protection and retention. The importer uses a read-only SQLite transaction and rejects damaged or unsupported databases. The PostgreSQL destination and both buckets must be empty of application data. Keep app traffic and cleanup jobs stopped during transfer.

Compare `before` and `after` counts. The command also compares every stored column, preserves JSON, IDs, timestamps, salts, hashes, session records and sharing tokens, and verifies each uploaded object's bytes. It requires the existing SQLite schema, including all four core tables or a pre-attachments version. SQL writes roll back on mismatch. Failed transfers leave reserved object paths queued for removal after a day. Inspect errors privately. Retry into a clean project after resolving the cause. Never truncate a working destination.

Old links remain identical when the domain and path stay the same. A `127.0.0.1` link cannot route to a public domain. Keep the `#read/…` fragment and replace only the origin or copy a fresh URL from the sender’s My Letters view. A new origin requires signing in again. The import preserves active capabilities, with no automatic expiry.

If verification fails before new writes, keep the original instance as the single writer and isolate the failed destination. After production accepts writes, roll back code against the same database. Re-importing the old SQLite file would lose changes and could reintroduce deleted data. Retire the legacy server and securely archive the old source after sign-off.

## 5. GitHub and Vercel after approval

1. Extract the clean source ZIP into a new project folder. Do not initialize or push the enclosing user-profile repository. Inspect the file list. Use a new **private**, empty GitHub repository. The following commands assume its remote URL has been substituted.

```sh
git init -b main
git add .gitignore .vercelignore .env.example index.html package.json package-lock.json vercel.json README.md api server shared src public tests scripts supabase docs ops screenshots
git diff --cached --name-only
git status --ignored
git commit -m "Prepare A Letter Closer for Vercel and Supabase"
git remote add origin PRIVATE_GITHUB_REMOTE
git push -u origin main
```

Stop before committing if there are personal images, database files, backups, runtime environment files, secret keys or user data. Only the synthetic screenshots and brand assets belong in the repository.

2. Vercel → Add New Project → import only that repository. Use the repository root, Vite preset, Node.js 26.x, `npm ci --include=optional`, `npm run build`, output `dist`. Keep the [Node.js version in Vercel](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions) aligned with `engines.node` in `package.json`, which takes precedence for builds and functions. The [Node function](https://vercel.com/docs/functions/runtimes/node-js) at `api/[action].js` serves single-segment API paths. React uses hash navigation. No wildcard SPA rewrite should intercept `/api/*`.
3. **Connecting GitHub can automatically deploy.** For an approved preview-only trial use a separate protected Vercel project and synthetic database. In its Production scope use an isolated database bound to `production` containing fictional data only, or leave the Production scope unconfigured and test a nonproduction branch with the Preview credentials. Keep deployment protection enabled. Never expose live credentials on a preview. See [Vercel environments](https://vercel.com/docs/deployments/environments) and [GitHub integration](https://vercel.com/docs/git/vercel-for-github).
4. Execute the [hosted acceptance checklist](VERIFICATION.md) on an approved preview. For live cutover use the private production project and stable HTTPS domain with the production environment variables. Deploy from the approved main commit only after data verification, backup, monitoring, and release approval. Set branch protections and disable unintended auto-deployments. Changes to secrets require a new deployment.
5. Confirm `GET /api/health` returns `{"ok":true}`. Check [cron authentication](https://vercel.com/docs/cron-jobs/manage-cron-jobs) and configure the [backup and monitoring runner](SECURITY-RECOVERY.md) separately. Repeat the hosted smoke tests and document results before opening traffic.
