import {
  PHOTOBOOTH_FRAME_COLORS,
  formatDefaultPhotoboothDate,
  resolvePhotoboothOverlays,
} from "../../../shared/gifts.mjs";
import {
  buildMediaUrl,
  getCachedDecodedImage,
  warmDecodedImage,
} from "../gifts/useAssetUrl";

async function fetchMediaBlob(key, { id, token, assets }) {
  const directUrl = buildMediaUrl(key, { id, token });
  if (directUrl) {
    const res = await fetch(directUrl, { credentials: "same-origin" });
    if (res.ok) return res.blob();
  }
  const meta = (assets || []).find((a) => a.key === key);
  const size = meta?.size || 0;
  const mime = meta?.mime || "image/webp";
  const blocks = [];
  if (size > 0) {
    for (let offset = 0; offset < size; ) {
      const r = await fetch("/api/media", {
        method: "POST",
        headers: { "X-Letter": "1", "Content-Type": "application/json" },
        body: JSON.stringify(
          token ? { key, token, offset } : { key, id, offset },
        ),
      });
      if (!r.ok) throw new Error("Failed to load photo");
      const chunk = await r.blob();
      if (!chunk.size) break;
      blocks.push(chunk);
      offset += chunk.size;
    }
  } else {
    const r = await fetch("/api/media", {
      method: "POST",
      headers: { "X-Letter": "1", "Content-Type": "application/json" },
      body: JSON.stringify(
        token ? { key, token, offset: 0 } : { key, id, offset: 0 },
      ),
    });
    if (!r.ok) throw new Error("Failed to load photo");
    blocks.push(await r.blob());
  }
  return new Blob(blocks, { type: mime });
}

async function loadMediaImage(key, scope) {
  const directUrl = buildMediaUrl(key, scope);
  if (directUrl) {
    const cached = getCachedDecodedImage(directUrl);
    if (cached) return cached;
    try {
      const decoded = await warmDecodedImage(directUrl);
      if (decoded) return decoded;
    } catch {
      /* fall back to fetchMediaBlob */
    }
  }
  const blob = await fetchMediaBlob(key, scope);
  return loadBitmapFromBlob(blob);
}

function loadBitmapFromBlob(blob) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not decode image"));
    };
    img.src = url;
  });
}

/**
 * Serializes a pure DOM `<svg>` (never `<foreignObject>`) into a `blob:` image
 * so it renders crisply onto HTML5 Canvas without tainting under strict CSP (`img-src 'self' blob:`).
 */
export async function rasterizeSvgElement(svgEl, pixelW, pixelH) {
  const clone = svgEl.cloneNode(true);
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("xmlns:xlink", "http://www.w3.org/1999/xlink");

  // Resolve computed color so `currentColor` renders identically outside the document tree
  const cs = getComputedStyle(svgEl);
  if (cs.color) {
    clone.style.color = cs.color;
    clone.setAttribute("color", cs.color);
  }
  if (!clone.getAttribute("viewBox")) {
    const r = svgEl.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      clone.setAttribute("viewBox", `0 0 ${r.width} ${r.height}`);
    }
  }
  clone.setAttribute("width", String(Math.max(1, Math.round(pixelW))));
  clone.setAttribute("height", String(Math.max(1, Math.round(pixelH))));

  // Ensure any explicit `currentColor` fills/strokes resolve on descendants too
  const origNodes = svgEl.querySelectorAll("*");
  const cloneNodes = clone.querySelectorAll("*");
  for (let i = 0; i < origNodes.length && i < cloneNodes.length; i++) {
    const ocs = getComputedStyle(origNodes[i]);
    if (cloneNodes[i].getAttribute("fill") === "currentColor") {
      cloneNodes[i].setAttribute("fill", ocs.color || cs.color);
    }
    if (cloneNodes[i].getAttribute("stroke") === "currentColor") {
      cloneNodes[i].setAttribute("stroke", ocs.color || cs.color);
    }
  }

  const xml = new XMLSerializer().serializeToString(clone);
  const blob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
  return loadBitmapFromBlob(blob);
}

function roundedRectPath(ctx, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawCoverImage(
  ctx,
  img,
  dx,
  dy,
  dw,
  dh,
  framing = { x: 50, y: 50, zoom: 100 },
  radius = 3,
) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;

  const zoom = Math.max(1, (framing.zoom || 100) / 100);
  const coverScale = Math.max(dw / iw, dh / ih);
  const fx = Math.max(0, Math.min(100, framing.x ?? 50)) / 100;
  const fy = Math.max(0, Math.min(100, framing.y ?? 50)) / 100;

  // Match CSS `object-fit: cover; object-position: fx fy; transform-origin: fx fy; transform: scale(zoom)`
  const scaledW = iw * coverScale;
  const scaledH = ih * coverScale;
  const baseX = dx + (dw - scaledW) * fx;
  const baseY = dy + (dh - scaledH) * fy;
  const originX = dx + dw * fx;
  const originY = dy + dh * fy;

  ctx.save();
  roundedRectPath(ctx, dx, dy, dw, dh, radius);
  ctx.clip();
  ctx.translate(originX, originY);
  ctx.scale(zoom, zoom);
  ctx.translate(-originX, -originY);
  ctx.drawImage(img, baseX, baseY, scaledW, scaledH);
  ctx.restore();
}

function drawFramePattern(ctx, pattern, width, height) {
  if (pattern === "gingham") {
    ctx.fillStyle = "#fff6f8";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "rgba(244, 179, 198, 0.32)";
    const cell = 14;
    for (let x = 0; x < width; x += cell) {
      ctx.fillRect(x, 0, cell / 2, height);
    }
    for (let y = 0; y < height; y += cell) {
      ctx.fillRect(0, y, width, cell / 2);
    }
  } else if (pattern === "polka") {
    ctx.fillStyle = "#fff9ec";
    ctx.fillRect(0, 0, width, height);
    const step = 24;
    const dots = [
      { ox: 0, oy: 0, r: 2.2, col: "rgba(242, 138, 166, 0.42)" },
      { ox: 12, oy: 12, r: 2.0, col: "rgba(132, 198, 238, 0.42)" },
      { ox: 6, oy: 18, r: 1.9, col: "rgba(245, 202, 92, 0.45)" },
    ];
    for (const d of dots) {
      ctx.fillStyle = d.col;
      for (let y = d.oy; y < height + step; y += step) {
        for (let x = d.ox; x < width + step; x += step) {
          ctx.beginPath();
          ctx.arc(x, y, d.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
}

function parseHexWithAlpha(hex, alpha) {
  const clean = (hex || "#4b2532").replace("#", "");
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return `rgba(75, 37, 50, ${alpha})`;
}

function drawSpacedText(ctx, text, x, y, letterSpacing = 0, align = "left") {
  if (!letterSpacing) {
    ctx.textAlign = align;
    ctx.fillText(text, x, y);
    return;
  }
  const chars = [...text];
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalW =
    widths.reduce((sum, w) => sum + w, 0) +
    letterSpacing * Math.max(0, chars.length - 1);
  let curX =
    align === "center" ? x - totalW / 2 : align === "right" ? x - totalW : x;
  ctx.textAlign = "left";
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], curX, y);
    curX += widths[i] + letterSpacing;
  }
}

function wrapLines(ctx, text, maxW) {
  const words = text.split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines = [];
  let line = words[0];
  for (let i = 1; i < words.length; i++) {
    const test = `${line} ${words[i]}`;
    if (ctx.measureText(test).width <= maxW) {
      line = test;
    } else {
      lines.push(line);
      line = words[i];
    }
  }
  lines.push(line);
  return lines;
}

/**
 * Exports the Photobooth Strip at crisp 3× print DPI onto an offscreen HTML5 Canvas,
 * faithfully matching the live `.pb-strip` layout, frame colors & patterns (gingham/polka),
 * 35mm sprocket rails, booth header stamp, `01A` frame codes, exact photo pan/zoom crops,
 * handwritten Caveat caption & date stamp, coquette lace inner border, glossy sheen,
 * and EVERY decorative SVG sticker at its exact position, rotation, and scale.
 */
export async function downloadPhotoboothStripPng({
  pb,
  slots,
  letterId,
  token,
  assets,
  stripEl = null,
  fitScale = 1,
}) {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const frameInfo =
    PHOTOBOOTH_FRAME_COLORS[pb.frameColor] || PHOTOBOOTH_FRAME_COLORS.ivory;
  const layout = pb.layout || 3;
  const isTwoCol = layout === 8 || (layout === 4 && pb.gridMode === "grid");
  const cols = isTwoCol ? 2 : 1;
  const rows = layout === 8 ? 4 : layout === 4 && isTwoCol ? 2 : layout;
  const hasBoothMarks = pb.decorations.includes("booth-marks");
  const hasCoquetteBorder = pb.decorations.includes("coquette-lace");
  const overlayItems = resolvePhotoboothOverlays(pb);
  const dateLabel =
    pb.dateStamp !== false
      ? (pb.dateText || "").trim() || formatDefaultPhotoboothDate()
      : "";

  // Measure live unscaled `.pb-strip` geometry when available so proportions match 1:1
  const invScale = fitScale > 0.05 ? 1 / fitScale : 1;
  let width = isTwoCol ? 400 : 340;
  let height = 0;
  let slotBoxes = [];
  let headerBox = null;
  let footerCaptionBox = null;
  let footerDateBox = null;
  let stickerBasePx = 40;

  if (stripEl) {
    const sr = stripEl.getBoundingClientRect();
    const cs = getComputedStyle(stripEl);
    const parsedBase = parseFloat(cs.getPropertyValue("--pb-sticker-base"));
    if (Number.isFinite(parsedBase) && parsedBase > 0) stickerBasePx = parsedBase;

    if (sr.width > 40 && sr.height > 40) {
      width = stripEl.offsetWidth || sr.width * invScale;
      height = stripEl.offsetHeight || sr.height * invScale;
      const sx = width / sr.width;
      const sy = height / sr.height;

      slotBoxes = [...stripEl.querySelectorAll(".pb-slot")].map((el) => {
        const r = el.getBoundingClientRect();
        return {
          x: (r.left - sr.left) * sx,
          y: (r.top - sr.top) * sy,
          w: r.width * sx,
          h: r.height * sy,
        };
      });

      const hdr = stripEl.querySelector(".pb-booth-header-stamp");
      if (hdr) {
        const r = hdr.getBoundingClientRect();
        headerBox = {
          x: (r.left - sr.left) * sx,
          y: (r.top - sr.top) * sy,
          w: r.width * sx,
          h: r.height * sy,
        };
      }

      const cap = stripEl.querySelector(".pb-strip-caption");
      if (cap) {
        const r = cap.getBoundingClientRect();
        const capCs = getComputedStyle(cap);
        footerCaptionBox = {
          x: (r.left - sr.left) * sx,
          y: (r.top - sr.top) * sy,
          w: r.width * sx,
          h: r.height * sy,
          fontSize: parseFloat(capCs.fontSize) || 16,
          fontFamily: capCs.fontFamily || "'Caveat', 'Cormorant Garamond', Georgia, serif",
        };
      }

      const dt = stripEl.querySelector(".pb-strip-date");
      if (dt) {
        const r = dt.getBoundingClientRect();
        const dtCs = getComputedStyle(dt);
        footerDateBox = {
          x: (r.left - sr.left) * sx,
          y: (r.top - sr.top) * sy,
          w: r.width * sx,
          h: r.height * sy,
          fontSize: parseFloat(dtCs.fontSize) || 9.5,
        };
      }
    }
  }

  // Fallback geometry matching `.pb-strip.is-variant-lightbox` if stripEl wasn't mounted
  if (!height || slotBoxes.length !== rows * cols) {
    const padX = hasBoothMarks ? 32 : 19;
    const padTop = 19;
    const padBottom = 26;
    const gap = 7;
    const headerH = hasBoothMarks ? 14 : 0;
    const innerW = width - padX * 2;
    const slotW = (innerW - (cols - 1) * gap) / cols;
    const aspect =
      layout === 1
        ? 4.3 / 4
        : layout === 4 && isTwoCol
          ? 1
          : layout === 8
            ? 3.2 / 4
            : 3 / 4;
    const slotH = slotW * aspect;
    const gridTop = padTop + (headerH ? headerH + 10 : 0);

    if (hasBoothMarks) {
      headerBox = { x: padX, y: padTop, w: innerW, h: headerH };
    }

    slotBoxes = [];
    for (let i = 0; i < rows * cols; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      slotBoxes.push({
        x: padX + col * (slotW + gap),
        y: gridTop + row * (slotH + gap),
        w: slotW,
        h: slotH,
      });
    }
    const gridBottom = gridTop + rows * slotH + (rows - 1) * gap;
    const hasCaption = Boolean(pb.caption && pb.caption.trim());
    const hasDate = Boolean(dateLabel);
    let cursorY = gridBottom + 16;
    if (hasCaption) {
      footerCaptionBox = {
        x: padX,
        y: cursorY,
        w: innerW,
        h: 22,
        fontSize: 16,
        fontFamily: "'Caveat', 'Cormorant Garamond', Georgia, serif",
      };
      cursorY += 24;
    }
    if (hasDate) {
      footerDateBox = { x: padX, y: cursorY, w: innerW, h: 14, fontSize: 9.5 };
      cursorY += 16;
    }
    height = cursorY + padBottom;
  }

  // Add subtle bleed margin so stickers positioned near edges never get clipped
  const dpr = 3;
  const bleed = overlayItems.length > 0 ? Math.ceil(stickerBasePx * 0.45) : 0;
  const canvasW = Math.ceil((width + bleed * 2) * dpr);
  const canvasH = Math.ceil((height + bleed * 2) * dpr);

  const canvas = document.createElement("canvas");
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");

  ctx.scale(dpr, dpr);
  ctx.translate(bleed, bleed);

  // 1. Frame backdrop (rounded paper card + gingham/polka pattern if active)
  ctx.save();
  roundedRectPath(ctx, 0, 0, width, height, 5);
  ctx.clip();

  if (frameInfo.pattern) {
    drawFramePattern(ctx, frameInfo.pattern, width, height);
  } else {
    ctx.fillStyle = frameInfo.bg || "#fffbf4";
    ctx.fillRect(0, 0, width, height);
  }

  // 2. Classic 35mm Film Sprocket Rails (when "Classic Booth Frame Marks" active)
  const inkHex = frameInfo.ink || "#4b2532";
  if (hasBoothMarks) {
    ctx.fillStyle = parseHexWithAlpha(inkHex, 0.3);
    for (let y = 15; y < height - 14; y += 19) {
      roundedRectPath(ctx, 7, y, 10, 8, 2);
      ctx.fill();
      roundedRectPath(ctx, width - 17, y, 10, 8, 2);
      ctx.fill();
    }
  }

  // 3. Booth Header Stamp ("PHOTO BOOTH  № 04")
  if (hasBoothMarks && headerBox) {
    ctx.save();
    ctx.fillStyle = parseHexWithAlpha(inkHex, 0.72);
    ctx.font = '700 8.5px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textBaseline = "middle";
    const midY = headerBox.y + headerBox.h / 2;
    drawSpacedText(ctx, "PHOTO BOOTH", headerBox.x, midY, 1.15, "left");
    drawSpacedText(
      ctx,
      `№ ${String(layout).padStart(2, "0")}`,
      headerBox.x + headerBox.w,
      midY,
      1.15,
      "right",
    );
    ctx.restore();
  }

  // 4. Load & Draw All Photo Slots in parallel (hitting decoded memory cache & immutable HTTP cache)
  const domSlotImgs = stripEl
    ? [...stripEl.querySelectorAll(".pb-slot")].map((s) => s.querySelector("img"))
    : [];

  const loaded = await Promise.all(
    slots.map(async (key, i) => {
      const domImg = domSlotImgs[i];
      if (domImg && domImg.complete && domImg.naturalWidth > 0) {
        return domImg;
      }
      if (!key) return null;
      try {
        return await loadMediaImage(key, { id: letterId, token, assets });
      } catch {
        return null;
      }
    }),
  );

  for (let i = 0; i < slotBoxes.length; i++) {
    const box = slotBoxes[i];
    ctx.save();
    roundedRectPath(ctx, box.x, box.y, box.w, box.h, 3);
    ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
    ctx.fill();
    ctx.restore();

    const img = loaded[i];
    const key = slots[i];
    if (img) {
      const framing = (key && pb.framing?.[key]) || {
        x: 50,
        y: 50,
        zoom: 100,
      };
      drawCoverImage(ctx, img, box.x, box.y, box.w, box.h, framing, 3);
    }

    // Subtle crisp frame border around each photo
    ctx.save();
    roundedRectPath(ctx, box.x, box.y, box.w, box.h, 3);
    ctx.strokeStyle = parseHexWithAlpha(inkHex, 0.16);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    // Film frame number badge ("01A", "02A", ...)
    if (hasBoothMarks) {
      const code = `${String(i + 1).padStart(2, "0")}A`;
      ctx.save();
      ctx.font = '600 8.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      const tw = ctx.measureText(code).width + 10;
      const th = 13;
      const bx = box.x + box.w - tw - 4;
      const by = box.y + box.h - th - 4;
      roundedRectPath(ctx, bx, by, tw, th, 3);
      ctx.fillStyle = "rgba(54, 24, 34, 0.72)";
      ctx.fill();
      ctx.fillStyle = "#fff6e5";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(code, bx + tw / 2, by + th / 2 + 0.5);
      ctx.restore();
    }
  }

  // 5. Handwritten Caption & Date Stamp
  if (pb.caption && pb.caption.trim() && footerCaptionBox) {
    ctx.save();
    ctx.fillStyle = inkHex;
    const fz = footerCaptionBox.fontSize || 16;
    ctx.font = `500 ${fz}px ${footerCaptionBox.fontFamily}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    const lines = wrapLines(ctx, pb.caption.trim(), Math.max(80, width - 36));
    const lineH = fz * 1.2;
    lines.forEach((ln, idx) => {
      ctx.fillText(ln, width / 2, footerCaptionBox.y + idx * lineH);
    });
    ctx.restore();
  }

  if (dateLabel && footerDateBox) {
    ctx.save();
    ctx.fillStyle = parseHexWithAlpha(inkHex, 0.72);
    const fz = footerDateBox.fontSize || 9.5;
    ctx.font = `600 ${fz}px "DM Sans", system-ui, sans-serif`;
    ctx.textBaseline = "top";
    drawSpacedText(
      ctx,
      dateLabel.toUpperCase(),
      width / 2,
      footerDateBox.y + 1,
      1.3,
      "center",
    );
    ctx.restore();
  }

  // 6. Subtle Satin/Glossy Physical Photobooth Print Sheen
  const sheen = ctx.createLinearGradient(0, 0, width, height);
  sheen.addColorStop(0, "rgba(255, 255, 255, 0.16)");
  sheen.addColorStop(0.28, "rgba(255, 255, 255, 0.04)");
  sheen.addColorStop(0.56, "rgba(255, 255, 255, 0)");
  sheen.addColorStop(1, "rgba(56, 26, 36, 0.04)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, width, height);

  // 7. Coquette Lace Dashed Inner Border (when active)
  if (hasCoquetteBorder) {
    ctx.save();
    roundedRectPath(ctx, 5, 5, width - 10, height - 10, 4);
    ctx.setLineDash([4.5, 3.5]);
    ctx.strokeStyle = parseHexWithAlpha(inkHex, 0.34);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  // Crisp outer frame border
  roundedRectPath(ctx, 0.75, 0.75, width - 1.5, height - 1.5, 5);
  ctx.strokeStyle = frameInfo.border || "#e4d4c5";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.restore(); // unclip strip frame so overhanging stickers render unclipped into bleed margin!

  // 8. Decorative SVG Overlays (Glitter, Hearts, Stars, Moon, Coquette Bows, Daisies, Washi Tape, etc.)
  //    Serialized directly from the live DOM SVGs at exact x%, y%, rotation, and scale!
  if (stripEl && overlayItems.length > 0) {
    const anchors = [...stripEl.querySelectorAll(".pb-overlay-anchor")];
    for (let i = 0; i < anchors.length && i < overlayItems.length; i++) {
      const anchor = anchors[i];
      const item = overlayItems[i];
      const svgEl = anchor.querySelector("svg.pb-motif-svg");
      if (!svgEl) continue;

      // Measure unscaled SVG box from its CSS or viewBox
      const svgCs = getComputedStyle(svgEl);
      let sw = parseFloat(svgCs.width);
      let sh = parseFloat(svgCs.height);
      if (!Number.isFinite(sw) || sw <= 0) sw = stickerBasePx;
      if (!Number.isFinite(sh) || sh <= 0) sh = stickerBasePx;

      try {
        const bmp = await rasterizeSvgElement(
          svgEl,
          sw * item.scale * dpr,
          sh * item.scale * dpr,
        );
        const cx = (item.x / 100) * width;
        const cy = (item.y / 100) * height;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(((item.rotate || 0) * Math.PI) / 180);
        ctx.scale(item.scale || 1, item.scale || 1);
        ctx.drawImage(bmp, -sw / 2, -sh / 2, sw, sh);
        ctx.restore();
      } catch {
        // Skip any malformed overlay gracefully without aborting export
      }
    }
  }

  // Trim blank transparent bleed if no sticker extended past the strip bounds?
  // Keep crisp subtle warm margin if stickers overhang, or exact strip bounds when bleed === 0!
  const pngBlob = await new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Export failed"))),
      "image/png",
    );
  });

  const dlUrl = URL.createObjectURL(pngBlob);
  const a = document.createElement("a");
  a.href = dlUrl;
  a.download = "photobooth-keepsake.png";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(dlUrl), 1500);
}
