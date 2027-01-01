import React, { useCallback, useEffect, useId, useRef, useState } from "react";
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
import {
  ACCEPTED_IMAGE_ATTR,
  inspectImageFileSync,
  processImageForUpload,
} from "../../utils/imageProcessor";
import { evictAssetUrl, primeAssetUrl } from "../gifts/useAssetUrl";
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
  const [optimisticSlots, setOptimisticSlots] = useState({});
  const [activeUploads, setActiveUploads] = useState(0);
  const [dragOverStage, setDragOverStage] = useState(false);
  const [error, setError] = useState("");
  const [retryAction, setRetryAction] = useState(null);
  const targetSlotRef = useRef(null);
  const tempUrlsRef = useRef(new Set());
  const captionRafRef = useRef(0);
  const pendingCaptionRef = useRef(null);
  const remainingBytesRef = useRef(0);

  const uploadBusy = activeUploads > 0;

  useModalScrollLock(open);

  const { pb, slots } = resolvePhotoboothSlots(photobooth, fallbackPhotoAssets);
  const pbRef = useRef(pb);
  pbRef.current = pb;
  const slotsRef = useRef(slots);
  slotsRef.current = slots;

  const [captionDraft, setCaptionDraft] = useState(pb.caption || "");
  useEffect(() => {
    setCaptionDraft(pb.caption || "");
  }, [pb.caption, open]);

  const overlayItems = resolvePhotoboothOverlays(pb);
  const filledCount = slots.reduce(
    (n, k, idx) => n + (k || optimisticSlots[idx]?.previewUrl ? 1 : 0),
    0,
  );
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
  remainingBytesRef.current = remainingBytes;
  const activeFrameInfo =
    PHOTOBOOTH_FRAME_COLORS[pb.frameColor] || PHOTOBOOTH_FRAME_COLORS.ivory;

  const revokeTempUrl = useCallback((url) => {
    if (!url || !tempUrlsRef.current.has(url)) return;
    tempUrlsRef.current.delete(url);
    try {
      URL.revokeObjectURL(url);
    } catch {
      /* ignore */
    }
  }, []);

  const trackTempUrl = useCallback((url) => {
    if (url) tempUrlsRef.current.add(url);
    return url;
  }, []);

  const clearAllTempUrls = useCallback(() => {
    for (const url of tempUrlsRef.current) {
      try {
        URL.revokeObjectURL(url);
      } catch {
        /* ignore */
      }
    }
    tempUrlsRef.current.clear();
  }, []);

  useEffect(() => {
    if (!open) return;
    setError("");
    setRetryAction(null);
    setOptimisticSlots({});
    setActiveUploads(0);
    setDragOverStage(false);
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
      if (captionRafRef.current) {
        cancelAnimationFrame(captionRafRef.current);
        captionRafRef.current = 0;
      }
      clearAllTempUrls();
      if (dialog?.open) dialog.close();
      prevFocus?.focus?.({ preventScroll: true });
    };
  }, [open, clearAllTempUrls]);

  useEffect(() => {
    if (selectedSlot >= pb.layout) setSelectedSlot(Math.max(0, pb.layout - 1));
  }, [pb.layout, selectedSlot]);

  const patchPb = useCallback(
    (patch) => {
      const next = {
        ...pbRef.current,
        ...patch,
      };
      pbRef.current = next;
      onChangePhotobooth(next);
    },
    [onChangePhotobooth],
  );

  const handleSlotClick = useCallback((idx, opts = {}) => {
    setSelectedOverlayId(null);
    setSelectedSlot(idx);
    if (!opts.fromPan && !slotsRef.current[idx]) {
      targetSlotRef.current = idx;
      slotInputRef.current?.click();
    }
  }, []);

  const handleUpdateSlotFraming = useCallback(
    (key, nextFrame) => {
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
    },
    [patchPb],
  );

  if (!open) return null;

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

  async function processAndUploadIntoSlot(file, slotIdx, { batch = true, oldAsset = null, oldKey = "" } = {}) {
    const info = inspectImageFileSync(file);
    let initialPreviewUrl = "";
    if (info.canInstantPreview) {
      initialPreviewUrl = trackTempUrl(URL.createObjectURL(file));
    }

    // Step A: Instant Optimistic Preview (<50ms) or calm per-slot HEIC decoding spinner
    setOptimisticSlots((prev) => ({
      ...prev,
      [slotIdx]: {
        previewUrl: initialPreviewUrl,
        status: info.isHeic ? "decoding" : "uploading",
      },
    }));

    let compressedPreviewUrl = "";
    try {
      // Step B: Off-main-thread EXIF-safe decode + resize (<=1280px) + WebP/JPEG compression
      const processed = await processImageForUpload(file, {
        maxDim: 1280,
        quality: 0.82,
        jpegQuality: 0.85,
      });

      const budget = remainingBytesRef.current + (oldAsset?.size || 0);
      if (processed.size > budget) {
        throw new Error(
          "This letter has reached its storage limit. Remove a photo or choose a smaller image.",
        );
      }

      // Immediately show compressed crisp preview (critical for HEIC/HEIF right after decode!)
      compressedPreviewUrl = trackTempUrl(URL.createObjectURL(processed.blob));
      setOptimisticSlots((prev) => ({
        ...prev,
        [slotIdx]: {
          previewUrl: compressedPreviewUrl,
          status: "uploading",
        },
      }));
      if (initialPreviewUrl) {
        revokeTempUrl(initialPreviewUrl);
        initialPreviewUrl = "";
      }

      if (oldAsset) {
        await onDetachPhoto(oldAsset);
        if (oldKey) evictAssetUrl(oldKey, { id: letterId });
      }

      // Step C: Non-blocking binary upload (parallel-safe via batch flag)
      const res = await onUploadPhoto(processed.blob, { batch });
      if (!res?.key) {
        throw new Error("Could not finish uploading this photo. Please try again.");
      }

      remainingBytesRef.current = Math.max(
        0,
        remainingBytesRef.current + (oldAsset?.size || 0) - processed.size,
      );

      // Promote compressed blob URL into the asset URL cache so swapping to res.key has 0ms flicker
      tempUrlsRef.current.delete(compressedPreviewUrl);
      primeAssetUrl(res.key, { id: letterId }, compressedPreviewUrl);
      compressedPreviewUrl = "";

      const nextSlots = [...slotsRef.current];
      nextSlots[slotIdx] = res.key;
      const nextFraming = { ...(pbRef.current.framing || {}) };
      if (oldKey && oldKey !== res.key) delete nextFraming[oldKey];
      slotsRef.current = nextSlots;
      patchPb({ photos: cleanSlotArray(nextSlots), framing: nextFraming });

      setOptimisticSlots((prev) => {
        if (!prev[slotIdx]) return prev;
        const copy = { ...prev };
        delete copy[slotIdx];
        return copy;
      });
      return { ok: true, slotIdx, key: res.key };
    } catch (err) {
      if (initialPreviewUrl) revokeTempUrl(initialPreviewUrl);
      if (compressedPreviewUrl) revokeTempUrl(compressedPreviewUrl);
      setOptimisticSlots((prev) => {
        if (!prev[slotIdx]) return prev;
        const copy = { ...prev };
        delete copy[slotIdx];
        return copy;
      });
      return { ok: false, slotIdx, file, error: err };
    }
  }

  async function handleMultiUpload(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    setError("");
    setRetryAction(null);

    const occupied = new Set(
      slotsRef.current
        .map((k, idx) => (k || optimisticSlots[idx] ? idx : -1))
        .filter((idx) => idx >= 0),
    );
    const assignments = [];
    let overflowed = false;
    for (const file of files) {
      let emptyIdx = -1;
      for (let i = 0; i < pbRef.current.layout; i++) {
        if (!occupied.has(i)) {
          emptyIdx = i;
          break;
        }
      }
      if (emptyIdx === -1) {
        overflowed = true;
        break;
      }
      occupied.add(emptyIdx);
      assignments.push({ file, slotIdx: emptyIdx });
    }

    if (!assignments.length) {
      setError(
        `All ${pbRef.current.layout} frame slots are filled. Switch to a larger layout or replace a slot.`,
      );
      return;
    }

    setSelectedSlot(assignments[0].slotIdx);
    setSelectedOverlayId(null);
    setActiveUploads((n) => n + assignments.length);

    const failedFiles = [];
    let firstErrMsg = "";
    const concurrency = Math.min(3, assignments.length);
    let cursor = 0;

    async function worker() {
      while (cursor < assignments.length) {
        const current = assignments[cursor++];
        const outcome = await processAndUploadIntoSlot(current.file, current.slotIdx, {
          batch: true,
        });
        setActiveUploads((n) => Math.max(0, n - 1));
        if (!outcome.ok) {
          failedFiles.push(current.file);
          if (!firstErrMsg) {
            firstErrMsg =
              outcome.error?.message ||
              "Couldn’t finish uploading your photo. Check your connection and try again.";
          }
        }
      }
    }

    await Promise.all(Array.from({ length: concurrency }, () => worker()));

    if (failedFiles.length) {
      setError(firstErrMsg);
      setRetryAction(() => () => handleMultiUpload(failedFiles));
    } else if (overflowed) {
      setError(
        `Filled all ${pbRef.current.layout} frame slots. Switch to a larger layout to add more photos.`,
      );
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

    const oldKey = slotsRef.current[idx] || "";
    const oldAsset = oldKey ? assets.find((a) => a.key === oldKey) : null;
    setSelectedSlot(idx);
    setSelectedOverlayId(null);
    setActiveUploads((n) => n + 1);

    const outcome = await processAndUploadIntoSlot(file, idx, {
      batch: !oldAsset,
      oldAsset,
      oldKey,
    });
    setActiveUploads((n) => Math.max(0, n - 1));

    if (!outcome.ok) {
      setError(
        outcome.error?.message ||
          "Couldn’t upload this photo right now. Check your connection and try again.",
      );
      setRetryAction(() => () => handleSlotUpload(file, idx));
    }
  }

  async function handleRemoveSlot(idx) {
    const key = slots[idx];
    if (!key) return;
    setError("");
    setRetryAction(null);
    setActiveUploads((n) => n + 1);
    try {
      const asset = assets.find((a) => a.key === key);
      if (asset) await onDetachPhoto(asset);
      evictAssetUrl(key, { id: letterId });
      const nextSlots = [...slotsRef.current];
      nextSlots[idx] = "";
      const nextFraming = { ...(pbRef.current.framing || {}) };
      delete nextFraming[key];
      slotsRef.current = nextSlots;
      patchPb({ photos: cleanSlotArray(nextSlots), framing: nextFraming });
    } catch (e) {
      setError(e?.message || "Could not remove this photo.");
    } finally {
      setActiveUploads((n) => Math.max(0, n - 1));
    }
  }

  function handleSwapSlot(fromIdx, delta) {
    const toIdx = fromIdx + delta;
    if (toIdx < 0 || toIdx >= pb.layout) return;
    const nextSlots = [...slotsRef.current];
    const tmp = nextSlots[fromIdx];
    nextSlots[fromIdx] = nextSlots[toIdx];
    nextSlots[toIdx] = tmp;
    slotsRef.current = nextSlots;
    patchPb({ photos: cleanSlotArray(nextSlots) });
    setSelectedSlot(toIdx);
  }

  function handleCaptionInput(rawVal) {
    const clean = sanitizeSingleLine(rawVal, 80);
    setCaptionDraft(clean);
    pendingCaptionRef.current = clean;
    if (!captionRafRef.current) {
      captionRafRef.current = requestAnimationFrame(() => {
        captionRafRef.current = 0;
        if (pendingCaptionRef.current !== null) {
          patchPb({ caption: pendingCaptionRef.current });
          pendingCaptionRef.current = null;
        }
      });
    }
  }

  function handleDropFiles(e) {
    e.preventDefault();
    e.stopPropagation();
    setDragOverStage(false);
    const dropped = e.dataTransfer?.files;
    if (dropped && dropped.length > 0) {
      handleMultiUpload(dropped);
    }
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

  const stageCaption = uploadBusy
    ? activeUploads === 1
      ? "Saving 1 photo in the background…"
      : `Saving ${activeUploads} photos in the background…`
    : selectedOverlayId
      ? "Drag sticker to reposition · use toolbar to scale, rotate, or remove"
      : activeKey
        ? `Photo ${selectedSlot + 1} of ${pb.layout} · drag inside frame to pan`
        : filledCount === 0
          ? "Click a frame, add photos, or drop images right onto the strip"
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
        {/* Left Interactive Print Preview Stage (supports direct drag-and-drop photo files) */}
        <div
          className={`gift-studio-stage pb-studio-stage${dragOverStage ? " is-drag-over" : ""}`}
          onDragOver={(e) => {
            if (e.dataTransfer?.types?.includes("Files")) {
              e.preventDefault();
              if (!dragOverStage) setDragOverStage(true);
            }
          }}
          onDragLeave={(e) => {
            if (e.currentTarget === e.target) setDragOverStage(false);
          }}
          onDrop={handleDropFiles}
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
              optimisticSlots={optimisticSlots}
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
            {/* Hidden file inputs accepting universal modern photo formats incl. iPhone HEIC/HEIF */}
            <input
              ref={multiInputRef}
              type="file"
              accept={ACCEPTED_IMAGE_ATTR}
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
              accept={ACCEPTED_IMAGE_ATTR}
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
                  disabled={filledCount >= pb.layout}
                  onClick={() => multiInputRef.current?.click()}
                >
                  <ImagePlus aria-hidden="true" />
                  <span>
                    {filledCount >= pb.layout
                      ? uploadBusy
                        ? "Saving photos…"
                        : `All ${pb.layout} frames filled`
                      : uploadBusy
                        ? "Add more photos (saving…)"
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
                  <span className="gs-legend-hint">{captionDraft.length} / 80</span>
                </span>
                <input
                  type="text"
                  dir="auto"
                  maxLength={80}
                  placeholder="e.g., Sunday afternoon by the pier"
                  value={captionDraft}
                  onChange={(e) => handleCaptionInput(e.target.value)}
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
              {uploadBusy ? "Saving photos…" : "Done"}
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
