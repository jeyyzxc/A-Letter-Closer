import React, { useEffect, useId, useRef, useState } from "react";
import { ImagePlus, Minus, Move, Plus, RotateCcw, Trash2 } from "lucide-react";
import {
  MAX_LOCKET_ENGRAVING,
  NECKLACE_METALS,
  NECKLACE_PENDANTS,
} from "../../../../shared/gifts.mjs";
import { sanitizeSingleLine } from "../../../../shared/model.mjs";
import {
  ACCEPTED_IMAGE_ATTR,
  inspectImageFileSync,
  processImageForUpload,
} from "../../media/imageCompress";
import { StudioOptionGroup } from "./StudioParts";

const CROP_EXPORT_SIZE = 512;
const VIEWPORT_SIZE = 128;

const BEZEL_STROKE = {
  "warm-gold": "#c8983e",
  "rose-gold": "#c17d72",
  sterling: "#929db0",
  "champagne-pearl": "#c7ad79",
  "antique-brass": "#a67c37",
  platinum: "#adb6c7",
  "two-tone": "#cfa042",
};

function cropWellPath(shape) {
  switch (shape) {
    case "oval":
      return "M50 10 C71 10 83 27 83 50 C83 73 71 90 50 90 C29 90 17 73 17 50 C17 27 29 10 50 10 Z";
    case "circle":
      return "M50 10 A40 40 0 1 1 49.99 10 Z";
    case "teardrop":
      return "M50 9 C62 26 82 43 82 62 C82 79 68 91 50 91 C32 91 18 79 18 62 C18 43 38 26 50 9 Z";
    case "clover":
      return "M50 12 A38 38 0 1 1 49.99 12 Z";
    case "book-locket":
      return "M18 12 L80 12 Q84 12 84 16 L84 84 Q84 88 80 88 L18 88 Z";
    case "octagon":
      return "M31 11 H69 L85 27 V73 L69 89 H31 L15 73 V27 Z";
    case "starburst":
      return "M50 13 A37 37 0 1 1 49.99 13 Z";
    case "cushion":
      return "M50 12 C73 12 88 16 88 50 C88 84 73 88 50 88 C27 88 12 84 12 50 C12 16 27 12 50 12 Z";
    case "crescent":
      return "M53 13 A37 37 0 1 1 52.99 13 Z";
    case "heart":
    default:
      return "M50 86 C14 63 10 34 25 22 C35 14 46 20 50 30 C54 20 65 14 75 22 C90 34 86 63 50 86 Z";
  }
}

/**
 * Renders the zoomed/panned crop to a lightweight compressed WebP Blob
 * (respecting the 20 MB letter storage quota & strict 'self' blob: CSP).
 */
async function renderCroppedBlob(img, cropX, cropY, cropZoom) {
  const canvas = document.createElement("canvas");
  canvas.width = CROP_EXPORT_SIZE;
  canvas.height = CROP_EXPORT_SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable.");

  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const baseScale = Math.max(CROP_EXPORT_SIZE / iw, CROP_EXPORT_SIZE / ih);
  const scale = baseScale * cropZoom;
  const drawW = iw * scale;
  const drawH = ih * scale;
  const maxPanX = Math.max(0, (drawW - CROP_EXPORT_SIZE) / 2);
  const maxPanY = Math.max(0, (drawH - CROP_EXPORT_SIZE) / 2);
  const dx = (CROP_EXPORT_SIZE - drawW) / 2 + cropX * maxPanX;
  const dy = (CROP_EXPORT_SIZE - drawH) / 2 + cropY * maxPanY;

  ctx.fillStyle = "#2b1c22";
  ctx.fillRect(0, 0, CROP_EXPORT_SIZE, CROP_EXPORT_SIZE);
  ctx.drawImage(img, dx, dy, drawW, drawH);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) return resolve(blob);
        canvas.toBlob(
          (pngBlob) =>
            pngBlob ? resolve(pngBlob) : reject(new Error("Could not encode photo.")),
          "image/png",
        );
      },
      "image/webp",
      0.86,
    );
  });
}

export function NecklaceStudio({
  config,
  onChange,
  stageState,
  savedAssetUrl,
  registerPrepareSave,
  onUploadGiftAsset,
  markDirty,
}) {
  const zoomId = useId();
  const fileInputRef = useRef(null);
  const imgElRef = useRef(null);
  const dragRef = useRef(null);
  const blobPoolRef = useRef([]);
  const [sourceUrl, setSourceUrl] = useState("");
  const [dirtyCrop, setDirtyCrop] = useState(false);
  const [error, setError] = useState("");
  const [imgDims, setImgDims] = useState({ w: 1, h: 1 });

  function trackBlob(url) {
    blobPoolRef.current.push(url);
    while (blobPoolRef.current.length > 5) {
      const oldest = blobPoolRef.current.shift();
      if (oldest) URL.revokeObjectURL(oldest);
    }
    return url;
  }

  const cropX = typeof config.cropX === "number" ? config.cropX : 0;
  const cropY = typeof config.cropY === "number" ? config.cropY : 0;
  const cropZoom = typeof config.cropZoom === "number" ? config.cropZoom : 1;
  const framingIsDefault = cropX === 0 && cropY === 0 && Math.abs(cropZoom - 1) < 0.01;
  const zoomPct = Math.round(((cropZoom - 1) / 2) * 100);

  // Use newly picked local blob URL first, else fall back to saved server asset URL
  const activeSourceUrl = sourceUrl || (config.photoKey ? savedAssetUrl : "");

  useEffect(() => {
    return () => {
      const leftover = blobPoolRef.current.splice(0);
      if (leftover.length) {
        window.setTimeout(() => {
          leftover.forEach((u) => URL.revokeObjectURL(u));
        }, 4000);
      }
    };
  }, []);

  // Live cropped blob preview for the left 3D hinged locket bezel
  useEffect(() => {
    let cancelled = false;

    if (!activeSourceUrl) {
      stageState?.setPreviewUrl?.("");
      return;
    }

    if (!dirtyCrop && !sourceUrl && savedAssetUrl) {
      stageState?.setPreviewUrl?.(savedAssetUrl);
      return;
    }

    const img = imgElRef.current;
    if (!img || !img.complete || !img.naturalWidth) return;

    renderCroppedBlob(img, cropX, cropY, cropZoom)
      .then((blob) => {
        if (cancelled) return;
        const nextUrl = trackBlob(URL.createObjectURL(blob));
        stageState?.setPreviewUrl?.(nextUrl);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [activeSourceUrl, cropX, cropY, cropZoom, dirtyCrop, sourceUrl, savedAssetUrl, imgDims]);

  // Register atomic upload-on-save hook so Save uploads a single compressed WebP
  useEffect(() => {
    if (!registerPrepareSave) return;
    registerPrepareSave(async (draftEntry) => {
      if (!dirtyCrop && !sourceUrl) return draftEntry;
      const img = imgElRef.current;
      if (!activeSourceUrl || !img || !img.naturalWidth) return draftEntry;
      if (!onUploadGiftAsset) return draftEntry;
      const blob = await renderCroppedBlob(
        img,
        draftEntry.config.cropX ?? 0,
        draftEntry.config.cropY ?? 0,
        draftEntry.config.cropZoom ?? 1,
      );
      const uploaded = await onUploadGiftAsset(blob);
      if (!uploaded?.key) throw new Error("Could not store locket photo.");
      return {
        ...draftEntry,
        config: {
          ...draftEntry.config,
          photoKey: uploaded.key,
        },
      };
    });
    return () => registerPrepareSave(null);
  }, [registerPrepareSave, dirtyCrop, sourceUrl, activeSourceUrl, onUploadGiftAsset]);

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError("");
    const info = inspectImageFileSync(file);
    // Instant local optimistic preview for browser-decodable formats (<50ms)
    if (info.canInstantPreview) {
      const quickUrl = trackBlob(URL.createObjectURL(file));
      setSourceUrl(quickUrl);
      setDirtyCrop(true);
      markDirty?.();
      stageState?.toggleProject?.(true);
      onChange({ cropX: 0, cropY: 0, cropZoom: 1 });
    }
    try {
      const { blob } = await processImageForUpload(file, {
        maxDim: 1200,
        quality: 0.82,
        jpegQuality: 0.85,
      });
      const nextUrl = trackBlob(URL.createObjectURL(blob));
      setSourceUrl(nextUrl);
      setDirtyCrop(true);
      markDirty?.();
      stageState?.toggleProject?.(true);
      if (!info.canInstantPreview) {
        onChange({ cropX: 0, cropY: 0, cropZoom: 1 });
      }
    } catch (err) {
      if (info.canInstantPreview) setSourceUrl("");
      setError(
        err?.message ||
          "Choose a JPG, PNG, WebP, AVIF, BMP, GIF, or HEIC photo.",
      );
    }
  }

  function handleRemovePhoto() {
    setSourceUrl("");
    setDirtyCrop(false);
    setError("");
    stageState?.setPreviewUrl?.("");
    markDirty?.();
    onChange({ photoKey: null, cropX: 0, cropY: 0, cropZoom: 1 });
  }

  function setZoom(next) {
    const clamped = Math.max(1, Math.min(3, Number(next.toFixed(2))));
    setDirtyCrop(true);
    onChange({ cropZoom: clamped });
  }

  function handlePointerDown(e) {
    if (!activeSourceUrl) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: cropX,
      origY: cropY,
    };
  }

  function handlePointerMove(e) {
    if (!dragRef.current) return;
    const dx = (e.clientX - dragRef.current.startX) / 60;
    const dy = (e.clientY - dragRef.current.startY) / 60;
    const nextX = Math.max(-1, Math.min(1, Number((dragRef.current.origX + dx).toFixed(3))));
    const nextY = Math.max(-1, Math.min(1, Number((dragRef.current.origY + dy).toFixed(3))));
    setDirtyCrop(true);
    onChange({ cropX: nextX, cropY: nextY });
  }

  function handlePointerUp(e) {
    if (!dragRef.current) return;
    dragRef.current = null;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  }

  const aspect = imgDims.w / (imgDims.h || 1);
  const baseW = aspect >= 1 ? VIEWPORT_SIZE * aspect : VIEWPORT_SIZE;
  const baseH = aspect >= 1 ? VIEWPORT_SIZE : VIEWPORT_SIZE / aspect;
  const scaledW = baseW * cropZoom;
  const scaledH = baseH * cropZoom;
  const panPxX = ((scaledW - VIEWPORT_SIZE) / 2) * cropX;
  const panPxY = ((scaledH - VIEWPORT_SIZE) / 2) * cropY;

  const engravingVal = config.engraving || "";
  const wellD = cropWellPath(config.pendant || "heart");
  const bezelStroke = BEZEL_STROKE[config.metal] || BEZEL_STROKE["warm-gold"];

  return (
    <div className="gs-studio-slot">
      <StudioOptionGroup
        label="Locket shape"
        value={config.pendant}
        options={NECKLACE_PENDANTS}
        onSelect={(pendant) => onChange({ pendant })}
      />

      <StudioOptionGroup
        label="Metal & chain finish"
        value={config.metal}
        options={NECKLACE_METALS}
        onSelect={(metal) => onChange({ metal })}
      />

      <label className="gs-inline-field">
        <span className="gs-legend">
          <span>Inside engraved message (optional)</span>
          <span className="gs-legend-hint">
            {engravingVal.length} / {MAX_LOCKET_ENGRAVING}
          </span>
        </span>
        <input
          type="text"
          dir="auto"
          maxLength={MAX_LOCKET_ENGRAVING}
          placeholder="e.g., Always yours"
          value={engravingVal}
          onFocus={() => stageState?.toggleProject?.(true)}
          onChange={(e) =>
            onChange({
              engraving: sanitizeSingleLine(
                e.target.value,
                MAX_LOCKET_ENGRAVING,
              ),
            })
          }
        />
      </label>

      <div className="gs-group">
        <div className="gs-legend">
          <span>Inside locket photo</span>
          <span className="gs-legend-hint">JPG, PNG, WebP, AVIF, HEIC</span>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_IMAGE_ATTR}
          className="sr-only"
          aria-label="Upload locket photo"
          onChange={handleFileChange}
        />

        {!activeSourceUrl ? (
          <button
            type="button"
            className="neck-upload-drop"
            onClick={() => fileInputRef.current?.click()}
          >
            <span className="neck-upload-badge" aria-hidden="true">
              <ImagePlus />
            </span>
            <span className="neck-upload-copy">
              <strong>Choose a photo to tuck inside</strong>
              <span>Frame and zoom it to fit your locket</span>
            </span>
          </button>
        ) : (
          <div className="neck-crop-panel">
            <div className="neck-crop-col">
              <div
                className="neck-crop-frame"
                role="application"
                aria-label="Drag to position photo inside the locket bezel"
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
              >
                <img
                  ref={imgElRef}
                  src={activeSourceUrl}
                  alt="Photo framed inside locket"
                  draggable="false"
                  onLoad={(e) => {
                    const el = e.currentTarget;
                    setImgDims({ w: el.naturalWidth || 1, h: el.naturalHeight || 1 });
                  }}
                  style={{
                    width: `${scaledW}px`,
                    height: `${scaledH}px`,
                    transform: `translate(${panPxX}px, ${panPxY}px)`,
                  }}
                />
                {/* Translucent jeweler matte mask matching exact active locket silhouette */}
                <svg
                  className="neck-crop-mask"
                  viewBox="0 0 100 100"
                  aria-hidden="true"
                >
                  <path
                    d={`M0 0 H100 V100 H0 Z ${wellD}`}
                    fill="#faf4ec"
                    fillOpacity="0.8"
                    fillRule="evenodd"
                  />
                  <path
                    d={wellD}
                    fill="none"
                    stroke={bezelStroke}
                    strokeWidth="2.4"
                    strokeLinejoin="round"
                  />
                  <path
                    d={wellD}
                    fill="none"
                    stroke="rgba(255,255,255,0.65)"
                    strokeWidth="0.9"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <span className="neck-drag-hint">
                <Move aria-hidden="true" />
                <span>Drag to position</span>
              </span>
            </div>

            <div className="neck-crop-tools">
              <div className="neck-zoom-block">
                <div className="neck-zoom-head">
                  <label htmlFor={zoomId}>
                    Zoom <span className="neck-zoom-val">{cropZoom.toFixed(1)}×</span>
                  </label>
                  <button
                    type="button"
                    className="neck-reset-btn"
                    disabled={framingIsDefault}
                    onClick={() => {
                      setDirtyCrop(true);
                      onChange({ cropX: 0, cropY: 0, cropZoom: 1 });
                    }}
                  >
                    <RotateCcw aria-hidden="true" />
                    <span>Center</span>
                  </button>
                </div>

                <div className="neck-zoom-bar">
                  <button
                    type="button"
                    className="neck-zoom-step"
                    aria-label="Zoom out"
                    disabled={cropZoom <= 1}
                    onClick={() => setZoom(cropZoom - 0.15)}
                  >
                    <Minus aria-hidden="true" />
                  </button>
                  <input
                    id={zoomId}
                    type="range"
                    className="neck-range-input"
                    min="1"
                    max="3"
                    step="0.05"
                    value={cropZoom}
                    style={{ "--range-pct": `${zoomPct}%` }}
                    onChange={(e) => setZoom(Number(e.target.value))}
                  />
                  <button
                    type="button"
                    className="neck-zoom-step"
                    aria-label="Zoom in"
                    disabled={cropZoom >= 3}
                    onClick={() => setZoom(cropZoom + 0.15)}
                  >
                    <Plus aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="neck-crop-actions">
                <button
                  type="button"
                  className="neck-action-btn is-replace"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <ImagePlus aria-hidden="true" />
                  <span>Replace photo</span>
                </button>
                <button
                  type="button"
                  className="neck-action-btn is-remove"
                  aria-label="Remove locket photo"
                  onClick={handleRemovePhoto}
                >
                  <Trash2 aria-hidden="true" />
                  <span>Remove</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
