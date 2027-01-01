# Storage, privacy and recovery

## Audit and retention

| Data | Existing loopback path | Hosted path and lifetime |
|---|---|---|
| Accounts | SQLite `users` with canonical email, salt, scrypt password verifier, and consent metadata | `alc.users` in Supabase PostgreSQL, retained until confirmed account deletion |
| Sessions | SQLite `sessions` stores only the hash of the cookie secret | `alc.sessions` in PostgreSQL, seven days or logout. Account deletion invalidates every session |
| Drafts, letters and personalization | SQLite `letters` contains the owner, JSON body, status, token and timestamps | `alc.letters` with the original body, IDs, tokens and millisecond timestamps. Saved text, stationery, opening, gifts, notes, stickers and schedules have no TTL |
| Shared access | Random 256-bit token in a URL fragment | Same format and bearer access until owner revocation, letter or account deletion |
| Photo and audio | SQLite `attachments` holds normalized bytes with cascade deletion | `alc.attachments` stores ordered metadata. Private `alc-private/media/` objects are retained with their letter |
| Incomplete upload | Request memory only | Write permission lasts 5 minutes, completion reservation 10 minutes. Temporary incoming objects and uncommitted replacements are eligible for cleanup after 30 minutes |
| Operations | Loopback-only process throttling | PostgreSQL request throttles and deletion queue. Only transient records are swept. Private `alc-ledger` keeps non-content recovery markers |
| Client state | React memory, session cookie, temporary browser object URLs | Same. No localStorage, sessionStorage, IndexedDB or service worker persistence. Unsaved changes can be lost if a tab is forced closed |
| Files | `letters.sqlite` or explicit `DB` plus SQLite journal files, built `dist` assets | The Vercel function has no database file, permanent upload folder or local cache dependency. Native image work uses request buffers. Test databases, embedded Postgres and temporary rebuilds live on the test host. Backups live on a separate operator volume |

No expiry job targets accounts, letters, drafts, saved media or shares. Sealing a future letter restricts access until the owner opens it after the selected time. Active sender edits to shared letters begin with explicit revocation, preserving control of earlier recipients’ access. Deleting a letter requires a confirmation and matching revision. Deleting an account requires explicit confirmation and the current password. Only accounts without a password can confirm by typing `DELETE`. Hard deletes remove relational data in a transaction. The owner can reuse the email address later without acquiring the old data.

## Access controls

- The authenticated account form uses `POST /api/account` to check whether a verifier exists. `POST /api/password` requires the existing password whenever one is set. A successful change keeps the current session and ends the owner's other sessions in the same transaction. Incorrect current passwords count toward the sign-in limits. Only already-authenticated, passwordless profiles can create a first password without a current one. The app does not provision such profiles through its email registration flow.
- Migration 007 separates the rotating scrypt salt (`password_salt`) from the stable account identifier (`salt`) used by the deletion register. Older accounts upgrade on successful sign-in. During recovery, a snapshot can predate a password change. Reconcile credential changes made after the snapshot before resuming sign-ins. Keep access disabled if you cannot establish which credentials are current.

- Use a dedicated project, TLS and the restricted `alc_app` database login. Session cookies in production have the `__Host-` prefix, HTTP-only, HTTPS-only, root path and SameSite Lax restrictions. POST routes require the application header and an allowed content type. When present, the origin must match and `Sec-Fetch-Site` must be `same-origin`. No API accepts an owner name as authentication.
- Hosted sign-ins use the existing `alc.throttle` table for per-IP limits and per-account failures. Five consecutive failures in the sliding window trigger a one-minute cooldown. Repeated groups of five increase the delay to five and then fifteen minutes. A successful login clears the counter. Only the hashed key, count and expiry are stored. Loopback tests use in-memory counters.
- The schema is outside the exposed API. Table grants and [row-level policies](https://supabase.com/docs/guides/database/postgres/row-level-security) scope each transaction to the validated session, requested login or exact shared token. Scope is reset on commit or rollback. Server SQL is parameterized. The runtime login is trusted to set this context and must stay secret. `alc_backup` can read all accounts, letters and attachments for recovery. It has no database write or session access.
- Sharing is a capability. **Anyone with the active link can open the letter and its attachments.** There is no recipient identity verification. The fragment stays out of ordinary request URLs and referrers. The API rechecks the token when loading the envelope, revealing the content and fetching each media block. The app requests no indexing and sends only approved screen paths to Vercel Web Analytics. Share tokens, letter content and private file URLs stay out of analytics. Disable request-body, cookie and signed URL logging in any external observability tools.
- A shared letter with a PIN-protected P.S. returns only a locked indicator until the recipient submits the four digits to `POST /api/unlock-ps`. Each attempt checks the live link. Hosted limits are eight attempts per link and twenty per IP per minute. The scratch effect is a visual reveal. The owner sees the complete note in their editor and preview.
- The browser uploads directly to a server-selected private staging path with an S3 presigned PUT bound to content type and length. The URL can be reused for that incoming path until it expires. It conveys no read access. The server verifies the reservation, session, letter revision, format, actual size and quotas, normalizes bytes and writes a separate final object before publishing metadata. User filenames never become object keys. Only normalized data is served. Audio requires permission confirmation and never autoplays.
- Authorized downloads use at most 2 MiB per API response with a fresh access check per block. This avoids permanent download links and [Vercel payload limits](https://vercel.com/docs/functions/limitations). Revocation cannot erase bytes already loaded or copied. Supabase S3 credentials bypass client policies. Rotate compromised keys immediately and redeploy. Use separate projects and keep the S3 endpoint and runtime credentials server-configured.
- The server writes a non-content deletion marker before a destructive database transaction commits. A ledger outage can block the action. Retry after restoring connectivity. A rare rollback after a marker write favors omission during recovery. An attachment delete trigger queues each final object, including cascades. The API attempts removal after commit. Access stops at commit even if Storage is unavailable. Remaining work survives restarts. Failed or abandoned upload paths remain queued for cleanup.
- PostgreSQL and Storage hold readable application data for privileged operators. This is **not end-to-end encryption**. Protect staff accounts with MFA, audit privileged access and restrict deployment roles. Existing local SQLite data is plaintext. Use device encryption and a protected user profile. Schedule secrets and key rotation under change control.

## Scheduled protection

A stable paid production plan with appropriate storage, bandwidth, connection and support limits is recommended. Consider Supabase Pro with PITR and Vercel Pro after cost approval. No free or paid hosting service guarantees indefinite availability. Check current limits and pricing first. [Supabase database backups](https://supabase.com/docs/guides/platform/backups) cover database data separately from stored object bytes. Keep the independent encrypted copy below even with managed backups enabled.

**Retention target** is 30 days for independent encrypted snapshots. The daily script prunes its own dated snapshot folders at the first run after 30 days and rejects older restores. Set the backup volume lifecycle to 30 days too, including replicas, versions and recycle bins. Configure provider snapshot retention separately, record the actual plan window and cap it at 30 days for this policy. Deletion markers contain hashes of high-entropy identifiers or account salts only and are retained independently so older restores cannot silently revive a deletion. Do not expire or roll back the live ledger. Mirror it to separate protected storage and reconcile it before any disaster recovery.

1. Provision an isolated backup runner with Node.js 26.x, a read-only release copy at `/opt/alc`, dependencies installed via `npm ci --omit=dev --include=optional`, a dedicated `alc-backup` OS user, and a separately protected off-site volume mounted at `/mnt/alc-backups`. Require encryption at rest, independent administrator access and version protection consistent with the 30-day limit. Never point `BACKUP_DIR` inside the app tree.
2. Create `/etc/alc/backup.env` owned by root with mode 0600. Store a recovery copy of the randomly generated 32-byte base64 `BACKUP_KEY` in an independent secret manager. Losing the key prevents decryption. Separate the keys and destinations by environment. For rotation keep prior keys offline until their archives expire. Use the same four server S3 variable names with a separate restricted-operational key pair. Supabase-generated S3 keys have project-wide access, so protect the runner accordingly.
3. Set `BACKUP_DATABASE_URL` to `postgresql://alc_backup.REF:ENCODED_PASSWORD@POOLER_HOST:5432/postgres`, `BACKUP_DIR=/mnt/alc-backups`, `BACKUP_KEY`, `HEALTH_URL=https://YOUR_DOMAIN/api/health`, `DB_WARN_BYTES` and `STORAGE_WARN_BYTES`. Use integer thresholds around 75% of actual plan allocations. Include `DATABASE_CA_BASE64` only if necessary. This runner does not require `ADMIN_DATABASE_URL`. Do not store the recovery secret on Vercel.
4. Install the supplied systemd units on that Linux runner after approval. Adapt paths if Node is elsewhere. Use LF line endings and check the mount and service user permissions. Run an immediate backup before turning on traffic.

```sh
sudo install -m 0644 ops/alc-*.service ops/alc-*.timer /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl start alc-backup.service
sudo systemctl start alc-monitor.service
sudo systemctl enable --now alc-backup.timer alc-monitor.timer
systemctl list-timers 'alc-*'
journalctl -u alc-backup.service -u alc-monitor.service
```

Daily backup runs at 02:15 UTC. The runner reads a repeatable PostgreSQL snapshot, then reads each referenced object. It encrypts a manifest and individual files using AES-256-GCM with random nonces and authenticated file identities, and verifies each write. The manifest is written last. Excluded data includes sessions, rate-limit counters, stale uploads and cleanup tasks. Versioned SQL recreates schema and roles. A concurrent delete can abort a snapshot. Retry promptly. This logical exporter holds application rows in memory and processes one file at a time. Size the runner accordingly and move to a paginated exporter if record volume outgrows it.

The quarter-hour monitor checks HTTPS health, database size, private bucket status and usage, old cleanup work and backup age. Exit 1 means an operation failed. Exit 2 means a threshold was reached, cleanup is overdue by a day or the newest completed manifest is at least 26 hours old. Connect both service failures and absent heartbeats to an approved independent alerting system. Enable provider billing, egress and database-capacity alerts. Listing both buckets scales with the object count. Review this polling interval as usage grows.

`vercel.json` includes a daily 03:13 UTC maintenance job. It calls `GET /api/maintenance` with the platform’s bearer secret. It never deletes saved records. It clears expired sessions, reservation and rate-limit rows and processes up to 50 queued paths per call. New uploads and deletes also drain work. Check the execution log. For busier production workloads use a shorter schedule supported by the approved plan, for example `*/15 * * * *`. [Vercel’s schedule limits](https://vercel.com/docs/cron-jobs/usage-and-pricing) vary by plan. On a protected preview, run the maintenance endpoint manually with a server-side bearer header.

## Recovery drill

Aim for at most 24 hours of application data loss with successful daily backups. Provider PITR can narrow the database window. File recovery still depends on the latest complete independent copy. Measure the recovery time in a quarterly drill. No hosted recovery time has been measured here.

1. Quarantine the affected deployment. Freeze API writes, old deployments, cleanup and cron. Preserve the **current** authoritative deletion ledger. Check for missing or rolled-back markers against the independent mirror and operational records. A database-only PITR or raw SQLite restore must never be made public directly.
2. Provision a **new empty isolated Supabase project** of the same stage. Follow the deployment guide through schema and role setup. Keep traffic disabled. Prepare an operator-only `restore.env` with target admin and target S3 values, `BACKUP_DIR` and the appropriate `BACKUP_KEY`. Supply the live source’s `SOURCE_SUPABASE_S3_ENDPOINT`, `SOURCE_SUPABASE_S3_REGION`, `SOURCE_SUPABASE_S3_ACCESS_KEY_ID` and `SOURCE_SUPABASE_S3_SECRET_ACCESS_KEY`. Only after verifying the freeze and ledger continuity set `SOURCE_FROZEN=yes`.
3. Select a completed snapshot directory less than 30 days old. Replace the directory name and destination reference below.

```sh
node --env-file=/secure/restore.env scripts/ops.mjs restore alc-TIMESTAMP-UUID NEW_PROJECT_REF
```

4. The tool requires a matching source witness and the current deletion markers. It checks authenticated data, filters deleted accounts, letters and files, demotes revoked shares to drafts, skips sessions, copies deletion markers forward and verifies per-record and file equality. Missing source evidence, a wrong key, file damage or a stage mismatch must stop recovery. If the source ledger is lost or possibly stale, **keep service offline** until the authoritative register can be independently reconstructed and verified. A stale mirror alone cannot prove completeness. Snapshot-era edits may be older than the latest text.
5. Compare restored counts with the manifest totals minus documented deletions. Sign in again using a synthetic control account. Confirm expected letter contents, an active link and its media, and confirm known revoked links, deleted data and wrong-owner access fail. Apply any verified later updates before opening traffic. Rotate credentials, make a fresh encrypted backup and switch to the new project and the same domain only with approval. Keep old instances quarantined and respect the backup retention deadline.

### Local Windows snapshot

`node scripts/windows-snapshot.mjs` reads the database inside a consistent read transaction, rejects outstanding journal or WAL files and compares a decrypted copy in memory. Files are stored under `%LOCALAPPDATA%\A-Letter-Closer\backups`. Windows DPAPI binds them to that Windows profile and machine. They are local rollback copies only. On the same profile use the following PowerShell 7 procedure in a private directory, replacing the exact input path. Never overwrite the working SQLite database.

```powershell
$inputFile = 'FULL_PATH_TO_THE_DPAPI_COPY'
$bytes = [Security.Cryptography.ProtectedData]::Unprotect([IO.File]::ReadAllBytes($inputFile), $null, 'CurrentUser')
$restored = Join-Path $env:LOCALAPPDATA ("A-Letter-Closer\backups\recovery-" + [guid]::NewGuid() + ".sqlite")
[IO.File]::WriteAllBytes($restored, $bytes)
node scripts/ops.mjs audit-sqlite $restored
```

Restrict access to the decrypted file and remove the temporary recovery copy after verification. Manually retire the one-time DPAPI snapshots within 30 days. Never use an older local snapshot to undo a user deletion. These files are outside the scheduled backup runner’s scope.
