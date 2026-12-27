import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Check,
  Search,
  RotateCcw,
  Undo2,
  ArrowRight,
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Mail,
  FileText,
} from "lucide-react";
import { useToast } from "../components/Toast";
import {
  DEFAULT_OCCASION,
  applyStationerySet,
  collections,
  choices,
  customize,
  defaults,
  selectOccasion,
  paperColors,
  inks,
  wraps,
  wax,
  motifs,
  styleKeys,
} from "../../shared/catalog.mjs";
import { limits, sanitizeSingleLine } from "../../shared/model.mjs";
import {
  Art,
  CornerArt,
  CursiveSignature,
  Envelope,
  HandwrittenSignature,
  PostageStampArt,
  SignMark,
  StickerArt,
  WaxSealArt,
} from "../components/Art";
const SCRATCH_COLS = 18;
const SCRATCH_ROWS = 6;
const SCRATCH_TOTAL = SCRATCH_COLS * SCRATCH_ROWS;

function ScratchPSCard({ formatted, onReveal }) {
  const canvasRef = useRef(null);
  const stageRef = useRef(null);
  const drawingRef = useRef(false);
  const lastPtRef = useRef(null);
  const cellsRef = useRef(new Uint8Array(SCRATCH_TOTAL));
  const revealedRef = useRef(false);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    function paintFoil() {
      const rect = stage.getBoundingClientRect();
      const w = Math.max(220, Math.round(rect.width));
      const h = Math.max(76, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = "source-over";

      // Muted champagne-parchment satin foil coating
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, "#ede0d4");
      grad.addColorStop(0.45, "#e0cbbd");
      grad.addColorStop(1, "#e9d8ca");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Whisper-fine matte silk-foil diagonal grain
      ctx.strokeStyle = "rgba(255, 252, 248, 0.34)";
      ctx.lineWidth = 1;
      for (let x = -h; x < w + h; x += 12) {
        ctx.beginPath();
        ctx.moveTo(x, h);
        ctx.lineTo(x + h * 0.65, 0);
        ctx.stroke();
      }

      // Fine engraved inner rule
      ctx.strokeStyle = "rgba(112, 61, 75, 0.16)";
      ctx.lineWidth = 1;
      ctx.strokeRect(5.5, 5.5, w - 11, h - 11);

      // Understated editorial prompt
      ctx.fillStyle = "#5b323e";
      ctx.font = 'italic 600 17px "Cormorant Garamond", Georgia, serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("P.S.   Scratch gently to reveal", w / 2, h / 2);
    }

    paintFoil();
    cellsRef.current.fill(0);
    revealedRef.current = false;
  }, [formatted]);

  function scratchAt(clientX, clientY) {
    const canvas = canvasRef.current;
    if (!canvas || revealedRef.current) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 30;

    const prev = lastPtRef.current || { x, y };
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, 15, 0, Math.PI * 2);
    ctx.fill();
    lastPtRef.current = { x, y };

    const cells = cellsRef.current;
    const brushR = 16;
    const colStart = Math.max(0, Math.floor(((x - brushR) / rect.width) * SCRATCH_COLS));
    const colEnd = Math.min(SCRATCH_COLS - 1, Math.floor(((x + brushR) / rect.width) * SCRATCH_COLS));
    const rowStart = Math.max(0, Math.floor(((y - brushR) / rect.height) * SCRATCH_ROWS));
    const rowEnd = Math.min(SCRATCH_ROWS - 1, Math.floor(((y + brushR) / rect.height) * SCRATCH_ROWS));
    for (let r = rowStart; r <= rowEnd; r++) {
      for (let c = colStart; c <= colEnd; c++) {
        cells[r * SCRATCH_COLS + c] = 1;
      }
    }
    let hit = 0;
    for (let i = 0; i < SCRATCH_TOTAL; i++) hit += cells[i];
    if (hit / SCRATCH_TOTAL >= 0.42) {
      revealedRef.current = true;
      setFading(true);
      setTimeout(() => onReveal(), 280);
    }
  }

  return (
    <div className="ps-scratch-wrap">
      <div ref={stageRef} className={`ps-scratch-stage${fading ? " is-fading" : ""}`}>
        <div className="ps-scratch-under" aria-hidden="true">
          {formatted}
        </div>
        <canvas
          ref={canvasRef}
          className="ps-scratch-canvas"
          aria-label="Scratch-off hidden postscript"
          onPointerDown={(e) => {
            if (e.button > 0) return;
            e.currentTarget.setPointerCapture?.(e.pointerId);
            drawingRef.current = true;
            lastPtRef.current = null;
            scratchAt(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (!drawingRef.current) return;
            scratchAt(e.clientX, e.clientY);
          }}
          onPointerUp={() => {
            drawingRef.current = false;
            lastPtRef.current = null;
          }}
          onPointerCancel={() => {
            drawingRef.current = false;
            lastPtRef.current = null;
          }}
        />
      </div>
      <div className="ps-card-foot">
        <button
          type="button"
          className="ps-alt-reveal"
          onClick={onReveal}
        >
          Reveal
        </button>
      </div>
    </div>
  );
}

function PinPSCard({ expectedPin, onReveal }) {
  const [digits, setDigits] = useState(["", "", "", ""]);
  const [error, setError] = useState("");
  const [shaking, setShaking] = useState(false);
  const refs = [useRef(null), useRef(null), useRef(null), useRef(null)];

  function verify(nextDigits) {
    const code = nextDigits.join("");
    if (code.length < 4) {
      setError("Enter all 4 digits.");
      const firstEmpty = nextDigits.findIndex((d) => !d);
      refs[firstEmpty === -1 ? 0 : firstEmpty].current?.focus();
      return;
    }
    if (code === expectedPin) {
      setError("");
      onReveal();
      return;
    }
    setError("Incorrect PIN. Try again.");
    setShaking(true);
    setTimeout(() => setShaking(false), 360);
    setDigits(["", "", "", ""]);
    refs[0].current?.focus();
  }

  function handleChange(idx, raw) {
    const clean = raw.replace(/\D/g, "");
    if (!clean) {
      const next = [...digits];
      next[idx] = "";
      setDigits(next);
      setError("");
      return;
    }
    const next = [...digits];
    for (let k = 0; k < clean.length && idx + k < 4; k++) {
      next[idx + k] = clean[k];
    }
    setDigits(next);
    setError("");
    const nextIdx = Math.min(3, idx + clean.length);
    if (next.every((d) => d.length === 1)) {
      verify(next);
    } else {
      refs[nextIdx].current?.focus();
    }
  }

  function handleKeyDown(idx, e) {
    if (e.key === "Backspace" && !digits[idx] && idx > 0) {
      const next = [...digits];
      next[idx - 1] = "";
      setDigits(next);
      refs[idx - 1].current?.focus();
    } else if (e.key === "ArrowLeft" && idx > 0) {
      refs[idx - 1].current?.focus();
    } else if (e.key === "ArrowRight" && idx < 3) {
      refs[idx + 1].current?.focus();
    } else if (e.key === "Enter") {
      e.preventDefault();
      verify(digits);
    }
  }

  function handlePaste(e) {
    const pasted = (e.clipboardData?.getData("text") || "").replace(/\D/g, "").slice(0, 4);
    if (!pasted) return;
    e.preventDefault();
    const next = ["", "", "", ""];
    for (let i = 0; i < pasted.length; i++) next[i] = pasted[i];
    setDigits(next);
    setError("");
    if (pasted.length === 4) verify(next);
    else refs[pasted.length].current?.focus();
  }

  return (
    <div className="ps-pin-box">
      <div className="ps-pin-head">
        <span className="ps-serif-mark">P.S.</span>
        <span className="ps-pin-caption">Enter 4-digit PIN</span>
      </div>
      <div
        className={`ps-pin-row${shaking ? " is-shaking" : ""}${error ? " is-invalid" : ""}`}
        onPaste={handlePaste}
      >
        <div className="ps-pin-boxes" role="group" aria-label="Hidden P.S. PIN">
          {digits.map((digit, i) => (
            <input
              key={i}
              ref={refs[i]}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={1}
              autoComplete="one-time-code"
              className="ps-pin-digit"
              aria-label={`PIN digit ${i + 1}`}
              aria-invalid={Boolean(error) || undefined}
              value={digit}
              onChange={(e) => handleChange(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
            />
          ))}
        </div>
        <button
          type="button"
          className="ps-pin-unlock"
          onClick={() => verify(digits)}
        >
          Unlock
        </button>
      </div>
      {error && (
        <div className="ps-pin-error" role="alert">
          {error}
        </div>
      )}
    </div>
  );
}

function PaperPS({ text, mode = "scratch", pin = "" }) {
  const [revealed, setRevealed] = useState(false);
  const clean = typeof text === "string" ? text.trim() : "";
  const usePin = mode === "pin" && /^\d{4}$/.test(pin || "");

  useEffect(() => {
    setRevealed(false);
  }, [mode, pin]);

  if (!clean) return null;
  const formatted = /^p\.?\s*s\.?/i.test(clean) ? clean : `P.S. ${clean}`;
  return (
    <div className={`paper-ps${revealed ? " is-revealed" : ""}`}>
      {revealed ? (
        <div className="paper-ps-open">
          <div className="paper-ps-text" dir="auto">
            {formatted}
          </div>
          <button
            type="button"
            className="paper-ps-hide"
            aria-expanded="true"
            onClick={() => setRevealed(false)}
          >
            {usePin ? "Lock" : "Cover"}
          </button>
        </div>
      ) : usePin ? (
        <PinPSCard expectedPin={pin} onReveal={() => setRevealed(true)} />
      ) : (
        <ScratchPSCard formatted={formatted} onReveal={() => setRevealed(true)} />
      )}
    </div>
  );
}

export function Paper({ letter: d, preview = false }) {
  const hasHand = Array.isArray(d.handSign) && d.handSign.length > 0;
  const hasMark = Boolean(d.signMark && d.signMark !== "None");
  const hasCursiveStyle = Boolean(d.signStyle && d.signStyle !== "None");
  const signTextTrim = (d.signText || "").trim();
  const closingText = (d.signature || "").trim();
  const hasTextOrHand = Boolean(signTextTrim || hasHand);
  const emblemAsSignature = !hasTextOrHand && hasMark;
  const hasSignoffBlock = Boolean(closingText || hasTextOrHand || hasMark);
  const hasCorners = d.corner !== "None";

  const scrollRef = useRef(null);
  const prevStampRef = useRef(d.stamp);
  const [scrollState, setScrollState] = useState({
    overflow: false,
    top: false,
    bottom: false,
  });

  const syncScrollFades = () => {
    const el = scrollRef.current;
    if (!el) return;
    const overflow = el.scrollHeight > el.clientHeight + 4;
    const top = overflow && el.scrollTop > 6;
    const bottom =
      overflow && el.scrollTop + el.clientHeight < el.scrollHeight - 6;
    setScrollState((prev) =>
      prev.overflow === overflow && prev.top === top && prev.bottom === bottom
        ? prev
        : { overflow, top, bottom },
    );
  };

  useEffect(() => {
    if (!preview) return;
    const el = scrollRef.current;
    if (!el) return;
    syncScrollFades();
    const raf = requestAnimationFrame(syncScrollFades);
    let ro;
    if (typeof ResizeObserver === "function") {
      ro = new ResizeObserver(syncScrollFades);
      ro.observe(el);
    }
    window.addEventListener("resize", syncScrollFades);
    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener("resize", syncScrollFades);
    };
  }, [
    preview,
    d.message,
    d.greeting,
    d.signature,
    d.signText,
    d.signStyle,
    d.signMark,
    d.ps,
    d.font,
    d.paper,
    d.border,
    d.corner,
    d.stamp,
    d.stickers.length,
  ]);

  // If the user switches Postage Stamp while scrolled partway down a long letter,
  // smoothly bring the top of the letter back into view so the new stamp is visible.
  useEffect(() => {
    if (!preview) return;
    if (prevStampRef.current !== d.stamp) {
      prevStampRef.current = d.stamp;
      const el = scrollRef.current;
      if (el && el.scrollTop > 0) {
        el.scrollTo({ top: 0, behavior: "smooth" });
      }
    }
  }, [preview, d.stamp]);

  const innerContent = (
    <>
      {d.stamp !== "None" && (
        <div className="stamp" aria-label={d.stamp + " stamp"} role="img">
          <PostageStampArt type={d.stamp} />
        </div>
      )}
      <div className="salutation" dir="auto">
        {d.greeting.trim() ? d.greeting : "Dear " + (d.to.trim() || "…") + ","}
      </div>
      <p dir="auto">{d.message}</p>
      {hasSignoffBlock && (
        <div className="paper-signoff-area">
          <div className="paper-signoff-text">
            {closingText && (
              <div className="paper-closing" dir="auto">
                {closingText}
              </div>
            )}
            {signTextTrim ? (
              hasCursiveStyle ? (
                <div className="paper-cursive-row">
                  <CursiveSignature
                    text={signTextTrim}
                    styleName={d.signStyle}
                  />
                </div>
              ) : (
                <div className="paper-plain-sign" dir="auto">
                  {signTextTrim}
                </div>
              )
            ) : hasHand ? (
              <HandwrittenSignature strokes={d.handSign} />
            ) : (
              emblemAsSignature && (
                <div className="paper-emblem-signature">
                  <SignMark
                    type={d.signMark}
                    className="paper-sign-mark is-fallback"
                    labelled
                  />
                </div>
              )
            )}
          </div>
          {hasMark && !emblemAsSignature && (
            <div className="paper-emblem-slot">
              <SignMark
                type={d.signMark}
                className="paper-sign-mark"
                labelled
              />
            </div>
          )}
        </div>
      )}
      <PaperPS text={d.ps} mode={d.psMode} pin={d.psPin} />
      {!!d.stickers.length && (
        <div className="stickers">
          {d.stickers.map((s) => (
            <span key={s} role="img" aria-label={s + " sticker"}>
              <StickerArt type={s} />
            </span>
          ))}
        </div>
      )}
    </>
  );

  return (
    <article
      className={[
        "paper",
        preview ? "is-preview" : "",
        hasCorners ? "has-corners" : "",
        d.paper.replace(/\s+/g, "-"),
        d.ink.replace(/\s+/g, "-"),
        d.font.replace(/\s+/g, "-"),
        "tex-" + d.texture.replace(/\s+/g, ""),
        "edge-" + d.border.replace(/\s+/g, ""),
      ]
        .filter(Boolean)
        .join(" ")}
      data-paper={d.paper}
      data-texture={d.texture}
      data-border={d.border}
      data-corner={d.corner}
      data-font={d.font}
      data-ink={d.ink}
      aria-label="Letter"
      style={{ "--tint": paperColors[d.paper], "--pen": inks[d.ink] }}
    >
      {hasCorners && (
        <div aria-hidden="true" className="corners">
          {[0, 1, 2, 3].map((i) => (
            <span key={i}>
              <CornerArt type={d.corner} />
            </span>
          ))}
        </div>
      )}
      {preview ? (
        <div
          className={[
            "paper-preview-viewport",
            scrollState.top ? "has-fade-top" : "",
            scrollState.bottom ? "has-fade-bottom" : "",
          ]
            .filter(Boolean)
            .join(" ")}
        >
          <div
            ref={scrollRef}
            className="paper-preview-scroll"
            tabIndex={0}
            role="region"
            aria-label="Letter preview"
            onScroll={syncScrollFades}
          >
            {innerContent}
          </div>
          {scrollState.bottom && (
            <button
              type="button"
              className="preview-scroll-cue"
              aria-label="Scroll letter preview down"
              onClick={() => {
                const el = scrollRef.current;
                if (!el) return;
                const quiet = window.matchMedia?.(
                  "(prefers-reduced-motion: reduce)",
                ).matches;
                el.scrollBy({
                  top: 160,
                  behavior: quiet ? "auto" : "smooth",
                });
              }}
            >
              <ChevronDown aria-hidden="true" />
              <span>Scroll to read</span>
            </button>
          )}
        </div>
      ) : (
        innerContent
      )}
    </article>
  );
}
export function StepBar({ back, backLabel, next, nextLabel, children }) {
  return (
    <div className="bar actions-row">
      {back ? (
        <button className="back" onClick={back}>
          <ArrowLeft />
          {backLabel}
        </button>
      ) : (
        <span>{children}</span>
      )}
      <button className="primary" onClick={next}>
        {nextLabel}
        <ArrowRight />
      </button>
    </div>
  );
}
const groups = {
  Themes: [],
  Paper: ["paper", "texture"],
  Accents: ["border", "corner", "stamp", "stickers"],
  Envelope: ["envelope", "seal", "sealDesign"],
  Typography: ["font", "ink"],
};
const labels = {
  paper: "Paper color",
  texture: "Texture",
  border: "Border",
  corner: "Corner flourishes",
  stamp: "Postage stamp",
  stickers: "Stickers",
  envelope: "Envelope paper",
  seal: "Wax seal color",
  sealDesign: "Wax seal design",
  font: "Font style",
  ink: "Ink color",
};
const palettes = { paper: paperColors, ink: inks, envelope: wraps, seal: wax };
function Sample({ field, v, paperColor, sealColor }) {
  const color = palettes[field]?.[v];
  if (color)
    return (
      <span
        className={"chip " + field + "-chip"}
        style={{ backgroundColor: color }}
        aria-hidden="true"
      />
    );
  if (v === "None") return <span className="sample-none" aria-hidden="true" />;
  if (field === "sealDesign")
    return <WaxSealArt color={sealColor} design={v} />;
  if (field === "font")
    return (
      <span className={"type-sample " + v.replace(/\s+/g, "-")} aria-hidden="true">
        Aa
      </span>
    );
  if (field === "texture")
    return (
      <span
        className={"tile tex-" + v.replace(/\s+/g, "")}
        style={{ backgroundColor: paperColor || "#fffbf5" }}
        aria-hidden="true"
      />
    );
  if (field === "border")
    return (
      <span
        className={"tile edge-" + v.replace(/\s+/g, "")}
        style={{ backgroundColor: paperColor || "#fffbf5" }}
        aria-hidden="true"
      />
    );
  if (field === "corner")
    return <CornerArt type={v} className="corner-swatch-svg" />;
  if (field === "stamp")
    return <PostageStampArt type={v} className="postage-stamp-swatch" />;
  if (field === "stickers")
    return <StickerArt type={v} className="sticker-swatch-svg" />;
  return <Art type={v} />;
}
function normalizeQuery(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/['’]/g, "");
}

function SetSwatch({ style }) {
  const paperBg = paperColors[style.paper] || "#fffbf5";
  const inkColor = inks[style.ink] || "#3c1925";
  const envColor = wraps[style.envelope] || "#efd7b6";
  const sealColor = wax[style.seal];
  const edgeClass = "edge-" + style.border.replace(/\s+/g, "");
  const texClass = "tex-" + style.texture.replace(/\s+/g, "");

  return (
    <span className="set-swatch" aria-hidden="true">
      <svg className="set-swatch-env" viewBox="0 0 60 42" fill="none">
        <rect
          x="0.5"
          y="0.5"
          width="59"
          height="41"
          rx="2.5"
          fill={envColor}
          stroke="#4b2620"
          strokeOpacity="0.16"
        />
        <path d="M3 1.5L30 22L57 1.5Z" fill={paperBg} />
        <path
          d="M1 40.5L28 19.5Q30 18 32 19.5L59 40.5"
          stroke="#4b2620"
          strokeOpacity="0.16"
          strokeWidth="0.9"
        />
        <path
          d="M1 3L28.5 23.5Q30 24.6 31.5 23.5L59 3Z"
          fill={envColor}
          stroke="#4b2620"
          strokeOpacity="0.18"
          strokeWidth="0.85"
        />
        {sealColor && (
          <g>
            <circle cx="30" cy="23.5" r="4.8" fill={sealColor} />
            <circle
              cx="30"
              cy="23.5"
              r="3.2"
              stroke="#fff4e4"
              strokeOpacity="0.45"
              strokeWidth="0.7"
            />
          </g>
        )}
      </svg>
      <span
        className={`set-swatch-paper ${texClass} ${edgeClass}`}
        style={{ backgroundColor: paperBg, color: inkColor }}
      >
        <span className={"set-swatch-aa " + style.font.replace(/\s+/g, "-")}>
          Aa
        </span>
        <span className="set-swatch-lines">
          <i />
          <i />
        </span>
      </span>
    </span>
  );
}

export function Stationery({ d, change, back, next }) {
  const toast = useToast();
  const [tab, setTab] = useState("Themes");
  const [query, setQuery] = useState("");
  const [showWrap, wrap] = useState(false);
  const [styleRecovery, setStyleRecovery] = useState(null);
  const resetButton = useRef(null);
  const noticeId = styleRecovery?.resetId;
  const resetVisible = noticeId && toast.isVisible(noticeId);
  const canUndoReset = noticeId && !resetVisible;
  const { dismiss } = toast;

  // Don't let an old notification overwrite a newer design or a different step.
  useEffect(() => {
    if (noticeId) return () => dismiss(noticeId);
  }, [noticeId, dismiss]);

  const [browsedOccasion, setBrowsedOccasion] = useState(() =>
    collections.some((c) => c.name === d.occasion)
      ? d.occasion
      : collections[0].name,
  );
  const railRef = useRef(null);
  const [railScroll, setRailScroll] = useState({ left: false, right: false });

  function captureStyleSnapshot(letter) {
    return {
      occasion: letter.occasion,
      ...Object.fromEntries(styleKeys.map((k) => [k, letter[k]])),
      opening: letter.opening,
      stickers: [...(letter.stickers || [])],
      pinned: [...(letter.pinned || [])],
    };
  }

  function restoreStyleSnapshot(snapshot) {
    if (!snapshot) return;
    change(snapshot);
    if (collections.some((c) => c.name === snapshot.occasion)) {
      setBrowsedOccasion(snapshot.occasion);
    }
    setStyleRecovery(null);
  }

  useEffect(() => {
    if (collections.some((c) => c.name === d.occasion)) {
      setBrowsedOccasion(d.occasion);
    }
  }, [d.occasion]);

  const activeCollection =
    collections.find((c) => c.name === browsedOccasion) || collections[0];
  const isCustomOccasion = collections.some((c) => c.name === d.occasion);

  const syncRailScroll = useCallback(() => {
    const el = railRef.current;
    if (!el) return;
    const left = el.scrollLeft > 4;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setRailScroll((prev) =>
      prev.left === left && prev.right === right ? prev : { left, right },
    );
  }, []);

  useEffect(() => {
    const el = railRef.current;
    if (!el || tab !== "Themes" || query.trim()) return;
    syncRailScroll();
    const raf = requestAnimationFrame(syncRailScroll);
    let ro;
    if (typeof ResizeObserver === "function") {
      ro = new ResizeObserver(syncRailScroll);
      ro.observe(el);
    }
    window.addEventListener("resize", syncRailScroll);
    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener("resize", syncRailScroll);
    };
  }, [tab, query, syncRailScroll]);

  function nudgeRail(direction) {
    const el = railRef.current;
    if (!el) return;
    const step = Math.max(150, Math.round(el.clientWidth * 0.6));
    const quiet = window.matchMedia?.("(prefers-reduced-motion: reduce)")
      .matches;
    el.scrollBy({
      left: direction * step,
      behavior: quiet ? "auto" : "smooth",
    });
  }

  function revealButtonInRail(btn) {
    const el = railRef.current;
    if (!el || !btn) return;
    const pad = 16;
    const railRect = el.getBoundingClientRect();
    const btnRect = btn.getBoundingClientRect();
    const relLeft = btnRect.left - railRect.left + el.scrollLeft;
    const relRight = relLeft + btnRect.width;
    const targetLeft = relLeft - pad;
    const targetRight = relRight + pad;
    const quiet = window.matchMedia?.("(prefers-reduced-motion: reduce)")
      .matches;
    if (targetLeft < el.scrollLeft) {
      el.scrollTo({
        left: Math.max(0, targetLeft),
        behavior: quiet ? "auto" : "smooth",
      });
    } else if (targetRight > el.scrollLeft + el.clientWidth) {
      el.scrollTo({
        left: targetRight - el.clientWidth,
        behavior: quiet ? "auto" : "smooth",
      });
    }
  }

  const search = normalizeQuery(query.trim());
  const available = (key) => {
    const options = key === "stickers" ? motifs : choices[key];
    if (!search) return options;
    const matches = options.filter((v) =>
      normalizeQuery(labels[key] + " " + v).includes(search),
    );
    // Keep the clear option first without showing unrelated groups.
    if (matches.length && options[0] === "None" && matches[0] !== "None")
      matches.unshift("None");
    return matches;
  };
  const fields = (search ? Object.keys(labels) : groups[tab]).filter(
    (key) => available(key).length,
  );
  const matchingOccasions = search
    ? collections.filter((c) => normalizeQuery(c.name).includes(search))
    : [];
  const sets = search
    ? collections
        .flatMap((c) => c.sets.map((s, i) => ({ ...s, c, i })))
        .filter(({ title, style, c }) =>
          normalizeQuery(
            `${title} ${c.name} ${style.paper} ${style.texture} ${style.envelope} ${style.border} ${style.font}`,
          ).includes(search),
        )
    : tab === "Themes"
      ? activeCollection.sets.map((s, i) => ({
          ...s,
          c: activeCollection,
          i,
        }))
      : [];

  function select(field, value) {
    if (noticeId) dismiss(noticeId);
    setStyleRecovery(null);
    wrap(["seal", "sealDesign", "envelope"].includes(field));
    if (field === "stickers") {
      change({
        stickers: d.stickers.includes(value)
          ? d.stickers.filter((s) => s !== value)
          : [...d.stickers, value],
      });
    } else if (field === "sealDesign" && d.seal === "None") {
      change(customize(d, { seal: "Bordeaux", sealDesign: value }));
    } else change(customize(d, { [field]: value }));
  }

  function chooseOccasion(name, buttonEl) {
    if (noticeId) dismiss(noticeId);
    const snapshot = captureStyleSnapshot(d);
    const hadCustom = (d.pinned || []).some((k) => styleKeys.includes(k));
    const alreadySame = d.occasion === name;
    setBrowsedOccasion(name);
    change(selectOccasion(d, name, 0));
    if (buttonEl) revealButtonInRail(buttonEl);
    if (!alreadySame) {
      setStyleRecovery({
        message: hadCustom
          ? `Applied ${name} theme (kept custom finishes).`
          : `Applied ${name} theme.`,
        actionLabel: hadCustom ? "Restore previous styling" : "Undo",
        snapshot,
      });
    } else {
      setStyleRecovery(null);
    }
  }

  function applyThemeCard(c, i, title) {
    if (noticeId) dismiss(noticeId);
    const snapshot = captureStyleSnapshot(d);
    const hadCustom =
      (d.pinned || []).some((k) => styleKeys.includes(k)) ||
      (d.occasion !== DEFAULT_OCCASION &&
        (d.occasion !== c.name ||
          !styleKeys.every((k) => c.sets[i].style[k] === d[k])));
    setBrowsedOccasion(c.name);
    change(applyStationerySet(d, c.name, i));
    if (hadCustom) {
      setStyleRecovery({
        message: `Applied ${title} theme.`,
        actionLabel: "Restore previous styling",
        snapshot,
      });
    } else {
      setStyleRecovery(null);
    }
  }

  function undoReset(snapshot) {
    restoreStyleSnapshot(snapshot);
    toast.success("Stationery restored", { stationery: true });
  }

  function reset(event) {
    if (resetVisible) return;
    if (canUndoReset) return undoReset(styleRecovery.snapshot);
    const snapshot = captureStyleSnapshot(d);
    const wasCustomized =
      d.occasion !== defaults.occasion ||
      d.stickers.length > 0 ||
      d.pinned.length > 0 ||
      d.opening !== defaults.opening ||
      styleKeys.some((k) => d[k] !== defaults[k]);
    setQuery("");
    change({
      occasion: defaults.occasion,
      ...Object.fromEntries(styleKeys.map((k) => [k, defaults[k]])),
      opening: defaults.opening,
      stickers: [],
      pinned: [],
    });
    wrap(false);
    if (wasCustomized) {
      const resetId = toast.success("Stationery reset", {
        stationery: true,
        detail: "Your text is unchanged.",
        returnFocus: resetButton,
        duration: 8000,
        action: {
          label: "Undo",
          icon: Undo2,
          description: "Restore your previous stationery.",
          autoFocus: event.detail === 0,
          onClick: () => undoReset(snapshot),
        },
      });
      setStyleRecovery({ resetId, snapshot });
    } else {
      setStyleRecovery(null);
    }
  }

  return (
    <>
      <h1>Personalize your letter</h1>
      <div className="studio">
        <div className="live">
          <div
            key={showWrap ? "envelope" : "letter"}
            className="preview-stage-view"
          >
            {showWrap ? (
              <div className="env-view">
                <Envelope d={d} />
              </div>
            ) : (
              <Paper letter={d} preview />
            )}
          </div>
          <div className="preview-toggle-bar">
            <div className="preview-switcher">
              <span
                className={`preview-switcher-thumb${showWrap ? " is-right" : ""}`}
                aria-hidden="true"
              />
              <div
                className="preview-switcher-tabs"
                role="tablist"
                aria-label="Preview view"
              >
                <button
                  type="button"
                  role="tab"
                  className="preview-switch-btn"
                  aria-selected={!showWrap}
                  onClick={() => wrap(false)}
                >
                  <FileText aria-hidden="true" />
                  <span>Letter</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  className="preview-switch-btn"
                  aria-selected={showWrap}
                  onClick={() => wrap(true)}
                >
                  <Mail aria-hidden="true" />
                  <span>Envelope</span>
                </button>
              </div>
            </div>
          </div>
        </div>
        <div className="catalog">
          <div className="catalog-head">
            <strong className="catalog-studio-title">Stationery Studio</strong>
            <button
              ref={resetButton}
              type="button"
              className={canUndoReset ? "tray-action" : "text-link catalog-reset"}
              aria-disabled={resetVisible || undefined}
              title={
                canUndoReset
                  ? "Restore your previous stationery"
                  : "Reset stationery to classic default"
              }
              onClick={reset}
            >
              {canUndoReset ? (
                <Undo2 aria-hidden="true" />
              ) : (
                <RotateCcw aria-hidden="true" />
              )}
              {canUndoReset ? "Undo reset" : "Reset stationery"}
            </button>
          </div>
          {styleRecovery && !noticeId && (
            <div className="studio-recovery-bar" role="status" aria-live="polite">
              <span className="studio-recovery-msg">
                {styleRecovery.message}
              </span>
              <button
                type="button"
                className="studio-recovery-btn"
                onClick={() => restoreStyleSnapshot(styleRecovery.snapshot)}
              >
                <RotateCcw aria-hidden="true" />
                <span>{styleRecovery.actionLabel}</span>
              </button>
            </div>
          )}
          <label className="search">
            <Search />
            <input
              type="search"
              maxLength={limits.search}
              placeholder="Search occasions or themes"
              aria-label="Search the catalog"
              value={query}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.preventDefault();
              }}
              onChange={(e) =>
                setQuery(sanitizeSingleLine(e.target.value, limits.search))
              }
            />
          </label>
          <div className="tabs" role="group" aria-label="Stationery categories">
            {Object.keys(groups).map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={!search && tab === k}
                onClick={() => {
                  setTab(k);
                  setQuery("");
                  wrap(k === "Envelope");
                }}
              >
                {k}
              </button>
            ))}
          </div>
          <div className="catalog-body">
            {!search && tab === "Themes" && (
              <div
                className={[
                  "occasion-bar-wrap",
                  railScroll.left ? "can-scroll-left" : "",
                  railScroll.right ? "can-scroll-right" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                {(railScroll.left || railScroll.right) && (
                  <button
                    type="button"
                    className="occasion-rail-arrow"
                    disabled={!railScroll.left}
                    aria-label="Scroll occasions left"
                    title="Scroll occasions left"
                    onClick={() => nudgeRail(-1)}
                  >
                    <ChevronLeft aria-hidden="true" />
                  </button>
                )}
                <div
                  ref={railRef}
                  className="occasion-rail"
                  role="group"
                  aria-label="Occasion"
                  onScroll={syncRailScroll}
                >
                  {collections.map(({ name }) => {
                    const selected = d.occasion === name;
                    const viewing =
                      !isCustomOccasion && activeCollection.name === name;
                    return (
                      <button
                        key={name}
                        type="button"
                        aria-pressed={selected}
                        className={[
                          "occasion-tab",
                          selected ? "is-selected" : "",
                          viewing ? "is-viewing" : "",
                        ]
                          .filter(Boolean)
                          .join(" ")}
                        onClick={(e) => chooseOccasion(name, e.currentTarget)}
                        onFocus={(e) => revealButtonInRail(e.currentTarget)}
                      >
                        {name}
                      </button>
                    );
                  })}
                </div>
                {(railScroll.left || railScroll.right) && (
                  <button
                    type="button"
                    className="occasion-rail-arrow"
                    disabled={!railScroll.right}
                    aria-label="Scroll occasions right"
                    title="Scroll occasions right"
                    onClick={() => nudgeRail(1)}
                  >
                    <ChevronRight aria-hidden="true" />
                  </button>
                )}
              </div>
            )}
            {search && matchingOccasions.length > 0 && (
              <div
                className="occasion-search-row"
                role="group"
                aria-label="Matching occasions"
              >
                {matchingOccasions.map(({ name }) => (
                  <button
                    key={name}
                    type="button"
                    className="occasion-tab"
                    aria-pressed={d.occasion === name}
                    onClick={() => {
                      chooseOccasion(name);
                      setTab("Themes");
                      setQuery("");
                    }}
                  >
                    {name}
                  </button>
                ))}
              </div>
            )}
            {sets.length > 0 && (
              <div
                key={search ? "search-sets" : activeCollection.name}
                className="sets"
              >
                {search && <p className="sets-heading">Matching sets</p>}
                {sets.map(({ title, style, c, i }) => {
                  const selected =
                    c.name === d.occasion &&
                    styleKeys.every((k) => style[k] === d[k]);
                  const summary = search
                    ? `${c.name} · ${style.paper} ${style.texture.toLowerCase()} · ${style.envelope} envelope`
                    : `${style.paper} ${style.texture.toLowerCase()} · ${style.envelope} envelope · ${style.font}`;
                  return (
                    <button
                      key={`${c.name}-${title}`}
                      type="button"
                      className="set-card"
                      aria-pressed={selected}
                      onClick={() => applyThemeCard(c, i, title)}
                    >
                      <SetSwatch style={style} />
                      <span className="set-card-copy">
                        <span className="set-card-title">{title}</span>
                        <span className="set-card-desc">{summary}</span>
                      </span>
                      <span className="set-card-check" aria-hidden="true">
                        {selected && <Check />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
            {fields.map((k) => {
              const isStickers = k === "stickers";
              const stickerCapReached = isStickers && d.stickers.length >= 3;
              return (
                <fieldset key={k} className="picks">
                  <legend className={isStickers ? "picks-legend-flex" : undefined}>
                    <span>{labels[k]}</span>
                    {isStickers && (
                      <span
                        className={`sticker-cap-badge${stickerCapReached ? " is-full" : ""}`}
                      >
                        {d.stickers.length} / 3 selected
                      </span>
                    )}
                  </legend>
                  {isStickers && (
                    <p
                      className={`sticker-cap-note${stickerCapReached ? " is-full" : ""}`}
                      role={stickerCapReached ? "status" : undefined}
                    >
                      {stickerCapReached
                        ? "Maximum of 3 stickers selected — deselect one to choose another."
                        : "Choose up to 3 stickers for the bottom of your letter."}
                    </p>
                  )}
                  <div className="pick-grid">
                    {available(k).map((v) => {
                      const multi = isStickers;
                      const selected = multi ? d.stickers.includes(v) : d[k] === v;
                      const cappedOut = multi && !selected && stickerCapReached;
                      return (
                        <button
                          key={v}
                          type="button"
                          className={`pick-btn${selected ? " is-selected" : ""}`}
                          aria-pressed={selected}
                          disabled={cappedOut}
                          title={
                            cappedOut
                              ? "Maximum 3 stickers selected — deselect one to add another"
                              : undefined
                          }
                          onClick={() => select(k, v)}
                        >
                          {selected && (
                            <span className="pick-check" aria-hidden="true">
                              <Check />
                            </span>
                          )}
                          <Sample
                            field={k}
                            v={v}
                            paperColor={paperColors[d.paper]}
                            sealColor={wax[d.seal] || wax.Bordeaux}
                          />
                          <span className="pick-label">{v}</span>
                        </button>
                      );
                    })}
                  </div>
                  {isStickers && !!d.stickers.length && (
                    <button
                      type="button"
                      className="text-link"
                      onClick={() => change({ stickers: [] })}
                    >
                      Clear stickers
                    </button>
                  )}
                </fieldset>
              );
            })}
            {!fields.length && !sets.length && !matchingOccasions.length && (
              <p role="status">No match. Try an occasion, theme, or finish.</p>
            )}
          </div>
        </div>
      </div>
      <StepBar
        back={back}
        backLabel="Edit letter"
        next={next}
        nextLabel="Gifts & media"
      />
    </>
  );
}
