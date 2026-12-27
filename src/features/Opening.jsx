import React, { useState, useRef, useEffect } from "react";
import { X, Mail, MailOpen, RotateCcw, Eye, Check, Star } from "lucide-react";
import { openings, customize } from "../../shared/catalog.mjs";
import { Art, Envelope } from "../components/Art";
import { Paper, StepBar } from "./Stationery";
import { Keepsakes, Asset } from "./Extras";
import { api } from "../api/client";
import { Alert } from "../components/ui";
import { useModalScrollLock } from "../components/scrollLock";

const prompts = {
  Classic: "Break the wax seal",
  Ribbon: "Untie the ribbon",
  Album: "Turn the page",
  Stars: "Light the stars",
  Party: "Release the confetti",
  Instant: "Open letter",
};
function Scene({ d, letter, token }) {
  const photo = letter?.assets.find((m) => m.mime.startsWith("image/"));
  return (
    <span className={"scene mode-" + d.opening}>
      <Envelope d={d} />
      {d.opening === "Ribbon" && (
        <span className="silk">
          <Art type="Bow" />
        </span>
      )}
      {d.opening === "Album" && (
        <span className="album-frame">
          {photo ? (
            <Asset asset={photo} id={letter.id} token={token} miniature />
          ) : (
            <Art type="Flower" />
          )}
        </span>
      )}
      {d.opening === "Stars" && (
        <span className="stardust">
          {Array.from({ length: 9 }, (_, i) => (
            <Star key={i} fill="currentColor" />
          ))}
        </span>
      )}
      {d.opening === "Party" && (
        <span className="confetti">
          {Array.from({ length: 23 }, (_, i) => (
            <i
              key={i}
              style={{
                "--dx": ((i * 71) % 109) - 53 + "%",
                "--turn": i * 59 + "deg",
                "--delay": (i % 5) * 0.045 + "s",
                "--dy": ((i * i * 13 + 17 * i) % 101) - 36 + "%",
              }}
            />
          ))}
        </span>
      )}
      {d.opening === "Instant" && (
        <span className="insert">
          <Art type="Heart" />
        </span>
      )}
    </span>
  );
}

export function Reveal({
  design,
  token,
  onClose,
  onError,
  openPrivate,
  closePrivate,
}) {
  const [letter, show] = useState(null),
    [busy, wait] = useState(false),
    [error, fail] = useState(null);
  const [animating, animate] = useState(false);
  const title = useRef(),
    timer = useRef(),
    launch = useRef(),
    skip = useRef();
  const drag = useRef(null),
    [pull, setPull] = useState(0);
  const draggable = ["Album", "Ribbon"].includes(design.opening);
  const quiet = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  function startDrag(e) {
    if (!draggable || quiet() || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = e.clientX;
  }
  function move(e) {
    if (drag.current !== null)
      setPull(Math.max(-90, Math.min(90, e.clientX - drag.current)));
  }
  function release(e) {
    if (drag.current === null) return;
    const dx = e.clientX - drag.current;
    drag.current = null;
    setPull(0);
    if (Math.abs(dx) > 42) begin();
  }
  const open = letter && !animating;
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (open) title.current?.focus();
    else if (animating) skip.current?.focus({ preventScroll: true });
  }, [open, animating]);
  function finish() {
    clearTimeout(timer.current);
    animate(false);
  }
  async function begin() {
    if (busy || letter) return;
    wait(true);
    fail(null);
    try {
      const value = token
        ? await api("read", { token })
        : openPrivate
          ? await openPrivate()
          : design;
      if (!quiet() && value.opening !== "Instant") {
        animate(true);
        timer.current = setTimeout(finish, 1550);
      }
      show(value);
    } catch (e) {
      if (e.status === 404 && onError) onError(e);
      else fail(e);
    } finally {
      wait(false);
    }
  }
  const action =
    design.opening === "Classic" && design.seal === "None"
      ? "Lift the flap"
      : prompts[design.opening];
  return (
    <section
      className={"receiver experience " + (animating ? "animating" : "")}
      aria-label={openings[design.opening][0]}
    >
      <h1 ref={title} tabIndex={-1}>
        {open ? "For " + letter.to : "You have a letter."}
      </h1>
      {open ? (
        <>
          <Paper letter={letter} />
          <Keepsakes d={letter} token={token} />
          <button
            onClick={() => {
              if (closePrivate) return closePrivate();
              show(null);
              requestAnimationFrame(() => launch.current?.focus());
            }}
          >
            {onClose ? <RotateCcw /> : <Mail />}
            {onClose ? "Replay opening" : "Close letter"}
          </button>
        </>
      ) : (
        <>
          <button
            className={"open " + (draggable ? "swipe" : "")}
            ref={launch}
            disabled={busy || animating}
            onPointerDown={startDrag}
            onPointerMove={move}
            onPointerUp={release}
            onPointerCancel={() => {
              drag.current = null;
              setPull(0);
            }}
            style={{ "--pull": pull + "px", "--tilt": pull * 0.52 + "deg" }}
            onClick={begin}
            aria-label="Open letter"
            aria-describedby="open-hint"
          >
            <Scene d={letter ?? design} letter={letter} token={token} />
            <span className="button primary" id="open-hint">
              <MailOpen />
              {busy ? "Opening…" : action}
            </span>
          </button>
          {draggable && !animating && (
            <p className="swipe-note">Tap or swipe across the envelope</p>
          )}
          {animating && (
            <button
              ref={skip}
              className="text-link skip-reveal"
              onClick={finish}
            >
              Skip animation
            </button>
          )}
          <Alert error={error} />
        </>
      )}
    </section>
  );
}
export function TestOpening({ d }) {
  const dialog = useRef();
  const [running, run] = useState(false);
  useModalScrollLock(running);
  function close() {
    dialog.current.close();
    run(false);
  }
  return (
    <>
      <button
        className="test-button"
        onClick={() => {
          run(true);
          dialog.current.showModal();
        }}
      >
        <Eye />
        Test opening
      </button>
      <dialog
        ref={dialog}
        className="test-dialog"
        aria-label="Opening preview"
        onCancel={close}
      >
        <div className="preview-cap">
          <span>Preview only</span>
          <button onClick={close} aria-label="Close preview">
            <X />
          </button>
        </div>
        {running && <Reveal design={d} onClose={close} />}
      </dialog>
    </>
  );
}
export function Opening({ d, change, next, back }) {
  return (
    <>
      <h1>Choose an opening</h1>
      <p className="subtitle">
        Try the experience before you finish. Nothing is shared during a test.
      </p>
      <div className="opening-grid">
        {Object.entries(openings).map(([key, [name, info]]) => (
          <button
            className="opening-card"
            aria-pressed={key === d.opening}
            key={key}
            aria-label={name}
            onClick={() => change(customize(d, { opening: key }))}
          >
            <Scene d={{ ...d, opening: key }} letter={d} />
            <strong>{name}</strong>
            <span>
              {key === "Classic" && d.seal === "None"
                ? "Lift the unsealed envelope flap."
                : info}
            </span>
            {key === d.opening && <Check />}
          </button>
        ))}
      </div>
      <div className="test-row">
        <TestOpening d={d} />
      </div>
      <StepBar
        back={back}
        backLabel="Gifts & media"
        next={next}
        nextLabel="Preview"
      />
    </>
  );
}
