import React, { Suspense, lazy, useState, useRef, useEffect, useMemo, useCallback } from "react";
import {
  X,
  Mail,
  MailOpen,
  RotateCcw,
  Eye,
  Check,
  Play,
  Download,
  Printer,
} from "lucide-react";
import {
  openings,
  openingCategories,
  openingMeta,
  openingMetaMap,
  customize,
} from "../../shared/catalog.mjs";
import { getGiftBoxDisplayName } from "../../shared/gifts.mjs";
import { Envelope } from "../components/Art";
import { Paper } from "./Paper";
import { StepBar } from "./StepBar";
import {
  VinylTurntable,
  resolveLetterSoundtrack,
  useLetterSoundtrack,
} from "./openings/VinylTurntable";
import { api } from "../api/client";
import { Alert } from "../components/ui";
import { useModalScrollLock } from "../components/scrollLock";

const LazyKeepsakes = lazy(() =>
  import("./Extras").then((m) => ({ default: m.Keepsakes })),
);
const LazyOpeningCanvas = lazy(() =>
  import("./openings/OpeningCanvas").then((m) => ({
    default: m.OpeningCanvas,
  })),
);
const LazyGiftBoxArt = lazy(() =>
  import("./gifts/GiftBoxArt").then((m) => ({ default: m.GiftBoxArt })),
);
const LazyGiftBoxCustomizerModal = lazy(() =>
  import("./gifts/GiftBoxCustomizerModal").then((m) => ({
    default: m.GiftBoxCustomizerModal,
  })),
);

function preloadGiftBoxCustomizer() {
  import("./gifts/GiftBoxCustomizerModal").catch(() => {});
}

/**
 * 3D Sealed Envelope visual using the letter's real Step 2 envelope color,
 * inner paper liner, wax seal color & seal motif — never a generic placeholder.
 */
function EnvelopeScene({ d }) {
  const isClassic = (d.opening || "Classic") === "Classic";
  return (
    <span className={"scene mode-" + (d.opening || "Classic")}>
      <Envelope d={d} ribbon={isClassic} />
    </span>
  );
}

/**
 * Minimalist full-viewport recipient & Opening Preview unboxing experience:
 * - Phase 1 (Sealed): Calm editorial tabletop centered on the personalized Step 2
 *   envelope and "Open letter" button.
 * - Phase 2 (Unsealing -> Entering): Edge-to-edge 60fps HTML5 Canvas opening effect
 *   dissolving smoothly as the opened letter glides into view (zero blank flash).
 * - Phase 3 (Opened): Graceful vertical letter proportions, non-overlapping compact
 *   bottom-left Mini Turntable, and calm scroll-anchored Keepsakes below.
 */
export function Reveal({
  design,
  token,
  onClose,
  onError,
  openPrivate,
  closePrivate,
  inDialog = false,
  onStateChange,
  replayHandleRef,
}) {
  const [letter, show] = useState(null);
  const [busy, wait] = useState(false);
  const [error, fail] = useState(null);
  // "sealed" | "unsealing" | "entering" | "opened"
  const [phase, setPhase] = useState("sealed");
  const [quietFade, setQuietFade] = useState(false);
  const [savingLetter, setSavingLetter] = useState(false);

  const title = useRef(null);
  const stageTopRef = useRef(null);
  const paperWrapRef = useRef(null);
  const timer = useRef(null);
  const dissolveTimer = useRef(null);
  const launch = useRef(null);
  const skip = useRef(null);
  const drag = useRef(null);
  const [pull, setPull] = useState(0);

  const activeData = letter || design;
  const activeOpeningId =
    activeData?.opening && openingMetaMap[activeData.opening]
      ? activeData.opening
      : "Classic";
  const meta = openingMetaMap[activeOpeningId] || openingMetaMap.Classic;
  const draggable = activeOpeningId === "Classic";

  const soundtrack = useMemo(
    () => resolveLetterSoundtrack(design, letter),
    [design, letter],
  );
  const audioCtrl = useLetterSoundtrack({
    soundtrack,
    letterId: letter?.id || design?.id,
    token,
  });

  const quiet = () =>
    typeof window !== "undefined" &&
    Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);

  const clearTimers = useCallback(() => {
    clearTimeout(timer.current);
    clearTimeout(dissolveTimer.current);
  }, []);

  const handleReplay = useCallback(() => {
    clearTimers();
    audioCtrl.stop();
    if (closePrivate) {
      closePrivate();
      return;
    }
    show(null);
    setPhase("sealed");
    setQuietFade(false);
    requestAnimationFrame(() => {
      const scroller = stageTopRef.current?.closest?.(".preview-stage-scroll");
      scroller?.scrollTo?.({ top: 0, behavior: "instant" });
      launch.current?.focus({ preventScroll: true });
    });
  }, [audioCtrl, clearTimers, closePrivate]);

  useEffect(() => {
    if (replayHandleRef) {
      replayHandleRef.current = handleReplay;
    }
  }, [replayHandleRef, handleReplay]);

  const animating = phase === "unsealing";
  const entering = phase === "entering";
  const open = Boolean(letter && (phase === "entering" || phase === "opened"));
  const showCanvas = phase === "unsealing" || phase === "entering";

  useEffect(() => {
    onStateChange?.({ open, animating });
  }, [open, animating, onStateChange]);

  useEffect(() => () => clearTimers(), [clearTimers]);

  useEffect(() => {
    if (phase === "opened" && letter) {
      title.current?.focus({ preventScroll: true });
    } else if (phase === "unsealing") {
      skip.current?.focus({ preventScroll: true });
    }
  }, [phase, letter]);

  function startDrag(e) {
    if (!draggable || quiet() || e.button !== 0 || animating) return;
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

  function finish() {
    clearTimers();
    setPhase("opened");
  }

  async function begin() {
    if (busy || letter) return;
    wait(true);
    fail(null);
    const isAutoPlayableMusic = (track) =>
      Boolean(track && (track.kind === "song" || track.kind === "musicBox"));
    // User gesture ("Open letter" click/swipe): auto-start attached music seamlessly.
    if (isAutoPlayableMusic(soundtrack)) {
      audioCtrl.play(soundtrack);
    }
    try {
      const value = token
        ? await api("read", { token })
        : openPrivate
          ? await openPrivate()
          : design;
      if (!isAutoPlayableMusic(soundtrack)) {
        const resolved = resolveLetterSoundtrack(design, value);
        if (isAutoPlayableMusic(resolved)) {
          audioCtrl.play(resolved);
        }
      }
      const openingKey =
        value?.opening && openingMetaMap[value.opening]
          ? value.opening
          : activeOpeningId;
      const chosenMeta = openingMetaMap[openingKey] || openingMetaMap.Classic;

      if (openingKey === "Instant") {
        show(value);
        setPhase("opened");
        return;
      }

      if (quiet()) {
        setQuietFade(true);
        show(value);
        setPhase("opened");
        timer.current = setTimeout(() => setQuietFade(false), 450);
        return;
      }

      const fullDur = chosenMeta.duration || 2100;
      const overlapAt = Math.max(950, Math.round(fullDur * 0.72));
      show(value);
      setPhase("unsealing");
      clearTimers();
      timer.current = setTimeout(() => {
        setPhase("entering");
        dissolveTimer.current = setTimeout(() => {
          setPhase("opened");
        }, 580);
      }, overlapAt);
    } catch (e) {
      audioCtrl.stop();
      if (e.status === 404 && onError) onError(e);
      else fail(e);
    } finally {
      wait(false);
    }
  }

  const recipientName = !token ? (design?.to || "").trim() : "";
  const senderName = !token ? (design?.sender || "").trim() : "";
  const sealedHeading = recipientName
    ? `A letter for ${recipientName}`
    : "You have a letter.";

  const openedSender = (letter?.sender || "").trim();

  return (
    <section
      ref={stageTopRef}
      className={[
        "receiver experience unbox-stage",
        `is-tone-${meta.tone}`,
        animating ? "animating" : "",
        entering ? "is-entering" : "",
        open ? "is-opened" : "is-sealed",
        quietFade ? "is-quiet-fade" : "",
        soundtrack ? "has-turntable" : "",
        inDialog ? "is-in-dialog" : "is-stage-page",
      ]
        .filter(Boolean)
        .join(" ")}
      aria-label={openings[activeOpeningId]?.[0] || "Classic Wax Seal & Silk Ribbon"}
    >
      {/* Edge-to-Edge Full-Viewport 60fps HTML5 Canvas Opening Overlay */}
      {showCanvas && (
        <div
          className={`opening-fx-overlay is-tone-${meta.tone}${entering ? " is-dissolving" : ""}`}
          aria-hidden="true"
        >
          <Suspense fallback={null}>
            <LazyOpeningCanvas
              themeId={activeOpeningId}
              mode="fullscreen"
              active={true}
              duration={(meta.duration || 2100) + 260}
            />
          </Suspense>
        </div>
      )}

      {open ? (
        <>
          <div className="unbox-opened-shell">
            <div className="unbox-opened-header">
              {openedSender && (
                <span className="unbox-from-eyebrow" dir="auto">
                  From {openedSender}
                </span>
              )}
              <h1 ref={title} tabIndex={-1} dir="auto">
                For {letter.to}
              </h1>
            </div>

            <div ref={paperWrapRef} className="unbox-letter-showcase">
              <Paper letter={letter} shareToken={token} />
            </div>

            {/* Quiet Receiver & Preview Save / Print Letter Actions */}
            <div className="unbox-letter-actions" role="group" aria-label="Save or print letter">
              <button
                type="button"
                className="unbox-letter-action-btn"
                disabled={savingLetter}
                onClick={async () => {
                  if (savingLetter) return;
                  const paperEl = paperWrapRef.current?.querySelector("article.paper");
                  if (!paperEl) return;
                  setSavingLetter(true);
                  try {
                    const { downloadLetterPng } = await import("./media/exportLetter");
                    await downloadLetterPng(paperEl, letter);
                  } finally {
                    setSavingLetter(false);
                  }
                }}
              >
                <Download aria-hidden="true" />
                <span>{savingLetter ? "Saving…" : "Save letter"}</span>
              </button>
              <button
                type="button"
                className="unbox-letter-action-btn"
                onClick={async () => {
                  const { triggerPrintTarget } = await import("./media/exportLetter");
                  triggerPrintTarget("letter");
                }}
              >
                <Printer aria-hidden="true" />
                <span>Print letter</span>
              </button>
            </div>

            <Suspense fallback={null}>
              <LazyKeepsakes d={letter} token={token} />
            </Suspense>

            {/* Quiet recipient-only Close button (Preview mode uses top-right Replay & × only) */}
            {!inDialog && (
              <div className="unbox-recipient-close">
                <button
                  type="button"
                  className="unbox-close-link"
                  onClick={handleReplay}
                >
                  <Mail aria-hidden="true" />
                  <span>Close letter</span>
                </button>
              </div>
            )}
          </div>

          {/* Subtle Compact Floating Mini Vinyl Pill (only when audio exists) */}
          {soundtrack && (
            <VinylTurntable
              soundtrack={soundtrack}
              playing={audioCtrl.playing}
              loading={audioCtrl.loading}
              audioError={audioCtrl.audioError}
              progress={audioCtrl.progress || 0}
              onToggle={audioCtrl.toggle}
              paper={letter?.paper || design?.paper}
              seal={letter?.seal || design?.seal}
              variant="mini"
            />
          )}
        </>
      ) : (
        <div className={`unbox-tabletop${animating ? " is-unsealing" : ""}`}>
          <div
            className={`unbox-sealed-header${animating ? " is-fx-heading" : ""}`}
          >
            <h1 ref={title} tabIndex={-1} dir="auto">
              {sealedHeading}
            </h1>
            {senderName && (
              <p className="unbox-sealed-from" dir="auto">
                From {senderName}
              </p>
            )}
          </div>

          <div
            className={`receiver-stage${animating ? " is-unsealing" : ""}`}
          >
            <div className="receiver-envelope-col">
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
                <EnvelopeScene d={letter ?? design} />
                <span className="button primary unbox-open-pill" id="open-hint">
                  <MailOpen aria-hidden="true" />
                  <span>{busy ? "Opening…" : "Open letter"}</span>
                </span>
              </button>
              <Alert error={error} />
            </div>
          </div>

          {animating && (
            <button
              ref={skip}
              type="button"
              className="skip-reveal-pill is-floating is-subtle"
              onClick={finish}
            >
              Skip animation
            </button>
          )}
        </div>
      )}
    </section>
  );
}

export function TestOpening({
  d,
  label = "Test opening",
  prominent = false,
  openRef = null,
}) {
  const dialog = useRef(null);
  const replayHandleRef = useRef(null);
  const [running, run] = useState(false);
  const [stageState, setStageState] = useState({
    open: false,
    animating: false,
  });
  useModalScrollLock(running);

  const openModal = useCallback(() => {
    run(true);
    if (dialog.current && !dialog.current.open) {
      dialog.current.showModal();
    }
  }, []);

  useEffect(() => {
    if (openRef) {
      openRef.current = openModal;
    }
  }, [openRef, openModal]);

  function close() {
    if (dialog.current?.open) dialog.current.close();
    run(false);
    setStageState({ open: false, animating: false });
  }

  return (
    <>
      <button
        type="button"
        className={`test-button${prominent ? " is-prominent" : ""}`}
        onClick={openModal}
      >
        {prominent ? <Play aria-hidden="true" /> : <Eye aria-hidden="true" />}
        <span>{label}</span>
      </button>
      <dialog
        ref={dialog}
        className="test-dialog is-full-stage"
        aria-label="Opening preview"
        onCancel={close}
      >
        {/* Top-Right Minimal Floating Controls ONLY: Replay & × */}
        <div
          className={`preview-floating-bar is-top-right${stageState.animating ? " is-subdued" : ""}`}
        >
          <div className="preview-floating-actions">
            {stageState.open && (
              <button
                type="button"
                className="preview-floating-btn"
                onClick={() => replayHandleRef.current?.()}
              >
                <RotateCcw aria-hidden="true" />
                <span>Replay</span>
              </button>
            )}
            <button
              type="button"
              className="preview-floating-close"
              onClick={close}
              aria-label="Close preview"
            >
              <X aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="preview-stage-scroll">
          {running && (
            <Reveal
              design={d}
              onClose={close}
              inDialog={true}
              onStateChange={setStageState}
              replayHandleRef={replayHandleRef}
            />
          )}
        </div>
      </dialog>
    </>
  );
}

/**
 * Step 4 ("Choose an opening") — Vibrant Editorial Atmospheric Poster Gallery.
 * Hovering or focusing any card animates its live HTML5 Canvas atmosphere directly inside the card.
 */
export function Opening({ d, change, next, back }) {
  const [category, setCategory] = useState("all");
  const [activeCardId, setActiveCardId] = useState(null);
  const [boxModalOpen, setBoxModalOpen] = useState(false);
  const openPreviewRef = useRef(null);
  const lastCard = useRef(null);

  useEffect(() => {
    function resetIfOutside(event) {
      if (!lastCard.current?.contains(event.target)) lastCard.current = null;
    }
    document.addEventListener("click", resetIfOutside, true);
    return () => document.removeEventListener("click", resetIfOutside, true);
  }, []);

  function chooseOpening(card, id) {
    if (lastCard.current === card && d.opening === id) {
      lastCard.current = null;
      openPreviewRef.current?.();
      return;
    }
    lastCard.current = card;
    change(customize(d, { opening: id }));
  }

  const giftCount = Array.isArray(d.gifts) ? d.gifts.length : 0;

  const visibleOpenings = useMemo(() => {
    if (category === "all") return openingMeta;
    return openingMeta.filter((item) => item.category === category);
  }, [category]);

  return (
    <>
      <h1>Choose an opening</h1>

      <div className="opening-toolbar">
        <div className="opening-filters" role="group" aria-label="Opening categories">
          {openingCategories.map((cat) => {
            const active = category === cat.value;
            return (
              <button
                key={cat.value}
                type="button"
                className={`opening-filter-pill${active ? " is-active" : ""}`}
                aria-pressed={active}
                onClick={() => setCategory(cat.value)}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        <TestOpening d={d} label="Preview opening" openRef={openPreviewRef} />
      </div>

      {/* Minimalist Gift Box Strip (rendered ONLY when virtual gifts are attached) */}
      {giftCount > 0 && (
        <div
          className="gbox-step4-strip"
          role="region"
          aria-label="Keepsake gift box"
        >
          <div className="gbox-step4-thumb" aria-hidden="true">
            <Suspense fallback={null}>
              <LazyGiftBoxArt
                giftBox={d.giftBox}
                count={giftCount}
                recipient={d.to}
                seal={d.seal}
                className="gbox-step4-svg"
              />
            </Suspense>
          </div>
          <span className="gbox-step4-name">
            {getGiftBoxDisplayName(d.giftBox)}
          </span>
          <button
            type="button"
            className="gbox-step4-customize-btn"
            onMouseEnter={preloadGiftBoxCustomizer}
            onFocus={preloadGiftBoxCustomizer}
            onClick={() => setBoxModalOpen(true)}
          >
            Customize
          </button>
        </div>
      )}

      <div className="opening-grid" role="group" aria-label="Opening themes">
        {visibleOpenings.map((item) => {
          const selected = item.id === d.opening;
          const hovered = activeCardId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`opening-card is-poster${selected ? " is-selected" : ""}`}
              aria-pressed={selected}
              aria-label={item.name}
              onPointerEnter={() => setActiveCardId(item.id)}
              onPointerLeave={() =>
                setActiveCardId((cur) => (cur === item.id ? null : cur))
              }
              onFocus={() => setActiveCardId(item.id)}
              onBlur={() =>
                setActiveCardId((cur) => (cur === item.id ? null : cur))
              }
              onClick={(event) => chooseOpening(event.currentTarget, item.id)}
            >
              {selected && (
                <span className="opening-card-check" aria-hidden="true">
                  <Check />
                </span>
              )}
              <span className={`opening-poster-bay is-tone-${item.tone}`}>
                <Suspense fallback={null}>
                  <LazyOpeningCanvas
                    themeId={item.id}
                    mode="poster"
                    active={hovered}
                    className="opening-poster-canvas"
                  />
                </Suspense>
                <span className="opening-poster-vignette" aria-hidden="true" />
              </span>
              <span className="opening-card-body">
                <strong className="opening-card-title">{item.name}</strong>
                <span className="opening-card-sub">
                  {item.id === "Classic" && d.seal === "None"
                    ? "Smooth 3D flap lift with silk ribbon untie and golden shimmer."
                    : item.subtitle}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {boxModalOpen && (
        <Suspense fallback={null}>
          <LazyGiftBoxCustomizerModal
            open={boxModalOpen}
            giftBox={d.giftBox}
            giftCount={giftCount}
            recipient={d.to}
            seal={d.seal}
            onChangeGiftBox={(nextBox) => change({ giftBox: nextBox })}
            onClose={() => setBoxModalOpen(false)}
          />
        </Suspense>
      )}

      <StepBar
        back={back}
        backLabel="Gifts & media"
        next={next}
        nextLabel="Preview"
      />
    </>
  );
}
