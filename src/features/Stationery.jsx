import React, { useState, useRef, useEffect } from "react";
import {
  Check,
  Search,
  RotateCcw,
  ArrowRight,
  ArrowLeft,
  Lock,
  Sparkles,
} from "lucide-react";
import {
  collections,
  choices,
  customize,
  selectOccasion,
  paperColors,
  inks,
  wraps,
  wax,
  motifs,
  styleKeys,
} from "../../shared/catalog.mjs";
import {
  Art,
  CursiveSignature,
  Envelope,
  HandwrittenSignature,
  SignMark,
} from "../components/Art";

function Corner({ type }) {
  const flower = {
    Sprigs: "Leaf",
    Stars: "Star",
    Hearts: "Heart",
    Bows: "Bow",
    Blooms: "Flower",
  }[type];
  if (flower) return <Art type={flower} />;
  return (
    <svg
      viewBox="0 0 60 60"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      {type === "Fans" ? (
        <>
          {[0, 15, 30, 45, 60, 75, 90].map((n) => (
            <path
              key={n}
              transform={"rotate(" + n + " 5 5)"}
              d="M5 5Q30 5 47 9Q25 15 5 5"
            />
          ))}
        </>
      ) : (
        <path d="M6 6H54L35 13L23 6L6 24L13 35L6 54ZM18 28L28 18L37 28L28 37Z" />
      )}
    </svg>
  );
}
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
  const [pct, setPct] = useState(0);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    function paintFoil() {
      const rect = stage.getBoundingClientRect();
      const w = Math.max(220, Math.round(rect.width));
      const h = Math.max(82, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = "source-over";

      // Warm matte antique-gold & blush stationery foil coating
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, "#e9d7c7");
      grad.addColorStop(0.38, "#d9bca9");
      grad.addColorStop(0.7, "#e5cdbc");
      grad.addColorStop(1, "#cfaea0");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Subtle satin brushed diagonal shimmer lines
      ctx.strokeStyle = "rgba(255, 251, 245, 0.28)";
      ctx.lineWidth = 1;
      for (let x = -h; x < w + h; x += 10) {
        ctx.beginPath();
        ctx.moveTo(x, h);
        ctx.lineTo(x + h * 0.72, 0);
        ctx.stroke();
      }

      // Fine inner frame
      ctx.strokeStyle = "rgba(112, 61, 75, 0.2)";
      ctx.lineWidth = 1;
      ctx.strokeRect(5.5, 5.5, w - 11, h - 11);

      // Engraved prompt text
      ctx.fillStyle = "#5c2e3b";
      ctx.font = 'italic 600 17px "Cormorant Garamond", Georgia, serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("Scratch here to reveal hidden P.S.", w / 2, h / 2);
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

    // Track scratched coverage via coarse grid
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
    const ratio = hit / SCRATCH_TOTAL;
    setPct(Math.round(ratio * 100));
    if (ratio >= 0.42) {
      revealedRef.current = true;
      setFading(true);
      setTimeout(() => onReveal(), 280);
    }
  }

  return (
    <div className="ps-scratch-box">
      <div className="ps-card-head">
        <span className="ps-card-kicker">
          <Sparkles aria-hidden="true" />
          Hidden P.S.
        </span>
        <span className="ps-card-meta">
          {pct > 0 ? `${Math.min(99, Math.round((pct / 42) * 100))}% scratched` : "Scratch to reveal"}
        </span>
      </div>
      <div ref={stageRef} className={`ps-scratch-stage${fading ? " is-fading" : ""}`}>
        <div className="ps-scratch-under" aria-hidden="true">
          {formatted}
        </div>
        <canvas
          ref={canvasRef}
          className="ps-scratch-canvas"
          aria-label="Scratch-off hidden postscript foil"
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
          Reveal without scratching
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
      setError("Enter all 4 digits to unlock.");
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
      <div className="ps-card-head">
        <span className="ps-card-kicker">
          <Lock aria-hidden="true" />
          Hidden P.S.
        </span>
        <span className="ps-card-meta">4-digit PIN</span>
      </div>
      <div className="ps-pin-prompt">Enter the 4-digit PIN to read this private note.</div>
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
            {usePin ? "Lock again" : "Cover again"}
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

export function Paper({ letter: d }) {
  const hasHand = Array.isArray(d.handSign) && d.handSign.length > 0;
  const hasMark = Boolean(d.signMark && d.signMark !== "None");
  const hasCursiveStyle = Boolean(d.signStyle && d.signStyle !== "None");
  const senderTrim = (d.sender || "").trim();
  const cursiveText = hasCursiveStyle
    ? (d.signText || "").trim() || senderTrim
    : "";
  const closingText =
    (d.signature || "").trim() || (senderTrim ? "With love," : "");
  const hasSignoffBlock = Boolean(
    closingText || cursiveText || hasHand || senderTrim || hasMark,
  );
  return (
    <article
      className={[
        "paper",
        d.paper,
        d.ink,
        d.font,
        "tex-" + d.texture,
        "edge-" + d.border.replace(" ", ""),
      ].join(" ")}
      aria-label="Letter"
      style={{ "--tint": paperColors[d.paper], "--pen": inks[d.ink] }}
    >
      {d.corner !== "None" && (
        <div aria-hidden="true" className="corners">
          {[0, 1, 2, 3].map((i) => (
            <span key={i}>
              <Corner type={d.corner} />
            </span>
          ))}
        </div>
      )}
      {d.stamp !== "None" && (
        <div className="stamp" aria-label={d.stamp + " stamp"} role="img">
          <Art type={d.stamp} />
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
            {cursiveText ? (
              <div className="paper-cursive-row">
                <CursiveSignature text={cursiveText} styleName={d.signStyle} />
              </div>
            ) : (
              hasHand && <HandwrittenSignature strokes={d.handSign} />
            )}
            {senderTrim && (
              <div className="paper-signoff-owner" dir="auto">
                {senderTrim}
              </div>
            )}
          </div>
          {hasMark && (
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
              <Art type={s} />
            </span>
          ))}
        </div>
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
  Occasion: [],
  Paper: ["paper", "texture"],
  Details: ["border", "corner", "stamp", "stickers"],
  Envelope: ["envelope", "seal"],
  Lettering: ["font", "ink"],
};
const labels = {
  paper: "Paper color",
  texture: "Texture",
  border: "Border",
  corner: "Corner flourishes",
  stamp: "Postage stamp",
  stickers: "Stickers",
  envelope: "Envelope paper",
  seal: "Wax seal",
  font: "Font style",
  ink: "Ink color",
};
const palettes = { paper: paperColors, ink: inks, envelope: wraps, seal: wax };
function Sample({ field, v }) {
  const color = palettes[field]?.[v];
  if (color)
    return (
      <span
        className={"chip " + field + "-chip"}
        style={{ backgroundColor: color }}
      />
    );
  if (v === "None") return null;
  if (field === "font")
    return (
      <span className={"type-sample " + v} aria-hidden="true">
        Aa
      </span>
    );
  if (field === "texture") return <span className={"tile tex-" + v} />;
  if (field === "border")
    return <span className={"tile edge-" + v.replace(" ", "")} />;
  if (field === "corner") return <Corner type={v} />;
  return <Art type={v} />;
}
export function Stationery({ d, change, back, next }) {
  const [tab, setTab] = useState("Occasion");
  const [query, setQuery] = useState("");
  const [showWrap, wrap] = useState(false);
  const collection =
    collections.find((c) => c.name === d.occasion) || collections[0];
  const search = query.trim().toLowerCase();
  const available = (key) =>
    (key === "stickers" ? motifs : choices[key]).filter(
      (v) => !search || (labels[key] + " " + v).toLowerCase().includes(search),
    );
  const fields = (search ? Object.keys(labels) : groups[tab]).filter(
    (key) => available(key).length,
  );
  const matchingOccasions = search
    ? collections.filter((c) => c.name.toLowerCase().includes(search))
    : tab === "Occasion"
      ? collections
      : [];
  const sets = search
    ? collections
        .flatMap((c) => c.sets.map((s, i) => ({ ...s, c, i })))
        .filter((s) =>
          (s.title + " " + s.c.name).toLowerCase().includes(search),
        )
    : tab === "Occasion"
      ? collection.sets.map((s, i) => ({ ...s, c: collection, i }))
      : [];
  function select(field, value) {
    wrap(["seal", "envelope"].includes(field));
    if (field === "stickers") {
      change({
        stickers: d.stickers.includes(value)
          ? d.stickers.filter((s) => s !== value)
          : [...d.stickers, value],
      });
    } else change(customize(d, { [field]: value }));
  }
  function reset() {
    change({
      ...collection.sets[0].style,
      stickers: [],
      pinned: d.pinned.filter((k) => !styleKeys.includes(k)),
    });
    wrap(false);
  }
  return (
    <>
      <h1>Personalize your letter</h1>
      <div className="studio">
        <div className="live">
          {showWrap ? (
            <div className="env-view">
              <Envelope d={d} />
            </div>
          ) : (
            <Paper letter={d} />
          )}
          <button className="text-link" onClick={() => wrap(!showWrap)}>
            {showWrap ? "Show letter" : "Show envelope"}
          </button>
        </div>
        <div className="catalog">
          <div className="catalog-head">
            <strong>{d.occasion}</strong>
            <button className="text-link" onClick={reset}>
              <RotateCcw />
              Reset stationery
            </button>
          </div>
          <label className="search">
            <Search />
            <input
              type="search"
              placeholder="Search the catalog"
              aria-label="Search the catalog"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <div className="tabs" role="group" aria-label="Stationery categories">
            {Object.keys(groups).map((k) => (
              <button
                key={k}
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
            {matchingOccasions.length > 0 && (
              <fieldset className="picks occasion-picks">
                <legend>Occasion (optional)</legend>
                <div className="oc-compact-grid">
                  {matchingOccasions.map(({ name, sets: ocSets, stamp }) => {
                    const selected = d.occasion === name;
                    return (
                      <button
                        key={name}
                        type="button"
                        aria-pressed={selected}
                        className="oc-compact-btn"
                        onClick={() => {
                          change(selectOccasion(d, name));
                          wrap(false);
                        }}
                      >
                        <span
                          className="oc-compact-motif"
                          style={{
                            backgroundColor:
                              paperColors[ocSets[0].style.paper],
                          }}
                        >
                          <Art type={stamp} />
                        </span>
                        <span className="oc-compact-name">{name}</span>
                        {selected && <Check aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            )}
            {sets.length > 0 && (
              <div className="sets">
                <p className="sets-heading">
                  {search ? "Matching sets" : `${d.occasion} stationery sets`}
                </p>
                <p>
                  Coordinated sets keep any handpicked details. Reset stationery
                  to use the full set.
                </p>
                {sets.map(({ title, style, c, i }) => (
                  <button
                    key={title}
                    aria-pressed={
                      c.name === d.occasion &&
                      styleKeys.every((k) => style[k] === d[k])
                    }
                    onClick={() => {
                      const values = selectOccasion(d, c.name, i);
                      if (d.occasion === c.name) delete values.opening;
                      change(values);
                      wrap(false);
                    }}
                  >
                    <span className="swatch-set">
                      <Envelope d={style} />
                      <Art type={style.stamp} />
                    </span>
                    <span>
                      {title}
                      <small>
                        {search ? c.name + " · " : ""}
                        {style.paper} · {style.texture} · {style.font}
                      </small>
                    </span>
                  </button>
                ))}
              </div>
            )}
            {fields.map((k) => (
              <fieldset key={k} className="picks">
                <legend>
                  {labels[k]}{" "}
                  {k === "stickers" && "(" + d.stickers.length + "/3)"}
                </legend>
                <div className="pick-grid">
                  {available(k).map((v) => {
                    const multi = k === "stickers",
                      selected = multi ? d.stickers.includes(v) : d[k] === v;
                    return (
                      <button
                        key={v}
                        aria-pressed={selected}
                        disabled={multi && !selected && d.stickers.length >= 3}
                        onClick={() => select(k, v)}
                      >
                        <Sample field={k} v={v} />
                        {v}
                      </button>
                    );
                  })}
                </div>
                {k === "stickers" && !!d.stickers.length && (
                  <button
                    className="text-link"
                    onClick={() => change({ stickers: [] })}
                  >
                    Clear stickers
                  </button>
                )}
              </fieldset>
            ))}
            {!fields.length && !sets.length && !matchingOccasions.length && (
              <p role="status">No match. Try a color, motif or occasion.</p>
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
