import React, { useState, useRef, useEffect, useCallback } from "react";
import "../styles/letterFonts";
import "../styles/workspace.css";
import "../styles/studio.css";
import {
  Check,
  Search,
  RotateCcw,
  Undo2,
  X,
  ChevronLeft,
  ChevronRight,
  Mail,
  FileText,
  FlipHorizontal2,
  Rotate3d,
} from "lucide-react";
import { useToast } from "../components/Toast";
import { Paper } from "./Paper";
import { StepBar } from "./StepBar";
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
import { limits, sanitizeSingleLine } from "../../shared/text.mjs";
import {
  Art,
  CornerArt,
  Envelope,
  EnvelopeAddressFace,
  PostageStampArt,
  StickerArt,
  WaxSealArt,
} from "../components/Art";

export { Paper, StepBar };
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

function normalizeAngle360(deg) {
  return ((Math.round(deg) % 360) + 360) % 360;
}

function envelopeFaceLabel(deg) {
  const norm = normalizeAngle360(deg);
  if (norm >= 68 && norm <= 112) return "Side edge";
  if (norm >= 248 && norm <= 292) return "Side edge";
  if (norm > 112 && norm < 248) return "Address front";
  return "Wax seal";
}

function Envelope3D({ d }) {
  const stageRef = useRef(null);
  const bodyRef = useRef(null);
  const tiltRef = useRef(null);
  const rafRef = useRef(0);
  const animRef = useRef(null);
  const dragRef = useRef(null);
  const physRef = useRef({
    rotY: 0,
    rotX: 0,
    vy: 0,
    vx: 0,
    lastFrame: 0,
  });

  const [dragging, setDragging] = useState(false);
  const [autoSpin, setAutoSpin] = useState(false);
  const [readout, setReadout] = useState({ deg: 0, moved: false });
  const autoSpinRef = useRef(false);

  const reducedMotion = () =>
    typeof window !== "undefined" &&
    Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);

  const commitDOM = useCallback((isInteracting = false) => {
    const p = physRef.current;
    const stage = stageRef.current;
    const body = bodyRef.current;
    const tilt = tiltRef.current;
    if (!stage || !body) return;

    const norm = normalizeAngle360(p.rotY);
    const moved =
      norm !== 0 || Math.abs(p.rotX) > 0.35 || isInteracting || autoSpinRef.current;

    body.style.transform = `rotateX(${p.rotX.toFixed(2)}deg) rotateY(${p.rotY.toFixed(2)}deg)`;
    if (tilt) {
      tilt.style.transform = moved ? "rotateZ(0deg)" : "rotateZ(-3.5deg)";
    }

    const radY = (p.rotY * Math.PI) / 180;
    const radX = (p.rotX * Math.PI) / 180;
    const sinY = Math.sin(radY);
    const cosY = Math.cos(radY);
    // WebKit can paint the reverse of a composited 3D face through the seal.
    stage.dataset.face = cosY < 0 ? "address" : "seal";

    // Keep specular sheen at 0 when perfectly at rest (0°, 0°) for crisp static rendering
    const sheenOp = moved
      ? Math.min(0.24, Math.abs(sinY) * 0.22 + Math.abs(Math.sin(radX)) * 0.14)
      : 0;
    const sheenPos = 50 - sinY * 44;
    const shadowX = -sinY * 16;
    const shadowScale = 0.38 + 0.62 * Math.abs(cosY);
    const shadowOp = 0.56 + 0.44 * Math.abs(cosY);

    stage.style.setProperty("--env-sheen-op", sheenOp.toFixed(3));
    stage.style.setProperty("--env-sheen-x", `${sheenPos.toFixed(1)}%`);
    stage.style.setProperty("--env-shadow-x", `${shadowX.toFixed(1)}px`);
    stage.style.setProperty("--env-shadow-scale", shadowScale.toFixed(3));
    stage.style.setProperty("--env-shadow-op", shadowOp.toFixed(3));
    stage.dataset.rotY = String(norm);
    stage.dataset.rotX = String(Math.round(p.rotX));

    setReadout((prev) =>
      prev.deg === norm && prev.moved === moved ? prev : { deg: norm, moved },
    );
  }, []);

  const stopLoop = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    physRef.current.lastFrame = 0;
  }, []);

  const step = useCallback(
    (now) => {
      const p = physRef.current;
      const dt = p.lastFrame ? Math.min(0.05, (now - p.lastFrame) / 1000) : 0.016;
      p.lastFrame = now;

      if (animRef.current) {
        const a = animRef.current;
        const t = Math.min(1, (now - a.start) / a.duration);
        const eased = 1 - Math.pow(1 - t, 3);
        const arc = a.arc ? Math.sin(t * Math.PI) * a.arc : 0;
        p.rotY = a.fromY + (a.toY - a.fromY) * eased;
        p.rotX = a.fromX + (a.toX - a.fromX) * eased + arc;
        commitDOM(t < 1);
        if (t >= 1) {
          p.rotY = a.toY;
          p.rotX = a.toX;
          animRef.current = null;
          commitDOM(false);
          stopLoop();
          return;
        }
        rafRef.current = requestAnimationFrame(step);
        return;
      }

      if (autoSpinRef.current) {
        if (reducedMotion()) {
          autoSpinRef.current = false;
          setAutoSpin(false);
          stopLoop();
          return;
        }
        p.rotY += 52 * dt;
        const targetX = Math.sin((p.rotY * Math.PI) / 180) * 5.5;
        p.rotX += (targetX - p.rotX) * (1 - Math.exp(-5 * dt));
        commitDOM(true);
        rafRef.current = requestAnimationFrame(step);
        return;
      }

      // Natural inertia decay after flicking/releasing the envelope
      const decayY = Math.pow(0.92, dt * 60);
      const decayX = Math.pow(0.86, dt * 60);
      p.rotY += p.vy * dt * 60;
      p.rotX = Math.max(-28, Math.min(28, p.rotX + p.vx * dt * 60));
      p.vy *= decayY;
      p.vx *= decayX;

      if (Math.abs(p.vy) < 0.035 && Math.abs(p.vx) < 0.035) {
        p.vy = 0;
        p.vx = 0;
        commitDOM(false);
        stopLoop();
        return;
      }
      commitDOM(true);
      rafRef.current = requestAnimationFrame(step);
    },
    [commitDOM, stopLoop],
  );

  const startLoop = useCallback(() => {
    if (!rafRef.current) {
      physRef.current.lastFrame = 0;
      rafRef.current = requestAnimationFrame(step);
    }
  }, [step]);

  const animateTo = useCallback(
    (toY, toX, duration = 560, arc = 0) => {
      autoSpinRef.current = false;
      setAutoSpin(false);
      physRef.current.vy = 0;
      physRef.current.vx = 0;
      if (reducedMotion()) {
        animRef.current = null;
        stopLoop();
        physRef.current.rotY = toY;
        physRef.current.rotX = toX;
        commitDOM(false);
        return;
      }
      animRef.current = {
        start: performance.now(),
        duration,
        fromY: physRef.current.rotY,
        fromX: physRef.current.rotX,
        toY,
        toX,
        arc,
      };
      startLoop();
    },
    [commitDOM, startLoop, stopLoop],
  );

  useEffect(() => {
    commitDOM(false);
    return () => stopLoop();
  }, [commitDOM, stopLoop]);

  function handlePointerDown(e) {
    if (e.button > 0) return;
    animRef.current = null;
    if (autoSpinRef.current) {
      autoSpinRef.current = false;
      setAutoSpin(false);
    }
    stopLoop();
    physRef.current.vy = 0;
    physRef.current.vx = 0;
    dragRef.current = {
      id: e.pointerId,
      lastX: e.clientX,
      lastY: e.clientY,
      lastTime: performance.now(),
    };
    setDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
    commitDOM(true);
  }

  function handlePointerMove(e) {
    const drag = dragRef.current;
    if (!drag || drag.id !== e.pointerId) return;
    const now = performance.now();
    const dt = Math.max(8, now - drag.lastTime);
    const dx = e.clientX - drag.lastX;
    const dy = e.clientY - drag.lastY;
    const deltaY = dx * 0.68;
    const deltaX = -dy * 0.38;
    physRef.current.rotY += deltaY;
    physRef.current.rotX = Math.max(
      -28,
      Math.min(28, physRef.current.rotX + deltaX),
    );
    const scale = 16 / dt;
    physRef.current.vy = Math.max(-14, Math.min(14, deltaY * scale));
    physRef.current.vx = Math.max(-5, Math.min(5, deltaX * scale));
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;
    drag.lastTime = now;
    commitDOM(true);
  }

  function handlePointerUp(e) {
    const drag = dragRef.current;
    if (!drag || drag.id !== e.pointerId) return;
    dragRef.current = null;
    setDragging(false);
    const stale = performance.now() - drag.lastTime > 90;
    if (
      stale ||
      reducedMotion() ||
      (Math.abs(physRef.current.vy) < 0.25 &&
        Math.abs(physRef.current.vx) < 0.25)
    ) {
      physRef.current.vy = 0;
      physRef.current.vx = 0;
      commitDOM(false);
      return;
    }
    startLoop();
  }

  function flipEnvelope() {
    const cur = physRef.current.rotY;
    const norm = normalizeAngle360(cur);
    const showingBack = norm > 90 && norm < 270;
    const targetNorm = showingBack ? 0 : 180;
    let delta = targetNorm - norm;
    if (delta <= 0) delta += 360;
    if (delta > 270) delta -= 360;
    animateTo(cur + delta, 0, 620, 7);
  }

  function toggleAutoSpin() {
    if (reducedMotion()) {
      animateTo(physRef.current.rotY + 90, 0, 0, 0);
      return;
    }
    const next = !autoSpinRef.current;
    autoSpinRef.current = next;
    setAutoSpin(next);
    animRef.current = null;
    if (next) {
      startLoop();
    } else {
      stopLoop();
      commitDOM(false);
    }
  }

  function resetAngle() {
    const cur = physRef.current.rotY;
    const nearestZero = Math.round(cur / 360) * 360;
    animateTo(nearestZero, 0, 480, 0);
  }

  function handleKeyDown(e) {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      animateTo(physRef.current.rotY + 30, physRef.current.rotX, 220, 0);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      animateTo(physRef.current.rotY - 30, physRef.current.rotX, 220, 0);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      animateTo(
        physRef.current.rotY,
        Math.min(28, physRef.current.rotX + 10),
        220,
        0,
      );
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      animateTo(
        physRef.current.rotY,
        Math.max(-28, physRef.current.rotX - 10),
        220,
        0,
      );
    } else if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      flipEnvelope();
    } else if (e.key === "r" || e.key === "R" || e.key === "Home") {
      e.preventDefault();
      resetAngle();
    }
  }

  const paper = wraps[d.envelope] || wraps.Ivory;
  const liner = paperColors[d.paper] || paperColors.Cream;
  const faceName = envelopeFaceLabel(readout.deg);

  return (
    <div className="env-view">
      <div
        ref={stageRef}
        className={`env-3d-stage${dragging ? " is-dragging" : ""}${autoSpin ? " is-spinning" : ""}`}
        tabIndex={0}
        role="region"
        aria-label="3D envelope preview — drag or use arrow keys to rotate 360 degrees, Space to flip, or R to reset"
        style={{ "--env-paper": paper, "--env-liner": liner }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
      >
        <div ref={tiltRef} className="env-3d-tilt">
          <div ref={bodyRef} className="env-3d-body">
            {/* Front / Wax Seal Face (0°) */}
            <div className="env-3d-face is-seal">
              <Envelope d={d} />
              <span className="env-3d-sheen" aria-hidden="true" />
            </div>

            {/* Back / Addressed Front Face (180°) */}
            <div className="env-3d-face is-address">
              <EnvelopeAddressFace d={d} />
              <span className="env-3d-sheen" aria-hidden="true" />
            </div>

            {/* Realistic 3D Folded Cardstock Paper Thickness Walls */}
            <span className="env-3d-edge is-left" aria-hidden="true" />
            <span className="env-3d-edge is-right" aria-hidden="true" />
            <span className="env-3d-edge is-top" aria-hidden="true" />
            <span className="env-3d-edge is-bottom" aria-hidden="true" />
          </div>
        </div>
        <span className="env-3d-shadow" aria-hidden="true" />
      </div>

      <div className="env-3d-controls" role="group" aria-label="3D envelope controls">
        <span className="env-3d-hint" aria-live="polite">
          {readout.moved ? `${faceName} · ${readout.deg}°` : "Drag to rotate 360°"}
        </span>
        <div className="env-3d-btns">
          <button
            type="button"
            className="env-3d-btn"
            onClick={flipEnvelope}
            title="Flip envelope 180°"
          >
            <FlipHorizontal2 aria-hidden="true" />
            <span>Flip</span>
          </button>
          <button
            type="button"
            className="env-3d-btn"
            aria-pressed={autoSpin}
            onClick={toggleAutoSpin}
            title={autoSpin ? "Pause 360° rotation" : "Rotate envelope 360°"}
          >
            <Rotate3d aria-hidden="true" />
            <span>360°</span>
          </button>
          {readout.moved && (
            <button
              type="button"
              className="env-3d-btn"
              onClick={resetAngle}
              title="Reset envelope angle"
            >
              <RotateCcw aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function Stationery({ d, change, back, next }) {
  const toast = useToast();
  const [tab, setTab] = useState("Themes");
  const [query, setQuery] = useState("");
  const [showWrap, wrap] = useState(false);
  const [resetUndoSnapshot, setResetUndoSnapshot] = useState(null);
  const [setBackup, setSetBackup] = useState(null);
  const resetButton = useRef(null);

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
    setResetUndoSnapshot(null);
    setSetBackup(null);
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
    setResetUndoSnapshot(null);
    if (!setBackup && d.occasion !== name) {
      setSetBackup(captureStyleSnapshot(d));
    }
    setBrowsedOccasion(name);
    change(selectOccasion(d, name, 0));
    if (buttonEl) revealButtonInRail(buttonEl);
  }

  function applyThemeCard(c, i) {
    setResetUndoSnapshot(null);
    const targetStyle = c.sets[i]?.style;
    const isCurrentSet =
      Boolean(targetStyle) &&
      c.name === d.occasion &&
      styleKeys.every((k) => targetStyle[k] === d[k]);

    // Clicking the already-active ready-made set removes its check and restores the customized styling.
    if (isCurrentSet && setBackup) {
      const previous = setBackup;
      setSetBackup(null);
      change(previous);
      return;
    }

    if (!setBackup) {
      setSetBackup(captureStyleSnapshot(d));
    }
    setBrowsedOccasion(c.name);
    change(applyStationerySet(d, c.name, i));
  }

  function reset() {
    if (resetUndoSnapshot) {
      const snapshot = resetUndoSnapshot;
      setResetUndoSnapshot(null);
      setSetBackup(null);
      change(snapshot);
      if (collections.some((c) => c.name === snapshot.occasion)) {
        setBrowsedOccasion(snapshot.occasion);
      }
      toast.success("Stationery restored");
      return;
    }
    const snapshot = captureStyleSnapshot(d);
    const wasCustomized =
      d.occasion !== defaults.occasion ||
      d.stickers.length > 0 ||
      d.pinned.length > 0 ||
      d.opening !== defaults.opening ||
      styleKeys.some((k) => d[k] !== defaults[k]);
    setQuery("");
    setSetBackup(null);
    change({
      occasion: defaults.occasion,
      ...Object.fromEntries(styleKeys.map((k) => [k, defaults[k]])),
      opening: defaults.opening,
      stickers: [],
      pinned: [],
    });
    wrap(false);
    if (wasCustomized) {
      setResetUndoSnapshot(snapshot);
      toast.success("Stationery reset");
    } else {
      setResetUndoSnapshot(null);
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
              <Envelope3D d={d} />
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
              className={
                resetUndoSnapshot ? "tray-action" : "text-link catalog-reset"
              }
              title={
                resetUndoSnapshot
                  ? "Restore your previous stationery"
                  : "Reset stationery to classic default"
              }
              onClick={reset}
            >
              {resetUndoSnapshot ? (
                <Undo2 aria-hidden="true" />
              ) : (
                <RotateCcw aria-hidden="true" />
              )}
              {resetUndoSnapshot ? "Undo" : "Reset stationery"}
            </button>
          </div>
          <div className="search">
            <Search aria-hidden="true" />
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
            {query && (
              <button
                type="button"
                className="search-clear"
                aria-label="Clear search"
                onClick={() => setQuery("")}
              >
                <X aria-hidden="true" />
              </button>
            )}
          </div>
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
                      onClick={() => applyThemeCard(c, i)}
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
                      onClick={() => {
                        setResetUndoSnapshot(null);
                        setSetBackup(null);
                        change({ stickers: [] });
                      }}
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
