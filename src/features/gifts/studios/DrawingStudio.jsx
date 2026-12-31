import React, { useEffect, useId, useRef, useState } from "react";
import {
  Brush,
  Check,
  ChevronDown,
  Eraser,
  Palette,
  PenTool,
  Pencil,
  Redo2,
  Trash2,
  Undo2,
} from "lucide-react";
import { DRAWING_INKS, DRAWING_PAPERS } from "../../../../shared/gifts.mjs";
import { DRAWING_PAPER_HEX } from "../artwork/DrawingArtwork";

const CANVAS_W = 840; // High-DPI 4:3 backing resolution matching pad & art card 1:1
const CANVAS_H = 630;
const MAX_HISTORY = 24;

const TOOLS = [
  { id: "pen", label: "Fine Pen", short: "Pen", Icon: PenTool, supportsOpacity: true },
  { id: "pencil", label: "Soft Pencil", short: "Pencil", Icon: Pencil, supportsOpacity: true },
  { id: "brush", label: "Brush Marker", short: "Brush", Icon: Brush, supportsOpacity: true },
  { id: "eraser", label: "Eraser", short: "Eraser", Icon: Eraser, supportsOpacity: false },
];

const DEFAULT_TOOL_SETTINGS = {
  pen: { size: 6, opacity: 96 },
  pencil: { size: 8, opacity: 56 },
  brush: { size: 16, opacity: 44 },
  eraser: { size: 18, opacity: 100 },
};

const SIZE_PRESETS = [
  { id: "fine", label: "Fine", px: 3, dot: 5 },
  { id: "medium", label: "Medium", px: 8, dot: 8 },
  { id: "bold", label: "Bold", px: 15, dot: 12 },
  { id: "broad", label: "Broad", px: 24, dot: 16 },
];

async function exportCompositeBlob(inkCanvas, paperHex) {
  const out = document.createElement("canvas");
  out.width = CANVAS_W;
  out.height = CANVAS_H;
  const ctx = out.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable.");

  ctx.fillStyle = paperHex;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.drawImage(inkCanvas, 0, 0, CANVAS_W, CANVAS_H);

  return new Promise((resolve, reject) => {
    out.toBlob(
      (blob) => {
        if (blob) return resolve(blob);
        out.toBlob(
          (pngBlob) =>
            pngBlob ? resolve(pngBlob) : reject(new Error("Could not export drawing.")),
          "image/png",
        );
      },
      "image/webp",
      0.88,
    );
  });
}

function canvasHasInk(canvas) {
  const ctx = canvas?.getContext("2d", { willReadFrequently: true });
  if (!ctx) return false;
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  for (let i = 3; i < data.length; i += 64) {
    if (data[i] > 8) return true;
  }
  return false;
}

export function DrawingStudio({
  config,
  onChange,
  stageState,
  savedAssetUrl,
  registerPrepareSave,
  onUploadGiftAsset,
  markDirty,
}) {
  const sizeRangeId = useId();
  const opacityRangeId = useId();
  const customInkId = useId();
  const dockRef = useRef(null);
  const canvasRef = useRef(null);
  const drawingRef = useRef(null);
  const historyRef = useRef([]);
  const redoRef = useRef([]);
  const blobPoolRef = useRef([]);
  const loadedSavedRef = useRef(false);
  const lastLiveSyncRef = useRef(0);
  const liveSyncBusyRef = useRef(false);
  const paperHexRef = useRef(DRAWING_PAPER_HEX.ivory);

  function trackBlob(url) {
    blobPoolRef.current.push(url);
    while (blobPoolRef.current.length > 5) {
      const oldest = blobPoolRef.current.shift();
      if (oldest) URL.revokeObjectURL(oldest);
    }
    return url;
  }

  const [tool, setTool] = useState("pen");
  const [toolSettings, setToolSettings] = useState(DEFAULT_TOOL_SETTINGS);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [hasContent, setHasContent] = useState(Boolean(config.imageKey));

  const paperKey = config.paper || "ivory";
  const paperHex = DRAWING_PAPER_HEX[paperKey] || DRAWING_PAPER_HEX.ivory;
  paperHexRef.current = paperHex;

  const ink = config.ink || "#4a1f2d";
  const activeToolMeta = TOOLS.find((t) => t.id === tool) || TOOLS[0];
  const activeSettings = toolSettings[tool] || DEFAULT_TOOL_SETTINGS.pen;
  const strokeSize = activeSettings.size;
  const strokeOpacity = activeSettings.opacity;
  const isCustomInk = !DRAWING_INKS.some(
    (item) => item.value.toLowerCase() === ink.toLowerCase(),
  );

  function updateActiveToolSetting(patch) {
    setToolSettings((prev) => ({
      ...prev,
      [tool]: {
        ...(prev[tool] || DEFAULT_TOOL_SETTINGS.pen),
        ...patch,
      },
    }));
  }

  // Close floating tool popover on click-outside or Escape (before modal sees Escape)
  useEffect(() => {
    if (!popoverOpen) return;
    function onPointerDownOutside(e) {
      if (dockRef.current && !dockRef.current.contains(e.target)) {
        setPopoverOpen(false);
      }
    }
    function onKeyDown(e) {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        setPopoverOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDownOutside);
    window.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDownOutside);
      window.removeEventListener("keydown", onKeyDown, true);
    };
  }, [popoverOpen]);

  // Initialize blank snapshot & clean up preview URL safely on unmount
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (ctx && historyRef.current.length === 0) {
      historyRef.current = [ctx.getImageData(0, 0, CANVAS_W, CANVAS_H)];
    }
    return () => {
      const leftover = blobPoolRef.current.splice(0);
      if (leftover.length) {
        window.setTimeout(() => {
          leftover.forEach((u) => URL.revokeObjectURL(u));
        }, 4000);
      }
    };
  }, []);

  // Load previously saved artwork into the canvas when opening in Edit mode
  useEffect(() => {
    if (!savedAssetUrl || loadedSavedRef.current || !config.imageKey) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.drawImage(img, 0, 0, CANVAS_W, CANVAS_H);
      historyRef.current = [ctx.getImageData(0, 0, CANVAS_W, CANVAS_H)];
      redoRef.current = [];
      loadedSavedRef.current = true;
      setCanUndo(false);
      setCanRedo(false);
      setHasContent(true);
      stageState?.setPreviewUrl?.(savedAssetUrl);
    };
    img.src = savedAssetUrl;
  }, [savedAssetUrl, config.imageKey]);

  async function refreshStagePreview(forceExport = false) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const anyInk = forceExport ? true : canvasHasInk(canvas);
    setHasContent(anyInk);
    if (!anyInk) {
      stageState?.setPreviewUrl?.("");
      return;
    }
    try {
      const blob = await exportCompositeBlob(canvas, paperHexRef.current);
      const nextUrl = trackBlob(URL.createObjectURL(blob));
      stageState?.setPreviewUrl?.(nextUrl);
    } catch {
      // Ignore transient preview errors
    }
  }

  function scheduleLivePreviewSync() {
    const now = performance.now();
    if (liveSyncBusyRef.current || now - lastLiveSyncRef.current < 210) return;
    lastLiveSyncRef.current = now;
    liveSyncBusyRef.current = true;
    const canvas = canvasRef.current;
    if (!canvas) {
      liveSyncBusyRef.current = false;
      return;
    }
    exportCompositeBlob(canvas, paperHexRef.current)
      .then((blob) => {
        const nextUrl = trackBlob(URL.createObjectURL(blob));
        stageState?.setPreviewUrl?.(nextUrl);
      })
      .catch(() => {})
      .finally(() => {
        liveSyncBusyRef.current = false;
      });
  }

  // Re-composite preview immediately when paper tone changes on an active sketch
  useEffect(() => {
    if (hasContent && hasChanges) {
      refreshStagePreview(true);
    }
  }, [paperHex]);

  // Register atomic upload-on-save hook
  useEffect(() => {
    if (!registerPrepareSave) return;
    registerPrepareSave(async (draftEntry) => {
      if (!hasChanges) return draftEntry;
      const canvas = canvasRef.current;
      if (!canvas) return draftEntry;
      const anyInk = canvasHasInk(canvas);
      if (!anyInk) {
        return {
          ...draftEntry,
          config: { ...draftEntry.config, imageKey: null, strokes: [] },
        };
      }
      if (!onUploadGiftAsset) return draftEntry;
      const activePaper =
        DRAWING_PAPER_HEX[draftEntry.config.paper] || DRAWING_PAPER_HEX.ivory;
      const blob = await exportCompositeBlob(canvas, activePaper);
      const uploaded = await onUploadGiftAsset(blob);
      if (!uploaded?.key) throw new Error("Could not save drawing.");
      return {
        ...draftEntry,
        config: {
          ...draftEntry.config,
          imageKey: uploaded.key,
          strokes: [],
        },
      };
    });
    return () => registerPrepareSave(null);
  }, [registerPrepareSave, hasChanges, onUploadGiftAsset]);

  function pushSnapshot() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    const snap = ctx.getImageData(0, 0, CANVAS_W, CANVAS_H);
    const next = [...historyRef.current, snap].slice(-MAX_HISTORY);
    historyRef.current = next;
    redoRef.current = [];
    setCanUndo(next.length > 1);
    setCanRedo(false);
    setHasChanges(true);
    markDirty?.();
  }

  function canvasPoint(e) {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_W / (rect.width || 1);
    const scaleY = CANVAS_H / (rect.height || 1);
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
      pressure: e.pressure && e.pressure > 0 ? e.pressure : 0.65,
    };
  }

  function strokeSmoothPath(ctx, pts, activeTool, activeInk, widthPx, opacityPctVal) {
    if (!pts.length) return;
    const alpha = Math.max(0.15, Math.min(1, opacityPctVal / 100));
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.globalCompositeOperation = "source-over";
    ctx.strokeStyle = activeInk;
    ctx.fillStyle = activeInk;

    let lw = widthPx;
    if (activeTool === "pen") {
      ctx.globalAlpha = alpha;
      lw = Math.max(2, widthPx * 0.96);
    } else if (activeTool === "pencil") {
      ctx.globalAlpha = alpha * 0.86;
      lw = Math.max(2.2, widthPx * 0.95);
    } else if (activeTool === "brush") {
      ctx.globalAlpha = alpha * 0.72;
      lw = Math.max(5, widthPx * 1.9);
    }
    ctx.lineWidth = lw;

    if (pts.length === 1) {
      ctx.beginPath();
      ctx.arc(pts[0].x, pts[0].y, lw / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length - 1; i++) {
      const midX = (pts[i].x + pts[i + 1].x) / 2;
      const midY = (pts[i].y + pts[i + 1].y) / 2;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
    }
    const lastPt = pts[pts.length - 1];
    ctx.lineTo(lastPt.x, lastPt.y);
    ctx.stroke();

    // Subtle organic graphite grain dabs for Soft Pencil
    if (activeTool === "pencil") {
      ctx.globalAlpha = Math.max(0.1, alpha * 0.3);
      const spread = widthPx * 0.55;
      for (let i = 1; i < pts.length; i += 2) {
        const p = pts[i];
        const jx = ((i * 17) % 10 - 5) / 5;
        const jy = ((i * 29) % 10 - 5) / 5;
        ctx.fillRect(p.x + jx * spread, p.y + jy * spread, 1.9, 1.9);
      }
    }
    ctx.restore();
  }

  function handlePointerDown(e) {
    if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;
    if (popoverOpen) setPopoverOpen(false);
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    e.preventDefault();
    canvas.setPointerCapture?.(e.pointerId);
    const pt = canvasPoint(e);
    const baseSnap =
      historyRef.current[historyRef.current.length - 1] ||
      ctx.getImageData(0, 0, CANVAS_W, CANVAS_H);

    drawingRef.current = {
      last: pt,
      mid: pt,
      points: [pt],
      baseSnap,
    };
    if (tool !== "eraser" && !hasContent) setHasContent(true);

    if (tool === "eraser") {
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "rgba(0,0,0,1)";
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, Math.max(6, strokeSize * 2) / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.putImageData(baseSnap, 0, 0);
      strokeSmoothPath(ctx, drawingRef.current.points, tool, ink, strokeSize, strokeOpacity);
    }
    scheduleLivePreviewSync();
  }

  function handlePointerMove(e) {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    e.preventDefault();
    const pt = canvasPoint(e);

    if (tool === "eraser") {
      const prev = drawingRef.current.last;
      const mid = { x: (prev.x + pt.x) / 2, y: (prev.y + pt.y) / 2 };
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.globalCompositeOperation = "destination-out";
      ctx.strokeStyle = "rgba(0,0,0,1)";
      ctx.lineWidth = Math.max(6, strokeSize * 2);
      ctx.beginPath();
      ctx.moveTo(drawingRef.current.mid.x, drawingRef.current.mid.y);
      ctx.quadraticCurveTo(prev.x, prev.y, mid.x, mid.y);
      ctx.stroke();
      ctx.restore();
      drawingRef.current.last = pt;
      drawingRef.current.mid = mid;
    } else {
      drawingRef.current.points.push(pt);
      ctx.putImageData(drawingRef.current.baseSnap, 0, 0);
      strokeSmoothPath(ctx, drawingRef.current.points, tool, ink, strokeSize, strokeOpacity);
    }

    scheduleLivePreviewSync();
  }

  function handlePointerUp(e) {
    if (!drawingRef.current) return;
    drawingRef.current = null;
    canvasRef.current?.releasePointerCapture?.(e.pointerId);
    pushSnapshot();
    refreshStagePreview();
  }

  function handleUndo() {
    if (historyRef.current.length <= 1) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    const popped = historyRef.current.pop();
    redoRef.current = [...redoRef.current, popped].slice(-MAX_HISTORY);
    const prev = historyRef.current[historyRef.current.length - 1];
    ctx.putImageData(prev, 0, 0);
    setCanUndo(historyRef.current.length > 1);
    setCanRedo(true);
    setHasChanges(true);
    markDirty?.();
    refreshStagePreview();
  }

  function handleRedo() {
    if (redoRef.current.length === 0) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    const nextSnap = redoRef.current.pop();
    historyRef.current = [...historyRef.current, nextSnap].slice(-MAX_HISTORY);
    ctx.putImageData(nextSnap, 0, 0);
    setCanUndo(historyRef.current.length > 1);
    setCanRedo(redoRef.current.length > 0);
    setHasChanges(true);
    markDirty?.();
    refreshStagePreview();
  }

  function handleClear() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { willReadFrequently: true });
    if (!ctx || !canvasHasInk(canvas)) return;
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    pushSnapshot();
    refreshStagePreview();
  }

  function handleToolClick(id) {
    if (tool === id) {
      setPopoverOpen((prev) => !prev);
    } else {
      setTool(id);
      setPopoverOpen(false);
    }
  }

  const sizePct = Math.round(((strokeSize - 2) / 26) * 100);
  const opacityPct = Math.round(((strokeOpacity - 20) / 80) * 100);
  const badgeDotPx = Math.max(4, Math.min(10, Math.round(3 + (strokeSize / 28) * 7)));

  return (
    <div className="gs-studio-slot drawing-studio-slot">
      {/* Compact Unified Tool Dock + Click-to-Adjust Floating Popover */}
      <div className="draw-dock-anchor" ref={dockRef}>
        <div className="draw-dock">
          <div className="draw-tool-seg" role="group" aria-label="Drawing tools">
            {TOOLS.map(({ id, label, short, Icon }) => {
              const isActive = tool === id;
              return (
                <button
                  key={id}
                  type="button"
                  className={`draw-tool-btn${isActive ? " is-active" : ""}${isActive && popoverOpen ? " is-popover-open" : ""}`}
                  aria-pressed={isActive}
                  aria-expanded={isActive ? popoverOpen : undefined}
                  aria-haspopup={isActive ? "dialog" : undefined}
                  aria-label={isActive ? `${label} — click to adjust size` : label}
                  title={isActive ? `${label} (${strokeSize}px) — click to adjust` : label}
                  onClick={() => handleToolClick(id)}
                >
                  <Icon aria-hidden="true" />
                  <span>{short}</span>
                  {isActive && (
                    <span className="draw-active-meta" aria-hidden="true">
                      <span
                        className="draw-size-badge"
                        style={{
                          width: `${badgeDotPx}px`,
                          height: `${badgeDotPx}px`,
                          background: id === "eraser" ? "#9d838b" : ink,
                          opacity: id === "eraser" ? 0.7 : Math.max(0.35, strokeOpacity / 100),
                        }}
                      />
                      <ChevronDown className="draw-chevron" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <span className="draw-dock-divider" aria-hidden="true" />

          <div className="draw-action-group" role="group" aria-label="Canvas actions">
            <button
              type="button"
              className="draw-icon-btn"
              aria-label="Undo stroke"
              title="Undo"
              disabled={!canUndo}
              onClick={handleUndo}
            >
              <Undo2 aria-hidden="true" />
            </button>
            <button
              type="button"
              className="draw-icon-btn"
              aria-label="Redo stroke"
              title="Redo"
              disabled={!canRedo}
              onClick={handleRedo}
            >
              <Redo2 aria-hidden="true" />
            </button>
            <button
              type="button"
              className="draw-icon-btn"
              aria-label="Clear canvas"
              title="Clear (can undo)"
              disabled={!hasContent}
              onClick={handleClear}
            >
              <Trash2 aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Floating Tool Settings Popover (anchored cleanly under active tool dock) */}
        {popoverOpen && (
          <div
            className="draw-popover"
            role="dialog"
            aria-label={`${activeToolMeta.label} settings`}
          >
            <div className="draw-popover-head">
              <span className="draw-popover-title">{activeToolMeta.label}</span>
              <span className="draw-popover-readout">{strokeSize} px</span>
            </div>

            <div className="draw-popover-section">
              <div className="draw-size-presets" role="group" aria-label="Stroke size presets">
                {SIZE_PRESETS.map((preset) => {
                  const selected = Math.abs(strokeSize - preset.px) <= 1;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      className="draw-size-preset"
                      aria-label={`${preset.label} stroke (${preset.px}px)`}
                      aria-pressed={selected}
                      onClick={() => updateActiveToolSetting({ size: preset.px })}
                    >
                      <span
                        className="draw-size-dot"
                        style={{
                          width: `${preset.dot}px`,
                          height: `${preset.dot}px`,
                          background: tool === "eraser" ? "#7e616a" : ink,
                        }}
                      />
                    </button>
                  );
                })}
              </div>

              <label className="draw-slider-row" htmlFor={sizeRangeId}>
                <span className="draw-slider-label">Size</span>
                <input
                  id={sizeRangeId}
                  type="range"
                  className="draw-slider"
                  min="2"
                  max="28"
                  step="1"
                  value={strokeSize}
                  style={{ "--range-pct": `${sizePct}%` }}
                  onChange={(e) =>
                    updateActiveToolSetting({ size: Number(e.target.value) })
                  }
                />
              </label>
            </div>

            {activeToolMeta.supportsOpacity && (
              <label className="draw-slider-row" htmlFor={opacityRangeId}>
                <span className="draw-slider-label">
                  Opacity
                  <span className="draw-slider-val">{strokeOpacity}%</span>
                </span>
                <input
                  id={opacityRangeId}
                  type="range"
                  className="draw-slider"
                  min="20"
                  max="100"
                  step="2"
                  value={strokeOpacity}
                  style={{ "--range-pct": `${opacityPct}%` }}
                  onChange={(e) =>
                    updateActiveToolSetting({ opacity: Number(e.target.value) })
                  }
                />
              </label>
            )}
          </div>
        )}
      </div>

      {/* Spacious Focused High-DPI Sketch Pad */}
      <div className="draw-pad-wrap" style={{ backgroundColor: paperHex }}>
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          className={`draw-canvas is-tool-${tool}`}
          aria-label="Sketch pad — draw with mouse, touch, or stylus"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        />
        {!hasContent && (
          <span className="draw-pad-placeholder" aria-hidden="true">
            Draw a doodle, flower, or little note here…
          </span>
        )}
      </div>

      {/* Streamlined Ink Palette + Compact Paper Tone Chips */}
      <div className="draw-footer-bar">
        <div className="draw-ink-block">
          <span className="draw-bar-label">Ink</span>
          <div className="draw-ink-swatches" role="group" aria-label="Ink color">
            {DRAWING_INKS.map((item) => {
              const active =
                ink.toLowerCase() === item.value.toLowerCase() && tool !== "eraser";
              return (
                <button
                  key={item.value}
                  type="button"
                  className="draw-ink-dot"
                  aria-label={item.label}
                  title={item.label}
                  aria-pressed={active}
                  style={{ "--ink-swatch": item.swatch }}
                  onClick={() => {
                    if (tool === "eraser") setTool("pen");
                    onChange({ ink: item.value });
                  }}
                >
                  {active && <Check aria-hidden="true" />}
                </button>
              );
            })}

            <label
              htmlFor={customInkId}
              className={`draw-custom-ink${isCustomInk && tool !== "eraser" ? " is-active" : ""}`}
              title="Custom ink color"
              style={
                isCustomInk && tool !== "eraser"
                  ? { "--custom-ink": ink }
                  : undefined
              }
            >
              <input
                id={customInkId}
                type="color"
                aria-label="Custom ink color"
                value={ink}
                onChange={(e) => {
                  if (tool === "eraser") setTool("pen");
                  onChange({ ink: e.target.value });
                }}
              />
              {isCustomInk && tool !== "eraser" ? (
                <Check aria-hidden="true" />
              ) : (
                <Palette aria-hidden="true" />
              )}
            </label>
          </div>
        </div>

        <div className="draw-paper-block">
          <span className="draw-bar-label">Paper</span>
          <div className="draw-paper-chips" role="radiogroup" aria-label="Paper tone">
            {DRAWING_PAPERS.map((item) => {
              const active = paperKey === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  className="draw-paper-chip"
                  onClick={() => {
                    onChange({ paper: item.value });
                    if (hasContent) {
                      setHasChanges(true);
                      markDirty?.();
                    }
                  }}
                >
                  <span
                    className="draw-paper-swatch"
                    style={{ background: item.swatch }}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
