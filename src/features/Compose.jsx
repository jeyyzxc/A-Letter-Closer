import React, { useState, useRef, useEffect } from "react";
import {
  Check,
  CloudCheck,
  CircleAlert,
  LoaderCircle,
  Lock,
  Link2,
  ArrowRight,
  PenLine,
  Copy,
  BookHeart,
  CalendarDays,
} from "lucide-react";
import { Schedule, TimeCapsule, showDate } from "./Schedule";
import { limits, unfinished } from "../../shared/model.mjs";
import {
  api,
  go,
  draftWriter,
  flush,
  hasUnsaved,
  trackTransfer,
  uploadMedia,
} from "../api/client";
import { Alert, Confirm, useAction } from "../components/ui";
import { Paper, Occasion, Stationery } from "./Stationery";
import { Extras, Keepsakes } from "./Extras";
import { Opening, TestOpening } from "./Opening";
import { Envelope } from "../components/Art";

const routes = ["occasion", "write", "style", "extras", "opening", "preview"];
const stages = [
  "Occasion",
  "Letter",
  "Stationery",
  "Gifts & media",
  "Opening",
  "Preview",
];
function Progress({ step, saved, retry, navigate, ready = true }) {
  const Icon =
    saved === "Saved"
      ? CloudCheck
      : saved === "Unsaved"
        ? CircleAlert
        : LoaderCircle;
  return (
    <div className="trail">
      <nav aria-label="Letter progress">
        {stages.map((name, i) => (
          <button
            key={name}
            aria-label={"Go to " + name}
            disabled={i === step || (!ready && i > 1)}
            aria-current={i === step ? "step" : undefined}
            className={i < step ? "done" : ""}
            onClick={() => navigate(routes[i])}
          >
            <span>{i < step ? <Check /> : i + 1}</span>
            <b>{name}</b>
          </button>
        ))}
      </nav>
      <div className="save-state">
        <span role="status">
          <Icon />
          {saved}
        </span>
        {saved === "Unsaved" && (
          <button className="text-link" onClick={retry}>
            Retry
          </button>
        )}
      </div>
    </div>
  );
}
function Editor({ d, change, submit }) {
  const self = d.kind === "self";
  const count = d.message.match(/\S+/gu)?.length || 0;
  const [validation, setValidation] = useState("");
  const message = useRef();
  useEffect(() => {
    const box = message.current;
    function resize() {
      box.style.height = "auto";
      box.style.height = box.scrollHeight + 2 + "px";
    }
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [d.message]);
  function field(key, label, placeholder, required = false) {
    const Tag = key === "message" ? "textarea" : "input";
    return (
      <label className={"field " + key}>
        <span>{label}</span>
        <Tag
          name={key}
          ref={key === "message" ? message : undefined}
          dir="auto"
          maxLength={limits[key]}
          placeholder={placeholder}
          required={required}
          value={d[key]}
          autoComplete="off"
          onChange={(e) => {
            setValidation("");
            change({ [key]: e.target.value });
          }}
        />
      </label>
    );
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (unfinished(d)) {
          setValidation(unfinished(d));
          e.currentTarget.elements[d.to.trim() ? "message" : "to"].focus();
          return;
        }
        submit();
      }}
    >
      <h1>{self ? "A letter to myself" : "Write a letter"}</h1>
      <section className="sheet editor">
        <div className="pair">
          {self ? (
            <div className="field">
              <span>To</span>
              <div className="recipient">
                <Lock />
                Myself
              </div>
            </div>
          ) : (
            field("to", "To", "Recipient name", true)
          )}
          {field("sender", "From (optional)", "Your name")}
        </div>
        {field("greeting", "Greeting", "Dear " + (d.to.trim() || "…") + ",")}
        {field("message", "Message", "Start writing…", true)}
        {field("signature", "Signature", "With love,")}
      </section>
      {validation && (
        <p className="alert" role="alert">
          {validation}
        </p>
      )}
      <div className="bar">
        <div className="count">
          {count} {count === 1 ? "word" : "words"}
          {d.message.length > 11000 && (
            <small>
              {" "}
              · {limits.message - d.message.length} characters left
            </small>
          )}
        </div>
        <button className="primary">
          Continue <ArrowRight />
        </button>
      </div>
    </form>
  );
}

function Preview({ initial }) {
  const [letter, setLetter] = useState(initial);
  const [confirming, setConfirming] = useState(false);
  const [date, setDate] = useState(null);
  const opensAt = date ? new Date(date).getTime() : undefined;
  const [copied, setCopied] = useState(false);
  const { busy, run, error } = useAction();
  const self = letter.kind === "self",
    draft = letter.status === "draft";
  const link = letter.token
    ? location.origin + location.pathname + "#read/" + letter.token
    : null;
  const input = useRef();
  function finish() {
    setConfirming(false);
    run(async () => {
      const saved = await api("finish", {
        id: letter.id,
        updated: letter.updated,
        confirmShare: !self,
        opensAt,
      });
      setLetter(saved);
      document.getElementById("result-title")?.focus();
    });
  }
  async function copy() {
    setCopied(false);
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      input.current.select();
      throw new Error(
        "Clipboard unavailable. Copy the selected link manually.",
      );
    }
  }
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 3000);
    return () => clearTimeout(timer);
  }, [copied]);
  if (letter.sealed) return <TimeCapsule letter={letter} />;
  function submit(e) {
    e.preventDefault();
    if (self && date === null) finish();
    else setConfirming(true);
  }
  return (
    <>
      {draft && (
        <Progress
          step={5}
          saved="Saved"
          navigate={(p) => go(p + "/" + letter.id)}
        />
      )}
      <h1 id="result-title" tabIndex={-1}>
        {draft
          ? "Preview your letter"
          : self
            ? "Saved privately"
            : "Your shared letter"}
      </h1>
      <div className="display preview">
        <div className="finished">
          <Paper letter={letter} />
          <Keepsakes d={letter} />
        </div>
        <div className="delivery">
          <Envelope d={letter} />
          <TestOpening d={letter} />
          <h2>{self ? "For myself" : "For " + letter.to}</h2>
          <p>
            {self ? (
              <>
                <Lock /> Only you can read this letter in My Letters.
              </>
            ) : (
              <>
                <Link2 /> Anyone with the link can read this letter and access
                its attachments. You can revoke it in My Letters.
              </>
            )}
          </p>
          <Alert error={error} />
          {draft ? (
            <form onSubmit={submit}>
              <fieldset disabled={busy}>
                {self && <Schedule value={date} change={setDate} />}
                <button className="primary full">
                  {date !== null ? (
                    <CalendarDays />
                  ) : self ? (
                    <Lock />
                  ) : (
                    <Link2 />
                  )}
                  {date !== null
                    ? "Seal for later"
                    : self
                      ? "Save privately"
                      : "Create shareable link"}
                </button>
                <div className="row edit-actions">
                  <button
                    type="button"
                    className="text-link"
                    onClick={() => go("write/" + letter.id)}
                  >
                    <PenLine />
                    Edit letter
                  </button>
                  <button
                    type="button"
                    className="text-link"
                    onClick={() => go("style/" + letter.id)}
                  >
                    Personalize
                  </button>
                </div>
              </fieldset>
            </form>
          ) : (
            <>
              {link && (
                <>
                  <input
                    className="link-input"
                    ref={input}
                    aria-label="Share link"
                    value={link}
                    readOnly
                    onFocus={(e) => e.target.select()}
                  />
                  <button
                    className="primary full"
                    aria-live="polite"
                    onClick={() => run(copy)}
                    disabled={busy}
                  >
                    {copied ? <Check /> : <Copy />}
                    {copied ? "Copied!" : "Copy link"}
                  </button>
                  {["localhost", "127.0.0.1"].includes(location.hostname) && (
                    <small>
                      Local preview links open on this computer only.
                    </small>
                  )}
                </>
              )}
              <a
                className={self ? "button primary" : "text-link"}
                href="#letters"
              >
                <BookHeart />
                My Letters
              </a>
            </>
          )}
        </div>
      </div>
      {confirming && self && (
        <Confirm
          title="Seal your letter?"
          confirm="Seal letter"
          cancel={() => setConfirming(false)}
          accept={finish}
        >
          You won’t be able to read this letter until {showDate(opensAt)}. Only
          you can open it.
        </Confirm>
      )}
      {confirming && !self && (
        <Confirm
          title="Create a shareable link?"
          confirm="Create link"
          cancel={() => setConfirming(false)}
          accept={finish}
        >
          Anyone with this link can read your letter and access its gifts and
          media without signing in. You can revoke access in My Letters. Nothing
          will be sent automatically.
        </Confirm>
      )}
    </>
  );
}

export function Compose({ page, initial }) {
  const [d, setData] = useState(initial);
  const [save, setSave] = useState({ status: "Saved", error: null });
  const [write] = useState(() =>
    draftWriter(initial, (status, error) => setSave({ status, error })),
  );
  const [transferBusy, uploading] = useState(false);
  async function transfer(file, remove, rights) {
    uploading(true);
    try {
      await flush();
      if (hasUnsaved()) throw Error("Retry the draft save first.");
      await trackTransfer(async () => {
        const version = write.revision();
        const result = file
          ? await uploadMedia(file, d.id, version, rights)
          : await api("detach", {
              id: d.id,
              key: remove.key,
              updated: version,
            });
        write.advance(result.updated);
        setData((prev) => ({ ...prev, ...result }));
      });
    } finally {
      uploading(false);
    }
  }
  const [leaving, setLeaving] = useState(false);
  function change(fields) {
    const value = { ...d, ...fields };
    setData(value);
    write(value);
  }
  async function next(page) {
    setLeaving(true);
    await flush();
    if (hasUnsaved()) {
      setLeaving(false);
      document
        .querySelector(".save-state")
        ?.scrollIntoView({ block: "center" });
    } else go(page + "/" + d.id);
  }
  if (page === "preview" || initial.status !== "draft")
    return (
      <div className="workspace">
        <Preview initial={initial} />
      </div>
    );
  const step = routes.indexOf(page);
  const props = {
    d,
    change,
    back: () => next(routes[step - 1]),
    next: () => next(routes[step + 1]),
  };
  return (
    <div className={"workspace " + (page === "write" ? "writing" : "")}>
      <fieldset disabled={leaving || transferBusy}>
        <Progress
          step={step}
          saved={transferBusy ? "Saving…" : save.status}
          retry={() => change({})}
          navigate={next}
          ready={!unfinished(d)}
        />
        <Alert error={save.error} />
        {save.error?.status === 409 && (
          <p className="conflict">
            Copy your unsaved text before{" "}
            <button className="text-link" onClick={() => location.reload()}>
              reloading the letter
            </button>
            .
          </p>
        )}
        {page === "occasion" && <Occasion {...props} />}
        {page === "write" && <Editor {...props} submit={props.next} />}
        {page === "style" && <Stationery {...props} />}
        {page === "extras" && (
          <Extras {...props} transfer={transfer} busy={transferBusy} />
        )}
        {page === "opening" && <Opening {...props} />}
      </fieldset>
    </div>
  );
}
