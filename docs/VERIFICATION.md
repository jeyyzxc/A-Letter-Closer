# Verification report

## Anonymous desks and production checks, 1 January 2027

The homepage and My Letters both returned HTTP 503 because the deployed application expected desk tables absent from the database. A local PostgreSQL run with the required schema also reproduced a row policy rejection when creating the first desk. The insert now retries unique collisions without requesting read access to the proposed row. See [PostgreSQL INSERT privileges](https://www.postgresql.org/docs/current/sql-insert.html).

| Control | Evidence |
| --- | --- |
| Schema and integrity | The first six migration checksums matched. Upgrades through 011 checked existing letter bodies, IDs, timestamps, owners, links and legacy user records within the database transaction. Legacy owners remain separate from new anonymous desks. |
| Live functionality | Health, desk creation and list returned HTTP 200. Reloading My Letters worked in a new browser session. |
| Database access | RLS enabled on all 12 application tables. Browser roles lack schema access. The app role cannot read legacy credentials. Backup access excludes sessions and device token hashes. Both Storage buckets are private. |
| Local regression tests | Node.js 26.15.1 passed the build, browser suites and PostgreSQL rehearsal with synthetic records. Tests cover isolation, explicit desk restoration, cookie removal, revocation, private media, release times, tamper rejection and recovery with no active device sessions. |
| Dependencies | `npm audit` reported zero known findings at review time. Repeat on every release. |

The review used selected [OWASP ASVS](https://asvs.owasp.org/), [session management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) and [authorization](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) controls. Formal certification, external penetration testing, staff MFA and live disaster recovery remain outside the verified scope. The migration history table has no browser or runtime access policy by design. See [Supabase's policy notice](https://supabase.com/docs/guides/database/database-linter?lint=0008_rls_enabled_no_policy).

**Recovery readiness** requires an independently stored snapshot and a restore drill. No application backup witness was present at review time. Provider-managed snapshots have separate settings. See the [backup runbook](SECURITY-RECOVERY.md) before relying on scheduled backups.

## Earlier Node.js 26 compatibility check

On Windows with Node.js 26.15.1 and npm 11.21.3, a clean `npm ci --include=optional`, `npm run build`, `npm test` and `npm run test:production` passed. Both Vercel API entry points loaded on that runtime. The production rehearsal used disposable PostgreSQL and simulated storage. The live Vercel runtime still needs verification after deployment.

## Earlier local results

Windows, Node.js 22.14, installed Chromium-family browser through Playwright and embedded PostgreSQL 17. The hosted path uses the actual PostgreSQL schema, roles, AWS S3 SDK and Express handlers. The tests use local HTTP simulation for Storage and a small simulation of Supabase’s bucket metadata tables. No real services or songs were used.

| Check | Result |
|---|---|
| Clean `npm ci --include=optional` and `npm run build` | Passed. Vite reported nonblocking Lucide module directive warnings. Local SQLite emits Node’s experimental module warning. |
| `npm test` | Both suites passed. Covers both writing paths, autosave retries, file-backed restart, private access, explicit shares, revocation, time capsules, all 40 sets, gifts, media validation, recipient openings and responsive views from 320 through 1920 px. |
| Browser accessibility | Keyboard and reduced motion passed. No axe WCAG 2.1 A/AA violations in the tested states. This is not a full manual accessibility audit. |
| `npm run test:production` | Passed from a clean installation. Applied the migrations twice. Wrong stage, public bucket and unauthorized SQL access were rejected. The backup reader could neither change letters nor read sessions. |
| Restart and redeployment rehearsal | Wrote a fictional birthday letter with Lilac paper, Bouquet, photo, 5 MiB silent WAV and Memory Scrapbook. Restarted the application on the saved draft, then shared it. Built Vite again into a new directory and restarted a separate Node process on the same local origin. A separate 375 px browser session opened the identical link by keyboard and loaded both attachments. |
| Authorization and removal | Rejected nonowner reads and uploads, oversized, damaged and unauthorized files, stale access, missing confirmation and wrong account password. Revocation stopped subsequent reads and both media requests. A simulated object deletion failure left work queued and the next maintenance call removed it. Letter and account cascade cleanup passed. |
| Recovery | Encrypted logical snapshot of accounts, letters and media using the restricted reader. Tampering and a missing source ledger caused restore failure. A valid restore excluded removed users, letters, media and revoked shares. It restored the remaining photo byte-for-byte and allowed password sign-in. Simulated retention pruning after 31 days passed. |
| Existing database | Used a read-only SQLite snapshot and a disposable local PostgreSQL database. The source had 2 accounts, 1 session, 5 letters (3 drafts and 2 shared) and 0 attachments. The importer compared all columns and counts. A separate fictional SQLite migration verified attachment bytes and an existing share token. The live SQLite database remains in place. |
| Local entry | Checked `http://127.0.0.1:4175/` at 375 and 1360 px. Both writing buttons opened Sign in. Registration remained available. In an isolated browser test, signing in resumed the chosen letter type. A session ending on the homepage also led back to Sign in. |
| Empty production rehearsal | Verified six migrations on disposable PostgreSQL with two simulated private buckets. Confirmed zero accounts and letters, checked migration checksums, and rejected public buckets and repeated first-time setup. No local records were sent to a hosted service. |
| Dependency audit | `npm audit --omit=dev` reported zero known vulnerabilities at the time of testing. This is a point-in-time registry check. |

## Hosted setup checks

The dedicated Supabase project accepted the six migrations in one transaction. The initial database result was `production`, two private buckets, six migrations, zero accounts and zero letters. Existing SQLite data stayed local. A separate check verified the 16 MiB media limit, row-level security on all five personal data tables, two restricted roles and a restrictive Storage policy. Neither browser role had schema usage. The backup role lacked letter update and session read privileges.

The Supabase project CA verified the TLS connection to both pooler ports from this PC. After the user ran the login helper, Supabase statement statistics showed one completed role and stage lookup and one successful production and private storage check under `alc_app`. The separate status check returned `production`, private buckets ready and six migrations. The Vercel project was created on Hobby with the endpoint, region and public CA scoped to Production. All seven names were present in Vercel Production. The connection string, S3 key pair and maintenance secret were marked Secret. No values were revealed. Runtime access still needs a live health check. No hosted upload, recovery drill or live account test has run.

## Hosted acceptance checklist

The local Storage stand-in exercises HTTP methods, ranges, SDK signing and response sizes. It does not verify Supabase’s implementation of signatures, regional TLS, CORS, permissions, quotas or latency. A local rebuild cannot establish Vercel routing, deployment protection or real redeployment behavior.

1. Use synthetic data and an approved protected Preview. Verify the matching project reference, environment stage, private buckets, denied anonymous object requests and `GET /api/health`. Check secure cookie attributes and confirm the runtime role cannot read an arbitrary letter outside an authorized transaction.
2. From the landing page create a birthday draft. Add stationery, a gift, JPEG and authorized silent WAV larger than 4.5 MB. Verify the only direct file PUT goes to the configured Supabase staging location. Test signed upload expiry and wrong type or size. Check private final objects contain normalized data. Do not log capabilities or byte content.
3. Refresh, sign out and return. Verify all choices and media. Save a private self-letter with a photo. From an independent signed-in account try the same letter and attachment IDs and confirm denial. Test scheduled access and private editing after opening.
4. Create a link explicitly. Open the identical link from a separate application session without registering. With Vercel preview protection enabled, the tester may first need platform-level access. Repeat after a fresh deployment on the **same stable host**. Check desktop, a physical phone, keyboard, reduced motion, Safari, Firefox and a screen reader.
5. Confirm link revocation disables the envelope, reveal and future media blocks. Confirm deleting a letter and deleting an account remove relational rows and final objects. Inspect the queue privately and verify authenticated maintenance. Confirm invalid secrets are rejected.
6. Check the latest encrypted snapshot using the recovery drill on a separate empty project. Compare counts, recovery time and restored media. Verify alerts reach an operator. No production or preview release, paid service activation, timer installation, external alerts or off-site replication was performed here.
