import React, { useState, useRef, useEffect } from "react";
import "../styles/letterFonts";
import "../styles/workspace.css";
import "../styles/studio.css";
import { ChevronDown } from "lucide-react";
import { api } from "../api/client";
import { inks, paperColors } from "../../shared/catalog.mjs";
import {
  CornerArt,
  CursiveSignature,
  HandwrittenSignature,
  PostageStampArt,
  SignMark,
  StickerArt,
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

      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, "#ede0d4");
      grad.addColorStop(0.45, "#e0cbbd");
      grad.addColorStop(1, "#e9d8ca");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = "rgba(255, 252, 248, 0.34)";
      ctx.lineWidth = 1;
      for (let x = -h; x < w + h; x += 12) {
        ctx.beginPath();
        ctx.moveTo(x, h);
        ctx.lineTo(x + h * 0.65, 0);
        ctx.stroke();
      }

      ctx.strokeStyle = "rgba(112, 61, 75, 0.16)";
      ctx.lineWidth = 1;
      ctx.strokeRect(5.5, 5.5, w - 11, h - 11);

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
    const colStart = Math.max(
      0,
      Math.floor(((x - brushR) / rect.width) * SCRATCH_COLS),
    );
    const colEnd = Math.min(
      SCRATCH_COLS - 1,
      Math.floor(((x + brushR) / rect.width) * SCRATCH_COLS),
    );
    const rowStart = Math.max(
      0,
      Math.floor(((y - brushR) / rect.height) * SCRATCH_ROWS),
    );
    const rowEnd = Math.min(
      SCRATCH_ROWS - 1,
      Math.floor(((y + brushR) / rect.height) * SCRATCH_ROWS),
    );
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
      <div
        ref={stageRef}
        className={`ps-scratch-stage${fading ? " is-fading" : ""}`}
      >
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
        <button type="button" className="ps-alt-reveal" onClick={onReveal}>
          Reveal
        </button>
      </div>
    </div>
  );
}

function PinPSCard({ onReveal }) {
  const [digits, setDigits] = useState(["", "", "", ""]);
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);
  const [shaking, setShaking] = useState(false);
  const refs = [useRef(null), useRef(null), useRef(null), useRef(null)];

  async function verify(nextDigits) {
    if (checking) return;
    const code = nextDigits.join("");
    if (code.length < 4) {
      setError("Enter all 4 digits.");
      const firstEmpty = nextDigits.findIndex((d) => !d);
      refs[firstEmpty === -1 ? 0 : firstEmpty].current?.focus();
      return;
    }
    setError("");
    setChecking(true);
    try {
      await onReveal(code);
    } catch (err) {
      setError(err.message);
      setShaking(true);
      setTimeout(() => setShaking(false), 360);
      setDigits(["", "", "", ""]);
      setChecking(false);
      requestAnimationFrame(() => refs[0].current?.focus());
    }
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
    const pasted = (e.clipboardData?.getData("text") || "")
      .replace(/\D/g, "")
      .slice(0, 4);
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
              disabled={checking}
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
          disabled={checking}
          onClick={() => verify(digits)}
        >
          {checking ? "Checking…" : "Unlock"}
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

function PaperPS({ text, mode = "scratch", pin = "", locked, shareToken }) {
  const [revealed, setRevealed] = useState(null);
  const clean = (revealed ?? text)?.trim() || "";
  const usePin = locked || (mode === "pin" && /^\d{4}$/.test(pin));

  useEffect(() => {
    setRevealed(null);
  }, [mode, pin, shareToken]);

  async function unlock(code) {
    if (locked) {
      const result = await api("unlock-ps", { token: shareToken, pin: code });
      setRevealed(result.ps);
    } else {
      if (code !== pin) throw new Error("Incorrect PIN. Try again.");
      setRevealed(text);
    }
  }

  if (!clean && !locked) return null;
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
            onClick={() => setRevealed(null)}
          >
            {usePin ? "Lock" : "Cover"}
          </button>
        </div>
      ) : usePin ? (
        <PinPSCard onReveal={unlock} />
      ) : (
        <ScratchPSCard formatted={formatted} onReveal={() => setRevealed(text)} />
      )}
    </div>
  );
}

export function Paper({ letter: d, preview = false, shareToken }) {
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
    let mo;
    if (typeof MutationObserver === "function") {
      mo = new MutationObserver(() => requestAnimationFrame(syncScrollFades));
      mo.observe(el, { childList: true, subtree: true });
    }
    window.addEventListener("resize", syncScrollFades);
    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      mo?.disconnect();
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
      <PaperPS
        text={d.ps}
        mode={d.psMode}
        pin={d.psPin}
        locked={d.psLocked}
        shareToken={shareToken}
      />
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
