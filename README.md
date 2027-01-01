# A Letter Closer

*For the hearts you love, including your own.*

## Run locally

Use Node.js 22.14+ within 22.x and npm. For local SQLite development keep cloud settings out of your shell. From this folder run

```sh
npm ci
npm run build
npm start
```

Open [A Letter Closer](http://127.0.0.1:4175/). The server binds only to 127.0.0.1. If it is already running, open that URL directly. Use Ctrl+C to stop a foreground server. Rebuild after frontend changes and restart after server changes. Set `PORT` or `DB` to override the port or SQLite file path. No service accounts, environment secrets or email providers are needed.

## Hosting and recovery

The production API is stateless. It uses Supabase PostgreSQL for accounts, sessions, letters and attachment metadata, plus two private Supabase Storage buckets for media and recovery markers. Saved content has no expiry. Deletion and revocation are owner-controlled. Hosted credentials and a deployment are required before cloud persistence is active.

- [Vercel, GitHub and Supabase setup](docs/DEPLOYMENT.md)
- [Storage audit, retention, security, backup and restore](docs/SECURITY-RECOVERY.md)
- [Test results and hosted checks](docs/VERIFICATION.md)

Run `npm run test:production` after the build for a disposable PostgreSQL cluster and a local Storage protocol test double. No external service credentials are needed. To count the current SQLite records without changing them, use `npm run ops -- audit-sqlite letters.sqlite`.

## Write and share

- Choose **Write to someone** or **Write to myself**. If you're signed out, sign in or follow **Create account**. The editor opens with your choice preserved. Keep your password safe. There is no automated email delivery or password recovery.
- Drafts save as you write. Wait for **Saved** before closing the tab. A stale tab cannot overwrite a newer revision. Copy unsaved text before reloading a conflicting draft.
- Personalize the paper, ink, font and stamp. Preview the result, then explicitly confirm sharing or save privately. For future letters choose a local date and time. My Letters shows an in-app reminder when the letter is ready. No email or background notification is sent.
- Anyone with an active shared link can read the letter without registering. Open the link in an independent browser on the same computer to try it locally. In My Letters, **Revoke link** returns a shared letter to drafts for editing and disables that link. Deleting a letter also disables access. Neither action can retrieve an existing copy.
- Use **Edit letter** for an opened private letter. Time capsules retain the original seal until opened.
- Open **Account** in the navigation to create or change your password. Saving keeps this session active and signs you out elsewhere. **Delete account** opens a separate confirmation dialog. Enter your current password or, if you have no password, type `DELETE` to confirm.

## Occasions and gifts

1. Start with **No occasion** or one of eight occasions. Each occasion has five coordinated sets. Write your letter, then try the suggested finishes or search the catalog. Selecting another occasion keeps your words, handpicked finishes, stickers, gifts and attachments.
2. In **Stationery → Envelope**, combine 16 envelope colors, 15 wax colors and 16 seal designs. Under **Accents**, choose from 19 corner flourishes, 11 borders and 24 illustrated motifs for stamps or stickers. Search for Crescent, Butterfly or Lotus to match a seal with its corners. Use **None** to remove a border, corner, seal or stamp. **Paper** and **Typography** offer 16 paper colors, 10 textures, 8 fonts and 10 inks. **Reset stationery** restores the occasion’s signature design and clears its stickers.
3. Add up to three gifts from 16 illustrations, each with six accent choices and an optional note. Select **Add gift** or **Update gift** to include it. The illustrations are free and purely digital.
4. Select Classic Wax Seal, Ribbon Gift, Memory Scrapbook, Starlit Unfold, Celebration or Instant open. **Test opening** previews the recipient experience without creating a link. Use a tap, click or keyboard activation. Ribbon and Scrapbook also support a horizontal swipe. Reduced motion skips the animation.

## Attachments

- A letter accepts four JPEG, PNG or WebP photos, up to 6 MiB and 24 megapixels each, plus one MP3 or uncompressed PCM WAV up to 16 MiB. The server caps stored attachments at 20 MiB per letter and 80 MiB per account. Keep npm’s platform-specific optional dependencies enabled for Sharp.
- Only use recordings you own or have permission to share. There is no music catalog or external player. Sound starts only when a reader presses Play. The test recordings are silent.
- The server checks signatures and declared formats, re-encodes still photos as WebP up to 2048 pixels on the long edge, reconstructs PCM WAV from the sound data, and checks MP3 frames while removing surrounding ID3 tags. Unusual encodings, animated images and unsupported tags may be refused.
- Anyone with the active link can open the enclosed gifts and files. Each media request checks current access. Revocation blocks future requests but cannot recall copies already loaded or saved. Draft attachments can be removed individually. Deleting a letter removes its attachments.
- The local adapter initializes SQLite schema version 1. Older letter bodies gain neutral defaults when read. The migration does not rewrite them. The local database contains unencrypted attachment bytes. Keep it out of public folders and source archives. Hosted deployments use separate, explicit PostgreSQL migrations.

## Verify

Run `npm test` after building. Playwright uses installed Chrome, Edge or Chromium, or the executable named by `CHROME`. If needed, install the test browser with `npx playwright install chromium`. Tests start separate loopback servers with synthetic accounts and disposable databases. They cover writing and editing, saving and retry, restart persistence, validation, private access, link confirmation and revocation, clipboard copying, recipient reveal, scheduling and deletion. Viewport checks cover 320–1920 px. The suite runs axe-core WCAG 2.1 A/AA checks on selected screens. Automated checks do not cover every accessibility or device scenario.

Run `npm run references` to regenerate the [brand concept](screenshots/A-Letter-Closer-Brand-Concept.png) and [user flow](screenshots/A-Letter-Closer-User-Flow.png) from the built app with sample text. The original Library references were unavailable. The project uses its existing envelope artwork and local Fontsource fonts.

The feature tests use a fictional illustrated postcard, silent WAV and silent MP3 fixtures. They cover theme changes, gift customization, photo limits, upload validation, session isolation, scheduled access, animation skipping and asset revocation. See the [stationery preview](screenshots/02-stationery.png), [opening selector](screenshots/04-opening-styles.png) and [opened mobile letter](screenshots/07-mobile-letter.png).

## Project structure

| Path | Responsibility |
| --- | --- |
| src, public, shared | React editor and recipient UI, local assets, catalog and validation |
| api/[action].js, vercel.json | Hosted API entry, headers and maintenance schedule |
| server/app.mjs, auth.mjs, letters.mjs | Express routes, sessions and owner actions |
| server/attachments.mjs, media.mjs | Upload validation, media access and normalization |
| server/production.mjs, postgres.mjs, storage.mjs | Runtime checks, transaction scopes and private objects |
| server/index.mjs, local.mjs | Local preview and SQLite adapter |
| supabase/migrations | Ordered production schema, policies and roles |
| scripts, ops | Offline migration, encrypted backup, restore, monitoring and timer templates |
| tests, screenshots | Automated scenarios and fictional visual samples |
