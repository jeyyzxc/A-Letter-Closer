import React, { memo, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import {
  Download,
  ImagePlus,
  Maximize2,
  Minus,
  Plus,
  Printer,
  RotateCw,
  X,
} from "lucide-react";
import {
  PHOTOBOOTH_DECORATION_OPTIONS,
  PHOTOBOOTH_FRAME_COLORS,
  formatDefaultPhotoboothDate,
  normalizePhotobooth,
  resolvePhotoboothOverlays,
} from "../../../shared/gifts.mjs";
import { useAssetUrl } from "../gifts/useAssetUrl";
import { useModalScrollLock } from "../../components/scrollLock";

const OVERLAY_LABELS = Object.fromEntries(
  PHOTOBOOTH_DECORATION_OPTIONS.map((d) => [d.value, d.label]),
);

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function wrapDeg(deg) {
  let d = ((deg + 180) % 360 + 360) % 360 - 180;
  if (d === -180) d = 180;
  return Math.round(d);
}

/**
 * Individual photo frame inside the photobooth strip.
 * In `studio` mode, filled frames support direct drag-to-pan (mouse & touch),
 * smooth wheel zoom, and keyboard arrow-key nudging with guaranteed 0-gap clamping.
 */
const PhotoboothSlotCell = memo(function PhotoboothSlotCell({
  index,
  photoKey,
  optimisticSlot,
  framingX = 50,
  framingY = 50,
  framingZoom = 100,
  letterId,
  token,
  assets,
  variant,
  selected,
  uploading,
  showFilmNumbers,
  onSelectSlot,
  onUpdateSlotFraming,
}) {
  const slotRef = useRef(null);
  const dragRef = useRef(null);
  const rafRef = useRef(0);
  const pendingPanRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const assetUrl = useAssetUrl(photoKey, { id: letterId, token, assets });
  const optPreview = optimisticSlot?.previewUrl || "";
  const optStatus = optimisticSlot?.status || "";
  const displayUrl = optPreview || (photoKey ? assetUrl : "");
  const isDecoding = optStatus === "decoding";
  const isSyncing = Boolean(uploading || optStatus === "uploading");
  const hasVisualPhoto = Boolean(displayUrl);
  const posX = framingX;
  const posY = framingY;
  const zoom = framingZoom;
  const isStudio = variant === "studio";
  const isMini = variant === "mini";
  const isEager = isStudio || variant === "lightbox";
  const canPan = isStudio && Boolean(photoKey) && Boolean(onUpdateSlotFraming);

  useEffect(
    () => () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    },
    [],
  );

  // Attach non-passive wheel listener on selected filled studio slots for smooth scroll-zoom
  useEffect(() => {
    const el = slotRef.current;
    if (!el || !canPan || !selected) return;
    function onWheel(e) {
      if (Math.abs(e.deltaY) < 1) return;
      e.preventDefault();
      const step = e.deltaY < 0 ? 10 : -10;
      const nextZoom = clamp(zoom + step, 100, 250);
      if (nextZoom !== zoom) {
        onUpdateSlotFraming(photoKey, { x: posX, y: posY, zoom: nextZoom });
      }
    }
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [canPan, selected, photoKey, posX, posY, zoom, onUpdateSlotFraming]);

  const imgStyle = {
    objectPosition: `${posX}% ${posY}%`,
    transformOrigin: `${posX}% ${posY}%`,
    transform: zoom > 100 ? `scale(${(zoom / 100).toFixed(3)})` : undefined,
  };

  function handlePointerDown(e) {
    if (!canPan) return;
    if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;
    e.preventDefault();
    onSelectSlot?.(index, { fromPan: true });
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX: posX,
      origY: posY,
      width: Math.max(40, rect.width),
      height: Math.max(40, rect.height),
      moved: false,
    };
    setDragging(true);
  }

  function handlePointerMove(e) {
    const st = dragRef.current;
    if (!st || !canPan) return;
    const dx = e.clientX - st.startX;
    const dy = e.clientY - st.startY;
    if (!st.moved && Math.hypot(dx, dy) < 2.5) return;
    st.moved = true;
    const sensitivity = 115 / Math.max(0.85, zoom / 100);
    const nextX = clamp(
      Math.round((st.origX - (dx / st.width) * sensitivity) * 10) / 10,
      0,
      100,
    );
    const nextY = clamp(
      Math.round((st.origY - (dy / st.height) * sensitivity) * 10) / 10,
      0,
      100,
    );
    pendingPanRef.current = { x: nextX, y: nextY, zoom };
    if (!rafRef.current) {
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = 0;
        const next = pendingPanRef.current;
        if (next) onUpdateSlotFraming(photoKey, next);
      });
    }
  }

  function handlePointerUp(e) {
    if (!dragRef.current) return;
    const wasMoved = dragRef.current.moved;
    dragRef.current = null;
    setDragging(false);
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      if (pendingPanRef.current) {
        onUpdateSlotFraming(photoKey, pendingPanRef.current);
        pendingPanRef.current = null;
      }
    }
    if (!wasMoved) {
      onSelectSlot?.(index, { fromPan: true });
    }
  }

  function handleKeyDown(e) {
    if (!canPan) return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      onUpdateSlotFraming(photoKey, { x: clamp(posX - 5, 0, 100), y: posY, zoom });
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      onUpdateSlotFraming(photoKey, { x: clamp(posX + 5, 0, 100), y: posY, zoom });
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      onUpdateSlotFraming(photoKey, { x: posX, y: clamp(posY - 5, 0, 100), zoom });
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      onUpdateSlotFraming(photoKey, { x: posX, y: clamp(posY + 5, 0, 100), zoom });
    } else if (e.key === "+" || e.key === "=") {
      e.preventDefault();
      onUpdateSlotFraming(photoKey, { x: posX, y: posY, zoom: clamp(zoom + 10, 100, 250) });
    } else if (e.key === "-") {
      e.preventDefault();
      onUpdateSlotFraming(photoKey, { x: posX, y: posY, zoom: clamp(zoom - 10, 100, 250) });
    } else if (e.key === "0") {
      e.preventDefault();
      onUpdateSlotFraming(photoKey, { x: 50, y: 50, zoom: 100 });
    }
  }

  const content = (
    <>
      {hasVisualPhoto ? (
        <>
          <img
            src={displayUrl}
            alt={`Photobooth shot ${index + 1}`}
            decoding="async"
            loading={isEager ? "eager" : "lazy"}
            draggable="false"
            className={`pb-slot-img${dragging ? " is-dragging" : ""}${isSyncing ? " is-optimistic" : ""}`}
            style={imgStyle}
          />
          {isSyncing && isStudio && (
            <span
              className="pb-slot-sync-pill"
              role="status"
              aria-label={`Saving photo ${index + 1}`}
            >
              <span className="pb-slot-spinner is-tiny" aria-hidden="true" />
            </span>
          )}
        </>
      ) : isDecoding || isSyncing ? (
        <span className="pb-slot-empty is-uploading" role="status">
          <span className="pb-slot-spinner" aria-hidden="true" />
          {isStudio && <span>{isDecoding ? "Decoding…" : "Uploading…"}</span>}
        </span>
      ) : (
        <span className="pb-slot-empty">
          {!isMini && <ImagePlus aria-hidden="true" />}
          {isStudio && <span>Slot {index + 1}</span>}
        </span>
      )}
      {showFilmNumbers && !isMini && (
        <span className="pb-film-code" aria-hidden="true">
          {String(index + 1).padStart(2, "0")}A
        </span>
      )}
    </>
  );

  if (isStudio && onSelectSlot) {
    return (
      <button
        ref={slotRef}
        type="button"
        className={[
          "pb-slot is-interactive",
          hasVisualPhoto ? "is-filled" : "",
          canPan ? "is-pannable" : "",
          selected ? "is-selected" : "",
          dragging ? "is-dragging" : "",
          isDecoding || isSyncing ? "is-uploading" : "",
        ]
          .filter(Boolean)
          .join(" ")}
        aria-label={
          hasVisualPhoto
            ? `Photo slot ${index + 1} — drag or use arrow keys to frame, plus or minus to zoom`
            : `Upload photo to slot ${index + 1}`
        }
        aria-pressed={selected}
        onPointerDown={canPan ? handlePointerDown : undefined}
        onPointerMove={canPan ? handlePointerMove : undefined}
        onPointerUp={canPan ? handlePointerUp : undefined}
        onPointerCancel={canPan ? handlePointerUp : undefined}
        onKeyDown={canPan ? handleKeyDown : undefined}
        onClick={!canPan ? () => onSelectSlot(index) : undefined}
      >
        {content}
      </button>
    );
  }

  return (
    <div className={`pb-slot${hasVisualPhoto ? " is-filled" : ""}`}>
      {content}
    </div>
  );
});

/**
 * Crisp, lively photobooth sticker SVG motifs keyed by (kind, variant).
 * Sized cleanly via CSS width/height (`--pb-sticker-base`) so every sticker scales
 * proportionally across mini thumbnail, studio editor, physical print, and lightbox.
 */
function OverlayMotif({ kind, variant = 0 }) {
  if (kind === "glitter") {
    if (variant === 1) {
      return (
        <svg viewBox="0 0 28 28" className="pb-motif-svg" aria-hidden="true">
          <path d="M16 4 L18 10.5 L24.5 12.5 L18 14.5 L16 21 L14 14.5 L7.5 12.5 L14 10.5 Z" fill="#f7c85c" stroke="#ffffff" strokeWidth="1" />
          <circle cx="6" cy="7" r="2.2" fill="#a8d8f0" />
          <circle cx="23" cy="22" r="1.9" fill="#f6a8b8" />
        </svg>
      );
    }
    if (variant === 2) {
      return (
        <svg viewBox="0 0 24 24" className="pb-motif-svg" aria-hidden="true">
          <path d="M12 3 L13.8 10.2 L21 12 L13.8 13.8 L12 21 L10.2 13.8 L3 12 L10.2 10.2 Z" fill="#f5a5b9" stroke="#ffffff" strokeWidth="0.9" />
          <circle cx="5" cy="5" r="1.7" fill="#f7c85c" />
        </svg>
      );
    }
    if (variant === 3) {
      return (
        <svg viewBox="0 0 28 28" className="pb-motif-svg" aria-hidden="true">
          <path d="M15 4 L17.3 11.7 L25 14 L17.3 16.3 L15 24 L12.7 16.3 L5 14 L12.7 11.7 Z" fill="#f7c85c" stroke="#ffffff" strokeWidth="0.9" />
          <circle cx="6" cy="8" r="2.1" fill="#c7b5f5" />
          <circle cx="7" cy="21" r="1.6" fill="#f6a8b8" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 28 28" className="pb-motif-svg" aria-hidden="true">
        <path d="M14 2 L16.8 11.2 L26 14 L16.8 16.8 L14 26 L11.2 16.8 L2 14 L11.2 11.2 Z" fill="#f3be4e" stroke="#ffffff" strokeWidth="1" />
        <circle cx="23" cy="6" r="2.2" fill="#f6a8b8" />
        <circle cx="5" cy="22" r="1.8" fill="#ffe48f" />
      </svg>
    );
  }

  if (kind === "hearts") {
    if (variant === 1) {
      return (
        <svg viewBox="0 0 28 24" className="pb-motif-svg" aria-hidden="true">
          <path d="M12 19 C6.2 14.5 5 10.2 8 7.9 C9.8 6.5 11.3 7.5 12 8.8 C12.7 7.5 14.2 6.5 16 7.9 C19 10.2 17.8 14.5 12 19 Z" fill="#f27d97" stroke="#ffffff" strokeWidth="1.1" />
          <path d="M22 14 C19.5 12 19 10 20.4 9 C21.2 8.4 21.8 8.8 22 9.4 C22.2 8.8 22.8 8.4 23.6 9 C25 10 24.5 12 22 14 Z" fill="#e85d7e" />
        </svg>
      );
    }
    if (variant === 2) {
      return (
        <svg viewBox="0 0 30 28" className="pb-motif-svg" aria-hidden="true">
          <path d="M17 21 C10.5 16 9 11.2 12.5 8.5 C14.5 7 16.2 8.1 17 9.6 C17.8 8.1 19.5 7 21.5 8.5 C25 11.2 23.5 16 17 21 Z" fill="#f27d97" stroke="#ffffff" strokeWidth="1.2" />
          <circle cx="8" cy="18" r="2.1" fill="#f8b6c7" />
        </svg>
      );
    }
    if (variant === 3) {
      return (
        <svg viewBox="0 0 34 30" className="pb-motif-svg" aria-hidden="true">
          <path d="M20 23 C12.5 17 11 11.5 15 8.5 C17.3 6.8 19.2 8 20 9.7 C20.8 8 22.7 6.8 25 8.5 C29 11.5 27.5 17 20 23 Z" fill="#e85d7e" stroke="#ffffff" strokeWidth="1.2" />
          <path d="M9 13 C6.2 10.8 5.6 8.6 7.2 7.4 C8.1 6.7 8.8 7.2 9 7.9 C9.2 7.2 9.9 6.7 10.8 7.4 C12.4 8.6 11.8 10.8 9 13 Z" fill="#f7a8bc" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 34 30" className="pb-motif-svg" aria-hidden="true">
        <path d="M13 22 C6 16.5 4.5 11.4 8.2 8.6 C10.4 6.9 12.2 8.1 13 9.7 C13.8 8.1 15.6 6.9 17.8 8.6 C21.5 11.4 20 16.5 13 22 Z" fill="#e85d7e" stroke="#ffffff" strokeWidth="1.2" />
        <path d="M25 14 C21.5 11.4 20.8 8.8 22.7 7.4 C23.8 6.6 24.7 7.2 25 8 C25.3 7.2 26.2 6.6 27.3 7.4 C29.2 8.8 28.5 11.4 25 14 Z" fill="#f497b0" />
      </svg>
    );
  }

  if (kind === "stars") {
    if (variant === 1) {
      return (
        <svg viewBox="0 0 32 32" className="pb-motif-svg" aria-hidden="true">
          <path d="M18 3 L20.8 12.2 L30 15 L20.8 17.8 L18 27 L15.2 17.8 L6 15 L15.2 12.2 Z" fill="#f9cc54" stroke="#ffffff" strokeWidth="1.2" />
          <polygon points="7,6 8.2,9 11.4,9.3 9,11.4 9.7,14.5 7,12.8 4.3,14.5 5,11.4 2.6,9.3 5.8,9" fill="#c7b2f6" />
        </svg>
      );
    }
    if (variant === 2) {
      return (
        <svg viewBox="0 0 30 30" className="pb-motif-svg" aria-hidden="true">
          <path d="M13 4 L15.5 11.5 L23 14 L15.5 16.5 L13 24 L10.5 16.5 L3 14 L10.5 11.5 Z" fill="#a2c6f7" stroke="#ffffff" strokeWidth="1.1" />
          <polygon points="23,19 24.3,22 27.6,22.3 25.1,24.4 25.8,27.6 23,25.9 20.2,27.6 20.9,24.4 18.4,22.3 21.7,22" fill="#f6c445" />
        </svg>
      );
    }
    if (variant === 3) {
      return (
        <svg viewBox="0 0 32 32" className="pb-motif-svg" aria-hidden="true">
          <polygon points="16,4 19,11.4 27,12.2 20.9,17.5 22.7,25.4 16,21.2 9.3,25.4 11.1,17.5 5,12.2 13,11.4" fill="#f6c445" stroke="#ffffff" strokeWidth="1.2" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 32 32" className="pb-motif-svg" aria-hidden="true">
        <polygon points="15,3 18.2,10.6 26.4,11.4 20.2,16.8 22,25 15,20.7 8,25 9.8,16.8 3.6,11.4 11.8,10.6" fill="#f6c445" stroke="#ffffff" strokeWidth="1.2" />
        <path d="M26 21 L27.2 24.8 L31 26 L27.2 27.2 L26 31 L24.8 27.2 L21 26 L24.8 24.8 Z" fill="#9cc4f5" />
      </svg>
    );
  }

  if (kind === "celestial") {
    if (variant === 1) {
      return (
        <svg viewBox="0 0 34 34" className="pb-motif-svg" aria-hidden="true">
          <ellipse cx="18" cy="18" rx="12" ry="5.5" transform="rotate(-24 18 18)" fill="none" stroke="#8e9ed9" strokeWidth="1.3" strokeDasharray="2.5 2.5" />
          <circle cx="18" cy="18" r="5" fill="#ebb749" stroke="#ffffff" strokeWidth="1.1" />
          <circle cx="28" cy="10" r="2.1" fill="#8e9ed9" />
          <circle cx="8" cy="24" r="1.8" fill="#f09bb0" />
        </svg>
      );
    }
    if (variant === 2) {
      return (
        <svg viewBox="0 0 26 26" className="pb-motif-svg" aria-hidden="true">
          <path d="M16 5 A7.5 7.5 0 1 0 21 17.5 A5.8 5.8 0 1 1 16 5 Z" fill="#92a7e5" stroke="#ffffff" strokeWidth="0.9" />
          <circle cx="9" cy="19" r="1.7" fill="#ebb749" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 34 34" className="pb-motif-svg" aria-hidden="true">
        <path d="M21 5.5 A11 11 0 1 0 28.5 23.5 A8.5 8.5 0 1 1 21 5.5 Z" fill="#ebb749" stroke="#ffffff" strokeWidth="1.1" />
        <path d="M24 8 L25.2 11.2 L28.4 12.4 L25.2 13.6 L24 16.8 L22.8 13.6 L19.6 12.4 L22.8 11.2 Z" fill="#8fa7ea" />
      </svg>
    );
  }

  if (kind === "coquette-lace") {
    if (variant === 1) {
      return (
        <svg viewBox="0 0 42 24" className="pb-motif-svg is-wide" aria-hidden="true">
          <path d="M21 10 C14 2 4 6 8 12 C10.5 15.5 16.5 13 21 10 Z" fill="#f7b7c9" stroke="#b95674" strokeWidth="1.3" />
          <path d="M21 10 C28 2 38 6 34 12 C31.5 15.5 25.5 13 21 10 Z" fill="#f7b7c9" stroke="#b95674" strokeWidth="1.3" />
          <path d="M19 12 L14 21 M23 12 L28 21" stroke="#b95674" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="21" cy="10.5" r="2.8" fill="#ffe1ea" stroke="#b95674" strokeWidth="1.2" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 64 32" className="pb-motif-svg is-bow-lg" aria-hidden="true">
        <path d="M32 14 C22 2 7 7 12 16 C15.5 21 25 18 32 14 Z" fill="#f4a8bd" stroke="#b95674" strokeWidth="1.5" />
        <path d="M32 14 C42 2 57 7 52 16 C48.5 21 39 18 32 14 Z" fill="#f4a8bd" stroke="#b95674" strokeWidth="1.5" />
        <path d="M29 16 C25 22 21 26 17 29 M35 16 C39 22 43 26 47 29" fill="none" stroke="#b95674" strokeWidth="2.2" strokeLinecap="round" />
        <ellipse cx="32" cy="14.5" rx="4.5" ry="3.8" fill="#ffd4e0" stroke="#b95674" strokeWidth="1.4" />
      </svg>
    );
  }

  if (kind === "daisies") {
    return (
      <svg viewBox="0 0 36 36" className="pb-motif-svg" aria-hidden="true">
        <ellipse cx="10" cy="24" rx="5.5" ry="2.6" transform="rotate(-35 10 24)" fill="#8ab88e" />
        <ellipse cx="26" cy="24" rx="5.5" ry="2.6" transform="rotate(35 26 24)" fill="#8ab88e" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
          <ellipse
            key={deg}
            cx="18"
            cy="9.2"
            rx="3.4"
            ry="6.2"
            transform={`rotate(${deg} 18 18)`}
            fill={variant === 1 ? "#fff4f7" : "#ffffff"}
            stroke="#e3d2c5"
            strokeWidth="0.9"
          />
        ))}
        <circle cx="18" cy="18" r="4.8" fill="#f7c84b" stroke="#e0a828" strokeWidth="0.9" />
      </svg>
    );
  }

  if (kind === "confetti") {
    if (variant === 1) {
      return (
        <svg viewBox="0 0 44 34" className="pb-motif-svg is-wide" aria-hidden="true">
          <circle cx="34" cy="10" r="3.5" fill="#f27d9b" />
          <rect x="16" y="6" width="8" height="4" rx="2" transform="rotate(20 20 8)" fill="#9bd8b2" />
          <polygon points="28,20 32,24 28,28 24,24" fill="#f7c84b" />
          <path d="M6 16 Q11 12 15 17 T22 15" fill="none" stroke="#7ec4eb" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    }
    if (variant === 2) {
      return (
        <svg viewBox="0 0 46 30" className="pb-motif-svg is-wide" aria-hidden="true">
          <rect x="6" y="14" width="8" height="4" rx="2" transform="rotate(-28 10 16)" fill="#7ec4eb" />
          <circle cx="22" cy="18" r="3.2" fill="#f27d9b" />
          <polygon points="34,12 37.5,16 34,20 30.5,16" fill="#c3a4f5" />
          <circle cx="14" cy="8" r="2.4" fill="#f7c84b" />
        </svg>
      );
    }
    if (variant === 3) {
      return (
        <svg viewBox="0 0 46 30" className="pb-motif-svg is-wide" aria-hidden="true">
          <path d="M8 18 Q13 13 18 18 T27 16" fill="none" stroke="#f27d9b" strokeWidth="2.4" strokeLinecap="round" />
          <rect x="30" y="14" width="8" height="4" rx="2" transform="rotate(24 34 16)" fill="#f7c84b" />
          <circle cx="40" cy="8" r="3" fill="#9bd8b2" />
          <circle cx="22" cy="10" r="2.5" fill="#7ec4eb" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 44 34" className="pb-motif-svg is-wide" aria-hidden="true">
        <rect x="4" y="6" width="8" height="4" rx="2" transform="rotate(-24 8 8)" fill="#f27d9b" />
        <circle cx="20" cy="8" r="3.4" fill="#f7c84b" />
        <rect x="28" y="4" width="7" height="4" rx="2" transform="rotate(32 31 6)" fill="#7ec4eb" />
        <polygon points="12,18 15.5,22 12,26 8.5,22" fill="#9bd8b2" />
        <path d="M24 20 Q29 16 33 21 T41 19" fill="none" stroke="#c3a4f5" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }

  if (kind === "washi-tape") {
    return (
      <span
        className={`pb-washi-strip${variant === 1 ? " is-sky" : " is-rose"}`}
        aria-hidden="true"
      />
    );
  }

  // Cute Doodles & Swirls
  if (variant === 1) {
    return (
      <svg viewBox="0 0 34 34" className="pb-motif-svg" aria-hidden="true">
        <circle cx="17" cy="17" r="11" fill="#ffe487" stroke="#d9942a" strokeWidth="1.6" />
        <circle cx="13.5" cy="14.5" r="1.6" fill="#5e3716" />
        <circle cx="20.5" cy="14.5" r="1.6" fill="#5e3716" />
        <path d="M12.5 19.5 Q17 24 21.5 19.5" fill="none" stroke="#5e3716" strokeWidth="1.7" strokeLinecap="round" />
        <circle cx="10.5" cy="18" r="1.5" fill="#f295a8" opacity="0.85" />
        <circle cx="23.5" cy="18" r="1.5" fill="#f295a8" opacity="0.85" />
      </svg>
    );
  }
  if (variant === 2) {
    return (
      <svg viewBox="0 0 44 30" className="pb-motif-svg is-wide" aria-hidden="true">
        <path d="M6 18 Q11 8 16 16 T26 15 T36 17" fill="none" stroke="#6ca7db" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M10 8 L12 12 M18 6 L19 10" stroke="#e46883" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }
  if (variant === 3) {
    return (
      <svg viewBox="0 0 36 32" className="pb-motif-svg" aria-hidden="true">
        <path d="M8 22 C8 13 17 10 21 15 C24 19 18 23 16 19 C14 15 21 10 29 14" fill="none" stroke="#997fd9" strokeWidth="2.1" strokeLinecap="round" />
        <path d="M27 22 L31 25" stroke="#e46883" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 46 32" className="pb-motif-svg is-wide" aria-hidden="true">
      <path d="M5 20 C8 8 18 7 19 14 C20 19 14 20 14 15 C14 10 24 8 31 15" fill="none" stroke="#e46883" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="37" cy="11" r="2" fill="#f2b940" />
      <path d="M35 20 L42 18" stroke="#6aa9d9" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Draggable & proportionally positioned Decorative Overlays Layer.
 * Renders exact percentage `(x%, y%, scale, rotate)` across studio, mini, print, and lightbox,
 * with direct pointer-drag + floating scale/rotate/delete controls in `studio` mode.
 */
function DraggableOverlayLayer({
  stripRef,
  overlayItems,
  hasCoquetteBorder,
  variant,
  selectedOverlayId,
  onSelectOverlay,
  onUpdateOverlay,
  onDeleteOverlay,
}) {
  const dragRef = useRef(null);
  const updateCbRef = useRef(onUpdateOverlay);
  updateCbRef.current = onUpdateOverlay;
  const [draggingId, setDraggingId] = useState(null);
  const isStudio = variant === "studio";
  const isMini = variant === "mini";

  function applyDragMove(clientX, clientY) {
    const st = dragRef.current;
    if (!st || !updateCbRef.current) return;
    const dxPct = ((clientX - st.startClientX) / st.rectW) * 100;
    const dyPct = ((clientY - st.startClientY) / st.rectH) * 100;
    const nextX = clamp(Math.round((st.origX + dxPct) * 10) / 10, 3, 97);
    const nextY = clamp(Math.round((st.origY + dyPct) * 10) / 10, 2, 98);
    updateCbRef.current(st.id, { x: nextX, y: nextY });
  }

  // Global window pointer listeners while dragging guarantee buttery tracking even on fast drags
  useEffect(() => {
    if (!draggingId) return;
    function onWinMove(e) {
      applyDragMove(e.clientX, e.clientY);
    }
    function onWinUp() {
      dragRef.current = null;
      setDraggingId(null);
    }
    window.addEventListener("pointermove", onWinMove, true);
    window.addEventListener("pointerup", onWinUp, true);
    window.addEventListener("pointercancel", onWinUp, true);
    return () => {
      window.removeEventListener("pointermove", onWinMove, true);
      window.removeEventListener("pointerup", onWinUp, true);
      window.removeEventListener("pointercancel", onWinUp, true);
    };
  }, [draggingId]);

  if (!overlayItems.length && !hasCoquetteBorder) return null;

  function startOverlayDrag(e, item) {
    if (!isStudio || !onUpdateOverlay) return;
    if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;
    e.preventDefault();
    e.stopPropagation();
    onSelectOverlay?.(item.id);
    const stripEl = stripRef.current;
    if (!stripEl) return;
    const rect = stripEl.getBoundingClientRect();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = {
      id: item.id,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: item.x,
      origY: item.y,
      rectW: Math.max(80, rect.width),
      rectH: Math.max(80, rect.height),
    };
    setDraggingId(item.id);
  }

  function moveOverlayDrag(e) {
    if (!dragRef.current) return;
    e.preventDefault();
    applyDragMove(e.clientX, e.clientY);
  }

  function endOverlayDrag(e) {
    if (!dragRef.current) return;
    dragRef.current = null;
    setDraggingId(null);
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  }

  function handleOverlayKeyDown(e, item) {
    if (!isStudio || !onUpdateOverlay) return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      onUpdateOverlay(item.id, { x: clamp(item.x - 2, 3, 97) });
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      onUpdateOverlay(item.id, { x: clamp(item.x + 2, 3, 97) });
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      onUpdateOverlay(item.id, { y: clamp(item.y - 2, 2, 98) });
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      onUpdateOverlay(item.id, { y: clamp(item.y + 2, 2, 98) });
    } else if (e.key === "+" || e.key === "=") {
      e.preventDefault();
      onUpdateOverlay(item.id, { scale: clamp(Number((item.scale + 0.15).toFixed(2)), 0.55, 1.8) });
    } else if (e.key === "-") {
      e.preventDefault();
      onUpdateOverlay(item.id, { scale: clamp(Number((item.scale - 0.15).toFixed(2)), 0.55, 1.8) });
    } else if (e.key === "]") {
      e.preventDefault();
      onUpdateOverlay(item.id, { rotate: wrapDeg(item.rotate + 15) });
    } else if (e.key === "[") {
      e.preventDefault();
      onUpdateOverlay(item.id, { rotate: wrapDeg(item.rotate - 15) });
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      onDeleteOverlay?.(item.id);
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      onSelectOverlay?.(null);
    }
  }

  return (
    <div
      className={`pb-deco-layer${isMini ? " is-mini" : ""}${isStudio ? " is-studio-interactive" : ""}`}
      aria-hidden={!isStudio}
    >
      {hasCoquetteBorder && <span className="pb-lace-border" aria-hidden="true" />}

      {overlayItems.map((item) => {
        const selected = isStudio && selectedOverlayId === item.id;
        const isDragging = draggingId === item.id;
        const label = OVERLAY_LABELS[item.kind] || "Sticker";

        if (!isStudio) {
          return (
            <div
              key={item.id}
              className={`pb-overlay-anchor is-kind-${item.kind}`}
              style={{ left: `${item.x}%`, top: `${item.y}%` }}
            >
              <div
                className="pb-overlay-art"
                style={{
                  transform: `rotate(${item.rotate}deg) scale(${item.scale})`,
                }}
              >
                <OverlayMotif kind={item.kind} variant={item.variant} />
              </div>
            </div>
          );
        }

        const placeBelow = item.y < 18;
        return (
          <div
            key={item.id}
            className={`pb-overlay-anchor is-studio is-kind-${item.kind}${selected ? " is-selected" : ""}${isDragging ? " is-dragging" : ""}`}
            style={{ left: `${item.x}%`, top: `${item.y}%` }}
          >
            <div
              role="button"
              tabIndex={0}
              className={`pb-overlay-node${selected ? " is-selected" : ""}${isDragging ? " is-dragging" : ""}`}
              aria-label={`${label} sticker — drag or use arrow keys to move`}
              aria-pressed={selected}
              data-overlay-id={item.id}
              onPointerDown={(e) => startOverlayDrag(e, item)}
              onPointerMove={(e) => moveOverlayDrag(e, item)}
              onPointerUp={endOverlayDrag}
              onPointerCancel={endOverlayDrag}
              onKeyDown={(e) => handleOverlayKeyDown(e, item)}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="pb-overlay-art"
                style={{
                  transform: `rotate(${item.rotate}deg) scale(${item.scale})`,
                }}
              >
                <OverlayMotif kind={item.kind} variant={item.variant} />
              </div>
            </div>

            {selected && (
              <div
                className={`pb-overlay-toolbar${placeBelow ? " is-below" : ""}`}
                role="toolbar"
                aria-label={`${label} sticker controls`}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  className="pb-ov-btn"
                  aria-label="Shrink sticker"
                  title="Smaller"
                  disabled={item.scale <= 0.55}
                  onClick={() =>
                    onUpdateOverlay(item.id, {
                      scale: clamp(Number((item.scale - 0.15).toFixed(2)), 0.55, 1.8),
                    })
                  }
                >
                  <Minus aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="pb-ov-btn"
                  aria-label="Enlarge sticker"
                  title="Larger"
                  disabled={item.scale >= 1.8}
                  onClick={() =>
                    onUpdateOverlay(item.id, {
                      scale: clamp(Number((item.scale + 0.15).toFixed(2)), 0.55, 1.8),
                    })
                  }
                >
                  <Plus aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="pb-ov-btn"
                  aria-label="Rotate sticker"
                  title="Rotate 15°"
                  onClick={() =>
                    onUpdateOverlay(item.id, {
                      rotate: wrapDeg(item.rotate + 15),
                    })
                  }
                >
                  <RotateCw aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="pb-ov-btn is-danger"
                  aria-label={`Delete ${label} sticker`}
                  title="Remove sticker"
                  onClick={() => onDeleteOverlay?.(item.id)}
                >
                  <X aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/**
 * Resolves the effective list of slot keys for a letter's photobooth strip.
 * Falls back gracefully to legacy plain photo assets if photobooth.photos is empty.
 */
export function resolvePhotoboothSlots(photobooth, fallbackPhotoAssets = []) {
  const pb = normalizePhotobooth(photobooth);
  const slotCount = pb.layout;
  const slots = Array.from({ length: slotCount }, (_, i) => pb.photos[i] || "");
  const hasExplicit = pb.photos.some(Boolean);
  if (!hasExplicit && fallbackPhotoAssets.length > 0) {
    for (let i = 0; i < Math.min(slotCount, fallbackPhotoAssets.length); i++) {
      slots[i] = fallbackPhotoAssets[i].key;
    }
  }
  return { pb, slots };
}

/**
 * Tactile Korean/Classic Photobooth Strip / Polaroid Print component.
 * Renders cleanly in Step 3 mini-preview, Photobooth Studio editor stage
 * (with direct drag-to-pan photo framing + draggable decorative overlays),
 * Step 5 Preview / Recipient physical print, and Lightbox zoomed inspection.
 */
export function PhotoboothStrip({
  photobooth,
  fallbackPhotoAssets = [],
  letterId,
  token,
  assets,
  variant = "print",
  selectedSlot = -1,
  uploadingSlot = -1,
  optimisticSlots = null,
  selectedOverlayId = null,
  onSelectSlot,
  onUpdateSlotFraming,
  onSelectOverlay,
  onUpdateOverlay,
  onDeleteOverlay,
  onInspect,
}) {
  const stripRef = useRef(null);
  const { pb, slots } = resolvePhotoboothSlots(photobooth, fallbackPhotoAssets);
  const overlayItems = resolvePhotoboothOverlays(pb);
  const frame =
    PHOTOBOOTH_FRAME_COLORS[pb.frameColor] || PHOTOBOOTH_FRAME_COLORS.ivory;
  const isMini = variant === "mini";
  const isPrint = variant === "print";
  const hasBoothMarks = pb.decorations.includes("booth-marks");
  const hasCoquetteBorder = pb.decorations.includes("coquette-lace");
  const isTwoCol =
    pb.layout === 8 || (pb.layout === 4 && pb.gridMode === "grid");
  const dateLabel = pb.dateStamp
    ? (pb.dateText || "").trim() || formatDefaultPhotoboothDate()
    : "";

  const stripBody = (
    <div
      ref={stripRef}
      className={[
        "pb-strip",
        `is-variant-${variant}`,
        `is-layout-${pb.layout}`,
        isTwoCol ? "is-two-col" : "is-single-col",
        frame.pattern ? `is-pattern-${frame.pattern}` : "",
        hasBoothMarks ? "has-sprockets" : "",
        overlayItems.length > 0 || hasCoquetteBorder ? "has-decorations" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      style={{
        "--pb-bg": frame.bg,
        "--pb-border": frame.border,
        "--pb-ink": frame.ink,
      }}
      onPointerDown={() => {
        if (variant === "studio" && selectedOverlayId) {
          onSelectOverlay?.(null);
        }
      }}
    >
      {hasBoothMarks && !isMini && (
        <>
          <span className="pb-sprocket-rail is-left" aria-hidden="true" />
          <span className="pb-sprocket-rail is-right" aria-hidden="true" />
          <div className="pb-booth-header-stamp" aria-hidden="true">
            <span>PHOTO BOOTH</span>
            <span>№ {String(pb.layout).padStart(2, "0")}</span>
          </div>
        </>
      )}

      <div className="pb-strip-grid">
        {slots.map((key, idx) => {
          const f = key ? pb.framing?.[key] : null;
          const opt = optimisticSlots ? optimisticSlots[idx] || null : null;
          return (
            <PhotoboothSlotCell
              key={idx}
              index={idx}
              photoKey={key}
              optimisticSlot={opt}
              framingX={typeof f?.x === "number" ? f.x : 50}
              framingY={typeof f?.y === "number" ? f.y : 50}
              framingZoom={typeof f?.zoom === "number" ? f.zoom : 100}
              letterId={letterId}
              token={token}
              assets={assets}
              variant={variant}
              selected={selectedSlot === idx && !selectedOverlayId}
              uploading={uploadingSlot === idx}
              showFilmNumbers={hasBoothMarks}
              onSelectSlot={onSelectSlot}
              onUpdateSlotFraming={onUpdateSlotFraming}
            />
          );
        })}
      </div>

      {(pb.caption || dateLabel || pb.layout === 1) && (
        <div className="pb-strip-footer">
          {pb.caption && (
            <p className="pb-strip-caption" dir="auto">
              {pb.caption}
            </p>
          )}
          {dateLabel && <span className="pb-strip-date">{dateLabel}</span>}
        </div>
      )}

      {/* Subtle glossy/satin physical photobooth print sheen */}
      <span className="pb-print-sheen" aria-hidden="true" />

      {/* Proportionally positioned (and studio-draggable) decorative overlays */}
      <DraggableOverlayLayer
        stripRef={stripRef}
        overlayItems={overlayItems}
        hasCoquetteBorder={hasCoquetteBorder}
        variant={variant}
        selectedOverlayId={selectedOverlayId}
        onSelectOverlay={onSelectOverlay}
        onUpdateOverlay={onUpdateOverlay}
        onDeleteOverlay={onDeleteOverlay}
      />
    </div>
  );

  if (isPrint && onInspect) {
    return (
      <div className="pb-print-interactive">
        <button
          type="button"
          className="pb-print-trigger"
          aria-label="Inspect photobooth strip full size"
          onClick={onInspect}
        >
          {stripBody}
          <span className="pb-inspect-pill" aria-hidden="true">
            <Maximize2 />
            <span>Tap to enlarge</span>
          </span>
        </button>
      </div>
    );
  }

  return stripBody;
}

/**
 * Clean, 100% uncropped full-fit Photobooth Lightbox (zero internal scrollbars).
 * Scales any strip layout (1 Polaroid through tall 4-shot / 8-shot strips) smoothly
 * to fit cleanly inside the viewport height with only a subtle download icon + × close.
 */
export function PhotoboothLightbox({
  open,
  onClose,
  photobooth,
  fallbackPhotoAssets = [],
  letterId,
  token,
  assets,
}) {
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const stageRef = useRef(null);
  const stripMeasureRef = useRef(null);
  const titleId = useId();
  const [savingPng, setSavingPng] = useState(false);
  const [fitMetrics, setFitMetrics] = useState({ scale: 1, w: 0, h: 0 });

  useModalScrollLock(open);

  useEffect(() => {
    if (!open) return;
    setSavingPng(false);
    setFitMetrics({ scale: 1, w: 0, h: 0 });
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

  // Dynamically compute exact scale-to-fit & scaled wrapper dimensions so EVERY strip layout
  // (1 Polaroid through tall 4-shot / 8-shot strips) fits 100% uncropped inside the viewport
  // with ZERO internal scrollbars and snug editorial framing.
  useLayoutEffect(() => {
    if (!open) return undefined;
    const stage = stageRef.current;
    const strip = stripMeasureRef.current;
    if (!stage || !strip) return undefined;

    function recompute() {
      const availW = Math.max(
        140,
        Math.min(stage.clientWidth - 28, window.innerWidth - 56),
      );
      const availH = Math.max(
        180,
        Math.min(window.innerHeight - 118, 760),
      );
      const natW = strip.offsetWidth;
      const natH = strip.offsetHeight;
      if (natW > 0 && natH > 0) {
        const scale = Math.max(
          0.3,
          Math.round(Math.min(1, availW / natW, availH / natH) * 1000) / 1000,
        );
        setFitMetrics({
          scale,
          w: Math.ceil(natW * scale),
          h: Math.ceil(natH * scale),
        });
      }
    }

    recompute();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(recompute) : null;
    ro?.observe(stage);
    ro?.observe(strip);
    window.addEventListener("resize", recompute);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", recompute);
    };
  }, [open, photobooth?.layout, photobooth?.gridMode]);

  if (!open) return null;

  const { pb, slots } = resolvePhotoboothSlots(photobooth, fallbackPhotoAssets);
  const hasPhotos = slots.some(Boolean);

  return (
    <dialog
      ref={dialogRef}
      className="pb-lightbox-dialog is-fullfit"
      aria-modal="true"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <div className="pb-lightbox-card is-fullfit">
        <div className="pb-lightbox-head">
          <h2 id={titleId}>
            {pb.caption ? pb.caption : "Photobooth keepsake"}
          </h2>
          <div className="pb-lightbox-head-actions">
            {hasPhotos && (
              <>
                <button
                  type="button"
                  className="pb-lightbox-icon-btn"
                  aria-label="Print photo strip"
                  title="Print photo strip"
                  onClick={async () => {
                    const { triggerPrintTarget } = await import("./exportLetter");
                    triggerPrintTarget("photobooth");
                  }}
                >
                  <Printer aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="pb-lightbox-icon-btn"
                  aria-label="Save photo strip"
                  title="Save photo strip"
                  disabled={savingPng}
                  onClick={async () => {
                    if (savingPng) return;
                    setSavingPng(true);
                    try {
                      const liveStripEl =
                        stripMeasureRef.current?.querySelector(".pb-strip") ||
                        null;
                      const { downloadPhotoboothStripPng } = await import(
                        "./exportPhotobooth"
                      );
                      await downloadPhotoboothStripPng({
                        pb,
                        slots,
                        letterId,
                        token,
                        assets,
                        stripEl: liveStripEl,
                        fitScale: fitMetrics.scale,
                      });
                    } finally {
                      setSavingPng(false);
                    }
                  }}
                >
                  <Download aria-hidden="true" />
                </button>
              </>
            )}
            <button
              ref={closeRef}
              type="button"
              className="gift-studio-close"
              aria-label="Close photobooth lightbox"
              onClick={onClose}
            >
              <X aria-hidden="true" />
            </button>
          </div>
        </div>

        <div ref={stageRef} className="pb-lightbox-stage is-fullfit">
          <div
            className="pb-lightbox-fit-frame"
            style={
              fitMetrics.w > 0 && fitMetrics.h > 0
                ? { width: `${fitMetrics.w}px`, height: `${fitMetrics.h}px` }
                : undefined
            }
          >
            <div
              ref={stripMeasureRef}
              className="pb-lightbox-fit-inner"
              style={{ transform: `scale(${fitMetrics.scale})` }}
            >
              <PhotoboothStrip
                photobooth={pb}
                fallbackPhotoAssets={fallbackPhotoAssets}
                letterId={letterId}
                token={token}
                assets={assets}
                variant="lightbox"
              />
            </div>
          </div>
        </div>
      </div>
    </dialog>
  );
}
