import React, { useState } from "react";
import {
  Lock,
  Link2,
  PenLine,
  Trash2,
  Unlink,
  ArrowRight,
  Feather,
  Heart,
  MailOpen,
  Mail,
  BookHeart,
} from "lucide-react";
import { showDate, useClock } from "./Schedule";
import { Reveal } from "./Opening";
import {
  Alert,
  Confirm,
  WriteMyselfIcon,
  WriteSomeoneIcon,
  useAction,
} from "../components/ui";
import { api, go } from "../api/client";

const categories = {
  all: ["All letters", BookHeart],
  draft: ["Drafts", PenLine],
  private: ["Private", Lock],
  shared: ["Shared", Link2],
};
const dateFormat = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  year: "numeric",
});
export function Collection({ initial, owner, start }) {
  const [letters, setLetters] = useState(initial);
  const [filter, setFilter] = useState("all");
  const [pending, setPending] = useState(null);
  const [notice, setNotice] = useState("");
  const { run, error, busy } = useAction();
  const now = useClock(letters.map((l) => l.opensAt));
  const ready = letters.filter((l) => l.opensAt && l.opensAt <= now);
  const shown = letters.filter((l) => filter === "all" || filter === l.status);
  const deleting = pending?.action === "delete";
  function confirm() {
    const { action, letter } = pending;
    setPending(null);
    setNotice("");
    run(async () => {
      await api(action, {
        id: letter.id,
        updated: letter.updated,
        confirmDelete: deleting,
      });
      setLetters(await api("list"));
      setFilter("all");
      setNotice(
        deleting
          ? "Letter deleted."
          : "Link revoked. Your letter is back in Drafts.",
      );
    });
  }
  return (
    <section className="collection">
      <div className="collection-top">
        <div>
          <h1>My Letters</h1>
          <p>
            Signed in as <strong>{owner}</strong>
          </p>
        </div>
        <a href="#" className="button primary">
          <Feather />
          Write a letter
        </a>
      </div>
      <div className="filters" aria-label="Show letters" role="group">
        {Object.entries(categories).map(([value, [title, Icon]]) => (
          <button
            key={value}
            aria-pressed={value === filter}
            onClick={() => {
              setFilter(value);
              setNotice("");
            }}
          >
            <Icon />
            {title}
          </button>
        ))}
      </div>
      <Alert error={error} />
      {!!ready.length && (
        <p role="status" className="notice">
          <MailOpen />
          {ready.length === 1
            ? "A letter from your past self is ready to open."
            : ready.length + " letters from your past self are ready to open."}
          <button
            className="text-link"
            onClick={() => go("preview/" + ready[0].id)}
          >
            View letter
          </button>
        </p>
      )}
      {notice && (
        <div className="notice" role="status">
          {notice}
        </div>
      )}
      {!shown.length && (
        <div className="empty">
          <MailOpen className="feature-icon" />
          <h2>
            {!letters.length
              ? "You haven’t written any letters yet."
              : "No " +
                (filter === "draft" ? "drafts" : filter + " letters") +
                " yet."}
          </h2>
          <div className="row">
            <button
              disabled={busy}
              className="primary cta-btn cta-someone"
              onClick={() => run(() => start("someone"))}
            >
              <WriteSomeoneIcon />
              <span>Write to someone</span>
              <ArrowRight className="cta-arrow" aria-hidden="true" />
            </button>
            <button
              className="cta-btn cta-self"
              disabled={busy}
              onClick={() => run(() => start("self"))}
            >
              <WriteMyselfIcon />
              <span>Write to myself</span>
            </button>
          </div>
        </div>
      )}
      <ul className="letter-list">
        {shown.map((l) => {
          const Icon = categories[l.status][1];
          const isDraft = l.status === "draft";
          return (
            <li key={l.id} className="item sheet">
              <span className={"mini-envelope " + l.paper}>
                <Mail />
                <Heart fill="currentColor" />
              </span>
              <div className="item-info">
                <h2>
                  {l.opensAt
                    ? l.opensAt <= now
                      ? "Ready to open"
                      : "To my future self"
                    : l.kind === "self"
                      ? "To myself"
                      : l.to.trim()
                        ? "To " + l.to
                        : "Untitled letter"}
                </h2>
                <div>
                  <Icon />
                  {isDraft ? "Draft" : categories[l.status][0]} <span>·</span>{" "}
                  {l.opensAt
                    ? (l.opensAt <= now ? "Ready since " : "Sealed until ") +
                      showDate(l.opensAt)
                    : dateFormat.format(l.updated)}
                </div>
              </div>
              <div className="row">
                <button
                  disabled={busy}
                  onClick={() => go((isDraft ? "write/" : "preview/") + l.id)}
                >
                  {isDraft ? "Edit draft" : "View"}
                  <ArrowRight />
                </button>
                {l.status === "shared" && (
                  <button
                    disabled={busy}
                    className="text-link"
                    onClick={() => setPending({ letter: l, action: "revoke" })}
                  >
                    <Unlink />
                    Revoke link
                  </button>
                )}
                {l.status === "private" && !l.opensAt && (
                  <button
                    className="text-link"
                    disabled={busy}
                    onClick={() =>
                      run(async () => {
                        await api("edit", { id: l.id, updated: l.updated });
                        go("write/" + l.id);
                      })
                    }
                  >
                    <PenLine />
                    Edit letter
                  </button>
                )}
                <button
                  disabled={busy}
                  className="text-link"
                  onClick={() => setPending({ letter: l, action: "delete" })}
                >
                  <Trash2 />
                  Delete
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <AccountDeletion owner={owner} />
      {pending && (
        <Confirm
          danger
          title={deleting ? "Delete this letter?" : "Revoke this link?"}
          confirm={deleting ? "Delete letter" : "Revoke link"}
          cancel={() => setPending(null)}
          accept={confirm}
        >
          {deleting
            ? "This permanently deletes your letter and disables any link to it. This can’t be undone."
            : "The old link will stop working and the letter will return to Drafts. Anyone who saved a copy can keep it."}
        </Confirm>
      )}
    </section>
  );
}

function AccountDeletion({ owner }) {
  const [confirming, confirm] = useState(false);
  const [password, change] = useState("");
  const { run, error, busy } = useAction();
  return (
    <details className="account-settings">
      <summary>Account &amp; privacy</summary>
      <p>
        Your letters and attachments stay saved until you delete them. Anyone
        with an active link can read that letter and its attachments.
      </p>
      <p>
        Deleting your account signs you out everywhere and removes every letter,
        attachment and link. Encrypted backups are kept for up to 30 days.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          confirm(true);
        }}
      >
        <label>
          Current password
          <input
            type="password"
            required
            autoComplete="current-password"
            maxLength={128}
            value={password}
            onChange={(e) => change(e.target.value)}
          />
        </label>
        <button className="text-link" disabled={busy}>
          <Trash2 />
          Delete account
        </button>
        <Alert error={error} />
      </form>
      {confirming && (
        <Confirm
          danger
          title="Delete your account?"
          confirm="Permanently delete account"
          cancel={() => confirm(false)}
          accept={() => {
            confirm(false);
            run(async () => {
              await api("delete-account", {
                account: owner,
                password,
                confirmDelete: true,
              });
              change("");
              go("");
            });
          }}
        >
          All of your letters and attachments will be deleted. Shared links will
          stop working. This can’t be undone.
        </Confirm>
      )}
    </details>
  );
}

export function Receiver({ token, design }) {
  const [error, setError] = useState(null);
  if (error) return <Unavailable shared error={error} />;
  return <Reveal token={token} design={design} onError={setError} />;
}

export function Unavailable({ error, shared, retry }) {
  return (
    <section className="empty">
      <Mail className="feature-icon" />
      <h1>
        {error.status === 404
          ? shared
            ? "This link is unavailable"
            : "Letter unavailable"
          : "Something went wrong"}
      </h1>
      <p role="alert">{error.message}</p>
      <div className="row">
        {error.status !== 404 && retry && (
          <button onClick={retry}>Try again</button>
        )}
        <a
          className="button primary"
          href={shared || error.status !== 404 ? "#" : "#letters"}
        >
          {shared || error.status !== 404 ? "Return home" : "My Letters"}
        </a>
      </div>
    </section>
  );
}
