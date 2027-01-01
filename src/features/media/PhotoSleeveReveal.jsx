import React, { useLayoutEffect, useRef, useState } from "react";
import { formatDefaultPhotoboothDate } from "../../../shared/gifts.mjs";
import { TactileCard3D } from "../gifts/TactileCard3D";
import { PhotoboothStrip } from "./PhotoboothStrip";

function getScrollContainer(node) {
  if (!node) return null;
  const dialogScroll = node.closest?.(".preview-stage-scroll");
  if (dialogScroll) return dialogScroll;
  return document.scrollingElement || document.documentElement;
}

/**
 * Minimalist Glassine Photo Sleeve Reveal:
 * - Closed: frosted parchment pocket with the customized Photobooth Strip peeking out
 *   and a subtle "Tap to pull out" micro-label (zero bulky buttons).
 * - Pulled out: smoothly glides the strip upward in place (zero scroll jump).
 *   Clicking directly on the revealed strip opens the clean uncropped full-fit Lightbox.
 */
export function PhotoSleeveReveal({
  photobooth,
  fallbackPhotoAssets,
  letterId,
  token,
  assets,
  onInspect,
}) {
  const [pulled, setPulled] = useState(false);
  const rootRef = useRef(null);
  const revealedRef = useRef(null);
  const scrollLockRef = useRef(null);

  useLayoutEffect(() => {
    if (!pulled || !scrollLockRef.current) return;
    const { scroller, top } = scrollLockRef.current;
    scrollLockRef.current = null;
    if (scroller) scroller.scrollTop = top;
    revealedRef.current?.focus({ preventScroll: true });
    const raf = requestAnimationFrame(() => {
      if (scroller && Math.abs(scroller.scrollTop - top) > 2) {
        scroller.scrollTop = top;
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [pulled]);

  const stampDate =
    photobooth?.dateStamp !== false
      ? (photobooth?.dateText || "").trim() || formatDefaultPhotoboothDate()
      : "";

  const isWideLayout =
    photobooth?.layout === 8 ||
    (photobooth?.layout === 4 && photobooth?.gridMode === "grid");

  function handlePullOut() {
    const scroller = getScrollContainer(rootRef.current);
    if (scroller) {
      scrollLockRef.current = { scroller, top: scroller.scrollTop };
    }
    setPulled(true);
  }

  return (
    <div
      ref={rootRef}
      className={`photo-sleeve-section${pulled ? " is-pulled" : " is-tucked"}${isWideLayout ? " is-wide" : ""}`}
      data-sleeve-state={pulled ? "pulled" : "tucked"}
      role="region"
      aria-label="Photobooth keepsake sleeve"
    >
      {!pulled ? (
        <div className="photo-sleeve-closed">
          <button
            type="button"
            className="photo-sleeve-trigger"
            aria-expanded="false"
            aria-label="Captured Moments photo sleeve. Tap to pull out"
            onClick={handlePullOut}
          >
            <span className="photo-sleeve-envelope">
              <span className="photo-sleeve-back" aria-hidden="true" />

              <span className="photo-sleeve-peek-window">
                <span className="photo-sleeve-peek-strip">
                  <PhotoboothStrip
                    photobooth={photobooth}
                    fallbackPhotoAssets={fallbackPhotoAssets}
                    letterId={letterId}
                    token={token}
                    assets={assets}
                    variant="print"
                  />
                </span>
              </span>

              <span className="photo-sleeve-front" aria-hidden="true">
                <span className="photo-sleeve-seam is-left" />
                <span className="photo-sleeve-seam is-right" />
                <span className="photo-sleeve-notch" />
                <span className="photo-sleeve-stamp">
                  <strong className="photo-sleeve-stamp-title">Captured Moments</strong>
                  {stampDate && (
                    <span className="photo-sleeve-stamp-date">{stampDate}</span>
                  )}
                </span>
              </span>
            </span>

            <span className="photo-sleeve-hint">Tap to pull out</span>
          </button>
        </div>
      ) : (
        <div
          ref={revealedRef}
          tabIndex={-1}
          className="photo-sleeve-revealed"
        >
          <div className="photo-sleeve-slide-stage">
            <button
              type="button"
              className="pb-print-trigger"
              aria-label="Inspect photobooth strip full size"
              onClick={onInspect}
            >
              <TactileCard3D variant="card" className="photo-sleeve-3d">
                <PhotoboothStrip
                  photobooth={photobooth}
                  fallbackPhotoAssets={fallbackPhotoAssets}
                  letterId={letterId}
                  token={token}
                  assets={assets}
                  variant="print"
                />
              </TactileCard3D>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
