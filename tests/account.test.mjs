import assert from "node:assert/strict";
import { scryptSync } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { local } from "../server/local.mjs";
import { token } from "../server/common.mjs";
import { digest } from "../server/postgres.mjs";
import {
  openBrowser,
  withServer,
  button,
  click,
  openMenu,
} from "./helpers/browser.mjs";

const dir = await mkdtemp(join(tmpdir(), "alc-account-"));
const file = join(dir, "test.sqlite");
const axe = await readFile("node_modules/axe-core/axe.min.js", "utf8");
const owner = "writer@example.com";
const oldPassword = "Previous#Password2026";
const newPassword = "A#NewPassword2027";
const oldSalt = token();
const errors = [];

// Exercise an existing s2 account and two already-authenticated passwordless
// profiles without requiring a live identity provider or touching user data.
const profiles = ["create@example.com", "remove@example.com"].map((email) => ({
  email,
  session: token(),
}));
async function seed() {
  const store = local(file);
  try {
    await store.tx({}, ({ run }) => {
      run(
        "INSERT INTO users(name, salt, password) VALUES(?,?,?)",
        owner,
        "s2:" + oldSalt,
        scryptSync(oldPassword, oldSalt, 64, { N: 16384, r: 8, p: 2 }),
      );
      for (const { email, session } of profiles) {
        run("INSERT INTO users(name,salt) VALUES(?,?)", email, token());
        run(
          "INSERT INTO sessions VALUES(?,?,?)",
          digest(session),
          email,
          Date.now() + 600000,
        );
      }
    });
  } finally {
    store.close();
  }
}

const field = (p, name) => p.getByLabel(name, { exact: true });
const visible = (p, text) => p.getByText(text, { exact: true }).waitFor();
async function audit(p) {
  if (!(await p.evaluate(() => !!window.axe))) await p.evaluate(axe);
  const issues = await p.evaluate(async () => {
    const { violations } = await window.axe.run({
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] },
    });
    return violations.map(({ id, nodes }) => [id, nodes[0].target]);
  });
  assert.deepEqual(issues, []);
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
}

try {
  await seed();
  await withServer(file, async (base) => {
    const browser = await openBrowser();
    const page = async (width, profile) => {
      const p = await browser.newPage({
        viewport: { width, height: 820 },
        reducedMotion: "reduce",
        isMobile: width < 600,
        hasTouch: width < 600,
      });
      p.setDefaultTimeout(8000);
      p.on("pageerror", (e) => errors.push(e.message));
      if (profile)
        await p
          .context()
          .addCookies([{ name: "alc", value: profile.session, url: base }]);
      await p.goto(base + "#account");
      return p;
    };
    const post = async (p, action, data, status) => {
      const r = await p.request.post(base + "api/" + action, {
        data,
        headers: { "X-Letter": "1" },
      });
      assert.equal(r.status(), status, action);
      return r.json();
    };
    async function login(p, email, password) {
      await p.waitForURL(base + "#login/account");
      await p.locator("[name=email]").fill(email);
      await p.locator("[name=password]").fill(password);
      await click(p.locator("form"), "Sign in");
      await p.getByRole("heading", { name: "Password", exact: true }).waitFor();
      await visible(p.locator("#main"), email);
    }
    try {
      const p = await page(1366);
      await post(p, "password", {}, 401);
      await login(p, owner, oldPassword);
      // Confirm calm single-column editorial structure with zero SaaS bloat
      await p.getByRole("heading", { name: "Account", exact: true }).waitFor();
      await visible(p, "At least 8 characters.");
      assert.equal(await p.locator(".account-overview, .privacy-card, .security-strength").count(), 0);
      assert.equal(await p.getByText("Danger zone").count(), 0);
      assert.equal(await p.getByText("Privacy & storage").count(), 0);
      assert.equal(await p.getByText("Sign-in method").count(), 0);
      assert.equal(await p.getByRole("link", { name: "Back to My Letters" }).count(), 0);
      assert.equal(
        await p.locator("header.header").getByRole("button", { name: "Sign out" }).count(),
        0,
      );
      await p.locator("main").getByRole("button", { name: "Sign out", exact: true }).waitFor();
      await p.locator("main").getByRole("button", { name: "Back", exact: true }).click();
      await p.locator(".collection").waitFor();
      assert.equal(await p.locator(".collection details").count(), 0);
      await p
        .locator("header.header")
        .getByRole("button", { name: "My Account", exact: true })
        .press("Enter");
      await p
        .getByRole("menuitem", { name: "Account settings", exact: true })
        .click();
      await p.getByRole("heading", { name: "Password", exact: true }).waitFor();
      // Back returns cleanly to the prior in-app route (#letters)
      await p.locator("main").getByRole("button", { name: "Back", exact: true }).click();
      await p.locator(".collection").waitFor();
      await p
        .locator("header.header")
        .getByRole("button", { name: "My Account", exact: true })
        .press("Enter");
      await p
        .getByRole("menuitem", { name: "Account settings", exact: true })
        .click();
      await p.getByRole("heading", { name: "Password", exact: true }).waitFor();
      await audit(p);
      const current = field(p, "Current password");
      const next = field(p, "New password");
      const confirm = field(p, "Confirm new password");
      await current.fill(oldPassword);
      await next.fill("Aa1!");
      assert.equal(await p.getByRole("alert").count(), 0);
      await confirm.fill("Aa1!");
      await visible(p, "Password must be at least 8 characters.");
      await next.fill(oldPassword);
      await visible(p, "Choose a password different from your current one.");
      await next.fill(newPassword);
      await click(p, "Update password");
      await visible(p, "Passwords do not match.");
      assert(await confirm.evaluate((el) => el === document.activeElement));
      await confirm.fill(newPassword);
      assert.equal(await p.getByRole("alert").count(), 0);
      for (const [input, label] of [
        [current, "current password"],
        [next, "new password"],
        [confirm, "password confirmation"],
      ]) {
        await button(p, "Show " + label).press("Enter");
        assert.equal(await input.getAttribute("type"), "text");
        await click(p, "Hide " + label);
        assert.equal(await input.getAttribute("type"), "password");
      }
      await current.fill("Incorrect#Password2026");
      await click(p, "Update password");
      await visible(p, "Your current password is incorrect.");
      await audit(p);
      await current.fill(oldPassword);
      await p.route("**/api/password", (route) => route.abort(), { times: 1 });
      await click(p, "Update password");
      await visible(p, "Connection error. Please try again.");
      await click(p, "Update password");
      await visible(p, "Password updated");
      assert.equal(await field(p, "New password").inputValue(), "");
      await click(p, "Sign out");
      await button(p, "Write to someone").waitFor();
      await p.goto(base + "#account");
      await login(p, owner, newPassword);
      console.log(
        "Legacy login, account navigation, password validation, network retry, update and re-login passed.",
      );

      const create = await page(390, profiles[0]);
      await visible(create, "Create a password");
      assert.equal(await field(create, "Current password").count(), 0);
      await audit(create);
      const account = profiles[0].email;
      const payload = { account, newPassword, confirmPassword: newPassword };
      const invalid = await post(
        create,
        "password",
        { ...payload, newPassword: "Aa1!" },
        400,
      );
      assert.equal(invalid.field, "newPassword");
      await field(create, "New password").fill(newPassword);
      await field(create, "Confirm new password").fill(newPassword);
      await click(create, "Create password");
      await visible(create, "Password created");
      await create.getByRole("heading", { name: "Password", exact: true }).waitFor();
      await field(create, "Current password").waitFor();
      await post(create, "password", payload, 409);
      await post(
        create,
        "delete-account",
        { account, confirmDelete: true, confirmation: "DELETE" },
        400,
      );
      await button(create, "Sign out").waitFor();
      await click(create, "Sign out");
      await button(create, "Write to someone").waitFor();
      await create.goto(base + "#account");
      await login(create, account, newPassword);

      const remove = await page(320, profiles[1]);
      await visible(remove, "Create a password");
      const deletion = {
        account: profiles[1].email,
        confirmDelete: true,
        confirmation: "delete",
      };
      await post(remove, "delete-account", deletion, 400);
      await click(remove, "Delete account");
      const dialog = remove.getByRole("dialog");
      await dialog.waitFor();
      await audit(remove);
      await remove.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden" });
      assert(
        await button(remove, "Delete account").evaluate(
          (el) => el === document.activeElement,
        ),
      );
      await click(remove, "Delete account");
      const verify = field(dialog, "Type DELETE to confirm");
      const final = button(dialog, "Permanently delete account");
      for (const value of ["", "delete", "DELETE ", "DELETE"]) {
        await verify.fill(value);
        assert.equal(await final.isEnabled(), value === "DELETE");
      }
      await final.click();
      await button(remove, "Write to someone").waitFor();
      await post(remove, "account", {}, 401);
      assert.deepEqual(errors, []);
      console.log(
        "Password creation, sign-in, protected deletion, keyboard, mobile and accessibility checks passed.",
      );
    } finally {
      await browser.close();
    }
  });
  const store = local(file);
  try {
    await store.tx({}, ({ all }) => {
      const users = all("SELECT * FROM users");
      assert.equal(users.length, 2);
      assert.equal(users.find((u) => u.name === owner).salt, "s2:" + oldSalt);
      assert.notEqual(users[0].password_salt, users[1].password_salt);
      assert.notDeepEqual(users[0].password, users[1].password);
    });
  } finally {
    store.close();
  }
} finally {
  await rm(dir, { recursive: true, force: true, maxRetries: 3 });
}
