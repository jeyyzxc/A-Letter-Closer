import React, { useRef, useState } from "react";
import {
  Camera,
  Clock3,
  Eye,
  Feather,
  Gift,
  KeyRound,
  Link2,
  Link2Off,
  Lock,
  MailOpen,
  Mic,
  PenLine,
  Trash2,
} from "lucide-react";
import { Envelope } from "../components/Art";
import { showDate, useClock } from "./Schedule";
import { Reveal } from "./Opening";
import {
  Alert,
  Confirm,
  Unavailable,
  WriteMyselfIcon,
  WriteSomeoneIcon,
  useAction,
} from "../components/ui";
import { useToast } from "../components/Toast";
import { api, go } from "../api/client";
import "../styles/letters.css";

const filters = [
  {
    value: "all",
    label: "All letters",
    empty: "You haven’t written any letters yet.",
    emptySub: "Start a keepsake for someone dear, or write a quiet note for your future self.",
  },
  {
    value: "draft",
    label: "Drafts",
    empty: "No drafts yet",
    emptySub: "Letters you start and leave unfinished will wait right here.",
  },
  {
    value: "private",
    label: "Private",
    empty: "No private letters yet",
    emptySub: "Letters written to yourself stay tucked safely in this folder.",
  },
  {
    value: "shared",
    label: "Shared",
    empty: "No shared letters yet",
    emptySub: "Once you create a link or QR card, you can copy or manage it here.",
  },
];
const statusLabels = { draft: "Draft", private: "Private", shared: "Shared" };
const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

function letterTitle(letter, now) {
  if (letter.opensAt) return letter.opensAt <= now ? "Ready to open" : "To my future self";
  if (letter.kind === "self") return "To myself";
  return letter.to?.trim() ? `To ${letter.to.trim()}` : "Untitled letter";
}

function LetterMeta({ letter, now }) {
  const date = letter.opensAt || letter.updated;
  const hasIndicators = Boolean(
    letter.opensAt ||
      letter.hasGifts ||
      letter.hasPhotos ||
      letter.hasAudio ||
      letter.hasPs,
  );
  return (
    <div className="letter-meta">
      <span className={`letter-status is-${letter.status}`}>
        {letter.status === "private" && <Lock aria-hidden="true" />}
        {statusLabels[letter.status]}
      </span>
      <time dateTime={new Date(date).toISOString()} title={showDate(date)}>
        {letter.opensAt && (date > now ? "Until " : "Since ")}
        {dateFormat.format(date)}
      </time>
      {hasIndicators && (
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
      )}
    </div>
  );
}

function LetterCard({ letter, now, busy, edit, request }) {
  const title = letterTitle(letter, now);
  const draft = letter.status === "draft";
  const shared = letter.status === "shared";
  return (
    <li className={`item letter-card is-${letter.status}`}>
      <div className="mini-envelope-stage" aria-hidden="true">
        <span className="mini-envelope">
          <Envelope d={letter} />
        </span>
      </div>
      <div className="item-info">
        <h2 dir="auto" title={title}>{title}</h2>
        <LetterMeta letter={letter} now={now} />
      </div>
      <div className="letter-actions" role="group" aria-label={title}>
        {!draft && (
          <button
            className="stationery-button is-compact is-primary-outline letter-view"
            disabled={busy}
            onClick={() => go("preview/" + letter.id)}
          >
            {shared ? <Link2 aria-hidden="true" /> : <Eye aria-hidden="true" />}
            <span>{shared ? "Open / Share" : "View"}</span>
          </button>
        )}
        {!letter.opensAt && (
          <button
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

function EmptyCollection({ heading, subtitle, busy, start }) {
  return (
    <div className="collection-empty">
      <div className="empty-stationery" aria-hidden="true">
        <Envelope d={{ envelope: "Ivory", seal: "Bordeaux", sealDesign: "Heart" }} />
      </div>
      <h2>{heading}</h2>
      {subtitle && <p className="collection-empty-sub">{subtitle}</p>}
      <div className="empty-actions">
        <button
          className="stationery-button primary"
          disabled={busy}
          onClick={() => start("someone")}
        >
          <WriteSomeoneIcon />
          <span>Write to someone</span>
        </button>
        <button className="stationery-button" disabled={busy} onClick={() => start("self")}>
          <WriteMyselfIcon />
          <span>Write to myself</span>
        </button>
      </div>
    </div>
  );
}

function LetterConfirmation({ pending, cancel, accept }) {
  const { action, title, letter } = pending;
  const prompts = {
    delete: {
      title: `Remove “${title}”?`,
      confirm: "Remove letter",
      note: letter.status === "shared"
        ? "The letter, files and share link will be gone for good."
        : "The letter and its files will be permanently deleted.",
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

export function Collection({ initial, owner, start }) {
  const [letters, setLetters] = useState(initial);
  const [filter, setFilter] = useState(filters[0]);
  const [pending, setPending] = useState(null);
  const activeFilter = useRef(null);
  const toast = useToast();
  const { run, error, clearError, busy } = useAction({
    onSystemError: (msg) => toast.error(msg),
  });
  const now = useClock(letters.map((letter) => letter.opensAt));
  const ready = letters.filter((letter) => letter.opensAt && letter.opensAt <= now);
  const counts = { all: letters.length, draft: 0, private: 0, shared: 0 };
  for (const letter of letters) counts[letter.status]++;
  const shown = filter.value === "all"
    ? letters
    : letters.filter((letter) => letter.status === filter.value);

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
    run(async () => {
      const { id, updated } = letter;
      if (action === "delete") {
        await api("delete", { id, updated, confirmDelete: true });
        setLetters((current) => current.filter((item) => item.id !== id));
        toast.success("Letter removed.");
      } else {
        const draft = await api("revoke", { id, updated });
        if (action === "edit") {
          go("write/" + id);
          return;
        }
        setLetters((current) => [
          { ...letter, status: draft.status, updated: draft.updated },
          ...current.filter((item) => item.id !== id),
        ]);
        setFilter(filters[0]);
        toast.success("Link revoked. Your letter is back in Drafts.");
      }
      requestAnimationFrame(() => activeFilter.current?.focus({ preventScroll: true }));
    });
  }

  return (
    <section className="collection">
      <div className="collection-top">
        <div>
          <h1>My Letters</h1>
          <p>{owner}</p>
        </div>
        <a href="#create" className="stationery-button primary">
          <Feather aria-hidden="true" />
          Write a letter
        </a>
      </div>
      <div className="filters" aria-label="Show letters" role="group">
        {filters.map((tab) => (
          <button
            key={tab.value}
            ref={filter === tab ? activeFilter : null}
            className="stationery-button is-quiet"
            aria-pressed={filter === tab}
            aria-label={tab.label}
            aria-describedby={`count-${tab.value}`}
            onClick={() => setFilter(tab)}
          >
            <span>{tab.value === "all" ? <>All<span className="filter-long"> letters</span></> : tab.label}</span>
            <span className="filter-count" id={`count-${tab.value}`}>{counts[tab.value]}</span>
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
            <LetterCard key={letter.id} {...{ letter, now, busy, edit, request }} />
          ))}
        </ul>
      ) : (
        <EmptyCollection
          heading={filter.empty}
          subtitle={filter.emptySub}
          busy={busy}
          start={(kind) => run(() => start(kind))}
        />
      )}
      {pending && (
        <LetterConfirmation pending={pending} cancel={() => setPending(null)} accept={confirm} />
      )}
    </section>
  );
}

export function Receiver({ token, design }) {
  const [error, setError] = useState(null);
  if (error) return <Unavailable shared error={error} />;
  return <Reveal token={token} design={design} onError={setError} />;
}
