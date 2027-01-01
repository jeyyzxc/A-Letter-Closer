import React, { useEffect, useRef, useState } from "react";
import {
  CalendarPlus,
  Camera,
  Check,
  Clock3,
  Copy,
  Eye,
  Feather,
  Gift,
  KeyRound,
  Link2,
  Link2Off,
  Lock,
  MailOpen,
  PenLine,
  Trash2,
  Mic,
} from "lucide-react";
import { Envelope } from "../components/Art";
import {
  CalendarReminderActions,
  showDate,
  useClock,
} from "./CalendarUi";
import { formatSealedDateTime } from "../utils/calendarReminder";
import {
  Alert,
  Confirm,
  StationeryDialog,
  WriteMyselfIcon,
  WriteSomeoneIcon,
  useAction,
} from "../components/ui";
import { useToast } from "../components/Toast";
import { api, go, primeRouteCache } from "../api/client";
import "../styles/workspace.css";
import "../styles/letters.css";

const filters = [
  {
    value: "all",
    label: "All",
    empty: "Your desk is quiet for now",
    emptySub:
      "Start a keepsake for someone dear, write a quiet note for your future self, or open a shared letter.",
  },
  {
    value: "sent",
    label: "Sent",
    empty: "No sent letters yet",
    emptySub:
      "Letters you share by link or QR code—and notes sealed for your future self—will live right here.",
  },
  {
    value: "draft",
    label: "Drafts",
    empty: "No drafts yet",
    emptySub: "Letters you start and leave unfinished will wait right here.",
  },
  {
    value: "received",
    label: "Received",
    empty: "No received letters yet",
    emptySub:
      "Shared letters you open from friends or loved ones will be saved right here automatically.",
  },
];

const statusLabels = {
  draft: "Draft",
  private: "Sealed",
  shared: "Shared",
  received: "Received",
};

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

function letterTitle(letter, now) {
  if (letter.received) {
    if (letter.sender?.trim()) return `From ${letter.sender.trim()}`;
    if (letter.to?.trim()) return `For ${letter.to.trim()}`;
    return "Received letter";
  }
  if (letter.opensAt)
    return letter.opensAt <= now ? "Ready to open" : "To my future self";
  if (letter.kind === "self") return "To myself";
  return letter.to?.trim() ? `To ${letter.to.trim()}` : "Untitled letter";
}

function LetterIndicators({ letter }) {
  const hasIndicators = Boolean(
    letter.opensAt ||
      letter.hasGifts ||
      letter.hasPhotos ||
      letter.hasAudio ||
      letter.hasPs,
  );
  if (!hasIndicators) return null;
  return (
    <>
      <span className="letter-meta-dot" aria-hidden="true">
        ·
      </span>
      <span className="letter-indicators">
        {letter.opensAt && (
          <span className="letter-ind" title="Scheduled delivery">
            <Clock3 aria-label="Scheduled delivery" role="img" />
          </span>
        )}
        {letter.hasGifts && (
          <span className="letter-ind" title="Includes keepsake gifts">
            <Gift aria-label="Includes keepsake gifts" role="img" />
          </span>
        )}
        {letter.hasPhotos && (
          <span className="letter-ind" title="Includes photos">
            <Camera aria-label="Includes photos" role="img" />
          </span>
        )}
        {letter.hasAudio && (
          <span className="letter-ind" title="Includes audio">
            <Mic aria-label="Includes audio" role="img" />
          </span>
        )}
        {letter.hasPs && (
          <span className="letter-ind" title="Includes hidden P.S.">
            <KeyRound aria-label="Includes hidden P.S." role="img" />
          </span>
        )}
      </span>
    </>
  );
}

function LetterMeta({ letter, now }) {
  if (letter.received) {
    const opened = letter.lastOpenedAt || letter.firstOpenedAt || letter.updated;
    const recipient = letter.to?.trim();
    const showRecipient = Boolean(letter.sender?.trim() && recipient);
    return (
      <div className="letter-meta">
        <span className="letter-status is-received">
          <MailOpen aria-hidden="true" />
          {statusLabels.received}
        </span>
        {showRecipient && (
          <>
            <span className="letter-recipient-sub" dir="auto">
              For {recipient}
            </span>
            <span className="letter-meta-dot" aria-hidden="true">
              ·
            </span>
          </>
        )}
        <time dateTime={new Date(opened).toISOString()} title={showDate(opened)}>
          Opened {dateFormat.format(opened)}
        </time>
        <LetterIndicators letter={letter} />
      </div>
    );
  }
  const date = letter.opensAt || letter.updated;
  const label =
    letter.status === "private" && !letter.opensAt
      ? "Private"
      : statusLabels[letter.status];
  return (
    <div className="letter-meta">
      <span className={`letter-status is-${letter.status}`}>
        {letter.status === "private" && <Lock aria-hidden="true" />}
        {label}
      </span>
      <time dateTime={new Date(date).toISOString()} title={showDate(date)}>
        {letter.opensAt && (date > now ? "Until " : "Since ")}
        {dateFormat.format(date)}
      </time>
      <LetterIndicators letter={letter} />
    </div>
  );
}

function LetterCard({ letter, now, busy, edit, request, onCalendar }) {
  const title = letterTitle(letter, now);
  if (letter.received) {
    return (
      <li className="item letter-card is-received">
        <div className="mini-envelope-stage" aria-hidden="true">
          <span className="mini-envelope">
            <Envelope d={letter} />
          </span>
        </div>
        <div className="item-info">
          <h2 dir="auto" title={title}>
            {title}
          </h2>
          <LetterMeta letter={letter} now={now} />
        </div>
        <div className="letter-actions" role="group" aria-label={title}>
          <button
            type="button"
            className="stationery-button is-compact is-primary-outline letter-view"
            disabled={busy}
            onClick={() => go("read/" + letter.shareToken)}
          >
            <MailOpen aria-hidden="true" />
            <span>Open letter</span>
          </button>
          <button
            type="button"
            className="stationery-button is-compact is-remove letter-remove"
            disabled={busy}
            aria-label={`Remove ${title}`}
            title={`Remove ${title} from Received`}
            onClick={() => request("remove-received", letter)}
          >
            <Trash2 aria-hidden="true" />
            <span>Remove</span>
          </button>
        </div>
      </li>
    );
  }

  const draft = letter.status === "draft";
  const shared = letter.status === "shared";
  const sealedFuture = Boolean(
    letter.status === "private" &&
      letter.opensAt &&
      letter.opensAt > now &&
      letter.shareToken,
  );
  return (
    <li className={`item letter-card is-${letter.status}`}>
      <div className="mini-envelope-stage" aria-hidden="true">
        <span className="mini-envelope">
          <Envelope d={letter} />
        </span>
      </div>
      <div className="item-info">
        <h2 dir="auto" title={title}>
          {title}
        </h2>
        <LetterMeta letter={letter} now={now} />
      </div>
      <div className="letter-actions" role="group" aria-label={title}>
        {sealedFuture && (
          <button
            type="button"
            className="stationery-button is-compact letter-cal"
            disabled={busy}
            onClick={() => onCalendar(letter)}
          >
            <CalendarPlus aria-hidden="true" />
            <span>Add to Calendar</span>
          </button>
        )}
        {!draft && (
          <button
            type="button"
            className="stationery-button is-compact is-primary-outline letter-view"
            disabled={busy}
            onClick={() => go("preview/" + letter.id)}
          >
            {shared ? (
              <Link2 aria-hidden="true" />
            ) : (
              <Eye aria-hidden="true" />
            )}
            <span>{shared ? "Open / Share" : "View"}</span>
          </button>
        )}
        {!letter.opensAt && (
          <button
            type="button"
            className={`stationery-button is-compact letter-edit${draft ? " is-primary-outline" : ""}`}
            disabled={busy}
            onClick={() => edit(letter)}
          >
            <PenLine aria-hidden="true" />
            <span>{draft ? "Edit draft" : "Edit"}</span>
          </button>
        )}
        {shared && (
          <button
            type="button"
            className="stationery-button is-compact letter-revoke"
            disabled={busy}
            aria-label="Revoke link"
            title="Revoke link"
            onClick={() => request("revoke", letter)}
          >
            <Link2Off aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          className="stationery-button is-compact is-remove letter-remove"
          disabled={busy}
          aria-label={`Remove ${title}`}
          title={`Remove ${title}`}
          onClick={() => request("delete", letter)}
        >
          <Trash2 aria-hidden="true" />
          <span>Remove</span>
        </button>
      </div>
    </li>
  );
}

function EmptyCollection({ filterValue, heading, subtitle, busy, start }) {
  return (
    <div className="collection-empty">
      <div className="empty-stationery" aria-hidden="true">
        <Envelope
          d={{ envelope: "Ivory", seal: "Bordeaux", sealDesign: "Heart" }}
        />
      </div>
      <h2>{heading}</h2>
      {subtitle && <p className="collection-empty-sub">{subtitle}</p>}
      {filterValue !== "received" && (
        <div className="empty-actions">
          <button
            type="button"
            className="stationery-button primary"
            disabled={busy}
            onClick={() => start("someone")}
          >
            <WriteSomeoneIcon />
            <span>Write to someone</span>
          </button>
          <button
            type="button"
            className="stationery-button"
            disabled={busy}
            onClick={() => start("self")}
          >
            <WriteMyselfIcon />
            <span>Write to myself</span>
          </button>
        </div>
      )}
    </div>
  );
}

function LetterConfirmation({ pending, cancel, accept }) {
  const { action, title, letter } = pending;
  const prompts = {
    delete: {
      title: `Remove “${title}”?`,
      confirm: "Remove letter",
      note:
        letter.status === "shared"
          ? "The letter, files and share link will be gone for good."
          : "The letter and its files will be permanently deleted.",
    },
    "remove-received": {
      title: `Remove “${title}”?`,
      confirm: "Remove from Received",
      note: "This only removes the letter from your Received list. The sender’s original letter will not be affected.",
    },
    edit: {
      title: `Edit “${title}”?`,
      confirm: "Revoke & edit",
      note: "Editing revokes the current link and QR code. You can share a new link when you’re ready.",
    },
    revoke: {
      title: "Revoke this link?",
      confirm: "Revoke link",
      note: "The link and QR code will stop working. Your letter will return to Drafts.",
    },
  };
  const prompt = prompts[action];
  return (
    <Confirm
      danger={action !== "edit"}
      title={prompt.title}
      confirm={prompt.confirm}
      cancel={cancel}
      accept={accept}
    >
      {prompt.note}
    </Confirm>
  );
}

function DeskBackupModal({ desk, onClose, onRestored }) {
  const [codeInput, setCodeInput] = useState("");
  const [copied, setCopied] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const copyTimer = useRef(0);
  const toast = useToast();

  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  async function handleCopy() {
    if (!desk?.code) return;
    try {
      await navigator.clipboard.writeText(desk.code);
      setCopied(true);
      window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopied(false), 2000);
      toast.success("Desk code copied.");
    } catch {
      toast.error("Could not copy automatically. Select and copy your code.");
    }
  }

  async function handleRestore(e) {
    e.preventDefault();
    const raw = codeInput.trim();
    if (!raw || restoring) return;
    setErrorMsg("");
    setStatusMsg("");
    setRestoring(true);
    try {
      const result = await api("desk-restore", { code: raw });
      if (result.alreadyActive) {
        setStatusMsg("This desk is already active in this browser.");
        return;
      }
      toast.success("Desk restored.");
      onRestored(result.desk);
      onClose();
    } catch (err) {
      setErrorMsg(
        err?.message || "We couldn’t find a desk with that code.",
      );
    } finally {
      setRestoring(false);
    }
  }

  return (
    <StationeryDialog
      title="Backup desk"
      cancel={onClose}
      className="desk-backup-dialog"
    >
      <div className="desk-modal-section">
        <span className="desk-modal-label">Your Desk Code</span>
        <div className="desk-code-row">
          <code
            className="desk-code-value"
            aria-label="Your Desk Code"
            tabIndex={0}
          >
            {desk?.code || "—"}
          </code>
          <button
            type="button"
            className="stationery-button is-compact desk-copy-btn"
            disabled={!desk?.code}
            onClick={handleCopy}
          >
            {copied ? (
              <Check aria-hidden="true" />
            ) : (
              <Copy aria-hidden="true" />
            )}
            <span>{copied ? "Copied" : "Copy code"}</span>
          </button>
        </div>
        <p className="desk-modal-note">
          Keep this code private. You’ll need it to restore your desk on another
          device or after clearing cookies.
        </p>
      </div>

      <hr className="desk-modal-rule" />

      <form
        className="desk-modal-section"
        onSubmit={handleRestore}
        noValidate
      >
        <label className="desk-modal-label" htmlFor="restore-desk-code">
          Restore a desk
        </label>
        <div className="desk-restore-row">
          <input
            id="restore-desk-code"
            type="text"
            className="desk-restore-input"
            placeholder="ALC-7K92-M4PX"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={20}
            value={codeInput}
            aria-invalid={Boolean(errorMsg)}
            aria-describedby={
              errorMsg
                ? "desk-restore-error"
                : statusMsg
                  ? "desk-restore-status"
                  : undefined
            }
            onChange={(e) => {
              setCodeInput(e.target.value.toUpperCase());
              if (errorMsg) setErrorMsg("");
              if (statusMsg) setStatusMsg("");
            }}
          />
          <button
            type="submit"
            className="stationery-button primary is-compact desk-restore-btn"
            disabled={!codeInput.trim() || restoring}
          >
            {restoring ? "Restoring…" : "Restore"}
          </button>
        </div>
        {errorMsg && (
          <p
            id="desk-restore-error"
            className="desk-modal-feedback is-error"
            role="alert"
          >
            {errorMsg}
          </p>
        )}
        {statusMsg && (
          <p
            id="desk-restore-status"
            className="desk-modal-feedback is-ok"
            role="status"
          >
            {statusMsg}
          </p>
        )}
      </form>
    </StationeryDialog>
  );
}

export function Collection({ initial, desk, onDeskChange, start }) {
  const initialOwned = Array.isArray(initial)
    ? initial
    : Array.isArray(initial?.letters)
      ? initial.letters
      : [];
  const initialReceived = Array.isArray(initial?.received)
    ? initial.received
    : [];

  const [owned, setOwned] = useState(initialOwned);
  const [received, setReceived] = useState(initialReceived);
  const [filter, setFilter] = useState(filters[0]);
  const [pending, setPending] = useState(null);
  const [backupOpen, setBackupOpen] = useState(false);
  const [calendarLetter, setCalendarLetter] = useState(null);
  const activeFilter = useRef(null);
  const toast = useToast();
  const { run, error, clearError, busy } = useAction({
    onSystemError: (msg) => toast.error(msg),
  });

  useEffect(() => {
    setOwned(
      Array.isArray(initial)
        ? initial
        : Array.isArray(initial?.letters)
          ? initial.letters
          : [],
    );
    setReceived(Array.isArray(initial?.received) ? initial.received : []);
  }, [initial]);

  const now = useClock(owned.map((letter) => letter.opensAt));
  const ready = owned.filter((letter) => letter.opensAt && letter.opensAt <= now);

  const sentItems = owned.filter(
    (letter) => letter.status === "shared" || letter.status === "private",
  );
  const draftItems = owned.filter((letter) => letter.status === "draft");
  const allItems = [...owned, ...received].sort(
    (a, b) =>
      Number(b.lastOpenedAt || b.updated || 0) -
      Number(a.lastOpenedAt || a.updated || 0),
  );

  const counts = {
    all: allItems.length,
    sent: sentItems.length,
    draft: draftItems.length,
    received: received.length,
  };

  const shown =
    filter.value === "all"
      ? allItems
      : filter.value === "sent"
        ? sentItems
        : filter.value === "draft"
          ? draftItems
          : received;

  function request(action, letter) {
    setPending({ action, letter, title: letterTitle(letter, now) });
  }

  function edit(letter) {
    if (letter.status === "shared") {
      request("edit", letter);
      return;
    }
    run(async () => {
      if (letter.status === "private") {
        await api("edit", { id: letter.id, updated: letter.updated });
      }
      go("write/" + letter.id);
    });
  }

  function confirm() {
    const { action, letter } = pending;
    setPending(null);
    const prevOwned = owned;
    const prevReceived = received;
    const prevFilter = filter;

    if (action === "remove-received") {
      const nextReceived = prevReceived.filter(
        (item) =>
          item.receivedId !== letter.receivedId && item.id !== letter.id,
      );
      setReceived(nextReceived);
      primeRouteCache("letters", { letters: prevOwned, received: nextReceived });
      requestAnimationFrame(() =>
        activeFilter.current?.focus({ preventScroll: true }),
      );
      run(async () => {
        try {
          await api("remove-received", { id: letter.receivedId || letter.id });
          toast.success("Removed from Received.");
        } catch (err) {
          setReceived(prevReceived);
          primeRouteCache("letters", {
            letters: prevOwned,
            received: prevReceived,
          });
          throw err;
        }
      });
      return;
    }

    if (action === "delete") {
      const { id, updated } = letter;
      const nextOwned = prevOwned.filter((item) => item.id !== id);
      setOwned(nextOwned);
      primeRouteCache("letters", { letters: nextOwned, received: prevReceived });
      requestAnimationFrame(() =>
        activeFilter.current?.focus({ preventScroll: true }),
      );
      run(async () => {
        try {
          await api("delete", { id, updated, confirmDelete: true });
          toast.success("Letter removed.");
        } catch (err) {
          setOwned(prevOwned);
          primeRouteCache("letters", {
            letters: prevOwned,
            received: prevReceived,
          });
          throw err;
        }
      });
      return;
    }

    const { id, updated } = letter;
    if (action !== "edit") {
      const optimisticOwned = [
        { ...letter, status: "draft", shareToken: null },
        ...prevOwned.filter((item) => item.id !== id),
      ];
      setOwned(optimisticOwned);
      setFilter(filters[2]); // Drafts
      primeRouteCache("letters", {
        letters: optimisticOwned,
        received: prevReceived,
      });
      requestAnimationFrame(() =>
        activeFilter.current?.focus({ preventScroll: true }),
      );
    }
    run(async () => {
      try {
        const draft = await api("revoke", { id, updated });
        if (action === "edit") {
          go("write/" + id);
          return;
        }
        setOwned((current) => {
          const synced = current.map((item) =>
            item.id === id
              ? { ...item, status: draft.status, updated: draft.updated, shareToken: null }
              : item,
          );
          primeRouteCache("letters", {
            letters: synced,
            received: prevReceived,
          });
          return synced;
        });
        toast.success("Link revoked. Your letter is back in Drafts.");
      } catch (err) {
        if (action !== "edit") {
          setOwned(prevOwned);
          setFilter(prevFilter);
          primeRouteCache("letters", {
            letters: prevOwned,
            received: prevReceived,
          });
        }
        throw err;
      }
    });
  }

  return (
    <section className="collection">
      <div className="collection-top">
        <div>
          <h1>My Letters</h1>
        </div>
        <div className="collection-top-actions">
          <button
            type="button"
            className="stationery-button desk-backup-trigger"
            onClick={() => setBackupOpen(true)}
          >
            <KeyRound aria-hidden="true" />
            <span>Backup desk</span>
          </button>
          <a href="#create" className="stationery-button primary">
            <Feather aria-hidden="true" />
            <span>Write a letter</span>
          </a>
        </div>
      </div>

      <div className="filters" aria-label="Show letters" role="group">
        {filters.map((tab) => (
          <button
            key={tab.value}
            type="button"
            ref={filter === tab ? activeFilter : null}
            className="stationery-button is-quiet"
            aria-pressed={filter === tab}
            aria-label={tab.label}
            aria-describedby={`count-${tab.value}`}
            onClick={() => setFilter(tab)}
          >
            <span>{tab.label}</span>
            <span className="filter-count" id={`count-${tab.value}`}>
              {counts[tab.value]}
            </span>
          </button>
        ))}
      </div>

      <Alert error={error} onDismiss={clearError} />

      {!!ready.length && (
        <div role="status" className="letter-reminder">
          <MailOpen aria-hidden="true" />
          <span>
            {ready.length === 1
              ? "A letter from your past self is ready to open."
              : ready.length + " letters from your past self are ready to open."}
          </span>
          <button
            type="button"
            className="stationery-button is-compact"
            onClick={() => go("preview/" + ready[0].id)}
          >
            View letter
          </button>
        </div>
      )}

      {shown.length ? (
        <ul className="letter-list">
          {shown.map((letter) => (
            <LetterCard
              key={letter.received ? `rx-${letter.receivedId}` : letter.id}
              {...{
                letter,
                now,
                busy,
                edit,
                request,
                onCalendar: setCalendarLetter,
              }}
            />
          ))}
        </ul>
      ) : (
        <EmptyCollection
          filterValue={filter.value}
          heading={filter.empty}
          subtitle={filter.emptySub}
          busy={busy}
          start={(kind) => run(() => start(kind))}
        />
      )}

      {pending && (
        <LetterConfirmation
          pending={pending}
          cancel={() => setPending(null)}
          accept={confirm}
        />
      )}

      {backupOpen && (
        <DeskBackupModal
          desk={desk}
          onClose={() => setBackupOpen(false)}
          onRestored={(nextDesk) => onDeskChange?.(nextDesk)}
        />
      )}

      {calendarLetter && (
        <StationeryDialog
          title="Add to Calendar"
          cancel={() => setCalendarLetter(null)}
          className="tc-cal-dialog"
        >
          <p className="tc-cal-dialog-sub">
            Sealed until{" "}
            <strong>
              {formatSealedDateTime(calendarLetter.openAt || calendarLetter.opensAt)}
            </strong>
          </p>
          <CalendarReminderActions
            openAt={calendarLetter.openAt || calendarLetter.opensAt}
            token={calendarLetter.shareToken}
            title="For myself"
            compact
          />
        </StationeryDialog>
      )}
    </section>
  );
}
