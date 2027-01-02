import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import {
  GIFT_BOX_COLORS,
  GIFT_BOX_CONFETTI_STYLES,
  GIFT_BOX_PRESETS,
  GIFT_BOX_RIBBON_COLORS,
  getGiftBoxDisplayName,
  matchGiftBoxPreset,
  normalizeGiftBox,
} from "../../../shared/gifts.mjs";
import { useModalScrollLock } from "../../components/scrollLock";
import { TactileCard3D } from "./TactileCard3D";
import { GiftBoxArt } from "./GiftBoxArt";
import { createBurstParticles } from "./KeepsakeGiftBox";

const SHAPES = [
  { value: "classic", label: "Classic" },
  { value: "hatbox", label: "Hatbox" },
  { value: "velvet", label: "Velvet" },
  { value: "patisserie", label: "Scalloped" },
  { value: "trunk", label: "Trunk" },
];

const FINISHES = [
  { value: "solid", label: "Matte" },
  { value: "dots", label: "Polka" },
  { value: "stripes", label: "Stripes" },
  { value: "pearl", label: "Pearl" },
  { value: "gingham", label: "Gingham" },
  { value: "toile", label: "Botanical" },
  { value: "quilted", label: "Quilted" },
  { value: "starry", label: "Starry" },
];

const RIBBON_STYLES = [
  { value: "satin", label: "Satin" },
  { value: "organza", label: "Organza" },
  { value: "velvet", label: "Velvet" },
  { value: "twine", label: "Twine" },
  { value: "pearl", label: "Pearl" },
  { value: "grosgrain", label: "Grosgrain" },
  { value: "lace", label: "Silk Lace" },
];

const ACCENTS = [
  { value: "driedFlower", label: "Dried Flower" },
  { value: "waxSeal", label: "Wax Seal" },
  { value: "giftTag", label: "Gift Tag" },
  { value: "goldTrim", label: "Gold Trim" },
  { value: "pearlDrop", label: "Pearl Charm" },
  { value: "eucalyptus", label: "Eucalyptus" },
  { value: "brassCharm", label: "Heart Charm" },
  { value: "ribbonTails", label: "Long Tails" },
];

function ShapeGlyph({ shape }) {
  switch (shape) {
    case "hatbox":
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <ellipse cx="12" cy="8.2" rx="7.5" ry="2.4" />
          <path d="M5.2 9v8c0 1.4 3 2.5 6.8 2.5s6.8-1.1 6.8-2.5V9" />
          <line x1="12" y1="5.8" x2="12" y2="19.5" />
        </svg>
      );
    case "velvet":
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="4.5" y="7" width="15" height="12" rx="3" />
          <line x1="4.5" y1="12.5" x2="19.5" y2="12.5" />
          <circle cx="12" cy="12.5" r="1.4" />
        </svg>
      );
    case "patisserie":
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4.5 7.5h15v3.2c-1 1.2-2.2 1.2-3 0-.8 1.2-2 1.2-3 0-.8 1.2-2.2 1.2-3 0-.8 1.2-2.2 1.2-3 0-.8 1.2-2 1.2-3 0V7.5z" />
          <path d="M6 11.4L6.8 19h10.4L18 11.4" />
        </svg>
      );
    case "trunk":
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="4.2" y="7.5" width="15.6" height="11.5" rx="1.6" />
          <line x1="4.2" y1="11.2" x2="19.8" y2="11.2" />
          <line x1="8.2" y1="7.5" x2="8.2" y2="19" />
          <line x1="15.8" y1="7.5" x2="15.8" y2="19" />
        </svg>
      );
    case "classic":
    default:
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="4.2" y="7" width="15.6" height="3.8" rx="1" />
          <rect x="5.4" y="10.8" width="13.2" height="8.2" rx="1" />
          <line x1="12" y1="7" x2="12" y2="19" />
        </svg>
      );
  }
}

/**
 * Calm, low-click luxury editorial Gift Box Customizer Modal.
 * - Direct click on the 3D Gift Box preview pops the lid & burst animation (no extra button).
 * - Two calm views: `Styles` (6 one-click ready-to-use presets) and `Customize` (essential controls).
 * - Ultra-clean chrome: single `×` close button top-right + single `Done` primary button bottom-right.
 */
export function GiftBoxCustomizerModal({
  open,
  giftBox,
  giftCount = 1,
  recipient = "",
  seal = "Bordeaux",
  onChangeGiftBox,
  onClose,
}) {
  const dialogRef = useRef(null);
  const closeBtnRef = useRef(null);
  const burstTimerRef = useRef(null);
  const titleId = useId();

  const [view, setView] = useState("styles"); // "styles" | "customize"
  const [bursting, setBursting] = useState(false);
  const [hintDismissed, setHintDismissed] = useState(false);

  useModalScrollLock(open);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!open || !dlg) return;
    setView("styles");
    setBursting(false);
    setHintDismissed(false);
    if (!dlg.open) dlg.showModal();
    const raf = requestAnimationFrame(() =>
      closeBtnRef.current?.focus({ preventScroll: true }),
    );
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(burstTimerRef.current);
      if (dlg.open) dlg.close();
    };
  }, [open]);

  const cfg = useMemo(() => normalizeGiftBox(giftBox), [giftBox]);
  const activePreset = useMemo(() => matchGiftBoxPreset(cfg), [cfg]);
  const displayName = useMemo(() => getGiftBoxDisplayName(cfg), [cfg]);
  const burstParticles = useMemo(
    () => createBurstParticles(cfg.confetti),
    [cfg.confetti],
  );

  if (!open) return null;

  function patch(fields) {
    onChangeGiftBox({ ...cfg, ...fields });
  }

  function applyPreset(preset) {
    onChangeGiftBox({
      ...preset.config,
      decorations: [...preset.config.decorations],
    });
  }

  function toggleAccent(value) {
    const cur = new Set(cfg.decorations || []);
    if (cur.has(value)) cur.delete(value);
    else cur.add(value);
    // Keep Gift Tag auto-inscribed with "For [Recipient]" cleanly
    patch({ decorations: [...cur], tagText: "" });
  }

  function handlePreviewClick() {
    setHintDismissed(true);
    if (bursting) return;
    setBursting(true);
    clearTimeout(burstTimerRef.current);
    burstTimerRef.current = setTimeout(() => {
      setBursting(false);
    }, 900);
  }

  return (
    <dialog
      ref={dialogRef}
      className="gbox-customizer-dialog"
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
      <div className="gbox-customizer-shell">
        {/* Left Stage: Direct-Click Interactive 3D Gift Box Preview (zero extra buttons) */}
        <div className="gbox-stage-col">
          <button
            type="button"
            className={`gbox-preview-hit${bursting ? " is-bursting" : ""}`}
            aria-label={`Preview ${displayName} gift box opening`}
            onClick={handlePreviewClick}
          >
            {bursting && (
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

            <TactileCard3D
              variant="stage"
              disabled={bursting}
              className="gbox-preview-3d"
            >
              <GiftBoxArt
                giftBox={cfg}
                count={Math.max(1, giftCount)}
                recipient={recipient}
                seal={seal}
                className="kbox-svg gbox-preview-svg"
              />
            </TactileCard3D>
          </button>

          <strong className="gbox-stage-name">{displayName}</strong>
          <span
            className={`gbox-stage-micro-hint${hintDismissed ? " is-faded" : ""}`}
          >
            Click box to preview
          </span>
        </div>

        {/* Right Controls Column: Ultra-Clean Two-View Editorial Panel */}
        <div className="gbox-controls-col">
          <div className="gbox-controls-head">
            <h2 id={titleId}>Gift Box</h2>
            <button
              ref={closeBtnRef}
              type="button"
              className="gift-studio-close"
              aria-label="Close gift box customizer"
              onClick={onClose}
            >
              <X aria-hidden="true" />
            </button>
          </div>

          <div
            className="gbox-tabs"
            role="tablist"
            aria-label="Gift box views"
          >
            <button
              type="button"
              role="tab"
              aria-selected={view === "styles"}
              className={`gbox-tab-btn${view === "styles" ? " is-active" : ""}`}
              onClick={() => setView("styles")}
            >
              Styles
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === "customize"}
              className={`gbox-tab-btn${view === "customize" ? " is-active" : ""}`}
              onClick={() => setView("customize")}
            >
              Customize
            </button>
          </div>

          <div className="gbox-controls-body">
            {view === "styles" ? (
              <div
                className="gbox-preset-grid"
                role="group"
                aria-label="Gift box styles"
              >
                {GIFT_BOX_PRESETS.map((preset) => {
                  const selected = activePreset?.id === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      className={`gbox-preset-card${selected ? " is-selected" : ""}`}
                      aria-pressed={selected}
                      onClick={() => applyPreset(preset)}
                    >
                      {selected && (
                        <span className="gbox-check-dot" aria-hidden="true">
                          <Check />
                        </span>
                      )}
                      <span className="gbox-preset-art" aria-hidden="true">
                        <GiftBoxArt
                          giftBox={preset.config}
                          count={Math.max(1, giftCount)}
                          recipient={recipient}
                          seal={seal}
                          className="gbox-preset-svg"
                        />
                      </span>
                      <span className="gbox-preset-name">{preset.name}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="gbox-custom-stack">
                {/* 1. Shape: 5 compact horizontal icon-tiles */}
                <fieldset className="gbox-mini-group">
                  <legend>Shape</legend>
                  <div className="gbox-shape-row">
                    {SHAPES.map((s) => {
                      const active = cfg.style === s.value;
                      return (
                        <button
                          key={s.value}
                          type="button"
                          className={`gbox-shape-tile${active ? " is-selected" : ""}`}
                          aria-pressed={active}
                          onClick={() => patch({ style: s.value })}
                        >
                          <ShapeGlyph shape={s.value} />
                          <span>{s.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                {/* 2. Box Color & Finish */}
                <fieldset className="gbox-mini-group">
                  <legend>Box Color &amp; Finish</legend>
                  <div className="gbox-dot-row">
                    {Object.entries(GIFT_BOX_COLORS).map(([key, info]) => {
                      const active = cfg.color === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          className={`gbox-dot-swatch${active ? " is-selected" : ""}`}
                          aria-pressed={active}
                          aria-label={info.label}
                          title={info.label}
                          style={{
                            backgroundColor: info.base,
                            borderColor: info.stroke,
                          }}
                          onClick={() => patch({ color: key })}
                        >
                          {active && (
                            <Check
                              className={info.isDark ? "is-light-icon" : ""}
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                  <div className="gbox-chip-row">
                    {FINISHES.map((f) => {
                      const active = cfg.pattern === f.value;
                      return (
                        <button
                          key={f.value}
                          type="button"
                          className={`gbox-chip-btn${active ? " is-selected" : ""}`}
                          aria-pressed={active}
                          onClick={() => patch({ pattern: f.value })}
                        >
                          {f.label}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                {/* 3. Ribbon */}
                <fieldset className="gbox-mini-group">
                  <legend>Ribbon</legend>
                  <div className="gbox-dot-row">
                    {Object.entries(GIFT_BOX_RIBBON_COLORS).map(([key, info]) => {
                      const active = cfg.ribbonColor === key;
                      const isLight = key === "ivory";
                      return (
                        <button
                          key={key}
                          type="button"
                          className={`gbox-dot-swatch${active ? " is-selected" : ""}`}
                          aria-pressed={active}
                          aria-label={`${info.label} ribbon`}
                          title={info.label}
                          style={{ backgroundColor: info.swatch }}
                          onClick={() => patch({ ribbonColor: key })}
                        >
                          {active && (
                            <Check
                              className={isLight ? "" : "is-light-icon"}
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                  <div className="gbox-chip-row">
                    {RIBBON_STYLES.map((r) => {
                      const active = cfg.ribbonStyle === r.value;
                      return (
                        <button
                          key={r.value}
                          type="button"
                          className={`gbox-chip-btn${active ? " is-selected" : ""}`}
                          aria-pressed={active}
                          onClick={() => patch({ ribbonStyle: r.value })}
                        >
                          {r.label}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                {/* 4. Accents & Burst */}
                <fieldset className="gbox-mini-group">
                  <legend>Accents</legend>
                  <div className="gbox-chip-row">
                    {ACCENTS.map((a) => {
                      const active = (cfg.decorations || []).includes(a.value);
                      return (
                        <button
                          key={a.value}
                          type="button"
                          className={`gbox-chip-btn${active ? " is-selected" : ""}`}
                          aria-pressed={active}
                          onClick={() => toggleAccent(a.value)}
                        >
                          {active && <Check aria-hidden="true" />}
                          <span>{a.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                <fieldset className="gbox-mini-group">
                  <legend>Burst</legend>
                  <div className="gbox-chip-row">
                    {GIFT_BOX_CONFETTI_STYLES.map((cf) => {
                      const active = cfg.confetti === cf.value;
                      return (
                        <button
                          key={cf.value}
                          type="button"
                          className={`gbox-chip-btn${active ? " is-selected" : ""}`}
                          aria-pressed={active}
                          onClick={() => patch({ confetti: cf.value })}
                        >
                          <span
                            className="gbox-confetti-dot"
                            style={{ backgroundColor: cf.swatch }}
                            aria-hidden="true"
                          />
                          <span>{cf.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              </div>
            )}
          </div>

          <div className="gbox-controls-foot is-minimal">
            <button
              type="button"
              className="button primary gbox-done-btn"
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
