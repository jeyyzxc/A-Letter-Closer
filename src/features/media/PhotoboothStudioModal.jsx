import React, { useEffect, useId, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  ImagePlus,
  Minus,
  Move,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import {
  MAX_PHOTOBOOTH_OVERLAYS,
  MAX_PHOTOBOOTH_PHOTOS,
  PHOTOBOOTH_DECORATION_OPTIONS,
  PHOTOBOOTH_FRAME_COLORS,
  PHOTOBOOTH_LAYOUTS,
  PHOTOBOOTH_STICKER_KINDS,
  buildDefaultPhotoboothOverlays,
  createDefaultOverlaysForKind,
  resolvePhotoboothOverlays,
} from "../../../shared/gifts.mjs";
import { limitsMB } from "../../../shared/catalog.mjs";
import { sanitizeSingleLine } from "../../../shared/model.mjs";
import { useModalScrollLock } from "../../components/scrollLock";
import {
  StudioMultiOptionGroup,
  StudioOptionGroup,
} from "../gifts/studios/StudioParts";
import { compressPhotoboothImage } from "./imageCompress";
import { PhotoboothDateField } from "./PhotoboothCalendar";
import { PhotoboothStrip, resolvePhotoboothSlots } from "./PhotoboothStrip";

const STUDIO_SECTIONS = [
  { id: "photos", label: "Photos" },
  { id: "frame", label: "Frame & Style" },
  { id: "overlays", label: "Overlays" },
  { id: "note", label: "Note & Date" },
];

function trapTab(e, dialog) {
  if (e.key !== "Tab" || !dialog) return;
  const items = Array.from(
    dialog.querySelectorAll(
      'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((el) => el.offsetParent !== null);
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

function cleanSlotArray(slots) {
  const arr = [...slots];
  while (arr.length > 0 && !arr[arr.length - 1]) arr.pop();
  return arr;
}

/**
 * Calm, Clutter-Free Photobooth Strip Studio Modal:
 * - Direct drag-to-pan photo framing on the live strip + minimalist inline Zoom & slot bar
 * - Curated quick-jump sections (Photos · Frame & Style · Overlays · Note & Date)
 * - Clean circular pastel/pattern swatches with active checkmarks & tooltips
 * - Manually draggable decorative overlays (move, scale, rotate, delete, reset positions)
 * - Bespoke warm-editorial Calendar Picker paired with free-type Date stamp input
 */
export function PhotoboothStudioModal({
  open,
  photobooth,
  letterId,
  assets = [],
  fallbackPhotoAssets = [],
  usedBytes = 0,
  onUploadPhoto,
  onDetachPhoto,
  onChangePhotobooth,
  onClose,
}) {
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const scrollRef = useRef(null);
  const sectionRefs = useRef({});
  const multiInputRef = useRef(null);
  const slotInputRef = useRef(null);
  const titleId = useId();
  const zoomSliderId = useId();

  const [activeSection, setActiveSection] = useState("photos");
  const [selectedSlot, setSelectedSlot] = useState(0);
  const [selectedOverlayId, setSelectedOverlayId] = useState(null);
  const [uploadBusy, setUploadBusy] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [error, setError] = useState("");
  const [retryAction, setRetryAction] = useState(null);
  const targetSlotRef = useRef(null);

  useModalScrollLock(open);

  const { pb, slots } = resolvePhotoboothSlots(photobooth, fallbackPhotoAssets);
  const pbRef = useRef(pb);
  pbRef.current = pb;
  const slotsRef = useRef(slots);
  slotsRef.current = slots;

  const overlayItems = resolvePhotoboothOverlays(pb);
  const filledCount = slots.filter(Boolean).length;
  const activeKey = slots[selectedSlot] || "";
  const rawFraming = (activeKey && pb.framing?.[activeKey]) || {};
  const activeFraming = {
    x: typeof rawFraming.x === "number" ? rawFraming.x : 50,
    y: typeof rawFraming.y === "number" ? rawFraming.y : 50,
    zoom: typeof rawFraming.zoom === "number" ? rawFraming.zoom : 100,
  };
  const framingIsDefault =
    activeFraming.x === 50 &&
    activeFraming.y === 50 &&
    activeFraming.zoom === 100;
  const zoomPct = Math.round(((activeFraming.zoom - 100) / 150) * 100);
  const remainingBytes = Math.max(0, limitsMB.letter * 1024 * 1024 - usedBytes);
  const activeFrameInfo =
    PHOTOBOOTH_FRAME_COLORS[pb.frameColor] || PHOTOBOOTH_FRAME_COLORS.ivory;

  useEffect(() => {
    if (!open) return;
    setError("");
    setRetryAction(null);
    setUploadProgress(null);
    setSelectedOverlayId(null);
    setActiveSection("photos");
    setSelectedSlot((prev) => (prev >= pb.layout ? 0 : prev));
    const dialog = dialogRef.current;
    const prevFocus = document.activeElement;
    if (dialog && !dialog.open) dialog.showModal();
    const raf = requestAnimationFrame(() =>
      closeRef.current?.focus({ preventScroll: true }),
    );
    return () => {
      cancelAnimationFrame(raf);
      if (dialog?.open) dialog.close();
      prevFocus?.focus?.({ preventScroll: true });
    };
  }, [open]);

  useEffect(() => {
    if (selectedSlot >= pb.layout) setSelectedSlot(Math.max(0, pb.layout - 1));
  }, [pb.layout, selectedSlot]);

  if (!open) return null;

  function patchPb(patch) {
    const next = {
      ...pbRef.current,
      ...patch,
    };
    pbRef.current = next;
    onChangePhotobooth(next);
  }

  function jumpToSection(id) {
    setActiveSection(id);
    const el = sectionRefs.current[id];
    if (el && scrollRef.current) {
      const containerTop = scrollRef.current.getBoundingClientRect().top;
      const elTop = el.getBoundingClientRect().top;
      const target = scrollRef.current.scrollTop + (elTop - containerTop) - 6;
      scrollRef.current.scrollTo({
        top: Math.max(0, target),
        behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
      });
    }
  }

  function handleScrollSections() {
    const scroller = scrollRef.current;
    if (!scroller) return;
    if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 16) {
      setActiveSection((prev) => (prev === "note" ? prev : "note"));
      return;
    }
    const baseTop = scroller.getBoundingClientRect().top + 36;
    let current = "photos";
    for (const sec of STUDIO_SECTIONS) {
      const el = sectionRefs.current[sec.id];
      if (!el) continue;
      if (el.getBoundingClientRect().top <= baseTop) {
        current = sec.id;
      }
    }
    setActiveSection((prev) => (prev === current ? prev : current));
  }

  async function handleMultiUpload(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    setError("");
    setRetryAction(null);
    setUploadBusy(true);

    const nextSlots = [...slotsRef.current];
    let localRemaining = remainingBytes;
    let lastIndex = selectedSlot;

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const emptyIdx = nextSlots.findIndex((k) => !k);
        if (emptyIdx === -1) {
          setError(
            `All ${pbRef.current.layout} frame slots are filled. Switch to a larger layout or replace a slot.`,
          );
          break;
        }

        setUploadProgress({
          current: i + 1,
          total: files.length,
          slotIndex: emptyIdx,
        });
        setSelectedSlot(emptyIdx);
        setSelectedOverlayId(null);

        try {
          const compressed = await compressPhotoboothImage(file);
          if (compressed.size > localRemaining) {
            setError(
              "This letter has reached its storage limit. Remove a photo or choose a smaller image.",
            );
            break;
          }
          const res = await onUploadPhoto(compressed);
          if (!res?.key) {
            throw new Error("Could not finish uploading this photo. Please try again.");
          }
          nextSlots[emptyIdx] = res.key;
          localRemaining -= compressed.size;
          lastIndex = emptyIdx;
          slotsRef.current = [...nextSlots];
          patchPb({ photos: cleanSlotArray(nextSlots) });
        } catch (err) {
          const remainingFiles = files.slice(i);
          setError(
            err?.message ||
              "Couldn’t finish uploading your photo. Check your connection and try again.",
          );
          setRetryAction(() => () => handleMultiUpload(remainingFiles));
          break;
        }
      }
      setSelectedSlot(lastIndex);
    } finally {
      setUploadBusy(false);
      setUploadProgress(null);
    }
  }

  async function handleSlotUpload(file, explicitIdx = null) {
    if (!file) return;
    const idx =
      typeof explicitIdx === "number"
        ? explicitIdx
        : typeof targetSlotRef.current === "number"
          ? targetSlotRef.current
          : selectedSlot;
    targetSlotRef.current = null;
    setError("");
    setRetryAction(null);
    setUploadBusy(true);
    setUploadProgress({ current: 1, total: 1, slotIndex: idx });
    try {
      const compressed = await compressPhotoboothImage(file);
      const oldKey = slotsRef.current[idx];
      const oldAsset = oldKey ? assets.find((a) => a.key === oldKey) : null;
      if (compressed.size > remainingBytes + (oldAsset?.size || 0)) {
        throw new Error(
          "This letter has reached its storage limit. Remove a photo or choose a smaller image.",
        );
      }
      if (oldAsset) {
        await onDetachPhoto(oldAsset);
      }
      const res = await onUploadPhoto(compressed);
      if (!res?.key) {
        throw new Error("Could not finish uploading this photo. Please try again.");
      }
      const nextSlots = [...slotsRef.current];
      nextSlots[idx] = res.key;
      const nextFraming = { ...(pbRef.current.framing || {}) };
      if (oldKey) delete nextFraming[oldKey];
      slotsRef.current = nextSlots;
      patchPb({ photos: cleanSlotArray(nextSlots), framing: nextFraming });
      setSelectedSlot(idx);
      setSelectedOverlayId(null);
    } catch (err) {
      setError(
        err?.message ||
          "Couldn’t upload this photo right now. Check your connection and try again.",
      );
      setRetryAction(() => () => handleSlotUpload(file, idx));
    } finally {
      setUploadBusy(false);
      setUploadProgress(null);
    }
  }

  async function handleRemoveSlot(idx) {
    const key = slots[idx];
    if (!key) return;
    setError("");
    setRetryAction(null);
    setUploadBusy(true);
    try {
      const asset = assets.find((a) => a.key === key);
      if (asset) await onDetachPhoto(asset);
      const nextSlots = [...slots];
      nextSlots[idx] = "";
      const nextFraming = { ...(pb.framing || {}) };
      delete nextFraming[key];
      patchPb({ photos: cleanSlotArray(nextSlots), framing: nextFraming });
    } catch (e) {
      setError(e?.message || "Could not remove this photo.");
    } finally {
      setUploadBusy(false);
    }
  }

  function handleSwapSlot(fromIdx, delta) {
    const toIdx = fromIdx + delta;
    if (toIdx < 0 || toIdx >= pb.layout) return;
    const nextSlots = [...slots];
    const tmp = nextSlots[fromIdx];
    nextSlots[fromIdx] = nextSlots[toIdx];
    nextSlots[toIdx] = tmp;
    patchPb({ photos: cleanSlotArray(nextSlots) });
    setSelectedSlot(toIdx);
  }

  function handleSlotClick(idx, opts = {}) {
    setSelectedOverlayId(null);
    setSelectedSlot(idx);
    if (!opts.fromPan && !slots[idx] && !uploadBusy) {
      targetSlotRef.current = idx;
      slotInputRef.current?.click();
    }
  }

  function handleUpdateSlotFraming(key, nextFrame) {
    if (!key) return;
    const x = Math.max(0, Math.min(100, Math.round(nextFrame.x * 10) / 10));
    const y = Math.max(0, Math.min(100, Math.round(nextFrame.y * 10) / 10));
    const zoom = Math.max(100, Math.min(250, Math.round(nextFrame.zoom)));
    patchPb({
      framing: {
        ...(pbRef.current.framing || {}),
        [key]: { x, y, zoom },
      },
    });
  }

  function handleToggleDecoration(deco) {
    const currentDecos = pbRef.current.decorations || [];
    const exists = currentDecos.includes(deco);
    const nextDecos = exists
      ? currentDecos.filter((d) => d !== deco)
      : [...currentDecos, deco];

    if (!PHOTOBOOTH_STICKER_KINDS.includes(deco)) {
      patchPb({ decorations: nextDecos });
      return;
    }

    const currentItems = resolvePhotoboothOverlays(pbRef.current);
    let nextItems;
    if (exists) {
      nextItems = currentItems.filter((item) => item.kind !== deco);
      if (selectedOverlayId && !nextItems.some((item) => item.id === selectedOverlayId)) {
        setSelectedOverlayId(null);
      }
    } else {
      const additions = createDefaultOverlaysForKind(deco);
      const existingIds = new Set(currentItems.map((it) => it.id));
      const uniqueAdds = additions.filter((it) => !existingIds.has(it.id));
      nextItems = [...currentItems, ...uniqueAdds].slice(0, MAX_PHOTOBOOTH_OVERLAYS);
    }
    patchPb({ decorations: nextDecos, overlayItems: nextItems });
  }

  function handleUpdateOverlay(id, patch) {
    const currentItems = resolvePhotoboothOverlays(pbRef.current);
    const nextItems = currentItems.map((item) =>
      item.id === id ? { ...item, ...patch } : item,
    );
    patchPb({ overlayItems: nextItems });
  }

  function handleDeleteOverlay(id) {
    const currentItems = resolvePhotoboothOverlays(pbRef.current);
    const target = currentItems.find((item) => item.id === id);
    const nextItems = currentItems.filter((item) => item.id !== id);
    let nextDecos = pbRef.current.decorations || [];
    if (
      target &&
      !nextItems.some((item) => item.kind === target.kind) &&
      nextDecos.includes(target.kind)
    ) {
      nextDecos = nextDecos.filter((d) => d !== target.kind);
    }
    setSelectedOverlayId(null);
    patchPb({ decorations: nextDecos, overlayItems: nextItems });
  }

  function handleResetOverlayPositions() {
    const resetItems = buildDefaultPhotoboothOverlays(pbRef.current.decorations || []);
    setSelectedOverlayId(null);
    patchPb({ overlayItems: resetItems });
  }

  const stageCaption = uploadProgress
    ? `Uploading photo ${uploadProgress.current} of ${uploadProgress.total}…`
    : selectedOverlayId
      ? "Drag sticker to reposition · use toolbar to scale, rotate, or remove"
      : activeKey
        ? `Photo ${selectedSlot + 1} of ${pb.layout} · drag inside frame to pan`
        : filledCount === 0
          ? "Click any frame slot or add photos to begin"
          : `Slot ${selectedSlot + 1} of ${pb.layout} is empty · click to upload`;

  return (
    <dialog
      ref={dialogRef}
      className="gift-studio-dialog pb-studio-dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        if (!uploadBusy) onClose();
      }}
      onKeyDown={(e) => trapTab(e, dialogRef.current)}
      onClick={(e) => {
        if (e.target === dialogRef.current && !uploadBusy) onClose();
      }}
    >
      <div className="gift-studio-shell pb-studio-shell">
        {/* Left Interactive Print Preview Stage */}
        <div
          className="gift-studio-stage pb-studio-stage"
          onPointerDown={(e) => {
            if (e.target === e.currentTarget && selectedOverlayId) {
              setSelectedOverlayId(null);
            }
          }}
        >
          <div
            className="pb-studio-mat"
            onPointerDown={(e) => {
              if (e.target === e.currentTarget && selectedOverlayId) {
                setSelectedOverlayId(null);
              }
            }}
          >
            <PhotoboothStrip
              photobooth={pb}
              fallbackPhotoAssets={fallbackPhotoAssets}
              letterId={letterId}
              assets={assets}
              variant="studio"
              selectedSlot={selectedSlot}
              uploadingSlot={uploadProgress ? uploadProgress.slotIndex : -1}
              selectedOverlayId={selectedOverlayId}
              onSelectSlot={handleSlotClick}
              onUpdateSlotFraming={handleUpdateSlotFraming}
              onSelectOverlay={(id) => setSelectedOverlayId(id)}
              onUpdateOverlay={handleUpdateOverlay}
              onDeleteOverlay={handleDeleteOverlay}
            />
            <p className="pb-stage-tip">{stageCaption}</p>
          </div>
        </div>

        {/* Right Controls Panel */}
        <div className="gift-studio-body">
          <div className="gift-studio-head">
            <div className="gift-studio-title-wrap">
              <h2 id={titleId}>Photobooth Strip Studio</h2>
              <p className="gift-studio-sub">
                {filledCount > 0
                  ? `${filledCount} of ${pb.layout} frames filled`
                  : "Pick a layout, frame color, and playful print accents"}
              </p>
            </div>
            <button
              ref={closeRef}
              type="button"
              className="gift-studio-close"
              aria-label="Close photobooth studio"
              disabled={uploadBusy}
              onClick={onClose}
            >
              <X aria-hidden="true" />
            </button>
          </div>

          {/* Calm Editorial Quick-Jump Section Bar */}
          <nav className="pb-section-nav" aria-label="Photobooth studio sections">
            {STUDIO_SECTIONS.map((sec) => (
              <button
                key={sec.id}
                type="button"
                className={`pb-section-tab${activeSection === sec.id ? " is-active" : ""}`}
                aria-current={activeSection === sec.id ? "true" : undefined}
                onClick={() => jumpToSection(sec.id)}
              >
                {sec.label}
              </button>
            ))}
          </nav>

          {error && (
            <div className="gift-studio-notice is-error" role="alert">
              <div className="gift-notice-lead">
                <span className="gift-notice-mark" aria-hidden="true">
                  <AlertCircle />
                </span>
                <div className="gift-notice-copy">
                  <p className="gift-notice-text">{error}</p>
                </div>
              </div>
              {retryAction && (
                <div className="gift-notice-actions">
                  <button
                    type="button"
                    className="gift-notice-btn is-keep"
                    disabled={uploadBusy}
                    onClick={() => retryAction()}
                  >
                    Retry
                  </button>
                </div>
              )}
            </div>
          )}

          <div
            className="gift-studio-scroll pb-studio-scroll"
            ref={scrollRef}
            onScroll={handleScrollSections}
          >
            {/* Hidden file inputs */}
            <input
              ref={multiInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="sr-only"
              aria-label="Upload photobooth photos"
              onChange={(e) => {
                const fl = e.target.files;
                handleMultiUpload(fl);
                e.target.value = "";
              }}
            />
            <input
              ref={slotInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              aria-label="Upload photo for selected slot"
              onChange={(e) => {
                const f = e.target.files?.[0];
                handleSlotUpload(f);
                e.target.value = "";
              }}
            />

            {/* SECTION 1: PHOTOS & DIRECT-MANIPULATION SLOT BAR */}
            <section
              className="pb-section-block"
              ref={(el) => {
                sectionRefs.current.photos = el;
              }}
            >
              <div className="pb-upload-bar">
                <button
                  type="button"
                  className="pb-upload-primary"
                  disabled={uploadBusy || filledCount >= pb.layout}
                  onClick={() => multiInputRef.current?.click()}
                >
                  <ImagePlus aria-hidden="true" />
                  <span>
                    {uploadProgress
                      ? `Uploading photo ${uploadProgress.current} of ${uploadProgress.total}…`
                      : filledCount >= pb.layout
                        ? `All ${pb.layout} frames filled`
                        : "Add photos (auto-fill empty frames)"}
                  </span>
                </button>
              </div>

              {activeKey && (
                <div className="pb-slot-bar">
                  <div className="pb-slot-bar-top">
                    <span className="pb-slot-badge">
                      Photo {selectedSlot + 1} of {pb.layout}
                    </span>
                    <div className="pb-slot-actions">
                      <button
                        type="button"
                        className="pb-slot-btn"
                        aria-label={`Move photo ${selectedSlot + 1} earlier`}
                        title="Move earlier"
                        disabled={uploadBusy || selectedSlot === 0}
                        onClick={() => handleSwapSlot(selectedSlot, -1)}
                      >
                        <ArrowLeft aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="pb-slot-btn"
                        aria-label={`Move photo ${selectedSlot + 1} later`}
                        title="Move later"
                        disabled={uploadBusy || selectedSlot >= pb.layout - 1}
                        onClick={() => handleSwapSlot(selectedSlot, 1)}
                      >
                        <ArrowRight aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="pb-slot-btn is-labeled"
                        disabled={uploadBusy}
                        onClick={() => {
                          targetSlotRef.current = selectedSlot;
                          slotInputRef.current?.click();
                        }}
                      >
                        <RefreshCw aria-hidden="true" />
                        <span>Replace</span>
                      </button>
                      <button
                        type="button"
                        className="pb-slot-btn is-danger"
                        aria-label={`Remove photo in slot ${selectedSlot + 1}`}
                        title="Remove photo"
                        disabled={uploadBusy}
                        onClick={() => handleRemoveSlot(selectedSlot)}
                      >
                        <Trash2 aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Calm Inline Zoom Bar (Horizontal & Vertical sliders replaced by direct drag-to-pan!) */}
                  <div className="pb-slot-bar-zoom">
                    <label htmlFor={zoomSliderId} className="pb-inline-zoom-label">
                      Zoom <span>{activeFraming.zoom}%</span>
                    </label>
                    <button
                      type="button"
                      className="pb-zoom-mini-btn"
                      aria-label="Zoom out"
                      disabled={activeFraming.zoom <= 100}
                      onClick={() =>
                        handleUpdateSlotFraming(activeKey, {
                          ...activeFraming,
                          zoom: Math.max(100, activeFraming.zoom - 10),
                        })
                      }
                    >
                      <Minus aria-hidden="true" />
                    </button>
                    <input
                      id={zoomSliderId}
                      type="range"
                      className="pb-zoom-range"
                      min="100"
                      max="250"
                      step="5"
                      value={activeFraming.zoom}
                      style={{ "--range-pct": `${zoomPct}%` }}
                      onChange={(e) =>
                        handleUpdateSlotFraming(activeKey, {
                          ...activeFraming,
                          zoom: Number(e.target.value),
                        })
                      }
                    />
                    <button
                      type="button"
                      className="pb-zoom-mini-btn"
                      aria-label="Zoom in"
                      disabled={activeFraming.zoom >= 250}
                      onClick={() =>
                        handleUpdateSlotFraming(activeKey, {
                          ...activeFraming,
                          zoom: Math.min(250, activeFraming.zoom + 10),
                        })
                      }
                    >
                      <Plus aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="pb-zoom-mini-btn"
                      aria-label="Reset photo framing"
                      title="Reset framing"
                      disabled={framingIsDefault}
                      onClick={() =>
                        handleUpdateSlotFraming(activeKey, { x: 50, y: 50, zoom: 100 })
                      }
                    >
                      <RotateCcw aria-hidden="true" />
                    </button>
                  </div>

                  <p className="pb-pan-whisper">
                    <Move aria-hidden="true" />
                    <span>Drag the photo on the strip to reposition</span>
                  </p>
                </div>
              )}
            </section>

            {/* SECTION 2: FRAME & STYLE (Layout + Clean Circular Swatches) */}
            <section
              className="pb-section-block"
              ref={(el) => {
                sectionRefs.current.frame = el;
              }}
            >
              <StudioOptionGroup
                label="Strip layout"
                hint={`Up to ${MAX_PHOTOBOOTH_PHOTOS} photos`}
                value={pb.layout}
                options={PHOTOBOOTH_LAYOUTS.map((n) => ({
                  value: n,
                  label:
                    n === 1
                      ? "1 Polaroid"
                      : n === 8
                        ? "8 Double"
                        : `${n} Strip`,
                }))}
                onSelect={(layout) => patchPb({ layout })}
              />

              {pb.layout === 4 && (
                <StudioOptionGroup
                  label="4-photo arrangement"
                  value={pb.gridMode}
                  options={[
                    { value: "strip", label: "Classic 1×4 Strip" },
                    { value: "grid", label: "2×2 Booth Grid" },
                  ]}
                  onSelect={(gridMode) => patchPb({ gridMode })}
                />
              )}

              <div className="gs-group">
                <div className="gs-legend">
                  <span>Frame color & finish</span>
                  <span className="gs-legend-hint">{activeFrameInfo.label}</span>
                </div>
                <div
                  className="pb-swatch-row"
                  role="group"
                  aria-label="Frame color and finish"
                >
                  {Object.entries(PHOTOBOOTH_FRAME_COLORS).map(([value, info]) => {
                    const active = pb.frameColor === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        className={`pb-swatch-circle${info.pattern ? ` is-pattern-${info.pattern}` : ""}${active ? " is-active" : ""}`}
                        aria-label={info.label}
                        title={info.label}
                        aria-pressed={active}
                        style={{
                          "--chip-bg": info.bg,
                          "--chip-border": info.border,
                        }}
                        onClick={() => patchPb({ frameColor: value })}
                      >
                        {active && (
                          <span className="pb-swatch-check" aria-hidden="true">
                            <Check />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* SECTION 3: DECORATIVE OVERLAYS (Draggable Stickers + Reset) */}
            <section
              className="pb-section-block"
              ref={(el) => {
                sectionRefs.current.overlays = el;
              }}
            >
              <div className="pb-overlay-sec-head">
                <span className="gs-legend-title">Decorative overlays</span>
                {overlayItems.length > 0 ? (
                  <button
                    type="button"
                    className="pb-reset-overlays-btn"
                    onClick={handleResetOverlayPositions}
                  >
                    <RotateCcw aria-hidden="true" />
                    <span>Reset overlay positions</span>
                  </button>
                ) : (
                  <span className="gs-legend-hint">Toggle & drag on strip</span>
                )}
              </div>

              <StudioMultiOptionGroup
                label="Overlay accents"
                hideLegend
                options={PHOTOBOOTH_DECORATION_OPTIONS}
                selected={pb.decorations}
                min={0}
                max={PHOTOBOOTH_DECORATION_OPTIONS.length}
                onToggle={handleToggleDecoration}
              />

              {overlayItems.length > 0 && (
                <p className="pb-overlay-tip">
                  Click any sticker on the strip to drag, scale, rotate, or delete it.
                </p>
              )}
            </section>

            {/* SECTION 4: NOTE & BESPOKE CALENDAR DATE STAMP */}
            <section
              className="pb-section-block"
              ref={(el) => {
                sectionRefs.current.note = el;
              }}
            >
              <label className="gs-inline-field">
                <span className="gs-legend">
                  <span>Little note on strip (optional)</span>
                  <span className="gs-legend-hint">{pb.caption.length} / 80</span>
                </span>
                <input
                  type="text"
                  dir="auto"
                  maxLength={80}
                  placeholder="e.g., Sunday afternoon by the pier"
                  value={pb.caption}
                  onChange={(e) =>
                    patchPb({ caption: sanitizeSingleLine(e.target.value, 80) })
                  }
                />
              </label>

              <div className="pb-date-group">
                <label className="permission gs-toggle-row">
                  <input
                    type="checkbox"
                    checked={pb.dateStamp}
                    onChange={(e) => patchPb({ dateStamp: e.target.checked })}
                  />
                  <span>Print photobooth date stamp</span>
                </label>

                {pb.dateStamp && (
                  <PhotoboothDateField
                    value={pb.dateText}
                    onChange={(dateText) => patchPb({ dateText })}
                  />
                )}
              </div>
            </section>
          </div>

          <div className="gift-studio-foot">
            <button
              type="button"
              className="gift-add-btn"
              disabled={uploadBusy}
              onClick={onClose}
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
