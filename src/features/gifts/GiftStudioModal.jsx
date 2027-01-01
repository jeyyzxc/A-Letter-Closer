import React, { Suspense, useCallback, useEffect, useId, useRef, useState } from "react";
import { AlertCircle, PenLine, X } from "lucide-react";
import {
  FLOWER_PREMADE_MAP,
  GIFT_STUDIO_MAP,
  createGiftEntry,
  defaultGiftConfig,
} from "../../../shared/gifts.mjs";
import {
  counterTone,
  limits,
  sanitizeSingleLine,
  truncateCodeUnits,
} from "../../../shared/model.mjs";
import { useModalScrollLock } from "../../components/scrollLock";
import { InteractiveGiftPreview } from "./InteractiveGiftPreview";
import { useAssetUrl } from "./useAssetUrl";
import { GIFT_STUDIO_COMPONENTS } from "./studios";

function serializeDraft(entry) {
  return JSON.stringify({
    type: entry.type,
    note: (entry.note || "").trim(),
    config: entry.config,
  });
}

function getFocusable(root) {
  if (!root) return [];
  return Array.from(
    root.querySelectorAll(
      'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((el) => el.offsetParent !== null);
}

/**
 * Reusable accessible Gift Studio Modal (centered studio dialog on desktop,
 * smooth full-height sheet on mobile) with left 3D interactive preview stage,
 * modular right studio controls slot, standardized "Little note", atomic media
 * upload on save (for Necklace photo & Drawing sketch), focus trap, Escape
 * handling, and non-destructive unsaved-change protection.
 */
export function GiftStudioModal({
  open,
  mode = "add",
  initialGift,
  atCap = false,
  letterId,
  assets,
  onUploadGiftAsset,
  onSave,
  onClose,
}) {
  const dialogRef = useRef(null);
  const closeBtnRef = useRef(null);
  const keepEditingRef = useRef(null);
  const prepareSaveRef = useRef(null);
  const titleId = useId();
  const noteId = useId();

  const [draft, setDraft] = useState(() =>
    initialGift ? createGiftEntry(initialGift.type, initialGift) : createGiftEntry("flowers"),
  );
  const [baseline, setBaseline] = useState("");
  const [extraDirty, setExtraDirty] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [savingMedia, setSavingMedia] = useState(false);
  const [saveError, setSaveError] = useState("");

  // Shared interactive stage states synchronized between Left Stage and Right Controls
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [bookOpen, setBookOpen] = useState(false);
  const [projecting, setProjecting] = useState(false);
  const [selectedBalloon, setSelectedBalloon] = useState(null);
  const [selectedStemId, setSelectedStemId] = useState(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState("");

  useModalScrollLock(open);

  useEffect(() => {
    if (!open || !initialGift) return;
    const next = createGiftEntry(initialGift.type, initialGift);
    setDraft(next);
    setBaseline(serializeDraft(next));
    setExtraDirty(false);
    setConfirmDiscard(false);
    setSavingMedia(false);
    setSaveError("");
    setMusicPlaying(false);
    setBookOpen(false);
    setProjecting(false);
    setSelectedBalloon(null);
    setSelectedStemId(null);
    setLocalPreviewUrl("");
    prepareSaveRef.current = null;
  }, [open, initialGift]);

  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    const prevFocus = document.activeElement;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
    const raf = requestAnimationFrame(() => {
      closeBtnRef.current?.focus({ preventScroll: true });
    });
    return () => {
      cancelAnimationFrame(raf);
      setMusicPlaying(false);
      if (dialog?.open) dialog.close();
      prevFocus?.focus?.({ preventScroll: true });
    };
  }, [open]);

  useEffect(() => {
    if (!confirmDiscard) return;
    const raf = requestAnimationFrame(() => {
      keepEditingRef.current?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(raf);
  }, [confirmDiscard]);

  const registerPrepareSave = useCallback((fn) => {
    prepareSaveRef.current = fn;
  }, []);

  const markDirty = useCallback(() => {
    setExtraDirty(true);
    setConfirmDiscard(false);
  }, []);

  const savedKey =
    open && draft.type === "necklace"
      ? draft.config?.photoKey || ""
      : open && draft.type === "drawing"
        ? draft.config?.imageKey || ""
        : "";
  const savedAssetUrl = useAssetUrl(savedKey, { id: letterId, assets });

  if (!open || !initialGift) return null;

  const studio = GIFT_STUDIO_MAP[draft.type] || GIFT_STUDIO_MAP.flowers;
  const StudioControls = GIFT_STUDIO_COMPONENTS[draft.type];
  const dirty = extraDirty || serializeDraft(draft) !== baseline;
  const noteLen = (draft.note || "").length;
  const noteTone = counterTone(noteLen, limits.giftNote);
  const cleanNote = sanitizeSingleLine(draft.note || "", limits.giftNote).trim();
  const missingCustomStems =
    draft.type === "flowers" &&
    draft.config?.mode !== "premade" &&
    (!Array.isArray(draft.config?.stems) || draft.config.stems.length === 0);
  const cannotAdd = (mode === "add" && atCap) || missingCustomStems;

  const activePremadeBouquet =
    draft.type === "flowers" && draft.config?.mode === "premade"
      ? FLOWER_PREMADE_MAP[draft.config?.premadeId] || null
      : null;
  const stageTitle = activePremadeBouquet ? activePremadeBouquet.label : studio.label;
  const stageHint =
    draft.type === "flowers" && draft.config?.mode !== "premade"
      ? "Drag any flower to move · Use top handle to rotate"
      : "Move across to tilt in 3D";

  function requestClose() {
    if (savingMedia) return;
    if (dirty && !confirmDiscard) {
      setConfirmDiscard(true);
      return;
    }
    setMusicPlaying(false);
    setConfirmDiscard(false);
    onClose();
  }

  function handleKeyDown(e) {
    if (e.key === "Escape") {
      e.preventDefault();
      requestClose();
      return;
    }
    if (e.key === "Tab") {
      const items = getFocusable(dialogRef.current);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  function handleBackdropClick(e) {
    if (e.target === dialogRef.current) {
      requestClose();
    }
  }

  function updateConfig(patch) {
    setConfirmDiscard(false);
    setSaveError("");
    if (patch.mode === "premade") {
      setSelectedStemId(null);
    }
    setDraft((prev) => ({
      ...prev,
      config: { ...defaultGiftConfig(prev.type), ...prev.config, ...patch },
    }));
  }

  function handleUpdateStem(stemId, patch) {
    if (!stemId || draft.type !== "flowers") return;
    setConfirmDiscard(false);
    setSaveError("");
    setDraft((prev) => {
      const curStems = Array.isArray(prev.config?.stems) ? prev.config.stems : [];
      return {
        ...prev,
        config: {
          ...prev.config,
          stems: curStems.map((s) => (s.id === stemId ? { ...s, ...patch } : s)),
        },
      };
    });
  }

  function handleFlowerAction(action) {
    if (!selectedStemId || draft.type !== "flowers") return;
    setConfirmDiscard(false);
    setSaveError("");
    setDraft((prev) => {
      const curStems = Array.isArray(prev.config?.stems) ? prev.config.stems : [];
      if (action === "remove") {
        setSelectedStemId(null);
        return {
          ...prev,
          config: {
            ...prev.config,
            stems: curStems.filter((s) => s.id !== selectedStemId),
          },
        };
      }
      if (action === "reset") {
        return {
          ...prev,
          config: {
            ...prev.config,
            stems: curStems.map((s) =>
              s.id === selectedStemId
                ? { ...s, offsetX: 0, offsetY: 0, tilt: 0 }
                : s,
            ),
          },
        };
      }
      if (action === "tilt-left" || action === "tilt-right") {
        const delta = action === "tilt-left" ? -6 : 6;
        return {
          ...prev,
          config: {
            ...prev.config,
            stems: curStems.map((s) =>
              s.id === selectedStemId
                ? { ...s, tilt: Math.max(-60, Math.min(60, (s.tilt || 0) + delta)) }
                : s,
            ),
          },
        };
      }
      if (action === "front") {
        const sorted = [...curStems].sort((a, b) => (a.layer ?? 1) - (b.layer ?? 1));
        const normalized = new Map(sorted.map((s, i) => [s.id, i + 1]));
        const topLayer = Math.min(20, sorted.length + 2);
        return {
          ...prev,
          config: {
            ...prev.config,
            stems: curStems.map((s) => ({
              ...s,
              layer: s.id === selectedStemId ? topLayer : normalized.get(s.id) ?? 1,
            })),
          },
        };
      }
      return prev;
    });
  }

  async function commitSave() {
    if (cannotAdd || savingMedia) return;
    setSaveError("");
    let finalEntry = {
      ...draft,
      note: cleanNote,
    };
    if (prepareSaveRef.current) {
      setSavingMedia(true);
      try {
        finalEntry = await prepareSaveRef.current(finalEntry);
      } catch (err) {
        setSaveError(err?.message || "Could not save your keepsake media. Try again.");
        setSavingMedia(false);
        return;
      }
      setSavingMedia(false);
    }
    setMusicPlaying(false);
    onSave(finalEntry);
  }

  function handleSubmit(e) {
    e.preventDefault();
    commitSave();
  }

  const stageState = {
    musicPlaying,
    setMusicPlaying,
    toggleMusic: () => setMusicPlaying((p) => !p),
    bookOpen,
    setBookOpen,
    toggleBook: (val) =>
      setBookOpen((prev) => (typeof val === "boolean" ? val : !prev)),
    projecting,
    setProjecting,
    toggleProject: (val) =>
      setProjecting((prev) => (typeof val === "boolean" ? val : !prev)),
    selectedBalloon,
    setSelectedBalloon,
    selectedStemId,
    setSelectedStemId,
    onUpdateStem: handleUpdateStem,
    onFlowerAction: handleFlowerAction,
    setPreviewUrl: setLocalPreviewUrl,
  };

  return (
    <dialog
      ref={dialogRef}
      className={`gift-studio-dialog${draft.type === "flowers" ? " is-flowers-studio" : ""}`}
      aria-modal="true"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        requestClose();
      }}
      onKeyDown={handleKeyDown}
      onClick={handleBackdropClick}
    >
      <div className="gift-studio-shell">
        {/* Left Stage: Live 3D Interactive Preview + Keepsake Note Card */}
        <div className="gift-studio-stage">
          <div className="gift-studio-mat">
            <InteractiveGiftPreview
              type={draft.type}
              config={draft.config}
              note={cleanNote}
              variant="stage"
              svgClassName="gift-stage-svg"
              letterId={letterId}
              assets={assets}
              localPreviewUrl={localPreviewUrl}
              controlledState={stageState}
            />
            <div className="gift-stage-caption">
              <strong className="gift-stage-name">{stageTitle}</strong>
              {cleanNote ? (
                <p className="gift-stage-note" dir="auto">
                  “{cleanNote}”
                </p>
              ) : !selectedStemId ? (
                <p className="gift-stage-hint">{stageHint}</p>
              ) : null}
            </div>
          </div>
        </div>

        {/* Right Panel: Modular Studio Controls + Standardized Little Note + CTA */}
        <form className="gift-studio-body" onSubmit={handleSubmit} noValidate>
          <div className="gift-studio-head">
            <div className="gift-studio-title-wrap">
              <h2 id={titleId}>{studio.label}</h2>
              <p className="gift-studio-sub">{studio.tagline}</p>
            </div>
            <button
              ref={closeBtnRef}
              type="button"
              className="gift-studio-close"
              aria-label="Close gift studio"
              disabled={savingMedia}
              onClick={requestClose}
            >
              <X aria-hidden="true" />
            </button>
          </div>

          {confirmDiscard && (
            <div
              className="gift-studio-notice is-discard"
              role="alert"
              aria-live="assertive"
            >
              <div className="gift-notice-lead">
                <span className="gift-notice-mark" aria-hidden="true">
                  <PenLine />
                </span>
                <div className="gift-notice-copy">
                  <strong className="gift-notice-title">Unsaved changes</strong>
                  <p className="gift-notice-text">
                    Discard your edits to this gift?
                  </p>
                </div>
              </div>
              <div className="gift-notice-actions">
                <button
                  ref={keepEditingRef}
                  type="button"
                  className="gift-notice-btn is-keep"
                  onClick={() => setConfirmDiscard(false)}
                >
                  Keep editing
                </button>
                <button
                  type="button"
                  className="gift-notice-btn is-discard"
                  onClick={() => {
                    setMusicPlaying(false);
                    setConfirmDiscard(false);
                    onClose();
                  }}
                >
                  Discard
                </button>
              </div>
            </div>
          )}

          {saveError && (
            <div className="gift-studio-notice is-error" role="alert">
              <div className="gift-notice-lead">
                <span className="gift-notice-mark" aria-hidden="true">
                  <AlertCircle />
                </span>
                <div className="gift-notice-copy">
                  <p className="gift-notice-text">{saveError}</p>
                </div>
              </div>
              <div className="gift-notice-actions">
                <button
                  type="button"
                  className="gift-notice-btn is-keep"
                  disabled={savingMedia}
                  onClick={commitSave}
                >
                  Retry
                </button>
              </div>
            </div>
          )}

          <div className="gift-studio-scroll">
            {StudioControls && (
              <Suspense fallback={null}>
                <StudioControls
                  config={draft.config}
                  onChange={updateConfig}
                  stageState={stageState}
                  savedAssetUrl={savedAssetUrl}
                  registerPrepareSave={registerPrepareSave}
                  onUploadGiftAsset={onUploadGiftAsset}
                  markDirty={markDirty}
                />
              </Suspense>
            )}

            <div className="gift-studio-note-block">
              <label htmlFor={noteId} className="gift-note-head">
                <span>Little note (optional)</span>
                <span
                  className={`field-meter${noteTone ? ` is-${noteTone}` : " is-muted"}`}
                >
                  {noteLen} / {limits.giftNote}
                </span>
              </label>
              <input
                id={noteId}
                type="text"
                dir="auto"
                maxLength={limits.giftNote}
                placeholder="Write a short note tucked with this gift…"
                value={draft.note || ""}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    commitSave();
                  }
                }}
                onPaste={(e) => {
                  const raw = e.clipboardData?.getData("text/plain");
                  if (typeof raw !== "string") return;
                  e.preventDefault();
                  const el = e.currentTarget;
                  const cur = draft.note || "";
                  const start = el.selectionStart ?? cur.length;
                  const end = el.selectionEnd ?? cur.length;
                  const before = cur.slice(0, start);
                  const after = cur.slice(end);
                  const cleaned = sanitizeSingleLine(raw, limits.giftNote);
                  const inserted = truncateCodeUnits(
                    cleaned,
                    Math.max(0, limits.giftNote - before.length - after.length),
                  );
                  setConfirmDiscard(false);
                  setDraft((prev) => ({ ...prev, note: before + inserted + after }));
                  requestAnimationFrame(() => {
                    if (document.activeElement === el) {
                      const pos = before.length + inserted.length;
                      el.setSelectionRange?.(pos, pos);
                    }
                  });
                }}
                onChange={(e) => {
                  setConfirmDiscard(false);
                  setDraft((prev) => ({
                    ...prev,
                    note: sanitizeSingleLine(e.target.value, limits.giftNote),
                  }));
                }}
              />
            </div>
          </div>

          <div className="gift-studio-foot">
            <button
              type="button"
              className="gift-cancel-btn"
              disabled={savingMedia}
              onClick={requestClose}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="gift-add-btn"
              disabled={cannotAdd || savingMedia}
              title={
                missingCustomStems
                  ? "Add at least one stem or pick a pre-made bouquet"
                  : cannotAdd
                    ? "Remove one of your 3 included gifts to add another"
                    : undefined
              }
            >
              {savingMedia
                ? "Saving…"
                : mode === "edit"
                  ? "Update gift"
                  : "Add to letter"}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
