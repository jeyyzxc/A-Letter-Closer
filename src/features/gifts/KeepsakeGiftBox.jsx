import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import {
  FLOWER_PREMADE_MAP,
  GIFT_STUDIO_MAP,
  normalizeGiftBox,
} from "../../../shared/gifts.mjs";
import { GiftBoxArt } from "./GiftBoxArt";
import { InteractiveGiftPreview } from "./InteractiveGiftPreview";
import { useModalScrollLock } from "../../components/scrollLock";

function isReducedMotion() {
  return (
    typeof window !== "undefined" &&
    Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches)
  );
}

function getScrollContainer(node) {
  if (!node) return null;
  const dialogScroll = node.closest?.(".preview-stage-scroll");
  if (dialogScroll) return dialogScroll;
  return document.scrollingElement || document.documentElement;
}

const CONFETTI_PRESETS = {
  gold: {
    colors: ["#d8a84e", "#f3d285", "#e7be6a", "#fff2c6", "#c6943f", "#f0cb78"],
    shapes: ["star", "dot", "ribbon"],
  },
  pastel: {
    colors: ["#f1a4b9", "#9fd5eb", "#c7b1ea", "#a8dab8", "#f8cf8c", "#f5b89e"],
    shapes: ["ribbon", "square", "dot"],
  },
  petals: {
    colors: ["#c83d5b", "#e3768e", "#f4b0c0", "#fae8e3", "#d65d78", "#f1c7d0"],
    shapes: ["petal", "petal", "dot"],
  },
  heartsStars: {
    colors: ["#d4627e", "#e5b858", "#b987cf", "#f0a0b4", "#f5d484", "#8a2b44"],
    shapes: ["heart", "star", "dot"],
  },
  stars: {
    colors: ["#f6dc8d", "#ffeeb8", "#d7a84a", "#c9d9f6", "#fff8df", "#e4be63"],
    shapes: ["star", "star", "dot"],
  },
  butterflies: {
    colors: ["#7fb2e6", "#b99ce4", "#f0a6be", "#8cd4cb", "#e6c97a", "#99bef0"],
    shapes: ["butterfly", "butterfly", "dot"],
  },
  blossoms: {
    colors: ["#f7c1d0", "#f3a2b8", "#fde6ec", "#e88da8", "#fff4f7", "#f5b7c8"],
    shapes: ["blossom", "petal", "dot"],
  },
  ribbons: {
    colors: ["#9e334f", "#d8a84e", "#d8889c", "#6a8a74", "#6284aa", "#e29a82"],
    shapes: ["streamer", "ribbon", "dot"],
  },
};

export function createBurstParticles(confettiStyle = "gold") {
  const preset = CONFETTI_PRESETS[confettiStyle] || CONFETTI_PRESETS.gold;
  return Array.from({ length: 24 }, (_, i) => {
    const angle = -168 + (i / 23) * 156 + ((i % 3) - 1) * 5;
    const rad = (angle * Math.PI) / 180;
    const dist = 74 + (i % 4) * 28;
    return {
      id: i,
      tx: Math.round(Math.cos(rad) * dist),
      ty: Math.round(Math.sin(rad) * dist) - 22,
      rot: (i * 53) % 360,
      delay: (i % 5) * 24,
      color: preset.colors[i % preset.colors.length],
      shape: preset.shapes[i % preset.shapes.length],
      size: 6 + (i % 4) * 2.2,
    };
  });
}

function giftDisplayTitle(item) {
  const studio = GIFT_STUDIO_MAP[item.type] || GIFT_STUDIO_MAP.flowers;
  if (item.type === "flowers" && item.config?.mode === "premade") {
    return FLOWER_PREMADE_MAP[item.config?.premadeId]?.label || studio.label;
  }
  return studio.label;
}

/**
 * Clean minimal close-up view opened only when clicking directly on non-toggleable
 * display keepsakes (Flowers, Drawing, Balloons).
 */
function KeepsakeZoomModal({ gift, letterId, token, assets, onClose }) {
  const dialogRef = useRef(null);
  const closeBtnRef = useRef(null);
  const open = Boolean(gift);
  useModalScrollLock(open);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!open || !dlg) return;
    if (!dlg.open) dlg.showModal();
    const raf = requestAnimationFrame(() =>
      closeBtnRef.current?.focus({ preventScroll: true }),
    );
    return () => {
      cancelAnimationFrame(raf);
      if (dlg.open) dlg.close();
    };
  }, [open]);

  if (!gift) return null;
  const title = giftDisplayTitle(gift);

  return (
    <dialog
      ref={dialogRef}
      className="keepsake-inspect-dialog"
      aria-modal="true"
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <div className="keepsake-inspect-head">
        <strong>{title}</strong>
        <button
          ref={closeBtnRef}
          type="button"
          className="keepsake-inspect-close"
          aria-label="Close"
          onClick={onClose}
        >
          <X aria-hidden="true" />
        </button>
      </div>
      <div className="keepsake-inspect-stage">
        <InteractiveGiftPreview
          type={gift.type}
          config={gift.config}
          note={gift.note}
          variant="stage"
          svgClassName="gift-stage-svg"
          letterId={letterId}
          token={token}
          assets={assets}
        />
        {gift.note && (
          <blockquote className="keepsake-inspect-note" dir="auto">
            “{gift.note}”
          </blockquote>
        )}
      </div>
    </dialog>
  );
}

/**
 * Minimalist, scroll-anchored Shaking-to-Burst 3D Keepsake Gift Box.
 * - Opens smoothly IN PLACE without ever jumping scroll position back to the top.
 * - Zero extra buttons ("Pack & replay", "Inspect" icons, and stacked card toolbars removed):
 *   clicking the box opens it; clicking each popped-out gift directly activates its interaction.
 */
export function KeepsakeGiftBox({
  items,
  letterId,
  token,
  assets,
  giftBox,
  recipient = "",
  seal = "Bordeaux",
  defaultOpen = false,
}) {
  const [phase, setPhase] = useState(defaultOpen ? "opened" : "closed"); // "closed" | "bursting" | "opened"
  const [zoomedGift, setZoomedGift] = useState(null);
  const timerRef = useRef(null);
  const sectionRef = useRef(null);
  const showcaseRef = useRef(null);
  const scrollLockRef = useRef(null);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  // Anchor scroll position synchronously when transitioning from closed/bursting -> opened
  // so unmounting the trigger button NEVER causes the browser to jump back to scrollTop = 0.
  useLayoutEffect(() => {
    if (phase !== "opened" || !scrollLockRef.current) return;
    const { scroller, top } = scrollLockRef.current;
    scrollLockRef.current = null;
    if (scroller) {
      scroller.scrollTop = top;
    }
    showcaseRef.current?.focus({ preventScroll: true });
    const raf = requestAnimationFrame(() => {
      if (scroller && Math.abs(scroller.scrollTop - top) > 2) {
        scroller.scrollTop = top;
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  const normalizedBox = useMemo(() => normalizeGiftBox(giftBox), [giftBox]);
  const burstParticles = useMemo(
    () => createBurstParticles(normalizedBox.confetti),
    [normalizedBox.confetti],
  );

  const count = items.length;

  function captureScrollAnchor() {
    const scroller = getScrollContainer(sectionRef.current);
    if (scroller) {
      scrollLockRef.current = { scroller, top: scroller.scrollTop };
    }
  }

  function handleOpenBox() {
    if (phase !== "closed") return;
    captureScrollAnchor();
    if (isReducedMotion()) {
      setPhase("opened");
      return;
    }
    setPhase("bursting");
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      captureScrollAnchor();
      setPhase("opened");
    }, 660);
  }

  return (
    <div
      ref={sectionRef}
      className={`kbox-section is-${phase}${defaultOpen ? " is-editorial-open" : ""}`}
      data-kbox-phase={phase}
      data-kbox-style={normalizedBox.style}
      role="region"
      aria-label="Keepsake gifts"
    >
      {phase !== "opened" ? (
        <div className="kbox-stage">
          <button
            type="button"
            className={`kbox-trigger is-${phase}`}
            aria-disabled={phase === "bursting"}
            aria-label="Tap to open keepsake gift box"
            onClick={handleOpenBox}
          >
            {phase === "bursting" && (
              <span className="kbox-burst-layer" aria-hidden="true">
                {burstParticles.map((p) => (
                  <span
                    key={p.id}
                    className={`kbox-spark is-${p.shape}`}
                    style={{
                      "--tx": `${p.tx}px`,
                      "--ty": `${p.ty}px`,
                      "--rot": `${p.rot}deg`,
                      "--delay": `${p.delay}ms`,
                      "--col": p.color,
                      "--sz": `${p.size}px`,
                    }}
                  />
                ))}
              </span>
            )}

            <GiftBoxArt
              giftBox={normalizedBox}
              count={count}
              recipient={recipient}
              seal={seal}
              className="kbox-svg"
            />

            <span className="kbox-tap-hint">
              {phase === "bursting" ? "Opening…" : "Tap to open"}
            </span>
          </button>
        </div>
      ) : (
        <div
          ref={showcaseRef}
          tabIndex={-1}
          className={`kbox-showcase is-count-${count}`}
        >
          <div className={`gift-line kbox-popped-grid is-count-${count}`}>
            {items.map((item, i) => {
              const title = giftDisplayTitle(item);
              const arcX =
                count === 1
                  ? 0
                  : count === 2
                    ? i === 0
                      ? -24
                      : 24
                    : (i - 1) * 32;
              return (
                <figure
                  key={item.id || i}
                  className="keepsake kbox-popped-card"
                  data-gift-type={item.type}
                  style={{
                    "--pop-delay": `${i * 80}ms`,
                    "--pop-x": `${arcX}px`,
                  }}
                >
                  <div className="kbox-card-stage">
                    <InteractiveGiftPreview
                      type={item.type}
                      config={item.config}
                      note={item.note}
                      variant="keepsake"
                      svgClassName="keepsake-3d-svg"
                      letterId={letterId}
                      token={token}
                      assets={assets}
                      onDirectInspect={() => setZoomedGift(item)}
                    />
                  </div>
                  <figcaption className="kbox-card-caption">
                    <strong className="kbox-card-name">{title}</strong>
                    {item.note && <q dir="auto">{item.note}</q>}
                  </figcaption>
                </figure>
              );
            })}
          </div>
        </div>
      )}

      <KeepsakeZoomModal
        gift={zoomedGift}
        letterId={letterId}
        token={token}
        assets={assets}
        onClose={() => setZoomedGift(null)}
      />
    </div>
  );
}
