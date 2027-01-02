<p align="center">
  <img src="public/envelope.png" width="112" alt="">
</p>

# A Letter Closer

*For the hearts you love, including your own.*

Write a letter to someone you love or seal one for your future self. Choose the paper, tuck in a photo strip or a small gift, and decide how the envelope opens. Start writing without an account.

[Open the website](https://a-letter-closer.vercel.app/) · [My Letters](https://a-letter-closer.vercel.app/#letters) · [Run locally](#run-locally) · [Tests](#run-the-tests) · [Deployment](#deploy-and-verify) · [Security](#security-and-recovery)

> [!IMPORTANT]
> **Save your Desk Code before clearing cookies or switching devices.** Open **My Letters → Backup desk** and store the code privately. Anyone with it can access your entire desk. To send a single letter, share its link or QR card.

## Recent changes

- **The editor loads in stages.** The app fetches the first screen while React loads, then loads tools such as the HEIC decoder on demand. Returning to My Letters can show a cached list while the app refreshes it. Opening a shared link always checks access with the server.
- **Photobooth accepts more photo formats.** Choose a photo directly from an iPhone, preview it in its slot, and adjust the crop while the studio prepares the upload.
- **Private desks replaced sign-in.** Returning visitors can reconnect with a Desk Code. Letters from the earlier account system retain their original owners and do not appear automatically on a new desk.
- **Time capsules now follow the same opening time across time zones.** Calendar links open the correct envelope, and the waiting screen remembers when you have already requested a reminder.
- **Paper textures now appear on screen and in PNG exports.** The sealed preview centers the envelope. Playback controls move to a compact player after opening.
- **New desks work with row-level security enabled.** The hosted health check detects missing desk tables and columns. Encrypted backups now preserve desk ownership, received letters and schedules while excluding device sessions.

## Write a letter

Choose **Write to someone** or **Write to myself**. The editor saves drafts as you type. Wait for **Saved** before closing the tab. If another tab has saved a newer revision, copy your unsaved text before reloading.

| Step | What you can do |
| --- | --- |
| **1. Letter** | Start with a blank page or a suggested phrase. Add a greeting, a handwritten signature or personal mark, and an optional P.S. with a scratch reveal or a four-digit PIN. |
| **2. Stationery** | Pick a coordinated set or mix paper, texture, ink, type, borders, corners, stamps, stickers, envelopes and wax seals. |
| **3. Gifts & media** | Personalize up to three digital gifts, arrange a photobooth strip, or search for a soundtrack. |
| **4. Opening** | Choose from 16 openings, including butterflies, fireworks, a classic wax seal and an instant reveal. Customize the gift box and preview the animation. |
| **5. Preview** | Use **Test opening** to see what the reader will experience before creating a link. Share the letter, save it privately or seal it for later. |

### Stationery and keepsakes

- **Occasions.** Choose **No occasion** or start with one of 40 sets across Birthday, Anniversary, Wedding, Valentine’s Day, Christmas, New Year, Graduation and Debut. Switching occasions keeps your words, handpicked finishes and attachments. Applying a complete set replaces the finishes.
- **Paper and envelope.** Combine 16 paper colors, 10 textures, 8 fonts and 10 inks with 16 envelope colors, 15 wax colors and 16 seal designs. Choose from 11 borders, 19 corner flourishes and 24 motifs for stamps or stickers. **Reset stationery** restores the default design and opening, clears stickers and offers **Undo**.
- **Gift studios.** Arrange flowers, wrap chocolates, choose a music box melody, personalize balloons, decorate a cake, dress a teddy bear, hide a quote in a book, fill a photo locket or draw a sketch. Add a note to each gift and choose the box, ribbon and tag.
- **Photobooth.** Arrange 1, 2, 3, 4 or 8 photos. Adjust the framing, date, caption and decorations. Readers can open the photo sleeve, save the print as a PNG or print it separately.
- **Soundtrack.** Search by song or artist for a 30-second iTunes preview. Search tries the Philippine catalog first, then the US catalog when needed. Older letters can still play the [bundled tracks](docs/MUSIC.md). A song or music box can start when the reader opens the envelope.
- **Reading.** Switch between day and night modes, open the envelope by keyboard or touch, and skip the animation or use reduced motion. **Save letter** downloads a PNG of the paper. **Print letter** opens the print dialog. Reveal a hidden P.S. first if you want it in the saved image.

## Sharing and time capsules

| Goal | How it works |
| --- | --- |
| Send a letter | In **Preview → Link**, select **Create shareable link**, confirm and send the link yourself. Anyone with the active link can open the letter and its attachments. A PIN protects only the P.S. |
| Send a QR card | In **QR Code**, customize the colors, frame, emblem and caption. **Download QR** and **Share** create a live link if the draft does not have one yet. The card and link grant the same access. |
| Keep a note private | Choose **Write to myself → Save to My Letters** for immediate access from your desk. |
| Seal a time capsule | Choose a future date and local time, then **Seal for later**. The server checks the opening time in UTC. My Letters shows when the letter is ready. |
| Add a reminder | Use **Add to Calendar** for Google Calendar or download an `.ics` file for Apple Calendar and compatible apps. Finish saving the event in your calendar. **Keep the event private.** Its direct link lets anyone who has it read the letter after release. |

### My Letters and desk recovery

**All** combines your letters with those you receive. **Drafts** holds unfinished work. **Sent** includes shared letters and notes to yourself. Opening another desk’s shared letter adds it to **Received**.

- **Revoke link** disables the current link and QR card and returns the letter to Drafts. Editing a shared letter also revokes its link. Sharing again creates a new one.
- **Remove** permanently deletes your own letter and its attachments. Removing an item from **Received** only hides it from your list. Revocation and deletion cannot recall downloaded or printed copies.
- **Restore a desk** from **My Letters → Backup desk** using the saved code. Save the current desk’s code first if you want to return to it. Restoring switches desks without merging them. A Desk Code reconnects you to existing data and cannot recover deleted letters.

### Limits and media

| Item | Limit |
| --- | --- |
| Letters and decorations | 200 letters created per desk, up to 3 stickers and 3 gifts per letter |
| Text | 10–4,000 characters in the finished message, 300 in the P.S. and 100 per gift note |
| Photos | Up to 8 photobooth photos. The browser accepts source files up to 40 MiB each. After conversion, each upload must fit within 6 MiB and 24 megapixels. |
| Voice note | One recording per letter, up to 2 minutes in the recorder and 16 MiB per audio upload |
| Stored attachments | 20 MiB per letter and 80 MiB per desk |

The [image processor](src/utils/imageProcessor.js) accepts JPEG, JFIF, PNG, WebP, AVIF, BMP, GIF, HEIC and HEIF. GIFs become still images. The photobooth resizes photos to a maximum of 1,280 pixels on the long edge and uploads WebP or JPEG. The server validates the file and stores a WebP image.

Supported audio formats include WebM, MP4 audio, Ogg, MP3 and PCM WAV. Use recordings and photos you have permission to share.

> [!NOTE]
> The voice recorder needs browser and site permission. The local server allows same-origin microphone requests. The current [Vercel headers](vercel.json) block microphone capture on the hosted site. Granting browser permission alone cannot enable it.

## Run locally

Use **Node.js 26.x** and npm from the repository root. For a local SQLite desk, leave `DATABASE_URL`, `SUPABASE_*`, `VERCEL` and `VERCEL_ENV` unset in both the shell and the root `.env`. Leave `NODE_ENV` unset or use `development`. No cloud credentials are required.

```sh
npm ci --include=optional
npm run build
npm start
```

Open [127.0.0.1:4175](http://127.0.0.1:4175/). The server binds to loopback. To try a shared link, open it in a second browser profile on the same computer. Stop the server with **Ctrl+C**.

- `npm run dev` watches the Node server. Run `npm run build` after frontend edits because Express serves the compiled `dist/` directory.
- `PORT` changes the listening port. `DB` changes the SQLite path, which defaults to `letters.sqlite` in the repository root.
- Keep the SQLite file private. It contains letter text and unencrypted attachment bytes. Use `npm run ops -- audit-sqlite letters.sqlite` to count local records without changing them.

## Run the tests

Build first. The browser suite uses Chrome, Edge or Chromium. Set `CHROME` to a browser executable or run `npx playwright install chromium` if needed. Run the PostgreSQL suite as a regular user with optional dependencies installed.

| Command | Coverage |
| --- | --- |
| `npm test` | Playwright checks writing, autosave and conflicts, desk recovery, sharing, time zones, calendar links, gifts, media and responsive layouts. Selected screens also run axe-core accessibility checks. |
| `npm run test:production` | Disposable PostgreSQL and simulated Storage exercise migrations, role isolation, PIN checks, private uploads, link revocation and encrypted backup restoration. The suite uses synthetic records and requires no live credentials. |
| `npm audit` | Checks the dependency tree against known advisories. |

The [screenshots](screenshots/) include older designs. The optional `npm run references` task still depends on the retired account flow in [tests/references.mjs](tests/references.mjs). It is separate from both test suites.

## Deploy and verify

The React 19 frontend builds with Vite. Vercel serves the static files and routes API requests to Express 5. Supabase PostgreSQL stores desks, letters and attachment metadata. Private Storage holds media in `alc-private` and recovery markers in `alc-ledger`.

1. Follow the [deployment guide](docs/DEPLOYMENT.md) to isolate development, preview and production. Set `DATABASE_URL`, the four `SUPABASE_S3_*` variables and `CRON_SECRET` for each stage. See [.env.example](.env.example) for names. Keep admin and backup credentials off Vercel and all secrets out of client bundles.
2. Apply the [ordered migrations](supabase/migrations/) through [012_perf_indexes.sql](supabase/migrations/012_perf_indexes.sql) with the matching server release. Migration 011 restricts desk permissions. Migration 012 indexes letter lists, links, time capsules and attachments. A Vercel deploy does not run migrations.
3. Deploy the tested build using [vercel.json](vercel.json). On the target host, check `GET /api/health` for HTTP 200 and `{"ok":true}`. Open the homepage in a fresh profile, visit **My Letters** and reload it.
4. If the API returns HTTP 503 with `DB_SCHEMA`, compare `alc.migrations` with the SQL files. A missing desk table or column can prevent the homepage and My Letters from loading. For other failures, check `ALC_STARTUP` and `ALC_HEALTH` in private function logs.

### Security and recovery

- **Desk access.** An HTTP-only cookie identifies the device. The server stores device token hashes, a Desk Code hash and an encrypted copy of the code. The client removes the old plaintext code from local storage after a successful connection. Restore and P.S. PIN attempts are rate-limited.
- **Database access.** Row-level security covers all 12 application tables. Browser roles have no direct access to the private `alc` schema. The application binds a desk before issuing a device token. The read-only backup role excludes device tokens.
- **Media access.** Hosted uploads use short-lived signed URLs for staging. The server validates files before storing them and checks access on subsequent media requests. The server processes letter content in readable form, so letters are not end-to-end encrypted.
- **Operator backups.** Vercel’s daily maintenance job handles cleanup. Encrypted off-site backups and monitoring require a separately configured runner, private storage and a protected recovery key. Verify the latest snapshot and rehearse a restore in an isolated environment before relying on backups.

See the [security and recovery runbook](docs/SECURITY-RECOVERY.md) for retention, backup timers and restore procedures. The [verification report](docs/VERIFICATION.md) records past checks and their scope.

## Repository map

| Path | Responsibility |
| --- | --- |
| [src/](src/) · [public/](public/) | React screens, artwork, themes, opening effects, music controls and exports |
| [shared/](shared/) | Stationery, gift catalogs, media settings and validation shared by client and server |
| [api/](api/) · [server/](server/) | Vercel entry points, Express routes, desk access, letters, media, SQLite and PostgreSQL adapters |
| [supabase/migrations/](supabase/migrations/) | Database schema, role permissions and row policies |
| [scripts/](scripts/) · [ops/](ops/) | Migration, audit, encrypted backup, restore and monitoring tools |
| [tests/](tests/) · [docs/](docs/) | Browser suites, database rehearsals, deployment instructions and verification records |
