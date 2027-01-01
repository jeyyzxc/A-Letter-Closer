import { rasterizeSvgElement } from "./exportPhotobooth";

function roundedRect(ctx, x, y, w, h, r) {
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

/**
 * Draws the exact stationery paper texture matching `.tex-*` CSS definitions.
 */
function drawPaperTexture(ctx, textureName, w, h, fontSizePx = 24) {
  const key = (textureName || "Smooth").replace(/\s+/g, "");
  ctx.save();

  if (key === "Cotton") {
    ctx.strokeStyle = "rgba(127, 87, 71, 0.045)";
    ctx.lineWidth = 1;
    for (let d = -h; d < w + h; d += 7) {
      ctx.beginPath();
      ctx.moveTo(d, 0);
      ctx.lineTo(d + h, h);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(143, 99, 76, 0.065)";
    for (let y = 6; y < h; y += 18) {
      for (let x = 5; x < w; x += 18) {
        ctx.beginPath();
        ctx.arc(x, y, 1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (key === "Linen") {
    ctx.fillStyle = "rgba(116, 61, 53, 0.036)";
    for (let x = 0; x < w; x += 4) ctx.fillRect(x, 0, 1, h);
    ctx.fillStyle = "rgba(133, 78, 50, 0.048)";
    for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1);
  } else if (key === "Flecked") {
    ctx.fillStyle = "rgba(162, 96, 56, 0.19)";
    for (let y = 6; y < h; y += 29) {
      for (let x = 7; x < w; x += 33) {
        ctx.beginPath();
        ctx.arc(x, y, 0.85, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = "rgba(133, 77, 38, 0.13)";
    for (let y = 20; y < h; y += 39) {
      for (let x = 15; x < w; x += 19) {
        ctx.beginPath();
        ctx.arc(x, y, 1.0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (key === "Watercolor") {
    const washes = [
      [w * 0.16, h * 0.18, Math.max(w, h) * 0.55, "rgba(143, 98, 80, 0.085)"],
      [w * 0.86, h * 0.78, Math.max(w, h) * 0.52, "rgba(125, 83, 66, 0.08)"],
      [w * 0.74, h * 0.22, Math.max(w, h) * 0.44, "rgba(255, 255, 255, 0.15)"],
      [w * 0.24, h * 0.84, Math.max(w, h) * 0.48, "rgba(161, 121, 104, 0.065)"],
    ];
    for (const [cx, cy, r, col] of washes) {
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, col);
      g.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.fillStyle = "rgba(125, 88, 70, 0.06)";
    for (let y = 0; y < h; y += 13) {
      for (let x = 0; x < w; x += 11) {
        ctx.fillRect(x, y, 1, 1);
      }
    }
  } else if (key === "Deckle") {
    const g = ctx.createRadialGradient(
      w / 2,
      h / 2,
      Math.min(w, h) * 0.28,
      w / 2,
      h / 2,
      Math.hypot(w, h) * 0.55,
    );
    g.addColorStop(0, "rgba(130, 88, 61, 0)");
    g.addColorStop(1, "rgba(130, 88, 61, 0.09)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(139, 101, 74, 0.04)";
    for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 1);
  } else if (key === "Crosshatch") {
    ctx.strokeStyle = "rgba(116, 77, 62, 0.055)";
    ctx.lineWidth = 1;
    for (let d = -h; d < w + h; d += 9) {
      ctx.beginPath();
      ctx.moveTo(d, 0);
      ctx.lineTo(d + h, h);
      ctx.moveTo(d + h, 0);
      ctx.lineTo(d, h);
      ctx.stroke();
    }
  } else if (key === "Laid") {
    ctx.fillStyle = "rgba(156, 115, 89, 0.075)";
    for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1);
  } else if (key === "Ruled") {
    ctx.fillStyle = "rgba(129, 87, 72, 0.13)";
    const step = Math.max(22, fontSizePx * 1.55);
    for (let y = step; y < h; y += step) ctx.fillRect(0, y, w, 1);
  } else if (key === "Grid") {
    ctx.fillStyle = "rgba(129, 87, 72, 0.088)";
    for (let y = 0; y < h; y += 22) ctx.fillRect(0, y, w, 1);
    for (let x = 0; x < w; x += 22) ctx.fillRect(x, 0, 1, h);
  }

  ctx.restore();
}

/**
 * Draws the exact stationery paper edge/border matching `article.paper.edge-*::after`.
 */
function drawPaperBorder(ctx, borderName, w, h) {
  const key = (borderName || "Hairline").replace(/\s+/g, "");
  if (key === "None") return;

  const inset = 8;
  const x = inset;
  const y = inset;
  const bw = w - inset * 2;
  const bh = h - inset * 2;

  ctx.save();
  if (key === "DoubleFine") {
    ctx.strokeStyle = "rgba(150, 106, 94, 0.56)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, bw - 1, bh - 1);
    ctx.strokeStyle = "rgba(150, 106, 94, 0.36)";
    ctx.strokeRect(x + 5.5, y + 5.5, bw - 11, bh - 11);
  } else if (key === "Double") {
    ctx.strokeStyle = "rgba(161, 104, 86, 0.54)";
    ctx.lineWidth = 1.25;
    ctx.strokeRect(x + 0.6, y + 0.6, bw - 1.2, bh - 1.2);
    ctx.strokeRect(x + 3.4, y + 3.4, bw - 6.8, bh - 6.8);
  } else if (key === "Framed") {
    ctx.strokeStyle = "rgba(110, 70, 61, 0.54)";
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, bw - 2, bh - 2);
    ctx.strokeStyle = "rgba(181, 141, 111, 0.5)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 6.5, y + 6.5, bw - 13, bh - 13);
  } else if (key === "Letterpress") {
    ctx.strokeStyle = "rgba(150, 117, 99, 0.44)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 0.75, y + 0.75, bw - 1.5, bh - 1.5);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.56)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 2, y + 2, bw - 4, bh - 4);
  } else if (key === "Botanical") {
    ctx.strokeStyle = "rgba(96, 130, 106, 0.56)";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(x + 1, y + 1, bw - 2, bh - 2);
    ctx.setLineDash([]);
    ctx.strokeStyle = "rgba(184, 108, 121, 0.37)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 5.5, y + 5.5, bw - 11, bh - 11);
  } else if (key === "Dotted") {
    ctx.strokeStyle = "rgba(174, 125, 111, 0.76)";
    ctx.lineWidth = 2;
    ctx.setLineDash([2, 4]);
    ctx.strokeRect(x + 1, y + 1, bw - 2, bh - 2);
  } else if (key === "Airmail") {
    // Classic diagonal red & slate-blue airmail border band
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, bw, bh);
    ctx.rect(x + 5, y + 5, bw - 10, bh - 10);
    ctx.clip("evenodd");
    const step = 32;
    for (let d = -bh; d < bw + bh; d += step) {
      ctx.fillStyle = "rgba(172, 83, 98, 0.72)";
      ctx.beginPath();
      ctx.moveTo(x + d, y);
      ctx.lineTo(x + d + 11, y);
      ctx.lineTo(x + d + 11 - bh, y + bh);
      ctx.lineTo(x + d - bh, y + bh);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "rgba(68, 102, 141, 0.64)";
      ctx.beginPath();
      ctx.moveTo(x + d + 16, y);
      ctx.lineTo(x + d + 27, y);
      ctx.lineTo(x + d + 27 - bh, y + bh);
      ctx.lineTo(x + d + 16 - bh, y + bh);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  } else if (key === "Scallop") {
    ctx.strokeStyle = "rgba(198, 129, 137, 0.71)";
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 5]);
    roundedRect(ctx, x + 2, y + 2, bw - 4, bh - 4, 18);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = "rgba(186, 121, 128, 0.52)";
    ctx.lineWidth = 1;
    roundedRect(ctx, x + 7.5, y + 7.5, bw - 15, bh - 15, 13);
    ctx.stroke();
  } else if (key === "Filigree") {
    ctx.strokeStyle = "#bf934e";
    ctx.lineWidth = 2;
    ctx.setLineDash([2, 4]);
    ctx.strokeRect(x + 1, y + 1, bw - 2, bh - 2);
    ctx.setLineDash([]);
    ctx.strokeStyle = "rgba(166, 108, 117, 0.52)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 6.5, y + 6.5, bw - 13, bh - 13);
  } else if (key === "Gilt") {
    ctx.strokeStyle = "#c59b59";
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, bw - 2, bh - 2);
    ctx.strokeStyle = "#bf9657";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 7.5, y + 7.5, bw - 15, bh - 15);
  } else {
    // Default subtle hairline rule
    ctx.strokeStyle = "rgba(198, 152, 131, 0.24)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, bw - 1, bh - 1);
  }
  ctx.restore();
}

/**
 * Extracts exact browser-wrapped visual lines from a live DOM TextNode using the Range API.
 * Preserves exact line breaks, justification/wrapping, cursive font spans, and RTL layout.
 */
function extractVisualLines(textNode) {
  const raw = textNode.nodeValue || "";
  if (!raw.trim()) return [];
  const range = document.createRange();
  const lines = [];
  let current = null;

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch === "\n" || ch === "\r") {
      if (current) {
        lines.push(current);
        current = null;
      }
      continue;
    }
    range.setStart(textNode, i);
    range.setEnd(textNode, i + 1);
    const rect = range.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) continue;

    if (!current || Math.abs(rect.top - current.top) > Math.max(4, rect.height * 0.45)) {
      if (current) lines.push(current);
      current = {
        text: ch,
        left: rect.left,
        right: rect.right,
        top: rect.top,
        bottom: rect.bottom,
      };
    } else {
      current.text += ch;
      current.left = Math.min(current.left, rect.left);
      current.right = Math.max(current.right, rect.right);
      current.top = Math.min(current.top, rect.top);
      current.bottom = Math.max(current.bottom, rect.bottom);
    }
  }
  if (current) lines.push(current);
  range.detach?.();
  return lines;
}

/**
 * Computes the combined 2D transform (e.g. corner flips `scaleX(-1)`, `rotate(180deg)`,
 * stamp tilt) from ancestors inside `rootEl` down to `el`.
 */
function getRelativeTransformMatrix(el, rootEl) {
  const chain = [];
  let node = el;
  while (node && node !== rootEl) {
    chain.unshift(node);
    node = node.parentElement;
  }
  let m = new DOMMatrix();
  for (const n of chain) {
    const t = getComputedStyle(n).transform;
    if (t && t !== "none") {
      try {
        m = m.multiply(new DOMMatrix(t));
      } catch {}
    }
  }
  return m;
}

function drawTextLineWithSpacing(ctx, text, x, y, letterSpacingPx) {
  if (!letterSpacingPx || Math.abs(letterSpacingPx) < 0.05) {
    ctx.fillText(text, x, y);
    return;
  }
  let curX = x;
  for (const ch of text) {
    ctx.fillText(ch, curX, y);
    curX += ctx.measureText(ch).width + letterSpacingPx;
  }
}

function sanitizeFilenamePart(str) {
  return (str || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
}

/**
 * Exports the exact rendered stationery letter (`article.paper`) to a high-DPI PNG
 * matching its live paper color, paper texture, border style, corner flourishes,
 * postage stamp, webfont typography & ink color, cursive/handwritten signature,
 * personal mark, stickers, and unlocked Hidden P.S. (with zero canvas taint under strict CSP).
 */
export async function downloadLetterPng(articleEl, letter = {}) {
  if (!articleEl) throw new Error("Letter element unavailable");
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const artRect = articleEl.getBoundingClientRect();
  const artCs = getComputedStyle(articleEl);
  const w = Math.max(240, Math.round(artRect.width));
  const h = Math.max(240, Math.round(artRect.height));

  // Keep PNG crisp (up to 3× print DPI) while staying well under browser canvas limits
  const maxDim = 4800;
  const dpr = Math.min(3, maxDim / Math.max(w, h));

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");

  ctx.scale(dpr, dpr);

  // 1. Paper Base Fill & Subtle Ambient Light Sheen
  ctx.save();
  roundedRect(ctx, 0, 0, w, h, 4);
  ctx.clip();

  ctx.fillStyle = artCs.backgroundColor || "#fffbf5";
  ctx.fillRect(0, 0, w, h);

  const sheen = ctx.createLinearGradient(0, 0, w * 0.95, h * 0.25);
  sheen.addColorStop(0, "rgba(255, 255, 255, 0.44)");
  sheen.addColorStop(0.28, "rgba(255, 255, 255, 0)");
  sheen.addColorStop(1, "rgba(243, 222, 202, 0.14)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);

  // 2. Exact Stationery Paper Texture
  const baseFontPx = parseFloat(artCs.fontSize) || 24;
  drawPaperTexture(ctx, letter.texture, w, h, baseFontPx);

  // 3. Exact Stationery Decorative Border / Frame
  drawPaperBorder(ctx, letter.border, w, h);

  // 4. Revealed Hidden P.S. Divider Rule (omit locked/unrevealed P.S. boxes cleanly)
  const revealedPs = articleEl.querySelector(".paper-ps.is-revealed");
  if (revealedPs) {
    const psRect = revealedPs.getBoundingClientRect();
    const psCs = getComputedStyle(revealedPs);
    const borderTopWidth = parseFloat(psCs.borderTopWidth) || 0;
    if (borderTopWidth > 0) {
      ctx.save();
      ctx.strokeStyle = psCs.borderTopColor || "rgba(112, 61, 75, 0.18)";
      ctx.lineWidth = borderTopWidth;
      const lineY = psRect.top - artRect.top + borderTopWidth / 2;
      ctx.beginPath();
      ctx.moveTo(psRect.left - artRect.left, lineY);
      ctx.lineTo(psRect.right - artRect.left, lineY);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 5. All Live Vector `<svg>` Artwork inside the Letter
  //    (4 Corner Flourishes, Postage Stamp, Handwritten Signature, Personal Mark, Stickers)
  const svgs = [...articleEl.querySelectorAll("svg")];
  for (const svg of svgs) {
    if (svg.closest(".paper-ps:not(.is-revealed)")) continue;
    if (svg.closest("button")) continue;

    const r = svg.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;

    const svgCs = getComputedStyle(svg);
    const opacity = parseFloat(svgCs.opacity);
    if (opacity === 0) continue;

    // Extract pure rotation / mirror transform (e.g. corner flourishes, tilted postage stamp)
    const mat = getRelativeTransformMatrix(svg, articleEl);
    const scaleX = Math.hypot(mat.a, mat.b) || 1;
    const scaleY = Math.hypot(mat.c, mat.d) || 1;
    // Unrotated CSS box size (works reliably for rotated SVGs like tilted stamps & stickers)
    const cssW = parseFloat(svgCs.width);
    const cssH = parseFloat(svgCs.height);
    const naturalW =
      Number.isFinite(cssW) && cssW > 0 ? cssW : r.width / scaleX;
    const naturalH =
      Number.isFinite(cssH) && cssH > 0 ? cssH : r.height / scaleY;
    const cx = r.left - artRect.left + r.width / 2;
    const cy = r.top - artRect.top + r.height / 2;

    try {
      const bmp = await rasterizeSvgElement(
        svg,
        Math.max(naturalW, r.width) * dpr,
        Math.max(naturalH, r.height) * dpr,
      );
      ctx.save();
      if (Number.isFinite(opacity) && opacity < 1) ctx.globalAlpha = opacity;
      ctx.translate(cx, cy);
      // Apply the exact 2x2 linear part (rotations & corner mirrors) normalized to unit scale
      ctx.transform(
        mat.a / scaleX,
        mat.b / scaleX,
        mat.c / scaleY,
        mat.d / scaleY,
        0,
        0,
      );
      ctx.drawImage(
        bmp,
        -naturalW / 2,
        -naturalH / 2,
        naturalW,
        naturalH,
      );
      ctx.restore();
    } catch {
      // Skip non-renderable decorative SVG gracefully
    }
  }

  // 6. All Live Browser-Wrapped Text Lines (Salutation, Body, Closing, Cursive Signature, Revealed P.S.)
  const walker = document.createTreeWalker(articleEl, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    const parent = node.parentElement;
    if (!parent) continue;
    if (parent.closest("svg")) continue;
    if (parent.closest("button")) continue;
    if (parent.closest(".paper-ps:not(.is-revealed)")) continue;
    if (parent.closest("[aria-hidden='true']")) continue;

    const cs = getComputedStyle(parent);
    if (cs.visibility === "hidden" || cs.display === "none") continue;
    const opacity = parseFloat(cs.opacity);
    if (opacity === 0) continue;

    const lines = extractVisualLines(node);
    if (!lines.length) continue;

    const fontStyle = cs.fontStyle || "normal";
    const fontWeight = cs.fontWeight || "400";
    const fontSize = cs.fontSize || "24px";
    const fontFamily = cs.fontFamily || "Georgia, serif";
    const letterSpacingPx =
      cs.letterSpacing && cs.letterSpacing !== "normal"
        ? parseFloat(cs.letterSpacing) || 0
        : 0;

    ctx.save();
    if (Number.isFinite(opacity) && opacity < 1) ctx.globalAlpha = opacity;
    ctx.fillStyle = cs.color || "#60323f";
    ctx.font = `${fontStyle} ${fontWeight} ${fontSize} ${fontFamily}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    if (cs.direction) ctx.direction = cs.direction;

    for (const line of lines) {
      const cleanLine = line.text.replace(/\s+$/, "");
      if (!cleanLine) continue;
      const lx = line.left - artRect.left;
      const midY = (line.top + line.bottom) / 2 - artRect.top;
      drawTextLineWithSpacing(ctx, cleanLine, lx, midY, letterSpacingPx);
    }
    ctx.restore();
  }

  // Subtle crisp outer sheet hairline edge
  roundedRect(ctx, 0.5, 0.5, w - 1, h - 1, 4);
  ctx.strokeStyle = "rgba(182, 150, 134, 0.35)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  const pngBlob = await new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Letter PNG export failed"))),
      "image/png",
    );
  });

  const slug = sanitizeFilenamePart(letter.to);
  const filename = slug ? `letter-for-${slug}.png` : "keepsake-letter.png";
  const dlUrl = URL.createObjectURL(pngBlob);
  const a = document.createElement("a");
  a.href = dlUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(dlUrl), 1500);
}

/**
 * Triggers native browser printing (`window.print()`) scoped exclusively to
 * either the exact styled `"letter"` sheet or the exact decorated `"photobooth"` strip.
 */
export function triggerPrintTarget(target) {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  const prev = document.body.dataset.printTarget;
  document.body.dataset.printTarget = target;

  let cleaned = false;
  function cleanup() {
    if (cleaned) return;
    cleaned = true;
    window.removeEventListener("afterprint", cleanup);
    if (prev) document.body.dataset.printTarget = prev;
    else delete document.body.dataset.printTarget;
  }

  window.addEventListener("afterprint", cleanup, { once: true });
  // Ensure styles flush cleanly before invoking native print preview
  requestAnimationFrame(() => {
    window.print();
    // Safety fallback in browsers where afterprint does not fire on cancel
    setTimeout(cleanup, 1200);
  });
}
