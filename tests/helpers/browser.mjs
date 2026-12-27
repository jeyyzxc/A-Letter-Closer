import { chromium } from "playwright";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { once } from "node:events";

export async function openBrowser() {
  const executablePath = [
    process.env.CHROME,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "/usr/bin/chromium",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ].find((file) => file && existsSync(file));
  return chromium.launch({ executablePath });
}
export async function withServer(db, fn) {
  // A shell configured for Supabase must never make these UI tests use it.
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      ([k]) =>
        !/^(DATABASE_URL$|SUPABASE_|VERCEL|DB$|ADMIN_DATABASE_URL$|BACKUP_|CRON_SECRET$)/i.test(
          k,
        ),
    ),
  );
  const server = spawn(
    process.execPath,
    [fileURLToPath(new URL("../../server/index.mjs", import.meta.url))],
    { env: { ...env, NODE_ENV: "test", PORT: "0", DB: db } },
  );
  const ready = new Promise((resolve, reject) => {
    server.stdout.once("data", (chunk) =>
      resolve(chunk.toString().trim().split(" ").at(-1)),
    );
    server.once("error", reject);
    server.once("exit", (status) =>
      reject(new Error("Test server exited with " + status)),
    );
  });
  server.stderr.pipe(process.stderr);
  try {
    const base = await ready;
    await fn(base + "/");
  } finally {
    if (server.pid && server.exitCode === null && !server.signalCode) {
      const stopped = once(server, "exit");
      server.kill();
      await stopped;
    }
  }
}
export async function withTestSite(fn) {
  await withServer(":memory:", async (base) => {
    const browser = await openBrowser();
    try {
      await fn(browser, base);
    } finally {
      await browser.close();
    }
  });
}
export const button = (p, name) => p.getByRole("button", { name, exact: true });
export const click = (p, name) => button(p, name).click();
export async function openMenu(p) {
  if (await button(p, "Menu").isVisible()) await click(p, "Menu");
}
export async function account(p, email, action = "Create account") {
  const pass = "Synthetic#Letter2026!";
  const address = email.includes("@") ? email : email + "@example.com";
  if (action === "Create account") {
    const form = p.locator("form.auth-letter-card");
    await form.waitFor();
    const register = form.getByRole("link", { name: "Create account" });
    if (await register.count()) await register.click();
    await form.locator("[name=confirmPassword]").waitFor();
  }
  await p.locator("[name=email]").fill(address);
  await p.locator("[name=password]").fill(pass);
  if (action === "Create account") {
    await p.locator("[name=confirmPassword]").fill(pass);
    const terms = p.locator("[name=acceptedTerms]");
    if (!(await terms.isChecked())) await terms.check();
  }
  await p
    .locator("form")
    .getByRole("button", { name: action, exact: true })
    .click();
}
