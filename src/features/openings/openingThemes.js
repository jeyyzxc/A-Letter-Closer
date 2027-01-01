/**
 * 60fps HTML5 Canvas rendering engine for all 16 artistic Opening Themes.
 * Supports both compact interactive hover posters (`mode="poster"`) and
 * full-screen choreographed unsealing animations (`mode="fullscreen"`).
 */

function rand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function drawStarSpark(ctx, x, y, r, alpha, color = "#fff6dc") {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
  ctx.restore();
}

function drawGlowOrb(ctx, x, y, r, innerColor, outerColor = "rgba(255,255,255,0)") {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, innerColor);
  g.addColorStop(1, outerColor);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawButterfly(ctx, x, y, size, angle, flap, hue, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = alpha;

  const wingSpan = Math.max(0.28, Math.abs(Math.cos(flap)));

  // Soft luminous cyan/sapphire aura
  drawGlowOrb(
    ctx,
    0,
    0,
    size * 2.1,
    hue === "cyan" ? "rgba(110, 232, 255, 0.34)" : "rgba(122, 168, 255, 0.36)",
    "rgba(60, 110, 240, 0)",
  );

  const grad = ctx.createLinearGradient(-size, -size, size, size);
  if (hue === "cyan") {
    grad.addColorStop(0, "#d9fbff");
    grad.addColorStop(0.5, "#5dd8ff");
    grad.addColorStop(1, "#2a6de0");
  } else {
    grad.addColorStop(0, "#e6f0ff");
    grad.addColorStop(0.45, "#74a9ff");
    grad.addColorStop(1, "#354ec7");
  }

  // Left & right symmetrical articulated wings
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.scale(dir * wingSpan, 1);
    ctx.fillStyle = grad;
    // Upper forewing
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.1);
    ctx.bezierCurveTo(
      size * 0.55,
      -size * 1.15,
      size * 1.38,
      -size * 0.72,
      size * 0.95,
      size * 0.08,
    );
    ctx.quadraticCurveTo(size * 0.45, size * 0.22, 0, size * 0.08);
    ctx.fill();
    // Lower hindwing
    ctx.beginPath();
    ctx.moveTo(0, size * 0.05);
    ctx.bezierCurveTo(
      size * 0.75,
      size * 0.12,
      size * 0.85,
      size * 0.92,
      size * 0.25,
      size * 0.95,
    );
    ctx.quadraticCurveTo(size * 0.05, size * 0.6, 0, size * 0.15);
    ctx.fill();
    // Glowing wing rim shimmer
    ctx.strokeStyle = "rgba(230, 250, 255, 0.78)";
    ctx.lineWidth = Math.max(0.6, size * 0.07);
    ctx.stroke();
    ctx.restore();
  }

  // Delicate luminous body
  ctx.fillStyle = "#eef9ff";
  ctx.beginPath();
  ctx.ellipse(0, size * 0.05, size * 0.09, size * 0.46, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawSakuraPetal(ctx, x, y, size, rot, tilt, color, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(1, Math.max(0.32, Math.abs(Math.cos(tilt))));
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, size * 0.65);
  ctx.bezierCurveTo(-size * 0.82, size * 0.15, -size * 0.86, -size * 0.75, -size * 0.22, -size);
  ctx.lineTo(0, -size * 0.68);
  ctx.lineTo(size * 0.22, -size);
  ctx.bezierCurveTo(size * 0.86, -size * 0.75, size * 0.82, size * 0.15, 0, size * 0.65);
  ctx.fill();
  ctx.restore();
}

function drawMapleLeaf(ctx, x, y, size, rot, roll, color, veinColor, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(1, Math.max(0.34, Math.abs(Math.cos(roll))));
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, size * 0.55);
  ctx.lineTo(-size * 0.24, size * 0.12);
  ctx.lineTo(-size * 0.95, size * 0.24);
  ctx.lineTo(-size * 0.55, -size * 0.18);
  ctx.lineTo(-size * 0.98, -size * 0.72);
  ctx.lineTo(-size * 0.3, -size * 0.56);
  ctx.lineTo(0, -size * 1.15);
  ctx.lineTo(size * 0.3, -size * 0.56);
  ctx.lineTo(size * 0.98, -size * 0.72);
  ctx.lineTo(size * 0.55, -size * 0.18);
  ctx.lineTo(size * 0.95, size * 0.24);
  ctx.lineTo(size * 0.24, size * 0.12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = veinColor;
  ctx.lineWidth = Math.max(0.5, size * 0.06);
  ctx.beginPath();
  ctx.moveTo(0, size * 0.75);
  ctx.lineTo(0, -size * 0.85);
  ctx.moveTo(0, 0);
  ctx.lineTo(-size * 0.6, -size * 0.45);
  ctx.moveTo(0, 0);
  ctx.lineTo(size * 0.6, -size * 0.45);
  ctx.stroke();
  ctx.restore();
}

function drawGinkgoLeaf(ctx, x, y, size, rot, roll, color, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(1, Math.max(0.38, Math.abs(Math.cos(roll))));
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, size * 0.6);
  ctx.bezierCurveTo(-size * 0.55, size * 0.05, -size * 1.05, -size * 0.35, -size * 0.88, -size * 0.9);
  ctx.quadraticCurveTo(-size * 0.35, -size * 1.18, -size * 0.08, -size * 0.78);
  ctx.lineTo(0, -size * 0.52);
  ctx.lineTo(size * 0.08, -size * 0.78);
  ctx.quadraticCurveTo(size * 0.35, -size * 1.18, size * 0.88, -size * 0.9);
  ctx.bezierCurveTo(size * 1.05, -size * 0.35, size * 0.55, size * 0.05, 0, size * 0.6);
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 245, 198, 0.55)";
  ctx.lineWidth = Math.max(0.5, size * 0.05);
  ctx.beginPath();
  ctx.moveTo(0, size * 0.78);
  ctx.lineTo(0, size * 0.35);
  ctx.stroke();
  ctx.restore();
}

function drawSnowflake(ctx, x, y, r, rot, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = "#eef8ff";
  ctx.lineWidth = Math.max(0.8, r * 0.13);
  ctx.lineCap = "round";
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r);
    ctx.moveTo(0, -r * 0.56);
    ctx.lineTo(-r * 0.28, -r * 0.78);
    ctx.moveTo(0, -r * 0.56);
    ctx.lineTo(r * 0.28, -r * 0.78);
    ctx.stroke();
  }
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLantern(ctx, x, y, s, sway, glowPulse, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sway);
  ctx.globalAlpha = alpha;

  // Warm ambient evening lantern halo
  drawGlowOrb(
    ctx,
    0,
    s * 0.1,
    s * 2.5,
    `rgba(255, 190, 92, ${(0.34 + glowPulse * 0.12).toFixed(2)})`,
    "rgba(255, 122, 48, 0)",
  );

  // Paper lantern tapered shade
  const bodyGrad = ctx.createLinearGradient(0, -s, 0, s * 0.85);
  bodyGrad.addColorStop(0, "#d95b26");
  bodyGrad.addColorStop(0.45, "#f7a847");
  bodyGrad.addColorStop(0.82, "#ffe596");
  bodyGrad.addColorStop(1, "#fff8d6");
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-s * 0.44, -s * 0.85);
  ctx.quadraticCurveTo(0, -s * 1.05, s * 0.44, -s * 0.85);
  ctx.bezierCurveTo(s * 0.78, -s * 0.25, s * 0.62, s * 0.48, s * 0.36, s * 0.78);
  ctx.lineTo(-s * 0.36, s * 0.78);
  ctx.bezierCurveTo(-s * 0.62, s * 0.48, -s * 0.78, -s * 0.25, -s * 0.44, -s * 0.85);
  ctx.closePath();
  ctx.fill();

  // Subtle vertical paper ribs
  ctx.strokeStyle = "rgba(166, 62, 22, 0.34)";
  ctx.lineWidth = Math.max(0.6, s * 0.05);
  ctx.beginPath();
  ctx.moveTo(-s * 0.16, -s * 0.92);
  ctx.quadraticCurveTo(-s * 0.24, 0, -s * 0.14, s * 0.76);
  ctx.moveTo(s * 0.16, -s * 0.92);
  ctx.quadraticCurveTo(s * 0.24, 0, s * 0.14, s * 0.76);
  ctx.stroke();

  // Bottom dark bamboo rim & warm inner flame dot
  ctx.strokeStyle = "#5a2b16";
  ctx.lineWidth = Math.max(0.9, s * 0.08);
  ctx.beginPath();
  ctx.ellipse(0, s * 0.78, s * 0.36, s * 0.09, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "#fffdf0";
  ctx.beginPath();
  ctx.ellipse(0, s * 0.62, s * 0.11, s * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawWildflowerPetal(ctx, x, y, r, rot, color, isBlossom, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalAlpha = alpha;
  if (isBlossom) {
    ctx.fillStyle = color;
    for (let i = 0; i < 5; i++) {
      ctx.rotate((Math.PI * 2) / 5);
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.62, r * 0.38, r * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#f5c452";
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.9, r * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSoapBubble(ctx, x, y, r, phase, elapsedSec, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;

  // Translucent soapy sphere body with faint pastel interior
  const body = ctx.createRadialGradient(-r * 0.25, -r * 0.28, r * 0.08, 0, 0, r);
  body.addColorStop(0, "rgba(255, 255, 255, 0.34)");
  body.addColorStop(0.58, "rgba(225, 245, 255, 0.07)");
  body.addColorStop(0.84, "rgba(255, 206, 232, 0.24)");
  body.addColorStop(0.95, "rgba(164, 234, 255, 0.44)");
  body.addColorStop(1, "rgba(255, 232, 180, 0.55)");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // Rotating thin-film prismatic rim shimmer
  const rot = elapsedSec * 0.7 + phase;
  const rim = ctx.createLinearGradient(
    Math.cos(rot) * -r,
    Math.sin(rot) * -r,
    Math.cos(rot) * r,
    Math.sin(rot) * r,
  );
  rim.addColorStop(0, "rgba(255, 178, 214, 0.85)");
  rim.addColorStop(0.32, "rgba(255, 238, 172, 0.78)");
  rim.addColorStop(0.65, "rgba(154, 236, 252, 0.88)");
  rim.addColorStop(1, "rgba(202, 176, 255, 0.82)");
  ctx.strokeStyle = rim;
  ctx.lineWidth = Math.max(0.9, r * 0.08);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2);
  ctx.stroke();

  // Crisp glossy curved window catchlight (upper-left)
  ctx.strokeStyle = "rgba(255, 255, 255, 0.88)";
  ctx.lineWidth = Math.max(1.2, r * 0.12);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.68, Math.PI * 1.08, Math.PI * 1.42);
  ctx.stroke();

  // Tiny opposite warm bounce reflection (lower-right)
  ctx.fillStyle = "rgba(255, 250, 232, 0.72)";
  ctx.beginPath();
  ctx.ellipse(r * 0.42, r * 0.44, r * 0.14, r * 0.09, -Math.PI * 0.25, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawRosePetal(ctx, x, y, size, rot, tilt, color, shadeColor, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(1, Math.max(0.3, Math.abs(Math.cos(tilt))));
  ctx.globalAlpha = alpha;

  const g = ctx.createLinearGradient(-size * 0.4, -size * 0.9, size * 0.5, size * 0.85);
  g.addColorStop(0, color);
  g.addColorStop(0.7, shadeColor);
  g.addColorStop(1, "#4a0f21");

  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, size * 0.78);
  ctx.bezierCurveTo(-size * 0.92, size * 0.36, -size * 0.98, -size * 0.64, -size * 0.24, -size * 0.92);
  ctx.quadraticCurveTo(0, -size * 0.76, size * 0.26, -size * 0.94);
  ctx.bezierCurveTo(size * 0.98, -size * 0.6, size * 0.88, size * 0.38, 0, size * 0.78);
  ctx.closePath();
  ctx.fill();

  // Subtle curved velvet petal rim highlight
  ctx.strokeStyle = "rgba(255, 238, 240, 0.32)";
  ctx.lineWidth = Math.max(0.55, size * 0.055);
  ctx.beginPath();
  ctx.moveTo(-size * 0.66, -size * 0.34);
  ctx.quadraticCurveTo(-size * 0.18, -size * 0.84, size * 0.45, -size * 0.55);
  ctx.stroke();

  ctx.restore();
}

function drawPearlOrb(ctx, x, y, r, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;

  // Iridescent nacre pearl shading
  const g = ctx.createRadialGradient(-r * 0.3, -r * 0.32, r * 0.08, 0, 0, r);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.32, "#fcf6eb");
  g.addColorStop(0.7, "#dceeed");
  g.addColorStop(0.9, "#c7d4df");
  g.addColorStop(1, "rgba(180, 206, 214, 0.72)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // Subtle rose-champagne nacre tint on right edge
  const tint = ctx.createRadialGradient(r * 0.32, r * 0.34, 0, r * 0.28, r * 0.28, r * 0.85);
  tint.addColorStop(0, "rgba(247, 214, 212, 0.38)");
  tint.addColorStop(1, "rgba(247, 214, 212, 0)");
  ctx.fillStyle = tint;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // Crisp bright pinpoint highlight
  ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
  ctx.beginPath();
  ctx.ellipse(-r * 0.3, -r * 0.32, r * 0.24, r * 0.16, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Draws an organic hand-poured irregular wax seal silhouette path centered at (cx, cy).
 */
function traceOrganicWaxPath(ctx, cx, cy, r) {
  const pts = 16;
  const radii = [1.04, 0.97, 1.05, 0.99, 1.03, 0.96, 1.02, 0.98, 1.06, 0.98, 1.02, 0.95, 1.04, 0.99, 1.03, 0.97];
  const coords = Array.from({ length: pts }, (_, i) => {
    const a = (i / pts) * Math.PI * 2;
    const rr = r * radii[i];
    return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr];
  });
  ctx.beginPath();
  for (let i = 0; i < pts; i++) {
    const cur = coords[i];
    const next = coords[(i + 1) % pts];
    const mx = (cur[0] + next[0]) * 0.5;
    const my = (cur[1] + next[1]) * 0.5;
    if (i === 0) {
      const prev = coords[pts - 1];
      ctx.moveTo((prev[0] + cur[0]) * 0.5, (prev[1] + cur[1]) * 0.5);
    }
    ctx.quadraticCurveTo(cur[0], cur[1], mx, my);
  }
  ctx.closePath();
}

/**
 * Generates deterministic particle collections for a given theme & canvas mode.
 */
export function createThemeScene(themeId, width, height, mode = "poster") {
  const full = mode === "fullscreen";
  const r = rand(
    [...themeId].reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 17) +
      (full ? 777 : 13),
  );
  const scale = full ? Math.max(width, height) / 920 : Math.min(width, height) / 220;

  switch (themeId) {
    case "Butterflies": {
      const count = full ? 26 : 9;
      const items = Array.from({ length: count }, (_, i) => {
        const ang = (i / count) * Math.PI * 2 + (r() - 0.5) * 0.5;
        return {
          baseX: full ? width * 0.5 + (r() - 0.5) * width * 0.22 : width * (0.14 + r() * 0.72),
          baseY: full ? height * 0.52 + (r() - 0.5) * height * 0.18 : height * (0.18 + r() * 0.66),
          dirX: Math.cos(ang),
          dirY: Math.sin(ang) - 0.25,
          speed: (full ? 240 : 28) * (0.65 + r() * 0.75),
          size: (full ? 15 + r() * 14 : 7 + r() * 6.5) * Math.max(0.75, scale),
          phase: r() * Math.PI * 2,
          flapSpeed: 9 + r() * 5,
          hue: i % 2 === 0 ? "cyan" : "sapphire",
        };
      });
      const stars = Array.from({ length: full ? 64 : 26 }, () => ({
        x: r() * width,
        y: r() * height,
        r: (0.8 + r() * 2.2) * (full ? 1.2 : 0.9),
        phase: r() * Math.PI * 2,
      }));
      return { items, stars };
    }

    case "Sakura": {
      const count = full ? 82 : 34;
      const colors = ["#ffd7e4", "#f8afc8", "#f38bb0", "#fff0f6", "#e8709b"];
      const items = Array.from({ length: count }, (_, i) => {
        const theta = (i / count) * Math.PI * 2;
        // Parametric heart curve centered cleanly on canvas
        const hx = 16 * Math.pow(Math.sin(theta), 3);
        const hy = -(
          13 * Math.cos(theta) -
          5 * Math.cos(2 * theta) -
          2 * Math.cos(3 * theta) -
          Math.cos(4 * theta)
        );
        const heartScale = (full ? Math.min(width, height) * 0.0155 : Math.min(width, height) * 0.022);
        return {
          startX: width * (0.05 + r() * 0.9),
          startY: height * (0.05 + r() * 0.9),
          heartX: width * 0.5 + hx * heartScale + (r() - 0.5) * 10,
          heartY: height * 0.48 + hy * heartScale + (r() - 0.5) * 10,
          burstX: width * 0.5 + hx * heartScale * 3.4 + (r() - 0.5) * 120,
          burstY: height * 0.48 + hy * heartScale * 3.4 + (r() - 0.5) * 120,
          size: (full ? 7 + r() * 7 : 4.2 + r() * 3.8),
          rot: r() * Math.PI * 2,
          rotSpeed: (r() - 0.5) * 2.8,
          phase: r() * Math.PI * 2,
          color: colors[i % colors.length],
        };
      });
      const bokeh = Array.from({ length: full ? 16 : 8 }, () => ({
        x: r() * width,
        y: r() * height,
        r: (full ? 38 + r() * 76 : 16 + r() * 28),
        phase: r() * Math.PI * 2,
      }));
      return { items, bokeh };
    }

    case "Fireworks": {
      const palettes = [
        ["#ffe082", "#ffb74d", "#fff8dc"],
        ["#ff8ba7", "#ff4f7b", "#ffd6e0"],
        ["#7fd4ff", "#4aa3ff", "#ddf4ff"],
        ["#d49eff", "#a963ff", "#f3e2ff"],
      ];
      const burstCount = full ? 8 : 4;
      const bursts = Array.from({ length: burstCount }, (_, bi) => {
        const pal = palettes[bi % palettes.length];
        const posterCoords = [
          [0.27, 0.36],
          [0.72, 0.3],
          [0.52, 0.56],
          [0.78, 0.66],
        ];
        const cx = full
          ? width * (0.16 + ((bi * 0.24) % 0.7))
          : width * posterCoords[bi % posterCoords.length][0];
        const cy = full
          ? height * (0.2 + (bi % 3) * 0.16)
          : height * posterCoords[bi % posterCoords.length][1];
        const sparkCount = full ? 38 : 22;
        const sparks = Array.from({ length: sparkCount }, (_, si) => {
          const ang = (si / sparkCount) * Math.PI * 2 + (r() - 0.5) * 0.14;
          const ring = si % 3 === 0 ? 0.58 : 1.0;
          return {
            ang,
            spd: (full ? 140 + r() * 95 : 36 + r() * 26) * ring,
            color: pal[si % pal.length],
            size: full ? 2.0 + r() * 2.1 : 1.2 + r() * 1.1,
          };
        });
        return {
          cx,
          cy,
          startDelay: full ? bi * 0.09 : 0.2 + bi * 0.14,
          color: pal[0],
          sparks,
        };
      });
      return { bursts };
    }

    case "Autumn": {
      const mapleColors = ["#b82824", "#d64526", "#e46b28", "#9e1f27"];
      const ginkgoColors = ["#eab938", "#f4ce54", "#d99e24"];
      const count = full ? 52 : 20;
      const items = Array.from({ length: count }, (_, i) => ({
        x: r() * width,
        y: r() * height,
        vx: (full ? 52 : 18) + r() * (full ? 42 : 14),
        vy: (full ? 48 : 16) + r() * (full ? 40 : 12),
        size: full ? 11 + r() * 13 : 5.5 + r() * 5.8,
        rot: r() * Math.PI * 2,
        rotSpd: (r() - 0.5) * 2.2,
        phase: r() * Math.PI * 2,
        isGinkgo: i % 2 === 1,
        color:
          i % 2 === 1
            ? ginkgoColors[i % ginkgoColors.length]
            : mapleColors[i % mapleColors.length],
      }));
      const bokeh = Array.from({ length: full ? 14 : 7 }, () => ({
        x: r() * width,
        y: r() * height,
        r: full ? 45 + r() * 85 : 18 + r() * 32,
      }));
      return { items, bokeh };
    }

    case "Snow": {
      const count = full ? 68 : 34;
      const items = Array.from({ length: count }, (_, i) => ({
        x: r() * width,
        y: r() * height,
        r: (i % 2 === 0 ? (full ? 9.5 + r() * 9 : 5.5 + r() * 5) : (full ? 2.4 + r() * 4 : 1.4 + r() * 2.1)),
        vy: (full ? 34 : 14) + r() * (full ? 48 : 16),
        swayAmp: (full ? 22 : 8) + r() * (full ? 24 : 8),
        phase: r() * Math.PI * 2,
        rotSpd: (r() - 0.5) * 1.3,
        isCrystal: i % 2 === 0,
      }));
      return { items };
    }

    case "Aurora": {
      const stars = Array.from({ length: full ? 90 : 34 }, () => ({
        x: r() * width,
        y: r() * height * 0.88,
        r: full ? 0.8 + r() * 2.2 : 0.6 + r() * 1.5,
        phase: r() * Math.PI * 2,
      }));
      return { stars };
    }

    case "Lanterns": {
      const count = full ? 20 : 8;
      const items = Array.from({ length: count }, (_, i) => {
        const depth = 0.42 + (i / count) * 0.72;
        return {
          x: width * (0.08 + r() * 0.84),
          y: height * (0.14 + r() * 0.84),
          s: (full ? 24 : 10.5) * depth,
          vy: (full ? 36 : 14) * depth,
          phase: r() * Math.PI * 2,
          depth,
        };
      });
      const embers = Array.from({ length: full ? 42 : 16 }, () => ({
        x: r() * width,
        y: r() * height,
        r: full ? 1.2 + r() * 2.2 : 0.8 + r() * 1.3,
        vy: (full ? 45 : 18) + r() * 22,
        phase: r() * Math.PI * 2,
      }));
      return { items, embers };
    }

    case "Wildflowers": {
      const colors = ["#f2967a", "#efbe3e", "#ea88a8", "#b290de", "#f9c79b"];
      const count = full ? 60 : 30;
      const items = Array.from({ length: count }, (_, i) => ({
        x: r() * width,
        y: r() * height,
        vx: (full ? 65 : 22) + r() * (full ? 48 : 16),
        vy: (full ? -16 : -6) + (r() - 0.4) * (full ? 36 : 12),
        r: full ? 7 + r() * 8 : 4.5 + r() * 4.4,
        rot: r() * Math.PI * 2,
        rotSpd: (r() - 0.5) * 2.6,
        phase: r() * Math.PI * 2,
        isBlossom: i % 2 === 0,
        color: colors[i % colors.length],
      }));
      return { items };
    }

    case "SoapBubbles": {
      const count = full ? 34 : 14;
      const bubbles = Array.from({ length: count }, (_, i) => ({
        x: width * (0.08 + r() * 0.84),
        y: height * (0.1 + r() * 0.9),
        r: (full ? 16 + r() * 34 : 7 + r() * 14.5) * Math.max(0.8, Math.min(1.2, scale)),
        vy: (full ? 46 : 16) + r() * (full ? 44 : 15),
        swayAmp: (full ? 24 : 8) + r() * (full ? 20 : 7),
        phase: r() * Math.PI * 2,
        popCycle: 0.45 + (i % 5) * 0.14,
        canPop: i % 3 === 0,
      }));
      const prisms = Array.from({ length: full ? 26 : 12 }, () => ({
        x: r() * width,
        y: r() * height,
        r: full ? 3 + r() * 5 : 1.8 + r() * 2.6,
        phase: r() * Math.PI * 2,
        color: ["#ffbdd8", "#ffe7a3", "#a9ecff", "#d4bfff"][Math.floor(r() * 4)],
      }));
      return { bubbles, prisms };
    }

    case "Fireflies": {
      const count = full ? 42 : 18;
      const flies = Array.from({ length: count }, (_, i) => ({
        x: width * (0.06 + r() * 0.88),
        y: height * (0.14 + r() * 0.72),
        r: full ? 2.2 + r() * 3.4 : 1.4 + r() * 2,
        ampX: (full ? 34 : 14) + r() * (full ? 36 : 12),
        ampY: (full ? 22 : 10) + r() * (full ? 26 : 9),
        spdX: 0.45 + r() * 0.65,
        spdY: 0.55 + r() * 0.7,
        phase: r() * Math.PI * 2,
        blinkSpd: 1.5 + r() * 2.4,
        warm: i % 3 !== 0,
      }));
      const blades = Array.from({ length: full ? 36 : 18 }, (_, i) => ({
        x: (i / (full ? 35 : 17)) * width + (r() - 0.5) * 14,
        h: height * (0.16 + r() * 0.22),
        lean: (r() - 0.5) * 0.36,
        phase: r() * Math.PI * 2,
        hasSeed: i % 3 === 0,
      }));
      return { flies, blades };
    }

    case "PastelConfetti": {
      const palette = [
        "#f2a6bc",
        "#f6d27a",
        "#9fd4e8",
        "#c5aee8",
        "#a8d9ba",
        "#f7bda0",
        "#e0b768",
      ];
      const count = full ? 84 : 36;
      const pieces = Array.from({ length: count }, (_, i) => ({
        x: r() * width,
        y: r() * height,
        vx: (r() - 0.5) * (full ? 38 : 12),
        vy: (full ? 76 : 24) + r() * (full ? 74 : 22),
        w: full ? 7 + r() * 7 : 3.8 + r() * 3.8,
        h: full ? 4.5 + r() * 5.5 : 2.5 + r() * 3.2,
        rot: r() * Math.PI * 2,
        rotSpd: (r() - 0.5) * 4.2,
        tumbleSpd: 2.8 + r() * 3.6,
        phase: r() * Math.PI * 2,
        color: palette[i % palette.length],
        shape: i % 5 === 0 ? "ribbon" : i % 3 === 0 ? "diamond" : "rect",
      }));
      const streamers = Array.from({ length: full ? 10 : 5 }, (_, i) => ({
        x: width * (0.1 + (i / (full ? 9 : 4)) * 0.8),
        y: r() * height,
        vy: (full ? 58 : 20) + r() * 24,
        len: full ? 48 + r() * 34 : 22 + r() * 14,
        amp: full ? 9 + r() * 6 : 4 + r() * 3,
        phase: r() * Math.PI * 2,
        color: palette[(i * 2) % palette.length],
      }));
      return { pieces, streamers };
    }

    case "OceanPearl": {
      const pearls = Array.from({ length: full ? 26 : 11 }, (_, i) => ({
        x: width * (0.06 + r() * 0.88),
        y: height * (0.08 + r() * 0.9),
        r: full ? 6 + r() * 10 : 3.5 + r() * 5.5,
        vy: (full ? 36 : 13) + r() * (full ? 34 : 12),
        sway: (full ? 16 : 6) + r() * (full ? 16 : 5),
        phase: r() * Math.PI * 2,
        isPearl: i % 2 === 0,
      }));
      const bubbles = Array.from({ length: full ? 42 : 18 }, () => ({
        x: r() * width,
        y: r() * height,
        r: full ? 1.5 + r() * 3.5 : 1 + r() * 2.2,
        vy: (full ? 48 : 18) + r() * (full ? 38 : 14),
        phase: r() * Math.PI * 2,
      }));
      return { pearls, bubbles };
    }

    case "RosePetals": {
      const shades = [
        ["#c63552", "#8e1933"],
        ["#df6983", "#a8334e"],
        ["#f1a4b6", "#c96e84"],
        ["#fbe9e4", "#ddb8b0"],
        ["#b02442", "#751228"],
      ];
      const count = full ? 56 : 24;
      const petals = Array.from({ length: count }, (_, i) => {
        const pair = shades[i % shades.length];
        return {
          x: r() * width,
          y: r() * height,
          vx: (full ? 36 : 12) + r() * (full ? 34 : 12),
          vy: (full ? 52 : 18) + r() * (full ? 46 : 16),
          size: full ? 11 + r() * 13 : 5.5 + r() * 6,
          rot: r() * Math.PI * 2,
          rotSpd: (r() - 0.5) * 2.5,
          tiltSpd: 1.5 + r() * 2.1,
          phase: r() * Math.PI * 2,
          color: pair[0],
          shade: pair[1],
        };
      });
      const bokeh = Array.from({ length: full ? 16 : 8 }, () => ({
        x: r() * width,
        y: r() * height,
        r: full ? 34 + r() * 72 : 14 + r() * 26,
        phase: r() * Math.PI * 2,
      }));
      return { petals, bokeh };
    }

    case "CosmicStardust": {
      const dustCount = full ? 96 : 42;
      const dust = Array.from({ length: dustCount }, (_, i) => ({
        angle: (i / dustCount) * Math.PI * 4 + r() * 0.4,
        radius: (0.08 + Math.pow(r(), 0.72) * 0.54) * Math.min(width, height),
        size: full ? 1.4 + r() * 3.4 : 0.9 + r() * 2.1,
        speed: 0.28 + r() * 0.45,
        phase: r() * Math.PI * 2,
        warm: i % 4 !== 0,
      }));
      const nodes = Array.from({ length: full ? 16 : 9 }, (_, i) => {
        const ang = (i / (full ? 16 : 9)) * Math.PI * 2 + 0.3;
        const rad = (0.24 + (i % 3) * 0.12) * Math.min(width, height);
        return {
          x: width * 0.5 + Math.cos(ang) * rad * (width / Math.max(width, height) * 1.1),
          y: height * 0.5 + Math.sin(ang) * rad,
          r: full ? 2.4 + (i % 3) * 1.2 : 1.5 + (i % 2) * 0.8,
          phase: r() * Math.PI * 2,
        };
      });
      return { dust, nodes };
    }

    case "Classic":
    case "Instant":
    default: {
      const motes = Array.from({ length: full ? 56 : 22 }, () => ({
        x: r() * width,
        y: r() * height,
        r: full ? 1.4 + r() * 3.2 : 0.9 + r() * 1.9,
        phase: r() * Math.PI * 2,
        vy: (full ? 28 : 8) + r() * 16,
        vx: (r() - 0.5) * (full ? 34 : 6),
        isLeaf: r() > 0.45,
      }));
      const paperGrain = Array.from({ length: full ? 0 : 120 }, () => ({
        x: r() * width,
        y: r() * height,
        a: 0.025 + r() * 0.045,
        dark: r() > 0.5,
      }));
      return { motes, paperGrain };
    }
  }
}

/**
 * Renders one crisp 60fps frame for the selected theme.
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} themeId
 * @param {object} scene - Created via createThemeScene
 * @param {number} width
 * @param {number} height
 * @param {number} elapsedSec - Continuous time in seconds
 * @param {number} progress - 0..1 normalized playback progress in fullscreen mode
 * @param {"poster"|"fullscreen"} mode
 */
export function renderThemeFrame(
  ctx,
  themeId,
  scene,
  width,
  height,
  elapsedSec,
  progress = 0.5,
  mode = "poster",
) {
  const full = mode === "fullscreen";
  ctx.clearRect(0, 0, width, height);

  // Fullscreen graceful entrance & parting fade envelope
  const masterAlpha = full
    ? progress < 0.14
      ? progress / 0.14
      : progress > 0.8
        ? Math.max(0, (1 - progress) / 0.2)
        : 1
    : 1;

  ctx.save();
  ctx.globalAlpha = masterAlpha;

  switch (themeId) {
    case "Butterflies": {
      const bg = ctx.createLinearGradient(0, 0, width * 0.4, height);
      bg.addColorStop(0, "#080d24");
      bg.addColorStop(0.52, "#13204a");
      bg.addColorStop(1, "#1e3264");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Soft silvery moonlight halo
      drawGlowOrb(
        ctx,
        width * 0.78,
        height * 0.22,
        Math.min(width, height) * 0.56,
        "rgba(176, 224, 255, 0.28)",
        "rgba(60, 110, 210, 0)",
      );

      // Twinkling stars
      for (const s of scene.stars) {
        const tw = 0.35 + 0.65 * Math.abs(Math.sin(elapsedSec * 1.9 + s.phase));
        drawStarSpark(ctx, s.x, s.y, s.r * (0.8 + tw * 0.5), tw * 0.9, "#d9f3ff");
      }

      // Luminous sapphire & cyan butterflies + stardust trails
      for (const b of scene.items) {
        const t = full ? progress * 2.1 : elapsedSec;
        const x = full
          ? b.baseX + b.dirX * b.speed * t + Math.sin(t * 3 + b.phase) * 28
          : b.baseX + Math.sin(t * 0.9 + b.phase) * 14;
        const y = full
          ? b.baseY + b.dirY * b.speed * t + Math.cos(t * 2.4 + b.phase) * 18
          : b.baseY + Math.cos(t * 1.1 + b.phase) * 10;

        // Stardust trail behind butterfly
        for (let k = 1; k <= 3; k++) {
          const tx = x - b.dirX * k * (full ? 16 : 6);
          const ty = y - b.dirY * k * (full ? 14 : 5);
          drawStarSpark(
            ctx,
            tx,
            ty,
            b.size * (0.28 - k * 0.05),
            (0.65 - k * 0.16) * (0.6 + 0.4 * Math.sin(elapsedSec * 5 + b.phase + k)),
            b.hue === "cyan" ? "#aef6ff" : "#d8e6ff",
          );
        }

        const heading = Math.atan2(b.dirY, b.dirX) + Math.PI * 0.5 + Math.sin(t * 2 + b.phase) * 0.22;
        drawButterfly(
          ctx,
          x,
          y,
          b.size,
          heading,
          elapsedSec * b.flapSpeed + b.phase,
          b.hue,
          0.95,
        );
      }
      break;
    }

    case "Sakura": {
      const bg = ctx.createLinearGradient(0, 0, width, height);
      bg.addColorStop(0, "#381628");
      bg.addColorStop(0.45, "#743050");
      bg.addColorStop(0.85, "#c97494");
      bg.addColorStop(1, "#f2c1d2");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Soft rose bokeh orbs
      for (const b of scene.bokeh) {
        const bx = b.x + Math.sin(elapsedSec * 0.4 + b.phase) * 10;
        const by = b.y + Math.cos(elapsedSec * 0.35 + b.phase) * 8;
        drawGlowOrb(ctx, bx, by, b.r, "rgba(255, 224, 236, 0.24)", "rgba(255, 180, 206, 0)");
      }

      // Luminous rose heart glow at center
      const heartGlow = full
        ? progress < 0.65
          ? Math.min(1, progress / 0.55)
          : Math.max(0, (1 - progress) / 0.35)
        : 0.72 + 0.2 * Math.sin(elapsedSec * 1.8);
      drawGlowOrb(
        ctx,
        width * 0.5,
        height * 0.48,
        Math.min(width, height) * 0.42,
        `rgba(255, 205, 224, ${(0.34 * heartGlow).toFixed(2)})`,
        "rgba(255, 140, 180, 0)",
      );

      // Petals swirling into a floating heart silhouette then gently bursting outward
      for (const p of scene.items) {
        let x, y, alpha = 0.94;
        if (full) {
          if (progress < 0.62) {
            const ease = 1 - Math.pow(1 - progress / 0.62, 3);
            const swirl = (1 - ease) * 1.6;
            const dx = p.startX - p.heartX;
            const dy = p.startY - p.heartY;
            x = p.heartX + dx * (1 - ease) * Math.cos(swirl) - dy * (1 - ease) * Math.sin(swirl);
            y = p.heartY + dy * (1 - ease) * Math.cos(swirl) + dx * (1 - ease) * Math.sin(swirl);
          } else {
            const bT = Math.min(1, (progress - 0.62) / 0.38);
            const easeOut = bT * bT;
            x = p.heartX + (p.burstX - p.heartX) * easeOut;
            y = p.heartY + (p.burstY - p.heartY) * easeOut;
            alpha = Math.max(0, 1 - bT * 0.9);
          }
        } else {
          // Poster mode: living luminous sakura heart gently breathing & fluttering
          const breathe = 1 + 0.045 * Math.sin(elapsedSec * 1.8 + p.phase);
          x = width * 0.5 + (p.heartX - width * 0.5) * breathe + Math.sin(elapsedSec * 1.3 + p.phase) * 3.5;
          y = height * 0.48 + (p.heartY - height * 0.48) * breathe + Math.cos(elapsedSec * 1.1 + p.phase) * 3.5;
        }
        drawSakuraPetal(
          ctx,
          x,
          y,
          p.size,
          p.rot + elapsedSec * p.rotSpeed,
          elapsedSec * 1.6 + p.phase,
          p.color,
          alpha,
        );
      }
      break;
    }

    case "Fireworks": {
      const bg = ctx.createLinearGradient(0, 0, 0, height);
      bg.addColorStop(0, "#0b0f26");
      bg.addColorStop(0.62, "#1c1940");
      bg.addColorStop(1, "#372149");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      for (const b of scene.bursts) {
        const cycle = full
          ? Math.max(0, (progress - b.startDelay) / (1 - b.startDelay * 0.65))
          : ((elapsedSec * 0.52 + b.startDelay) % 1);
        const launchEnd = 0.24;
        if (cycle <= 0) continue;

        if (cycle < launchEnd) {
          // Rising sparkling rocket trail
          const u = cycle / launchEnd;
          const easeU = 1 - Math.pow(1 - u, 2);
          const ry = height * 0.96 - (height * 0.96 - b.cy) * easeU;
          ctx.strokeStyle = "rgba(255, 224, 152, 0.78)";
          ctx.lineWidth = full ? 2.2 : 1.3;
          ctx.beginPath();
          ctx.moveTo(b.cx, Math.min(height, ry + (full ? 42 : 18)));
          ctx.lineTo(b.cx, ry);
          ctx.stroke();
          drawStarSpark(ctx, b.cx, ry, full ? 5 : 3, 1, "#fff6d6");
        } else {
          // Radial colorful firework burst with shimmering falling sparks
          const u = Math.min(1, (cycle - launchEnd) / (1 - launchEnd));
          const ease = 1 - Math.pow(1 - u, 2.6);
          const fade = Math.max(0, 1 - Math.pow(u, 1.8));
          const gravity = full ? 82 : 22;

          drawGlowOrb(
            ctx,
            b.cx,
            b.cy,
            (full ? 96 : 38) * (0.4 + ease * 0.8),
            `rgba(255, 232, 180, ${(fade * 0.32).toFixed(2)})`,
            "rgba(255, 180, 120, 0)",
          );

          for (const sp of b.sparks) {
            const dist = sp.spd * ease;
            const prevDist = sp.spd * Math.max(0, ease - 0.16);
            const sx = b.cx + Math.cos(sp.ang) * dist;
            const sy = b.cy + Math.sin(sp.ang) * dist + gravity * u * u;
            const px = b.cx + Math.cos(sp.ang) * prevDist;
            const py = b.cy + Math.sin(sp.ang) * prevDist + gravity * Math.max(0, u - 0.12) ** 2;

            ctx.strokeStyle = sp.color;
            ctx.globalAlpha = fade * masterAlpha;
            ctx.lineWidth = sp.size;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(sx, sy);
            ctx.stroke();

            if (fade > 0.2) {
              ctx.fillStyle = "#fffdf4";
              ctx.beginPath();
              ctx.arc(sx, sy, sp.size * 0.65, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          ctx.globalAlpha = masterAlpha;
        }
      }
      break;
    }

    case "Autumn": {
      const bg = ctx.createLinearGradient(0, 0, width, height);
      bg.addColorStop(0, "#461b16");
      bg.addColorStop(0.42, "#8e3e22");
      bg.addColorStop(0.82, "#d88a3e");
      bg.addColorStop(1, "#f7ce7d");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      for (const b of scene.bokeh) {
        drawGlowOrb(ctx, b.x, b.y, b.r, "rgba(255, 224, 152, 0.26)", "rgba(255, 174, 82, 0)");
      }

      for (const l of scene.items) {
        const x = ((l.x + elapsedSec * l.vx + Math.sin(elapsedSec * 1.4 + l.phase) * 18) % (width + 60) + (width + 60)) % (width + 60) - 30;
        const y = ((l.y + elapsedSec * l.vy) % (height + 60) + (height + 60)) % (height + 60) - 30;
        if (l.isGinkgo) {
          drawGinkgoLeaf(ctx, x, y, l.size, l.rot + elapsedSec * l.rotSpd, elapsedSec * 1.5 + l.phase, l.color, 0.94);
        } else {
          drawMapleLeaf(ctx, x, y, l.size, l.rot + elapsedSec * l.rotSpd, elapsedSec * 1.3 + l.phase, l.color, "#f8be7c", 0.94);
        }
      }
      break;
    }

    case "Snow": {
      const bg = ctx.createLinearGradient(0, 0, width * 0.3, height);
      bg.addColorStop(0, "#102642");
      bg.addColorStop(0.48, "#264e78");
      bg.addColorStop(0.85, "#6797c2");
      bg.addColorStop(1, "#bed8ee");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      drawGlowOrb(ctx, width * 0.5, height * 0.16, Math.min(width, height) * 0.6, "rgba(225, 245, 255, 0.3)", "rgba(140, 195, 245, 0)");

      for (const f of scene.items) {
        const y = ((f.y + elapsedSec * f.vy) % (height + 40) + (height + 40)) % (height + 40) - 20;
        const x = f.x + Math.sin(elapsedSec * 1.15 + f.phase) * f.swayAmp;
        if (f.isCrystal) {
          drawSnowflake(ctx, x, y, f.r, elapsedSec * f.rotSpd + f.phase, 0.92);
        } else {
          drawGlowOrb(ctx, x, y, f.r * 2.2, "rgba(244, 252, 255, 0.85)", "rgba(200, 232, 255, 0)");
        }
      }
      break;
    }

    case "Aurora": {
      const bg = ctx.createLinearGradient(0, 0, 0, height);
      bg.addColorStop(0, "#050b1c");
      bg.addColorStop(0.55, "#0d1f3c");
      bg.addColorStop(1, "#18304d");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      for (const s of scene.stars) {
        const tw = 0.3 + 0.7 * Math.abs(Math.sin(elapsedSec * 1.7 + s.phase));
        drawStarSpark(ctx, s.x, s.y, s.r, tw * 0.92, "#e8f4ff");
      }

      // Flowing luminous aurora borealis curtains
      const ribbons = [
        { yBase: height * 0.34, amp: height * 0.08, c1: "rgba(56, 242, 184, 0.34)", c2: "rgba(56, 242, 184, 0)", spd: 0.7, ph: 0 },
        { yBase: height * 0.44, amp: height * 0.1, c1: "rgba(108, 134, 255, 0.3)", c2: "rgba(108, 134, 255, 0)", spd: 0.55, ph: 1.8 },
        { yBase: height * 0.28, amp: height * 0.07, c1: "rgba(224, 114, 235, 0.24)", c2: "rgba(224, 114, 235, 0)", spd: 0.85, ph: 3.4 },
      ];
      for (const rb of ribbons) {
        const bandH = height * 0.34;
        const g = ctx.createLinearGradient(0, rb.yBase - bandH * 0.5, 0, rb.yBase + bandH * 0.7);
        g.addColorStop(0, rb.c2);
        g.addColorStop(0.45, rb.c1);
        g.addColorStop(1, rb.c2);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(0, rb.yBase + bandH);
        const steps = 26;
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const x = u * width;
          const y =
            rb.yBase +
            Math.sin(u * 4.5 + elapsedSec * rb.spd + rb.ph) * rb.amp +
            Math.cos(u * 8.2 - elapsedSec * rb.spd * 0.7) * (rb.amp * 0.35);
          ctx.lineTo(x, y - bandH * 0.45);
        }
        ctx.lineTo(width, rb.yBase + bandH);
        ctx.closePath();
        ctx.fill();
      }

      // Luminous shooting comet streaking gracefully across the sky
      const cometU = full ? Math.min(1, progress * 1.25) : ((elapsedSec * 0.35 + 0.32) % 1.2);
      if (cometU <= 1.05) {
        const cx = width * (0.08 + cometU * 0.86);
        const cy = height * (0.22 + cometU * 0.26 - Math.sin(cometU * Math.PI) * 0.08);
        const tailLen = full ? width * 0.24 : width * 0.34;
        const tg = ctx.createLinearGradient(cx, cy, cx - tailLen, cy - tailLen * 0.24);
        tg.addColorStop(0, "rgba(255, 252, 234, 0.96)");
        tg.addColorStop(0.35, "rgba(164, 240, 255, 0.56)");
        tg.addColorStop(1, "rgba(120, 180, 255, 0)");
        ctx.strokeStyle = tg;
        ctx.lineWidth = full ? 4.5 : 2.4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx - tailLen, cy - tailLen * 0.24);
        ctx.stroke();
        drawStarSpark(ctx, cx, cy, full ? 12 : 6, 1, "#fffef4");
      }
      break;
    }

    case "Lanterns": {
      const bg = ctx.createLinearGradient(0, 0, 0, height);
      bg.addColorStop(0, "#12112a");
      bg.addColorStop(0.48, "#2d1d3c");
      bg.addColorStop(0.84, "#673241");
      bg.addColorStop(1, "#a75438");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Rising warm golden ember sparks
      for (const em of scene.embers) {
        const ey = ((em.y - elapsedSec * em.vy) % (height + 20) + (height + 20)) % (height + 20) - 10;
        const ex = em.x + Math.sin(elapsedSec * 1.8 + em.phase) * 10;
        drawStarSpark(ctx, ex, ey, em.r, 0.55 + 0.45 * Math.sin(elapsedSec * 4 + em.phase), "#ffd98c");
      }

      // Layered glowing paper sky lanterns floating gently upward
      for (const lt of scene.items) {
        const span = height + lt.s * 3.2;
        const ly = ((lt.y - elapsedSec * lt.vy) % span + span) % span - lt.s * 1.6;
        const lx = lt.x + Math.sin(elapsedSec * 0.85 + lt.phase) * (full ? 18 : 7);
        const sway = Math.sin(elapsedSec * 1.1 + lt.phase) * 0.08;
        const pulse = 0.5 + 0.5 * Math.sin(elapsedSec * 3.4 + lt.phase);
        drawLantern(ctx, lx, ly, lt.s, sway, pulse, 0.72 + lt.depth * 0.26);
      }
      break;
    }

    case "Wildflowers": {
      const bg = ctx.createLinearGradient(0, 0, width, height);
      bg.addColorStop(0, "#fff5db");
      bg.addColorStop(0.36, "#fde2cb");
      bg.addColorStop(0.72, "#f8d4df");
      bg.addColorStop(1, "#e7dbf6");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Soft warm diagonal golden sunbeams
      ctx.save();
      for (let i = 0; i < 3; i++) {
        const bx = width * (0.14 + i * 0.32) + Math.sin(elapsedSec * 0.5 + i) * 12;
        const g = ctx.createLinearGradient(bx, 0, bx + width * 0.22, height);
        g.addColorStop(0, "rgba(255, 246, 206, 0.42)");
        g.addColorStop(1, "rgba(255, 246, 206, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(bx - width * 0.08, 0);
        ctx.lineTo(bx + width * 0.14, 0);
        ctx.lineTo(bx + width * 0.34, height);
        ctx.lineTo(bx + width * 0.06, height);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      for (const wf of scene.items) {
        const x = ((wf.x + elapsedSec * wf.vx) % (width + 48) + (width + 48)) % (width + 48) - 24;
        const y =
          ((wf.y + elapsedSec * wf.vy + Math.sin(elapsedSec * 1.6 + wf.phase) * 14) % (height + 48) +
            (height + 48)) %
            (height + 48) -
          24;
        drawWildflowerPetal(
          ctx,
          x,
          y,
          wf.r,
          wf.rot + elapsedSec * wf.rotSpd,
          wf.color,
          wf.isBlossom,
          0.92,
        );
      }
      break;
    }

    case "SoapBubbles": {
      const bg = ctx.createLinearGradient(0, 0, width * 0.5, height);
      bg.addColorStop(0, "#e2f3fb");
      bg.addColorStop(0.42, "#f4eef8");
      bg.addColorStop(0.78, "#fdf3e8");
      bg.addColorStop(1, "#f9e7dc");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Soft sunlit cream-sky prismatic radiance
      drawGlowOrb(ctx, width * 0.24, height * 0.2, Math.min(width, height) * 0.56, "rgba(255, 250, 224, 0.62)", "rgba(255, 250, 224, 0)");
      drawGlowOrb(ctx, width * 0.8, height * 0.72, Math.min(width, height) * 0.48, "rgba(232, 206, 255, 0.34)", "rgba(232, 206, 255, 0)");

      // Twinkling prismatic sparkles
      for (const sp of scene.prisms) {
        const tw = 0.25 + 0.75 * Math.abs(Math.sin(elapsedSec * 2.6 + sp.phase));
        drawStarSpark(ctx, sp.x, sp.y, sp.r * (0.8 + tw * 0.55), tw * 0.88, sp.color);
      }

      // Iridescent floating soap bubbles with gentle popping prism bursts
      for (const b of scene.bubbles) {
        const span = height + b.r * 3;
        const y = ((b.y - elapsedSec * b.vy) % span + span) % span - b.r * 1.5;
        const x = b.x + Math.sin(elapsedSec * 1.05 + b.phase) * b.swayAmp;

        const popT = b.canPop ? ((elapsedSec * 0.34 + b.popCycle) % 1) : 0;
        if (b.canPop && popT > 0.84) {
          // Prismatic soft pop shimmer
          const u = (popT - 0.84) / 0.16;
          const fade = Math.max(0, 1 - u);
          ctx.save();
          ctx.globalAlpha = fade * masterAlpha;
          ctx.strokeStyle = "rgba(182, 226, 255, 0.85)";
          ctx.lineWidth = Math.max(0.8, b.r * 0.06);
          ctx.beginPath();
          ctx.arc(x, y, b.r * (1 + u * 0.55), 0, Math.PI * 2);
          ctx.stroke();
          for (let k = 0; k < 5; k++) {
            const a = (k / 5) * Math.PI * 2 + b.phase;
            const dist = b.r * (0.85 + u * 0.9);
            drawStarSpark(
              ctx,
              x + Math.cos(a) * dist,
              y + Math.sin(a) * dist,
              Math.max(2, b.r * 0.18),
              fade,
              k % 2 === 0 ? "#ffb6d5" : "#9fe8ff",
            );
          }
          ctx.restore();
        } else {
          drawSoapBubble(ctx, x, y, b.r, b.phase, elapsedSec, 0.94);
        }
      }
      break;
    }

    case "Fireflies": {
      const bg = ctx.createLinearGradient(0, 0, 0, height);
      bg.addColorStop(0, "#0b1622");
      bg.addColorStop(0.45, "#152b31");
      bg.addColorStop(0.82, "#1f3e34");
      bg.addColorStop(1, "#13261f");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Soft misty twilight emerald moonlight glow behind meadow
      drawGlowOrb(ctx, width * 0.54, height * 0.32, Math.min(width, height) * 0.62, "rgba(164, 224, 186, 0.16)", "rgba(32, 68, 56, 0)");

      // Organic pulsing golden-emerald fireflies drifting across twilight air
      for (const f of scene.flies) {
        const x = f.x + Math.sin(elapsedSec * f.spdX + f.phase) * f.ampX;
        const y = f.y + Math.cos(elapsedSec * f.spdY + f.phase * 1.3) * f.ampY - (full ? progress * 36 : 0);
        const pulse = 0.28 + 0.72 * Math.pow(0.5 + 0.5 * Math.sin(elapsedSec * f.blinkSpd + f.phase), 1.4);

        const haloColor = f.warm
          ? `rgba(248, 224, 114, ${(0.56 * pulse).toFixed(2)})`
          : `rgba(154, 242, 166, ${(0.5 * pulse).toFixed(2)})`;
        drawGlowOrb(ctx, x, y, f.r * (full ? 7.5 : 6.2), haloColor, "rgba(140, 215, 110, 0)");

        ctx.fillStyle = f.warm ? "#fff9cf" : "#e8ffdf";
        ctx.globalAlpha = (0.45 + 0.55 * pulse) * masterAlpha;
        ctx.beginPath();
        ctx.arc(x, y, f.r * (0.7 + pulse * 0.45), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = masterAlpha;

      // Soft dark botanical meadow blades & seed stems along lower foreground
      ctx.save();
      ctx.strokeStyle = "#0a1714";
      ctx.fillStyle = "#0a1714";
      for (const b of scene.blades) {
        const sway = Math.sin(elapsedSec * 1.15 + b.phase) * (full ? 12 : 4.5);
        const tipX = b.x + b.lean * b.h + sway;
        const tipY = height - b.h;
        ctx.lineWidth = full ? 2.4 : 1.3;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(b.x, height + 4);
        ctx.quadraticCurveTo(b.x + b.lean * b.h * 0.45 + sway * 0.4, height - b.h * 0.52, tipX, tipY);
        ctx.stroke();
        if (b.hasSeed) {
          ctx.beginPath();
          ctx.ellipse(tipX, tipY, full ? 4.2 : 2.1, full ? 8.5 : 4.2, b.lean * 0.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
      break;
    }

    case "PastelConfetti": {
      const bg = ctx.createLinearGradient(0, 0, width, height);
      bg.addColorStop(0, "#fffaf2");
      bg.addColorStop(0.45, "#fceef2");
      bg.addColorStop(0.8, "#f3effc");
      bg.addColorStop(1, "#eaf5fa");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      drawGlowOrb(ctx, width * 0.5, height * 0.35, Math.min(width, height) * 0.58, "rgba(255, 240, 206, 0.42)", "rgba(255, 240, 206, 0)");

      // Flowing wavy pastel silk streamers
      ctx.save();
      ctx.lineCap = "round";
      for (const st of scene.streamers) {
        const span = height + st.len * 2;
        const sy = ((st.y + elapsedSec * st.vy) % span + span) % span - st.len;
        ctx.strokeStyle = st.color;
        ctx.lineWidth = full ? 3.2 : 1.7;
        ctx.globalAlpha = 0.78 * masterAlpha;
        ctx.beginPath();
        const segs = 10;
        for (let k = 0; k <= segs; k++) {
          const u = k / segs;
          const px = st.x + Math.sin(u * 5.2 + elapsedSec * 3.1 + st.phase) * st.amp;
          const py = sy + u * st.len;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.restore();

      // 3D tumbling pastel & metallic foil confetti pieces
      for (const c of scene.pieces) {
        const spanY = height + 40;
        const spanX = width + 40;
        const y = ((c.y + elapsedSec * c.vy) % spanY + spanY) % spanY - 20;
        const x = ((c.x + elapsedSec * c.vx + Math.sin(elapsedSec * 2 + c.phase) * 14) % spanX + spanX) % spanX - 20;
        const flip = Math.cos(elapsedSec * c.tumbleSpd + c.phase);

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(c.rot + elapsedSec * c.rotSpd);
        ctx.scale(1, Math.max(0.18, Math.abs(flip)));
        ctx.globalAlpha = 0.94 * masterAlpha;
        ctx.fillStyle = c.color;
        if (c.shape === "diamond") {
          ctx.beginPath();
          ctx.moveTo(0, -c.w * 0.65);
          ctx.lineTo(c.w * 0.55, 0);
          ctx.lineTo(0, c.w * 0.65);
          ctx.lineTo(-c.w * 0.55, 0);
          ctx.closePath();
          ctx.fill();
        } else if (c.shape === "ribbon") {
          ctx.fillRect(-c.w * 0.9, -c.h * 0.34, c.w * 1.8, c.h * 0.68);
        } else {
          ctx.fillRect(-c.w * 0.5, -c.h * 0.5, c.w, c.h);
        }
        // Subtle foil flash when catching overhead light
        if (Math.abs(flip) > 0.82) {
          ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
          ctx.fillRect(-c.w * 0.4, -c.h * 0.4, c.w * 0.8, c.h * 0.35);
        }
        ctx.restore();
      }
      break;
    }

    case "OceanPearl": {
      const bg = ctx.createLinearGradient(0, 0, width * 0.25, height);
      bg.addColorStop(0, "#d7f4f4");
      bg.addColorStop(0.32, "#7ccdd3");
      bg.addColorStop(0.72, "#2f859b");
      bg.addColorStop(1, "#184d64");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Luminous diagonal surface sunbeams
      ctx.save();
      for (let i = 0; i < 4; i++) {
        const bx = width * (0.06 + i * 0.26) + Math.sin(elapsedSec * 0.65 + i * 1.3) * 14;
        const g = ctx.createLinearGradient(bx, 0, bx + width * 0.16, height * 0.92);
        g.addColorStop(0, "rgba(255, 250, 224, 0.44)");
        g.addColorStop(0.55, "rgba(182, 246, 244, 0.16)");
        g.addColorStop(1, "rgba(182, 246, 244, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(bx - width * 0.05, 0);
        ctx.lineTo(bx + width * 0.1, 0);
        ctx.lineTo(bx + width * 0.28, height);
        ctx.lineTo(bx + width * 0.03, height);
        ctx.closePath();
        ctx.fill();
      }

      // Soft rippling champagne-aqua water caustic bands
      ctx.strokeStyle = "rgba(248, 244, 218, 0.24)";
      ctx.lineWidth = full ? 2.4 : 1.4;
      for (let row = 0; row < 4; row++) {
        const baseY = height * (0.16 + row * 0.2);
        ctx.beginPath();
        for (let i = 0; i <= 20; i++) {
          const u = i / 20;
          const cx = u * width;
          const cy =
            baseY +
            Math.sin(u * 7.5 + elapsedSec * 1.2 + row * 1.4) * (full ? 12 : 4.5) +
            Math.cos(u * 12 - elapsedSec * 0.9) * (full ? 5 : 2);
          if (i === 0) ctx.moveTo(cx, cy);
          else ctx.lineTo(cx, cy);
        }
        ctx.stroke();
      }
      ctx.restore();

      // Rising fine champagne micro-bubbles
      for (const b of scene.bubbles) {
        const span = height + 24;
        const by = ((b.y - elapsedSec * b.vy) % span + span) % span - 12;
        const bx = b.x + Math.sin(elapsedSec * 1.5 + b.phase) * 7;
        ctx.strokeStyle = "rgba(242, 252, 255, 0.62)";
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(bx, by, b.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Luminous rising iridescent pearl orbs
      for (const p of scene.pearls) {
        const span = height + p.r * 3;
        const py = ((p.y - elapsedSec * p.vy) % span + span) % span - p.r * 1.5;
        const px = p.x + Math.sin(elapsedSec * 1.0 + p.phase) * p.sway;
        drawGlowOrb(ctx, px, py, p.r * 2.4, "rgba(255, 246, 224, 0.34)", "rgba(180, 244, 244, 0)");
        if (p.isPearl) {
          drawPearlOrb(ctx, px, py, p.r, 0.95);
        } else {
          drawSoapBubble(ctx, px, py, p.r * 1.08, p.phase, elapsedSec, 0.84);
        }
      }
      break;
    }

    case "RosePetals": {
      const bg = ctx.createLinearGradient(0, 0, width, height);
      bg.addColorStop(0, "#2f0e1a");
      bg.addColorStop(0.42, "#5f1d32");
      bg.addColorStop(0.78, "#9b405a");
      bg.addColorStop(1, "#d9949f");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Warm flickering candlelight bokeh orbs
      for (const b of scene.bokeh) {
        const pulse = 0.78 + 0.22 * Math.sin(elapsedSec * 2.1 + b.phase);
        drawGlowOrb(
          ctx,
          b.x + Math.sin(elapsedSec * 0.4 + b.phase) * 8,
          b.y + Math.cos(elapsedSec * 0.35 + b.phase) * 6,
          b.r,
          `rgba(255, 214, 166, ${(0.24 * pulse).toFixed(2)})`,
          "rgba(255, 164, 130, 0)",
        );
      }

      // Layered crimson, blush & ivory rose petals tumbling in 3D perspective
      for (const p of scene.petals) {
        const spanX = width + 60;
        const spanY = height + 60;
        const x = ((p.x + elapsedSec * p.vx + Math.sin(elapsedSec * 1.35 + p.phase) * 20) % spanX + spanX) % spanX - 30;
        const y = ((p.y + elapsedSec * p.vy) % spanY + spanY) % spanY - 30;
        drawRosePetal(
          ctx,
          x,
          y,
          p.size,
          p.rot + elapsedSec * p.rotSpd,
          elapsedSec * p.tiltSpd + p.phase,
          p.color,
          p.shade,
          0.95,
        );
      }
      break;
    }

    case "CosmicStardust": {
      const bg = ctx.createLinearGradient(0, 0, width * 0.6, height);
      bg.addColorStop(0, "#0b0b1d");
      bg.addColorStop(0.5, "#191532");
      bg.addColorStop(0.85, "#2b1d39");
      bg.addColorStop(1, "#3c2638");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Warm golden cosmic nebula center glow
      drawGlowOrb(ctx, width * 0.5, height * 0.5, Math.min(width, height) * 0.58, "rgba(234, 190, 114, 0.24)", "rgba(110, 74, 136, 0)");

      // Fine champagne-gold constellation lines connecting luminous star nodes
      const cx = width * 0.5;
      const cy = height * 0.5;
      const expand = full ? 1 + progress * 0.35 : 1 + 0.03 * Math.sin(elapsedSec * 1.1);
      ctx.save();
      ctx.strokeStyle = "rgba(242, 212, 148, 0.34)";
      ctx.lineWidth = full ? 1.1 : 0.75;
      for (let i = 0; i < scene.nodes.length; i++) {
        const a = scene.nodes[i];
        const b = scene.nodes[(i + 1) % scene.nodes.length];
        const ax = cx + (a.x - cx) * expand;
        const ay = cy + (a.y - cy) * expand;
        const bx = cx + (b.x - cx) * expand;
        const by = cy + (b.y - cy) * expand;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
        if (i % 3 === 0) {
          const c = scene.nodes[(i + 3) % scene.nodes.length];
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(cx + (c.x - cx) * expand, cy + (c.y - cy) * expand);
          ctx.stroke();
        }
      }
      ctx.restore();

      for (const n of scene.nodes) {
        const nx = cx + (n.x - cx) * expand;
        const ny = cy + (n.y - cy) * expand;
        const tw = 0.55 + 0.45 * Math.sin(elapsedSec * 2.4 + n.phase);
        drawGlowOrb(ctx, nx, ny, n.r * 5, "rgba(255, 224, 152, 0.36)", "rgba(255, 224, 152, 0)");
        drawStarSpark(ctx, nx, ny, n.r * 2.2, tw, "#fff6da");
      }

      // Swirling outward champagne-gold starlight dust
      for (const d of scene.dust) {
        const ang = d.angle + elapsedSec * d.speed;
        const rad = d.radius * (full ? 0.55 + progress * 1.15 : 0.94 + 0.08 * Math.sin(elapsedSec * 1.2 + d.phase));
        const dx = cx + Math.cos(ang) * rad * (width >= height ? 1.15 : 0.96);
        const dy = cy + Math.sin(ang) * rad;
        const tw = 0.3 + 0.7 * Math.abs(Math.sin(elapsedSec * 3.1 + d.phase));
        drawStarSpark(ctx, dx, dy, d.size * (0.9 + tw * 0.4), tw * 0.92, d.warm ? "#f7da96" : "#fff9e8");
      }
      break;
    }

    case "Classic": {
      if (!full) {
        // Editorial luxury stationery close-up: textured cotton envelope folds,
        // softly shaded silk ribbon with woven sheen, and sculpted glossy burgundy wax seal.
        const bg = ctx.createLinearGradient(0, 0, width * 0.7, height);
        bg.addColorStop(0, "#fdf8f0");
        bg.addColorStop(0.55, "#f5eadc");
        bg.addColorStop(1, "#eadbc8");
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, width, height);

        // Subtle cotton rag paper fiber grain
        for (const g of scene.paperGrain || []) {
          ctx.fillStyle = g.dark ? `rgba(116, 86, 68, ${g.a})` : `rgba(255, 255, 255, ${g.a * 1.4})`;
          ctx.fillRect(g.x, g.y, 1.4, 1.4);
        }

        const cx = width * 0.5;
        const apexY = height * 0.53;

        // Soft lower envelope pocket fold shading
        ctx.save();
        ctx.fillStyle = "rgba(130, 96, 78, 0.06)";
        ctx.beginPath();
        ctx.moveTo(0, height);
        ctx.lineTo(cx, apexY - height * 0.04);
        ctx.lineTo(width, height);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 252, 246, 0.65)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, height);
        ctx.lineTo(cx, apexY - height * 0.04);
        ctx.lineTo(width, height);
        ctx.stroke();

        // Pointed upper envelope flap with realistic multi-pass paper shadow
        ctx.shadowColor = "rgba(74, 42, 48, 0.16)";
        ctx.shadowBlur = 12;
        ctx.shadowOffsetY = 4;
        const flapGrad = ctx.createLinearGradient(0, 0, width * 0.35, apexY);
        flapGrad.addColorStop(0, "#fffdf9");
        flapGrad.addColorStop(0.65, "#f7ede0");
        flapGrad.addColorStop(1, "#ecdecb");
        ctx.fillStyle = flapGrad;
        ctx.beginPath();
        ctx.moveTo(-6, -4);
        ctx.lineTo(width + 6, -4);
        ctx.lineTo(cx + 12, apexY - 4);
        ctx.quadraticCurveTo(cx, apexY + 5, cx - 12, apexY - 4);
        ctx.closePath();
        ctx.fill();
        ctx.shadowColor = "transparent";
        // Delicate white deckled paper bevel highlight along flap edges
        ctx.strokeStyle = "rgba(255, 253, 249, 0.85)";
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.restore();

        // Delicately draped softly shaded silk ribbon across center seam (with soft cast shadow)
        const rw = Math.max(13, Math.min(width, height) * 0.115);
        ctx.save();
        // Soft natural ribbon cast shadow onto cotton paper
        ctx.fillStyle = "rgba(62, 24, 34, 0.14)";
        ctx.beginPath();
        ctx.moveTo(0, apexY - rw * 0.35 + 4);
        ctx.quadraticCurveTo(cx, apexY - rw * 0.15 + 5, width, apexY - rw * 0.35 + 4);
        ctx.lineTo(width, apexY + rw * 0.65 + 4);
        ctx.quadraticCurveTo(cx, apexY + rw * 0.8 + 5, 0, apexY + rw * 0.65 + 4);
        ctx.closePath();
        ctx.fill();

        // Draped flowing ribbon tails resting beneath the wax seal
        const tailGrad = ctx.createLinearGradient(cx - 48, apexY, cx + 48, height);
        tailGrad.addColorStop(0, "#752238");
        tailGrad.addColorStop(0.45, "#9c3b54");
        tailGrad.addColorStop(1, "#691c31");
        ctx.fillStyle = tailGrad;
        // Left flowing silk tail
        ctx.beginPath();
        ctx.moveTo(cx - 4, apexY + 4);
        ctx.bezierCurveTo(cx - 18, apexY + 26, cx - 38, apexY + 38, cx - 54, height + 4);
        ctx.lineTo(cx - 34, height + 4);
        ctx.bezierCurveTo(cx - 22, apexY + 42, cx - 8, apexY + 26, cx + 2, apexY + 8);
        ctx.closePath();
        ctx.fill();
        // Right gently curving silk tail
        ctx.beginPath();
        ctx.moveTo(cx + 4, apexY + 4);
        ctx.bezierCurveTo(cx + 18, apexY + 24, cx + 32, apexY + 44, cx + 46, height + 4);
        ctx.lineTo(cx + 64, height + 4);
        ctx.bezierCurveTo(cx + 46, apexY + 38, cx + 28, apexY + 20, cx + 10, apexY + 2);
        ctx.closePath();
        ctx.fill();

        // Main horizontal silk ribbon band with realistic woven satin fold sheen
        const bandGrad = ctx.createLinearGradient(0, apexY - rw * 0.5, 0, apexY + rw * 0.5);
        bandGrad.addColorStop(0, "#661a2f");
        bandGrad.addColorStop(0.24, "#97354f");
        bandGrad.addColorStop(0.48, "#b7556d");
        bandGrad.addColorStop(0.76, "#842740");
        bandGrad.addColorStop(1, "#551325");
        ctx.fillStyle = bandGrad;
        ctx.beginPath();
        ctx.moveTo(0, apexY - rw * 0.48);
        ctx.quadraticCurveTo(cx, apexY - rw * 0.36, width, apexY - rw * 0.48);
        ctx.lineTo(width, apexY + rw * 0.48);
        ctx.quadraticCurveTo(cx, apexY + rw * 0.6, 0, apexY + rw * 0.48);
        ctx.closePath();
        ctx.fill();

        // Fine woven silk edge selvedge highlights
        ctx.strokeStyle = "rgba(249, 214, 222, 0.34)";
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(0, apexY - rw * 0.34);
        ctx.quadraticCurveTo(cx, apexY - rw * 0.24, width, apexY - rw * 0.34);
        ctx.stroke();

        // Subtle animated daylight sheen gliding across silk weave on hover
        const silkSweep = width * (0.15 + 0.7 * (0.5 + 0.5 * Math.sin(elapsedSec * 1.15)));
        drawGlowOrb(ctx, silkSweep, apexY, rw * 2.2, "rgba(255, 236, 224, 0.24)", "rgba(255, 236, 224, 0)");
        ctx.restore();

        // Sculpted translucent-glossy burgundy wax seal with organic melted rim
        const sr = Math.min(width, height) * 0.21;
        ctx.save();
        // Grounded cast shadow under wax pool
        ctx.shadowColor = "rgba(44, 10, 20, 0.34)";
        ctx.shadowBlur = 11;
        ctx.shadowOffsetY = 4;
        const waxBase = ctx.createRadialGradient(cx - sr * 0.32, apexY - sr * 0.34, sr * 0.1, cx, apexY, sr * 1.08);
        waxBase.addColorStop(0, "#b9435b");
        waxBase.addColorStop(0.45, "#8d243b");
        waxBase.addColorStop(0.82, "#631326");
        waxBase.addColorStop(1, "#480b1a");
        ctx.fillStyle = waxBase;
        traceOrganicWaxPath(ctx, cx, apexY, sr);
        ctx.fill();
        ctx.shadowColor = "transparent";

        // Soft upper-left translucent glossy melted edge catchlight
        ctx.strokeStyle = "rgba(255, 226, 214, 0.52)";
        ctx.lineWidth = Math.max(1.2, sr * 0.08);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(cx, apexY, sr * 0.86, Math.PI * 1.05, Math.PI * 1.48);
        ctx.stroke();

        // Pressed inner bevel ring (deep stamp impression)
        const pressGrad = ctx.createRadialGradient(cx + sr * 0.14, apexY + sr * 0.18, sr * 0.08, cx, apexY, sr * 0.74);
        pressGrad.addColorStop(0, "rgba(180, 68, 92, 0.26)");
        pressGrad.addColorStop(0.75, "rgba(56, 10, 22, 0.42)");
        pressGrad.addColorStop(1, "rgba(38, 6, 15, 0.6)");
        ctx.fillStyle = pressGrad;
        ctx.beginPath();
        ctx.arc(cx, apexY, sr * 0.72, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "rgba(248, 214, 178, 0.44)";
        ctx.lineWidth = Math.max(0.9, sr * 0.045);
        ctx.beginPath();
        ctx.arc(cx, apexY, sr * 0.71, 0, Math.PI * 2);
        ctx.stroke();

        // Subtle metallic-champagne embossed botanical rose relief inside the seal
        ctx.strokeStyle = "rgba(246, 214, 166, 0.68)";
        ctx.lineWidth = Math.max(1, sr * 0.055);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(cx, apexY, sr * 0.26, 0.2, Math.PI * 1.65);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, apexY, sr * 0.42, 1.3, Math.PI * 2.55);
        ctx.stroke();
        // Delicate embossed laurel sprig accents
        ctx.beginPath();
        ctx.moveTo(cx - sr * 0.45, apexY + sr * 0.34);
        ctx.quadraticCurveTo(cx - sr * 0.54, apexY, cx - sr * 0.32, apexY - sr * 0.38);
        ctx.moveTo(cx + sr * 0.45, apexY + sr * 0.34);
        ctx.quadraticCurveTo(cx + sr * 0.54, apexY, cx + sr * 0.32, apexY - sr * 0.38);
        ctx.stroke();

        // Subtle golden glint passing across wax rim
        const glintAng = -Math.PI * 0.72 + Math.sin(elapsedSec * 1.4) * 0.28;
        drawStarSpark(
          ctx,
          cx + Math.cos(glintAng) * sr * 0.76,
          apexY + Math.sin(glintAng) * sr * 0.76,
          sr * 0.24,
          0.52 + 0.38 * Math.sin(elapsedSec * 2.2),
          "#fff1cf",
        );
        ctx.restore();
      } else {
        // Fullscreen luxury reveal: delicate rising gold-leaf dust particles around the 3D envelope
        drawGlowOrb(
          ctx,
          width * 0.5,
          height * 0.48,
          Math.min(width, height) * 0.48,
          "rgba(246, 214, 152, 0.32)",
          "rgba(246, 214, 152, 0)",
        );
      }

      // Delicate floating warm gold-leaf dust particles
      for (const m of scene.motes) {
        const my = ((m.y - elapsedSec * m.vy) % (height + 24) + (height + 24)) % (height + 24) - 12;
        const mx = m.x + Math.sin(elapsedSec * 1.15 + m.phase) * (full ? 24 : 7) + (full ? m.vx * progress * 1.5 : 0);
        const tw = 0.32 + 0.68 * Math.abs(Math.sin(elapsedSec * 2.6 + m.phase));
        if (m.isLeaf && full) {
          ctx.save();
          ctx.translate(mx, my);
          ctx.rotate(elapsedSec * 2.1 + m.phase);
          ctx.globalAlpha = tw * 0.85 * masterAlpha;
          ctx.fillStyle = "#e6bf72";
          ctx.fillRect(-m.r * 0.9, -m.r * 0.45, m.r * 1.8, m.r * 0.9);
          ctx.restore();
        } else {
          drawStarSpark(ctx, mx, my, m.r * 1.25, tw * (full ? 0.9 : 0.65), "#e8c47a");
        }
      }
      break;
    }

    case "Instant":
    default: {
      const bg = ctx.createLinearGradient(0, 0, width, height);
      bg.addColorStop(0, "#fffdf9");
      bg.addColorStop(0.55, "#faf2e6");
      bg.addColorStop(1, "#f2e3d2");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Sunlit fine gilt editorial framing
      const pad = Math.min(width, height) * 0.11;
      ctx.strokeStyle = "rgba(180, 140, 96, 0.48)";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2);
      ctx.strokeStyle = "rgba(180, 140, 96, 0.25)";
      ctx.strokeRect(pad + 5, pad + 5, width - (pad + 5) * 2, height - (pad + 5) * 2);

      // Delicate editorial paper sun-sheen sweep
      const sweepX = width * (0.3 + 0.4 * Math.sin(elapsedSec * 0.7));
      drawGlowOrb(ctx, sweepX, height * 0.45, Math.min(width, height) * 0.55, "rgba(255, 252, 240, 0.72)", "rgba(255, 246, 224, 0)");

      // Crisp minimalist stationery quill/lines accent at center
      const cx = width * 0.5;
      const cy = height * 0.5;
      ctx.strokeStyle = "rgba(122, 68, 82, 0.34)";
      ctx.lineWidth = 1.25;
      ctx.lineCap = "round";
      const lw = Math.min(width, height) * 0.26;
      ctx.beginPath();
      ctx.moveTo(cx - lw * 0.6, cy - 10);
      ctx.lineTo(cx + lw * 0.6, cy - 10);
      ctx.moveTo(cx - lw * 0.8, cy);
      ctx.lineTo(cx + lw * 0.8, cy);
      ctx.moveTo(cx - lw * 0.45, cy + 10);
      ctx.lineTo(cx + lw * 0.45, cy + 10);
      ctx.stroke();

      for (const m of scene.motes.slice(0, 8)) {
        drawStarSpark(
          ctx,
          m.x,
          m.y,
          m.r,
          0.25 + 0.35 * Math.sin(elapsedSec * 2 + m.phase),
          "#cfa566",
        );
      }
      break;
    }
  }

  ctx.restore();
}
