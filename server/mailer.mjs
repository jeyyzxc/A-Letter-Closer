import net from "node:net";
import tls from "node:tls";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const DEFAULT_OUTBOX = fileURLToPath(
  new URL("../data/outbox", import.meta.url),
);

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function stripHeaderControls(value) {
  return String(value ?? "").replace(/[\r\n\0]+/g, " ").trim();
}

function formatEmailDate(ms) {
  try {
    return new Intl.DateTimeFormat("en-US", {
      dateStyle: "long",
      timeStyle: "short",
    }).format(new Date(ms));
  } catch {
    return new Date(ms).toUTCString();
  }
}

function formatWrittenDay(ms) {
  try {
    return new Intl.DateTimeFormat("en-US", {
      dateStyle: "long",
    }).format(new Date(ms));
  } catch {
    return new Date(ms).toDateString();
  }
}

/**
 * Builds the luxury stationery HTML + plain-text email sent to a user
 * when their scheduled letter to themselves reaches its opening time.
 * Never includes private letter body/postscript contents.
 */
export function buildScheduledLetterEmail({
  to,
  link,
  createdAt,
  opensAt,
}) {
  const safeTo = stripHeaderControls(to);
  const safeLink = stripHeaderControls(link);
  const writtenLabel = createdAt ? formatWrittenDay(createdAt) : null;
  const opensLabel = opensAt ? formatEmailDate(opensAt) : null;
  const subject = "Your sealed letter is ready to open · A Letter Closer";

  const introLine = writtenLabel
    ? `A letter you sealed for yourself on ${writtenLabel} has reached its opening time.`
    : "A letter you sealed for your future self has reached its opening time.";

  const text = [
    "A Letter Closer",
    "———————————————",
    "",
    "Your sealed letter is ready to open.",
    "",
    introLine,
    opensLabel ? `Scheduled for: ${opensLabel}` : "",
    "",
    "Open your letter directly:",
    safeLink,
    "",
    `Only you can read this letter when signed in as ${safeTo}.`,
    "If you are signed out, signing in with your email will take you straight to your letter.",
  ]
    .filter((line, idx, arr) => line !== "" || arr[idx - 1] !== "")
    .join("\n");

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${escapeHtml(subject)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#fcf6ee;color:#4a2b36;font-family:'DM Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#fcf6ee;padding:36px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:540px;background-color:#fffdf8;border:1px solid #e6d5c9;border-radius:12px;overflow:hidden;">
            <tr>
              <td style="padding:36px 34px 28px;text-align:center;">
                <p style="margin:0 0 18px;font-family:Georgia,'Times New Roman',serif;font-size:16px;letter-spacing:0.03em;color:#703d4b;">
                  A Letter Closer
                </p>
                <div style="width:44px;height:44px;margin:0 auto 20px;border-radius:50%;background-color:#8f2136;color:#fff6ee;line-height:44px;font-size:19px;text-align:center;">
                  &#10084;
                </div>
                <h1 style="margin:0 0 14px;font-family:Georgia,'Times New Roman',serif;font-size:28px;font-weight:600;line-height:1.2;color:#512333;">
                  Your sealed letter is ready to open
                </h1>
                <p style="margin:0 0 24px;font-size:15.5px;line-height:1.65;color:#62484d;">
                  ${escapeHtml(introLine)}
                </p>
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin:0 auto 24px;">
                  <tr>
                    <td align="center" style="border-radius:999px;background-color:#703d4b;">
                      <a href="${escapeHtml(safeLink)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 28px;font-size:15px;font-weight:600;color:#fffaf5;text-decoration:none;border-radius:999px;">
                        Open your letter
                      </a>
                    </td>
                  </tr>
                </table>
                ${
                  opensLabel
                    ? `<p style="margin:0 0 18px;font-size:13px;color:#84686d;">Scheduled for ${escapeHtml(opensLabel)}</p>`
                    : ""
                }
                <p style="margin:0;padding-top:18px;border-top:1px solid #eeded3;font-size:12.5px;line-height:1.55;color:#82676c;word-break:break-all;">
                  If the button does not open, paste this link into your browser:<br />
                  <a href="${escapeHtml(safeLink)}" style="color:#703d4b;text-decoration:underline;">${escapeHtml(safeLink)}</a>
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:16px 34px 22px;background-color:#fbf4ec;border-top:1px solid #eeded3;text-align:center;">
                <p style="margin:0;font-size:12px;line-height:1.55;color:#84686d;">
                  Private to <strong>${escapeHtml(safeTo)}</strong>. Only you can read this letter when signed in to your account.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { to: safeTo, subject, text, html, link: safeLink };
}

function buildMimeMessage({ from, to, subject, text, html }) {
  const boundary =
    "alc-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
  const encodedSubject =
    /[^\x20-\x7E]/.test(subject)
      ? `=?UTF-8?B?${Buffer.from(subject, "utf8").toString("base64")}?=`
      : subject;
  const wrapBase64 = (str) =>
    Buffer.from(str, "utf8")
      .toString("base64")
      .replace(/.{1,76}/g, "$&\r\n")
      .trimEnd();
  const headers = [
    `From: ${stripHeaderControls(from)}`,
    `To: ${stripHeaderControls(to)}`,
    `Subject: ${encodedSubject}`,
    `Date: ${new Date().toUTCString()}`,
    `MIME-Version: 1.0`,
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
  ].join("\r\n");

  const body = [
    `--${boundary}`,
    `Content-Type: text/plain; charset="UTF-8"`,
    `Content-Transfer-Encoding: base64`,
    "",
    wrapBase64(text),
    `--${boundary}`,
    `Content-Type: text/html; charset="UTF-8"`,
    `Content-Transfer-Encoding: base64`,
    "",
    wrapBase64(html),
    `--${boundary}--`,
  ].join("\r\n");

  // RFC 5321 dot-stuffing
  return (headers + "\r\n\r\n" + body).replace(/(^|\r\n)\./g, "$1..");
}

function extractAddress(mailbox) {
  const match = /<([^>]+)>/.exec(mailbox);
  return stripHeaderControls(match ? match[1] : mailbox);
}

async function sendViaSmtp(config, message) {
  const host = config.host;
  const port = Number(config.port || (config.secure ? 465 : 587));
  const useImplicitTls =
    config.secure === true || String(config.secure) === "true" || port === 465;
  const timeoutMs = config.timeoutMs || 15000;

  let socket = useImplicitTls
    ? tls.connect({ host, port, servername: host, rejectUnauthorized: true })
    : net.connect({ host, port });

  const createReader = (sock) => {
    let buffer = "";
    const queue = [];
    const waiters = [];
    const fail = (err) => {
      while (waiters.length) waiters.shift().reject(err);
    };
    const onData = (chunk) => {
      buffer += chunk.toString("utf8");
      while (true) {
        const idx = buffer.indexOf("\r\n");
        if (idx === -1) break;
        const line = buffer.slice(0, idx);
        buffer = buffer.slice(idx + 2);
        queue.push(line);
      }
      flush();
    };
    const flush = () => {
      while (waiters.length) {
        const lines = [];
        let complete = false;
        for (let i = 0; i < queue.length; i++) {
          lines.push(queue[i]);
          if (/^\d{3} /.test(queue[i])) {
            complete = true;
            queue.splice(0, i + 1);
            break;
          }
        }
        if (!complete) break;
        const code = Number(lines[0].slice(0, 3));
        waiters.shift().resolve({ code, text: lines.join("\n") });
      }
    };
    sock.on("data", onData);
    sock.on("error", fail);
    sock.on("close", () => fail(new Error("SMTP connection closed unexpectedly.")));
    sock.setTimeout(timeoutMs, () => {
      sock.destroy(new Error("SMTP connection timed out."));
    });
    return {
      read() {
        return new Promise((resolve, reject) => {
          waiters.push({ resolve, reject });
          flush();
        });
      },
      detach() {
        sock.off("data", onData);
        sock.off("error", fail);
      },
    };
  };

  let reader = createReader(socket);
  const expect = async (codes) => {
    const res = await reader.read();
    if (!codes.includes(res.code)) {
      throw new Error(`SMTP error ${res.code}`);
    }
    return res;
  };
  const write = (line) =>
    new Promise((resolve, reject) => {
      socket.write(line + "\r\n", (err) => (err ? reject(err) : resolve()));
    });

  try {
    await expect([220]);
    await write("EHLO alettercloser.local");
    let caps = await expect([250]);

    if (!useImplicitTls && /\bSTARTTLS\b/i.test(caps.text)) {
      await write("STARTTLS");
      await expect([220]);
      reader.detach();
      socket = tls.connect({
        socket,
        servername: host,
        rejectUnauthorized: true,
      });
      await new Promise((resolve, reject) => {
        socket.once("secureConnect", resolve);
        socket.once("error", reject);
      });
      reader = createReader(socket);
      await write("EHLO alettercloser.local");
      caps = await expect([250]);
    }

    if (config.user && config.pass) {
      if (/\bAUTH\b[^\n]*\bPLAIN\b/i.test(caps.text)) {
        const payload = Buffer.from(
          `\0${config.user}\0${config.pass}`,
          "utf8",
        ).toString("base64");
        await write(`AUTH PLAIN ${payload}`);
        await expect([235]);
      } else {
        await write("AUTH LOGIN");
        await expect([334]);
        await write(Buffer.from(config.user, "utf8").toString("base64"));
        await expect([334]);
        await write(Buffer.from(config.pass, "utf8").toString("base64"));
        await expect([235]);
      }
    }

    const fromAddr = extractAddress(config.from);
    const toAddr = extractAddress(message.to);
    await write(`MAIL FROM:<${fromAddr}>`);
    await expect([250]);
    await write(`RCPT TO:<${toAddr}>`);
    await expect([250, 251]);
    await write("DATA");
    await expect([354]);
    const mime = buildMimeMessage({ ...message, from: config.from });
    await write(mime + "\r\n.");
    await expect([250]);
    await write("QUIT").catch(() => {});
    return { delivered: true, mode: "smtp" };
  } finally {
    socket.end();
  }
}

async function sendViaResend(config, message) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: config.from,
      to: [message.to],
      subject: message.subject,
      html: message.html,
      text: message.text,
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    throw new Error(`Email provider returned HTTP ${response.status}`);
  }
  const data = await response.json().catch(() => ({}));
  return { delivered: true, mode: "resend", id: data.id || null };
}

async function writeToLocalOutbox(outboxDir, letterId, message) {
  await mkdir(outboxDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const safeId = String(letterId || "letter").slice(0, 16);
  const baseName = `${stamp}_${safeId}`;
  const htmlPath = join(outboxDir, `${baseName}.html`);
  const jsonPath = join(outboxDir, `${baseName}.json`);
  await writeFile(htmlPath, message.html, "utf8");
  await writeFile(
    jsonPath,
    JSON.stringify(
      {
        to: message.to,
        subject: message.subject,
        link: message.link,
        text: message.text,
        savedAt: new Date().toISOString(),
        htmlPreview: htmlPath,
      },
      null,
      2,
    ),
    "utf8",
  );
  return { delivered: true, mode: "outbox", previewPath: htmlPath };
}

/**
 * Creates a mailer configured from environment variables:
 * 1. RESEND_API_KEY -> Resend HTTPS API
 * 2. SMTP_HOST -> Standard SMTP (Gmail, Brevo, Postmark, Mailgun, Mailpit, etc.)
 * 3. Local dev fallback -> Writes ready-to-view email files into data/outbox/
 *    (In hosted production without credentials, returns skipped so emails wait
 *     until real mail credentials are provided.)
 */
export function createMailer(env = process.env, opts = {}) {
  const from =
    stripHeaderControls(env.MAIL_FROM) ||
    stripHeaderControls(env.SMTP_USER) ||
    "A Letter Closer <no-reply@alettercloser.local>";
  const hosted = Boolean(
    opts.hosted ?? (env.VERCEL || env.VERCEL_ENV || env.NODE_ENV === "production"),
  );
  const isTest = env.NODE_ENV === "test";

  if (env.RESEND_API_KEY?.trim()) {
    const apiKey = env.RESEND_API_KEY.trim();
    return {
      mode: "resend",
      configured: true,
      send: (message) => sendViaResend({ apiKey, from }, message),
    };
  }

  if (env.SMTP_HOST?.trim()) {
    const smtp = {
      host: env.SMTP_HOST.trim(),
      port: env.SMTP_PORT ? Number(env.SMTP_PORT) : undefined,
      secure: env.SMTP_SECURE === "true" || env.SMTP_SECURE === "1",
      user: env.SMTP_USER?.trim() || "",
      pass: env.SMTP_PASS || "",
      from,
    };
    return {
      mode: "smtp",
      configured: true,
      send: (message) => sendViaSmtp(smtp, message),
    };
  }

  if (hosted) {
    let warned = false;
    return {
      mode: "unconfigured",
      configured: false,
      async send() {
        if (!warned) {
          warned = true;
          console.warn(
            "[MAIL] Scheduled letter reminders are waiting for RESEND_API_KEY or SMTP_HOST configuration.",
          );
        }
        return { delivered: false, skipped: true, mode: "unconfigured" };
      },
    };
  }

  const outboxDir = opts.outboxDir ?? (isTest ? null : env.MAIL_OUTBOX_DIR || DEFAULT_OUTBOX);
  return {
    mode: "outbox",
    configured: false,
    async send(message, meta = {}) {
      if (!outboxDir) {
        return { delivered: true, mode: "memory", link: message.link };
      }
      const saved = await writeToLocalOutbox(outboxDir, meta.letterId, message);
      console.log(
        `[MAIL] Scheduled letter ready for ${message.to} -> ${message.link} (preview saved: ${saved.previewPath})`,
      );
      return saved;
    },
  };
}
