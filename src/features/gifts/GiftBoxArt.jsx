import React, { useId } from "react";
import {
  GIFT_BOX_COLORS,
  GIFT_BOX_RIBBON_COLORS,
  normalizeGiftBox,
} from "../../../shared/gifts.mjs";
import { wax } from "../../../shared/palette.mjs";

function formatTagDisplay(tagText, recipient, count) {
  const custom = typeof tagText === "string" ? tagText.trim() : "";
  if (custom) {
    return custom.length > 16 ? `${custom.slice(0, 15)}…` : custom;
  }
  const cleanRec = typeof recipient === "string" ? recipient.trim() : "";
  if (cleanRec) {
    const first = cleanRec.split(/\s+/)[0];
    const shortName = first.length > 9 ? `${first.slice(0, 8)}…` : first;
    return `For ${shortName}`;
  }
  return count > 0 ? `${count} inside` : "For you";
}

/**
 * Reusable realistic 3D Keepsake Gift Box SVG rendered identically in:
 * - Step 4 "Customize Gift Box" modal & miniature card preview
 * - Step 4 "Preview opening", Step 5 Preview & Recipient Shaking-to-Burst Gift Box
 *
 * Supports 5 silhouettes, 9 editorial/lively colorways, 6 surface patterns,
 * 5 ribbon & bow styles across 8 ribbon colors, and 5 toggleable toppers.
 */
export function GiftBoxArt({
  giftBox,
  count = 1,
  recipient = "",
  seal = "Bordeaux",
  className = "kbox-svg",
}) {
  const uid = useId().replace(/:/g, "");
  const cfg = normalizeGiftBox(giftBox);
  const col = GIFT_BOX_COLORS[cfg.color] || GIFT_BOX_COLORS.ivory;
  const ribEntry =
    GIFT_BOX_RIBBON_COLORS[cfg.ribbonColor] || GIFT_BOX_RIBBON_COLORS.burgundy;
  const ribbonMain =
    cfg.ribbonStyle === "twine" ? "#b69268" : ribEntry.swatch;
  const isDarkBox = Boolean(col.isDark);
  const decos = new Set(cfg.decorations || []);

  const hasTrim = decos.has("goldTrim");
  const hasFlower = decos.has("driedFlower");
  const hasTag = decos.has("giftTag");
  const hasWaxSeal = decos.has("waxSeal");
  const hasPearlDrop = decos.has("pearlDrop");
  const hasEucalyptus = decos.has("eucalyptus");
  const hasBrassCharm = decos.has("brassCharm");
  const hasLongTails = decos.has("ribbonTails");

  const waxAccent =
    (seal && seal !== "None" && wax[seal]) ||
    (cfg.ribbonColor === "burgundy" ? "#a6334c" : "#8a293f");

  const tagLabel = formatTagDisplay(cfg.tagText, recipient, count);
  const tagFontSize =
    tagLabel.length > 12 ? 4.3 : tagLabel.length > 9 ? 5.1 : tagLabel.length > 6 ? 5.8 : 6.6;

  // Ribbon dimensions adapt naturally by ribbon style
  const vRibW =
    cfg.ribbonStyle === "velvet"
      ? 32
      : cfg.ribbonStyle === "twine"
        ? 10
        : cfg.ribbonStyle === "organza" || cfg.ribbonStyle === "lace"
          ? 28
          : cfg.ribbonStyle === "grosgrain"
            ? 26
            : 24;
  const vRibX = 110 - vRibW / 2;
  const hRibH =
    cfg.ribbonStyle === "velvet"
      ? 20
      : cfg.ribbonStyle === "twine"
        ? 8
        : 15;
  const hRibY = cfg.style === "velvet" ? 138 : 132;
  const ribOpacity = cfg.ribbonStyle === "organza" ? 0.62 : 1;

  // Lid geometry parameters per silhouette
  const lidY =
    cfg.style === "velvet"
      ? 72
      : cfg.style === "hatbox"
        ? 64
        : 66;
  const bowY =
    cfg.style === "hatbox"
      ? 58
      : cfg.style === "velvet"
        ? 68
        : 64;

  // Silhouette paths for base and lid (shared by main fills, patterns & gold foil trim)
  function renderBaseShape(fill, extraProps = {}) {
    switch (cfg.style) {
      case "hatbox":
        return (
          <path
            d="M44,90 L44,174 Q110,196 176,174 L176,90 Z"
            fill={fill}
            {...extraProps}
          />
        );
      case "velvet":
        return (
          <rect
            x="40"
            y="108"
            width="140"
            height="82"
            rx="12"
            fill={fill}
            {...extraProps}
          />
        );
      case "patisserie":
        return (
          <path
            d="M44,92 L50,185 Q110,191 170,185 L176,92 Z"
            fill={fill}
            {...extraProps}
          />
        );
      case "trunk":
        return (
          <rect
            x="38"
            y="96"
            width="144"
            height="94"
            rx="6"
            fill={fill}
            {...extraProps}
          />
        );
      case "classic":
      default:
        return (
          <rect
            x="42"
            y="94"
            width="136"
            height="96"
            rx="7"
            fill={fill}
            {...extraProps}
          />
        );
    }
  }

  function renderLidShape(fill, extraProps = {}) {
    switch (cfg.style) {
      case "hatbox":
        return (
          <path
            d="M35,64 Q110,50 185,64 L185,93 Q110,107 35,93 Z"
            fill={fill}
            {...extraProps}
          />
        );
      case "velvet":
        return (
          <rect
            x="38"
            y="70"
            width="144"
            height="43"
            rx="12"
            fill={fill}
            {...extraProps}
          />
        );
      case "patisserie":
        return (
          <path
            d="M34,68 Q34,62 42,62 H178 Q186,62 186,68 V91 Q176,102 167,91 Q158,102 148,91 Q139,102 129,91 Q120,102 110,91 Q100,102 91,91 Q81,102 72,91 Q62,102 53,91 Q43,102 34,91 Z"
            fill={fill}
            {...extraProps}
          />
        );
      case "trunk":
        return (
          <path
            d="M34,72 Q34,64 42,64 H178 Q186,64 186,72 V98 H34 Z"
            fill={fill}
            {...extraProps}
          />
        );
      case "classic":
      default:
        return (
          <rect
            x="34"
            y="66"
            width="152"
            height="31"
            rx="6"
            fill={fill}
            {...extraProps}
          />
        );
    }
  }

  const patternFill =
    cfg.pattern === "dots"
      ? `url(#${uid}-pat-dots)`
      : cfg.pattern === "stripes"
        ? `url(#${uid}-pat-stripes)`
        : cfg.pattern === "gingham"
          ? `url(#${uid}-pat-gingham)`
          : cfg.pattern === "toile"
            ? `url(#${uid}-pat-toile)`
            : cfg.pattern === "quilted"
              ? `url(#${uid}-pat-quilted)`
              : cfg.pattern === "starry"
                ? `url(#${uid}-pat-starry)`
                : cfg.pattern === "pearl"
                  ? `url(#${uid}-pat-pearl)`
                  : null;

  return (
    <svg
      viewBox="0 0 220 214"
      className={className}
      aria-hidden="true"
      shapeRendering="geometricPrecision"
    >
      <defs>
        {/* Box body & lid realistic lighting gradients */}
        <linearGradient id={`${uid}-front`} x1="0" y1="0" x2="0.96" y2="1">
          <stop offset="0%" stopColor={col.light} />
          <stop offset="38%" stopColor={col.base} />
          <stop offset="100%" stopColor={col.shade} />
        </linearGradient>
        <linearGradient id={`${uid}-cyl`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={col.shade} />
          <stop offset="22%" stopColor={col.light} />
          <stop offset="56%" stopColor={col.base} />
          <stop offset="86%" stopColor={col.shade} />
          <stop offset="100%" stopColor={col.stroke} />
        </linearGradient>
        <linearGradient id={`${uid}-lid`} x1="0" y1="0" x2="0.1" y2="1">
          <stop offset="0%" stopColor={col.light} />
          <stop offset="58%" stopColor={col.base} />
          <stop offset="100%" stopColor={col.shade} />
        </linearGradient>

        {/* Neutral color-faithful ribbon sheen overlays */}
        <linearGradient id={`${uid}-rib-v`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#1e0a10" stopOpacity="0.34" />
          <stop offset="26%" stopColor="#1e0a10" stopOpacity="0.04" />
          <stop offset="52%" stopColor="#ffffff" stopOpacity="0.34" />
          <stop offset="78%" stopColor="#1e0a10" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#1e0a10" stopOpacity="0.36" />
        </linearGradient>
        <linearGradient id={`${uid}-rib-h`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.28" />
          <stop offset="50%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="100%" stopColor="#1e0a10" stopOpacity="0.32" />
        </linearGradient>
        <linearGradient id={`${uid}-velvet-sheen`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#14060b" stopOpacity="0.28" />
          <stop offset="45%" stopColor="#ffffff" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#14060b" stopOpacity="0.32" />
        </linearGradient>
        <linearGradient id={`${uid}-gold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f8e3aa" />
          <stop offset="48%" stopColor="#d1a453" />
          <stop offset="100%" stopColor="#946a28" />
        </linearGradient>
        <radialGradient id={`${uid}-pearl-bead`} cx="35%" cy="32%" r="65%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="48%" stopColor="#faf2e7" />
          <stop offset="100%" stopColor="#cfc0b0" />
        </radialGradient>
        <radialGradient id={`${uid}-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#f5cf7a" stopOpacity="0.72" />
          <stop offset="55%" stopColor="#f2b2c0" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#f2b2c0" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-floor`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#421c28" stopOpacity="0.28" />
          <stop offset="72%" stopColor="#421c28" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#421c28" stopOpacity="0" />
        </radialGradient>

        {/* Surface Pattern Definitions */}
        <pattern id={`${uid}-pat-dots`} width="14" height="14" patternUnits="userSpaceOnUse">
          <circle cx="3.5" cy="3.5" r="1.35" fill={isDarkBox ? "#f1d38e" : "#caa054"} opacity={isDarkBox ? "0.42" : "0.45"} />
          <circle cx="10.5" cy="10.5" r="1.35" fill={isDarkBox ? "#f1d38e" : "#caa054"} opacity={isDarkBox ? "0.34" : "0.38"} />
        </pattern>
        <pattern id={`${uid}-pat-stripes`} width="12" height="12" patternUnits="userSpaceOnUse">
          <rect x="0" y="0" width="5.5" height="12" fill={isDarkBox ? "#ffffff" : "#ffffff"} opacity={isDarkBox ? "0.09" : "0.36"} />
          <rect x="5.5" y="0" width="0.8" height="12" fill={isDarkBox ? "#f5d79b" : "#9c7c6c"} opacity="0.14" />
        </pattern>
        <pattern id={`${uid}-pat-gingham`} width="14" height="14" patternUnits="userSpaceOnUse">
          <rect x="0" y="0" width="7" height="14" fill={isDarkBox ? "#ffffff" : "#7c5860"} opacity={isDarkBox ? "0.08" : "0.09"} />
          <rect x="0" y="0" width="14" height="7" fill={isDarkBox ? "#ffffff" : "#7c5860"} opacity={isDarkBox ? "0.08" : "0.09"} />
        </pattern>
        <pattern id={`${uid}-pat-toile`} width="26" height="24" patternUnits="userSpaceOnUse">
          <g fill="none" stroke={isDarkBox ? "#f2d6a8" : "#7a535e"} strokeOpacity={isDarkBox ? "0.28" : "0.24"} strokeWidth="0.85" strokeLinecap="round">
            <path d="M6,16 Q10,10 15,6" />
            <ellipse cx="11.5" cy="9.5" rx="2.6" ry="1.3" transform="rotate(-38 11.5 9.5)" />
            <ellipse cx="9" cy="14" rx="2.4" ry="1.2" transform="rotate(24 9 14)" />
            <circle cx="16.2" cy="5.2" r="1.4" />
            <path d="M21,21 Q22,17 24,14" />
            <circle cx="24.2" cy="13.5" r="1" />
          </g>
        </pattern>
        <linearGradient id={`${uid}-pat-pearl`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.46" />
          <stop offset="30%" stopColor="#f9e6f0" stopOpacity="0.16" />
          <stop offset="62%" stopColor="#e2f3fa" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#fff3d6" stopOpacity="0.34" />
        </linearGradient>
        <pattern id={`${uid}-pat-quilted`} width="18" height="18" patternUnits="userSpaceOnUse">
          <path
            d="M0,9 L9,0 L18,9 L9,18 Z"
            fill="none"
            stroke={isDarkBox ? "#ffffff" : "#6f4a54"}
            strokeOpacity={isDarkBox ? "0.14" : "0.16"}
            strokeWidth="0.85"
          />
          <path
            d="M0.7,9.7 L9.7,0.7 L17.3,9.7"
            fill="none"
            stroke="#ffffff"
            strokeOpacity={isDarkBox ? "0.08" : "0.35"}
            strokeWidth="0.6"
          />
          <circle
            cx="9"
            cy="0"
            r="1.15"
            fill={isDarkBox ? "#f3d796" : "#caa054"}
            opacity={isDarkBox ? "0.45" : "0.42"}
          />
          <circle
            cx="0"
            cy="9"
            r="1.15"
            fill={isDarkBox ? "#f3d796" : "#caa054"}
            opacity={isDarkBox ? "0.45" : "0.42"}
          />
        </pattern>
        <pattern id={`${uid}-pat-starry`} width="26" height="24" patternUnits="userSpaceOnUse">
          <path
            d="M8,3 L8.9,6.1 L12,7 L8.9,7.9 L8,11 L7.1,7.9 L4,7 L7.1,6.1 Z"
            fill={isDarkBox ? "#f7de9c" : "#c79a44"}
            opacity={isDarkBox ? "0.62" : "0.52"}
          />
          <path
            d="M20,14 L20.6,16.1 L22.7,16.7 L20.6,17.3 L20,19.4 L19.4,17.3 L17.3,16.7 L19.4,16.1 Z"
            fill={isDarkBox ? "#f7de9c" : "#c79a44"}
            opacity={isDarkBox ? "0.48" : "0.4"}
          />
          <circle cx="18" cy="5.5" r="0.9" fill={isDarkBox ? "#fff3cc" : "#d3ab5b"} opacity="0.55" />
          <circle cx="6.5" cy="19" r="0.8" fill={isDarkBox ? "#fff3cc" : "#d3ab5b"} opacity="0.48" />
        </pattern>
        <pattern id={`${uid}-grosgrain`} width="10" height="3.2" patternUnits="userSpaceOnUse">
          <line x1="0" y1="0.8" x2="10" y2="0.8" stroke="#ffffff" strokeOpacity="0.22" strokeWidth="0.7" />
          <line x1="0" y1="2.4" x2="10" y2="2.4" stroke="#1e0a10" strokeOpacity="0.2" strokeWidth="0.7" />
        </pattern>
        <pattern id={`${uid}-lace-edge`} width="6" height="8" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="4" r="2.2" fill="none" stroke="#fffaf2" strokeOpacity="0.86" strokeWidth="1" />
          <circle cx="3" cy="4" r="0.75" fill="#fffaf2" opacity="0.75" />
        </pattern>

        {/* Exact clip paths for base & lid so patterns, ribbons & seams stay crisp */}
        <clipPath id={`${uid}-base-clip`}>{renderBaseShape("#000")}</clipPath>
        <clipPath id={`${uid}-lid-clip`}>{renderLidShape("#000")}</clipPath>
      </defs>

      {/* Soft grounded shadow */}
      <ellipse
        cx="110"
        cy="195"
        rx={cfg.style === "hatbox" ? "66" : "74"}
        ry="11"
        fill={`url(#${uid}-floor)`}
        className="kbox-floor"
      />

      {/* Inner golden glow peeking out during open burst */}
      <ellipse
        cx="110"
        cy="96"
        rx="58"
        ry="34"
        fill={`url(#${uid}-glow)`}
        className="kbox-inner-glow"
      />

      {/* ================= BOX BASE ASSEMBLY ================= */}
      <g className="kbox-base">
        {/* Dark recessed interior cavity visible briefly as lid springs open */}
        <rect x="46" y="88" width="128" height="22" rx="4" fill="#4f2230" opacity="0.86" />

        {/* Base body fill + optional surface pattern */}
        {renderBaseShape(
          cfg.style === "hatbox" ? `url(#${uid}-cyl)` : `url(#${uid}-front)`,
          { stroke: col.stroke, strokeWidth: "1.35" },
        )}
        {patternFill && (
          <g clipPath={`url(#${uid}-base-clip)`}>
            <rect x="34" y="86" width="152" height="114" fill={patternFill} />
          </g>
        )}

        {/* Realistic 3D shading & silhouette-specific architectural craftsmanship */}
        <g clipPath={`url(#${uid}-base-clip)`}>
          {cfg.style !== "hatbox" && (
            <>
              <rect x="38" y="90" width="14" height="104" fill="#ffffff" opacity={isDarkBox ? "0.14" : "0.34"} />
              <rect x="162" y="90" width="22" height="104" fill="#3a1c22" opacity={isDarkBox ? "0.24" : "0.1"} />
            </>
          )}
          {/* Subtle overhanging lid drop shadow on base */}
          <rect
            x="34"
            y={cfg.style === "velvet" ? "108" : "92"}
            width="152"
            height="10"
            fill="#32111c"
            opacity="0.16"
          />

          {/* Patisserie subtle vertical box pleats */}
          {cfg.style === "patisserie" && (
            <g stroke={isDarkBox ? "#ffffff" : "#805a5a"} strokeOpacity="0.1" strokeWidth="1">
              <line x1="68" y1="92" x2="72" y2="188" />
              <line x1="152" y1="92" x2="148" y2="188" />
            </g>
          )}

          {/* Vintage Trunk stitched leather corner patches & lower strap */}
          {cfg.style === "trunk" && (
            <g>
              {/* Left & right stitched trunk straps */}
              <rect x="52" y="96" width="11" height="94" fill="#7d4f38" opacity="0.92" />
              <rect x="157" y="96" width="11" height="94" fill="#7d4f38" opacity="0.92" />
              <line x1="57.5" y1="98" x2="57.5" y2="188" stroke="#f2dec4" strokeWidth="0.8" strokeDasharray="2.2 2.4" opacity="0.7" />
              <line x1="162.5" y1="98" x2="162.5" y2="188" stroke="#f2dec4" strokeWidth="0.8" strokeDasharray="2.2 2.4" opacity="0.7" />
              {/* Lower corner leather guards with brass rivets */}
              <path d="M38,168 H56 V190 H38 Z" fill="#6b402c" opacity="0.9" />
              <path d="M164,168 H182 V190 H164 Z" fill="#6b402c" opacity="0.9" />
              <circle cx="44" cy="183" r="1.7" fill={`url(#${uid}-gold)`} />
              <circle cx="176" cy="183" r="1.7" fill={`url(#${uid}-gold)`} />
            </g>
          )}

          {/* Gold Foil Trim / Corner Piping on Base */}
          {hasTrim && (
            <g fill="none" stroke={`url(#${uid}-gold)`}>
              <rect
                x="47"
                y={cfg.style === "velvet" ? "114" : "101"}
                width="126"
                height={cfg.style === "velvet" ? "69" : "81"}
                rx={cfg.style === "velvet" ? "8" : "3"}
                strokeWidth="1.25"
                strokeOpacity="0.88"
              />
              {cfg.style === "hatbox" && (
                <path d="M44,168 Q110,189 176,168" strokeWidth="1.6" strokeOpacity="0.9" />
              )}
            </g>
          )}

          {/* Ribbon bands wrapped across Box Base */}
          {cfg.ribbonStyle === "twine" ? (
            <g stroke="#b69268" strokeLinecap="round" fill="none">
              <line x1="107" y1="90" x2="107" y2="194" strokeWidth="2.4" />
              <line x1="113" y1="90" x2="113" y2="194" strokeWidth="2.1" stroke="#9e7a52" />
              <line x1="107" y1="90" x2="107" y2="194" stroke="#f0dcc2" strokeWidth="0.9" strokeDasharray="3 3" opacity="0.7" />
              <line x1="36" y1={hRibY + 3} x2="184" y2={hRibY + 3} strokeWidth="2.3" />
              <line x1="36" y1={hRibY + 8} x2="184" y2={hRibY + 8} strokeWidth="2" stroke="#9e7a52" />
            </g>
          ) : (
            <g opacity={ribOpacity}>
              {/* Vertical band */}
              <rect x={vRibX} y="90" width={vRibW} height="106" fill={ribbonMain} />
              <rect
                x={vRibX}
                y="90"
                width={vRibW}
                height="106"
                fill={cfg.ribbonStyle === "velvet" ? `url(#${uid}-velvet-sheen)` : `url(#${uid}-rib-v)`}
              />
              {/* Horizontal cross band (skip on Velvet Jewelry Box so the brass clasp shines cleanly!) */}
              {cfg.style !== "velvet" && (
                <>
                  <rect x="34" y={hRibY} width="152" height={hRibH} fill={ribbonMain} opacity="0.94" />
                  <rect
                    x="34"
                    y={hRibY}
                    width="152"
                    height={hRibH}
                    fill={cfg.ribbonStyle === "velvet" ? `url(#${uid}-velvet-sheen)` : `url(#${uid}-rib-h)`}
                  />
                  <rect x={vRibX} y={hRibY} width={vRibW} height={hRibH} fill={ribbonMain} />
                  <rect x={vRibX} y={hRibY} width={vRibW} height={hRibH} fill={`url(#${uid}-rib-v)`} opacity="0.65" />
                </>
              )}
              {/* Sheer organza crisp edge borders */}
              {cfg.ribbonStyle === "organza" && (
                <g stroke="#ffffff" strokeOpacity="0.72" strokeWidth="1">
                  <line x1={vRibX + 1.2} y1="90" x2={vRibX + 1.2} y2="194" />
                  <line x1={vRibX + vRibW - 1.2} y1="90" x2={vRibX + vRibW - 1.2} y2="194" />
                </g>
              )}
              {/* Fine woven satin selvedge shimmer */}
              {cfg.ribbonStyle !== "velvet" && cfg.ribbonStyle !== "organza" && (
                <>
                  <line x1={vRibX + 3} y1="92" x2={vRibX + 3} y2="192" stroke="#ffffff" strokeOpacity="0.3" strokeWidth="0.9" />
                  <line x1={vRibX + vRibW - 3} y1="92" x2={vRibX + vRibW - 3} y2="192" stroke="#1e0a10" strokeOpacity="0.24" strokeWidth="0.9" />
                </>
              )}
              {/* Grosgrain horizontal woven ribbing */}
              {cfg.ribbonStyle === "grosgrain" && (
                <rect x={vRibX} y="90" width={vRibW} height="106" fill={`url(#${uid}-grosgrain)`} />
              )}
              {/* Delicate scalloped Silk Lace edge trim */}
              {cfg.ribbonStyle === "lace" && (
                <>
                  <rect x={vRibX - 2.6} y="90" width="5.5" height="106" fill={`url(#${uid}-lace-edge)`} />
                  <rect x={vRibX + vRibW - 2.9} y="90" width="5.5" height="106" fill={`url(#${uid}-lace-edge)`} />
                </>
              )}
              {/* Pearl-Studded Ribbon delicate centered pearl row */}
              {cfg.ribbonStyle === "pearl" &&
                [108, 122, 136, 150, 164, 178].map((py) => (
                  <circle
                    key={py}
                    cx="110"
                    cy={py}
                    r="2.6"
                    fill={`url(#${uid}-pearl-bead)`}
                    stroke="#b9a594"
                    strokeWidth="0.45"
                  />
                ))}
            </g>
          )}
        </g>

        {/* Hanging Paper Gift Tag (inscribed with "For [Recipient]" or custom tag text) */}
        {hasTag && (
          <g transform="translate(131, 108) rotate(10)">
            <path d="M-12,-14 Q-4,-8 0,2" fill="none" stroke="#c89e5a" strokeWidth="1.1" />
            <rect
              x="-14"
              y="1"
              width="50"
              height="24"
              rx="3.5"
              fill="#fffdf8"
              stroke="#d5bc9d"
              strokeWidth="1"
            />
            <rect x="-11.5" y="3.5" width="45" height="19" rx="2" fill="none" stroke="#e8d6c2" strokeWidth="0.65" />
            <circle cx="-9" cy="13" r="1.4" fill="#c89e5a" />
            <text
              x="13.5"
              y="14.8"
              textAnchor="middle"
              fill="#5d2335"
              fontSize={tagFontSize}
              fontWeight="600"
              fontFamily="Georgia, serif"
            >
              {tagLabel}
            </text>
          </g>
        )}
      </g>

      {/* ================= LID + BOW + TOPPERS ASSEMBLY (SPRINGS OPEN ON BURST!) ================= */}
      <g className="kbox-lid-assembly" style={{ transformOrigin: "110px 80px" }}>
        {renderLidShape(
          cfg.style === "hatbox" ? `url(#${uid}-cyl)` : `url(#${uid}-lid)`,
          { stroke: col.stroke, strokeWidth: "1.35" },
        )}
        {patternFill && (
          <g clipPath={`url(#${uid}-lid-clip)`}>
            <rect x="30" y="48" width="160" height="62" fill={patternFill} />
          </g>
        )}

        {/* Lid lighting, details & matching ribbon across lid */}
        <g clipPath={`url(#${uid}-lid-clip)`}>
          {cfg.style !== "hatbox" && (
            <>
              <rect x="34" y={lidY} width="14" height="44" fill="#ffffff" opacity={isDarkBox ? "0.14" : "0.28"} />
              <rect x="168" y={lidY} width="20" height="44" fill="#3b1d24" opacity={isDarkBox ? "0.22" : "0.1"} />
            </>
          )}
          {/* Top specular rim highlight */}
          {cfg.style === "hatbox" ? (
            <path d="M38,65 Q110,52 182,65" fill="none" stroke="#ffffff" strokeOpacity="0.68" strokeWidth="1.8" strokeLinecap="round" />
          ) : (
            <line
              x1="40"
              y1={lidY + 2.5}
              x2="180"
              y2={lidY + 2.5}
              stroke="#ffffff"
              strokeOpacity={isDarkBox ? "0.28" : "0.75"}
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          )}

          {/* Vintage Trunk matching upper leather straps & brushed brass buckles */}
          {cfg.style === "trunk" && (
            <g>
              <rect x="52" y="64" width="11" height="36" fill="#7d4f38" opacity="0.92" />
              <rect x="157" y="64" width="11" height="36" fill="#7d4f38" opacity="0.92" />
              <rect x="50" y="88" width="15" height="9" rx="2" fill={`url(#${uid}-gold)`} stroke="#6d4c1c" strokeWidth="0.6" />
              <rect x="155" y="88" width="15" height="9" rx="2" fill={`url(#${uid}-gold)`} stroke="#6d4c1c" strokeWidth="0.6" />
            </g>
          )}

          {/* Gold foil lid rim piping */}
          {hasTrim && (
            cfg.style === "hatbox" ? (
              <path d="M35,89 Q110,103 185,89" fill="none" stroke={`url(#${uid}-gold)`} strokeWidth="2" />
            ) : cfg.style === "patisserie" ? (
              <line x1="36" y1="68" x2="184" y2="68" stroke={`url(#${uid}-gold)`} strokeWidth="1.6" />
            ) : (
              <line x1="34" y1={cfg.style === "velvet" ? "109" : "94"} x2="186" y2={cfg.style === "velvet" ? "109" : "94"} stroke={`url(#${uid}-gold)`} strokeWidth="2" />
            )
          )}

          {/* Ribbon across Lid */}
          {cfg.ribbonStyle === "twine" ? (
            <g stroke="#b69268" strokeLinecap="round">
              <line x1="107" y1="52" x2="107" y2="114" strokeWidth="2.4" />
              <line x1="113" y1="52" x2="113" y2="114" strokeWidth="2.1" stroke="#9e7a52" />
            </g>
          ) : (
            <g opacity={ribOpacity}>
              <rect x={vRibX} y="52" width={vRibW} height="62" fill={ribbonMain} />
              <rect
                x={vRibX}
                y="52"
                width={vRibW}
                height="62"
                fill={cfg.ribbonStyle === "velvet" ? `url(#${uid}-velvet-sheen)` : `url(#${uid}-rib-v)`}
              />
              {cfg.ribbonStyle === "organza" && (
                <g stroke="#ffffff" strokeOpacity="0.72" strokeWidth="1">
                  <line x1={vRibX + 1.2} y1="52" x2={vRibX + 1.2} y2="114" />
                  <line x1={vRibX + vRibW - 1.2} y1="52" x2={vRibX + vRibW - 1.2} y2="114" />
                </g>
              )}
              {cfg.ribbonStyle === "grosgrain" && (
                <rect x={vRibX} y="52" width={vRibW} height="62" fill={`url(#${uid}-grosgrain)`} />
              )}
              {cfg.ribbonStyle === "lace" && (
                <>
                  <rect x={vRibX - 2.6} y="52" width="5.5" height="62" fill={`url(#${uid}-lace-edge)`} />
                  <rect x={vRibX + vRibW - 2.9} y="52" width="5.5" height="62" fill={`url(#${uid}-lace-edge)`} />
                </>
              )}
              {cfg.ribbonStyle === "pearl" &&
                [74, 86].map((py) => (
                  <circle
                    key={py}
                    cx="110"
                    cy={py}
                    r="2.4"
                    fill={`url(#${uid}-pearl-bead)`}
                    stroke="#b9a594"
                    strokeWidth="0.45"
                  />
                ))}
            </g>
          )}
        </g>

        {/* Optional Fresh Silver-Dollar Eucalyptus Sprig sweeping gracefully along upper-left lid */}
        {hasEucalyptus && (
          <g className="kbox-eucalyptus" transform={`translate(110, ${bowY + 12})`}>
            <path
              d="M-12,0 C-28,-3 -45,-1 -62,10"
              fill="none"
              stroke="#5b775b"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <ellipse cx="-24" cy="-3" rx="6.2" ry="4.4" transform="rotate(-18 -24 -3)" fill="#7d9d7c" stroke="#4d684d" strokeWidth="0.6" />
            <ellipse cx="-35" cy="4" rx="6" ry="4.2" transform="rotate(24 -35 4)" fill="#8eaf8c" stroke="#4d684d" strokeWidth="0.6" />
            <ellipse cx="-44" cy="-1.5" rx="5.8" ry="4.1" transform="rotate(-16 -44 -1.5)" fill="#769775" stroke="#4d684d" strokeWidth="0.6" />
            <ellipse cx="-53" cy="8.5" rx="5.4" ry="3.8" transform="rotate(28 -53 8.5)" fill="#96b694" stroke="#4d684d" strokeWidth="0.6" />
            <ellipse cx="-61" cy="8" rx="4.6" ry="3.3" transform="rotate(-8 -61 8)" fill="#84a583" stroke="#4d684d" strokeWidth="0.55" />
            {/* Soft botanical leaf vein highlights */}
            <path d="M-27,-3 L-21,-3 M-38,4 L-32,4 M-47,-1.5 L-41,-1.5" stroke="#dce9d9" strokeOpacity="0.65" strokeWidth="0.7" strokeLinecap="round" />
          </g>
        )}

        {/* Optional Extra-Long Cascading Dovetail Ribbon Tails attached to the bow/lid */}
        {hasLongTails && (
          <g className="kbox-long-tails" opacity={cfg.ribbonStyle === "organza" ? 0.72 : 0.96}>
            <path
              d={`M105,${bowY + 4} C93,${bowY + 34} 80,${bowY + 66} 66,${bowY + 96} L74,${bowY + 92} L80,${bowY + 100} C91,${bowY + 74} 102,${bowY + 42} 110,${bowY + 10} Z`}
              fill={ribbonMain}
              stroke="#2b1218"
              strokeOpacity="0.28"
              strokeWidth="0.7"
            />
            <path
              d={`M115,${bowY + 4} C127,${bowY + 36} 140,${bowY + 66} 154,${bowY + 94} L146,${bowY + 90} L140,${bowY + 99} C129,${bowY + 73} 118,${bowY + 42} 110,${bowY + 10} Z`}
              fill={ribbonMain}
              stroke="#2b1218"
              strokeOpacity="0.28"
              strokeWidth="0.7"
            />
            <path
              d={`M106,${bowY + 12} C96,${bowY + 40} 84,${bowY + 68} 73,${bowY + 90}`}
              fill="none"
              stroke="#ffffff"
              strokeOpacity="0.32"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <path
              d={`M114,${bowY + 12} C124,${bowY + 40} 136,${bowY + 68} 147,${bowY + 88}`}
              fill="none"
              stroke="#ffffff"
              strokeOpacity="0.28"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* Sculpted Bow perched atop lid (adapts to Satin, Organza, Twine, Velvet, Pearl, Grosgrain, Lace) */}
        <g className="kbox-bow" transform={`translate(110, ${bowY})`}>
          {/* Soft grounded shadow beneath bow */}
          <ellipse cx="0" cy="5" rx={cfg.ribbonStyle === "twine" ? "24" : "34"} ry="5" fill="#2c1418" opacity="0.2" />

          {cfg.ribbonStyle === "twine" ? (
            /* Rustic Cross-Tied Braided Twine Bow */
            <g fill="none" stroke="#b69268" strokeLinecap="round" strokeLinejoin="round">
              <path d="M-2,0 C-18,-26 -38,-14 -28,2 C-20,10 -8,4 -2,0" strokeWidth="3.2" />
              <path d="M2,0 C18,-26 38,-14 28,2 C20,10 8,4 2,0" strokeWidth="3.2" />
              <path d="M-2,0 C-18,-26 -38,-14 -28,2" stroke="#e9d2b2" strokeWidth="1" strokeDasharray="2.5 2.5" opacity="0.7" />
              <path d="M2,0 C18,-26 38,-14 28,2" stroke="#e9d2b2" strokeWidth="1" strokeDasharray="2.5 2.5" opacity="0.7" />
              <path d="M-2,2 C-12,12 -20,20 -24,27" strokeWidth="2.6" />
              <path d="M2,2 C12,12 19,21 25,26" strokeWidth="2.6" stroke="#9d7850" />
              <circle cx="0" cy="0" r="4.8" fill="#a8835a" stroke="#7d5d3b" strokeWidth="1" />
            </g>
          ) : cfg.ribbonStyle === "organza" ? (
            /* Airy Sheer Organza Double Bow */
            <g>
              <path d="M-4,-2 C-28,-40 -60,-18 -44,4 C-34,14 -12,6 -4,0 Z" fill={ribbonMain} fillOpacity="0.54" stroke="#ffffff" strokeOpacity="0.78" strokeWidth="1.2" />
              <path d="M4,-2 C28,-40 60,-18 44,4 C34,14 12,6 4,0 Z" fill={ribbonMain} fillOpacity="0.54" stroke="#ffffff" strokeOpacity="0.78" strokeWidth="1.2" />
              <path d="M-4,-1 C-20,-26 -42,-12 -32,3 C-24,9 -10,5 -4,0 Z" fill="#ffffff" fillOpacity="0.22" stroke={ribbonMain} strokeOpacity="0.4" strokeWidth="0.8" />
              <path d="M4,-1 C20,-26 42,-12 32,3 C24,9 10,5 4,0 Z" fill="#ffffff" fillOpacity="0.22" stroke={ribbonMain} strokeOpacity="0.4" strokeWidth="0.8" />
              <path d="M-5,2 C-18,14 -28,22 -36,28 L-24,30 C-17,22 -10,13 -2,4 Z" fill={ribbonMain} fillOpacity="0.52" stroke="#ffffff" strokeOpacity="0.65" strokeWidth="0.9" />
              <path d="M5,2 C18,14 28,22 36,28 L24,30 C17,22 10,13 2,4 Z" fill={ribbonMain} fillOpacity="0.52" stroke="#ffffff" strokeOpacity="0.65" strokeWidth="0.9" />
              <rect x="-9" y="-8" width="18" height="15" rx="6" fill={ribbonMain} fillOpacity="0.78" stroke="#ffffff" strokeOpacity="0.68" strokeWidth="0.9" />
            </g>
          ) : (
            /* Satin Double-Loop / Velvet Wide Sash / Pearl-Studded Bow */
            <g>
              <path
                d={
                  cfg.ribbonStyle === "velvet"
                    ? "M-4,-2 C-28,-38 -58,-16 -44,4 C-33,14 -12,7 -4,0 Z"
                    : "M-4,-2 C-26,-36 -54,-18 -40,2 C-31,12 -12,6 -4,0 Z"
                }
                fill={ribbonMain}
                stroke="#2b1218"
                strokeOpacity="0.42"
                strokeWidth="0.9"
              />
              <path
                d={
                  cfg.ribbonStyle === "velvet"
                    ? "M4,-2 C28,-38 58,-16 44,4 C33,14 12,7 4,0 Z"
                    : "M4,-2 C26,-36 54,-18 40,2 C31,12 12,6 4,0 Z"
                }
                fill={ribbonMain}
                stroke="#2b1218"
                strokeOpacity="0.42"
                strokeWidth="0.9"
              />
              <path d="M-7,0 C-22,-18 -38,-8 -31,1 C-26,7 -12,4 -7,0 Z" fill="#1e0a10" opacity="0.34" />
              <path d="M7,0 C22,-18 38,-8 31,1 C26,7 12,4 7,0 Z" fill="#1e0a10" opacity="0.3" />
              <path
                d="M-12,-14 C-24,-22 -38,-14 -37,-4"
                fill="none"
                stroke="#ffffff"
                strokeWidth={cfg.ribbonStyle === "velvet" ? "1.6" : "2.1"}
                strokeLinecap="round"
                opacity={cfg.ribbonStyle === "velvet" ? "0.28" : "0.52"}
              />
              <path
                d="M12,-14 C24,-22 38,-14 37,-4"
                fill="none"
                stroke="#ffffff"
                strokeWidth={cfg.ribbonStyle === "velvet" ? "1.6" : "2.1"}
                strokeLinecap="round"
                opacity={cfg.ribbonStyle === "velvet" ? "0.32" : "0.58"}
              />
              <path d="M-5,2 C-16,12 -24,20 -31,26 L-22,27 C-16,20 -10,12 -2,4 Z" fill={ribbonMain} />
              <path d="M5,2 C16,12 24,20 31,26 L22,27 C16,20 10,12 2,4 Z" fill={ribbonMain} opacity="0.9" />
              <rect x="-9.5" y="-8" width="19" height="15" rx="6" fill={ribbonMain} stroke="#2b1218" strokeOpacity="0.42" strokeWidth="0.9" />
              <path d="M-5,-3.5 Q0,-5.5 5,-3.5" fill="none" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" opacity={cfg.ribbonStyle === "velvet" ? "0.32" : "0.58"} />
              {cfg.ribbonStyle === "lace" && (
                <g fill="none" stroke="#fffaf2" strokeOpacity="0.82" strokeWidth="1.3" strokeDasharray="2.2 2.2" strokeLinecap="round">
                  <path d="M-4,-2 C-26,-36 -54,-18 -40,2 C-31,12 -12,6 -4,0" />
                  <path d="M4,-2 C26,-36 54,-18 40,2 C31,12 12,6 4,0" />
                </g>
              )}
              {cfg.ribbonStyle === "grosgrain" && (
                <g stroke="#ffffff" strokeOpacity="0.22" strokeWidth="0.85">
                  <line x1="-8" y1="-5" x2="8" y2="-5" />
                  <line x1="-8" y1="-2" x2="8" y2="-2" />
                  <line x1="-8" y1="1" x2="8" y2="1" />
                  <line x1="-8" y1="4" x2="8" y2="4" />
                </g>
              )}
              {cfg.ribbonStyle === "pearl" && (
                <>
                  <circle cx="-18" cy="-8" r="2.2" fill={`url(#${uid}-pearl-bead)`} />
                  <circle cx="18" cy="-8" r="2.2" fill={`url(#${uid}-pearl-bead)`} />
                  <circle cx="0" cy="-0.5" r="2.8" fill={`url(#${uid}-pearl-bead)`} stroke="#bfa994" strokeWidth="0.45" />
                </>
              )}
            </g>
          )}

          {/* Tucked Dried Flower Sprig — rendered IN FRONT of bow edge so it is unmistakably visible! */}
          {hasFlower && (
            <g className="kbox-dried-sprig" transform="translate(0, 2)">
              {/* Sweeping sage foliage & dried botanical twig extending past right bow edge */}
              <path d="M6,2 Q28,-8 52,-18" fill="none" stroke="#627d5c" strokeWidth="1.65" strokeLinecap="round" />
              <path d="M18,-2 Q36,3 50,12" fill="none" stroke="#6d8767" strokeWidth="1.35" strokeLinecap="round" />
              <ellipse cx="26" cy="-8" rx="6.2" ry="3.2" transform="rotate(-32 26 -8)" fill="#8aa884" stroke="#536b4e" strokeWidth="0.6" />
              <ellipse cx="38" cy="-14" rx="5.8" ry="2.9" transform="rotate(-20 38 -14)" fill="#9cb896" stroke="#536b4e" strokeWidth="0.6" />
              <ellipse cx="37" cy="4" rx="5.4" ry="2.7" transform="rotate(24 37 4)" fill="#83a17e" stroke="#536b4e" strokeWidth="0.6" />
              <ellipse cx="47" cy="-6" rx="5" ry="2.5" transform="rotate(10 47 -6)" fill="#92b08d" stroke="#536b4e" strokeWidth="0.55" />
              {/* Delicate dried baby's breath twig peeking cleanly above left-top & right-top */}
              <path d="M-8,-2 Q-26,-18 -46,-26" fill="none" stroke="#788f6f" strokeWidth="1.25" strokeLinecap="round" />
              {[
                [-38, -22, 2.9],
                [-46, -26, 2.5],
                [-30, -25, 2.4],
                [46, -17, 2.8],
                [53, -19, 2.4],
                [48, 10, 2.5],
                [31, 9, 2.2],
              ].map(([fx, fy, fr], i) => (
                <circle key={i} cx={fx} cy={fy} r={fr} fill="#fffaf0" stroke="#cbb8a1" strokeWidth="0.55" />
              ))}
              {/* Prominent layered dried blush-terracotta rose tucked neatly at front-right of knot */}
              <g transform="translate(18, 2) rotate(14)">
                <circle cx="0" cy="1.2" r="8.6" fill="#2c1018" opacity="0.22" />
                <circle cx="0" cy="0" r="8.2" fill="#d97b8d" stroke="#8f3f50" strokeWidth="0.7" />
                <circle cx="-1.5" cy="-1" r="5.6" fill="#e89aa9" />
                <path
                  d="M-4,-1.2 C-4,-5 2.5,-5 3.8,-1.2 C4.8,2.6 -1.5,5.2 -4.2,2.2 C-5.5,0.4 -3,-2.5 0,-1.8"
                  fill="none"
                  stroke="#fff0f3"
                  strokeWidth="1.25"
                  strokeLinecap="round"
                />
                {/* Tiny companion rosebud */}
                <g transform="translate(11, -7) rotate(24)">
                  <circle cx="0" cy="0" r="4.8" fill="#e5977c" stroke="#9f5841" strokeWidth="0.55" />
                  <path d="M-2,-0.5 C-2,-2.8 1.8,-2.8 2.2,-0.5 C2.4,1.6 -0.8,2.6 -2,1.2" fill="none" stroke="#fff3eb" strokeWidth="0.95" strokeLinecap="round" />
                </g>
              </g>
            </g>
          )}

          {/* Optional Miniature Wax Seal Accent pressed onto the bow knot */}
          {hasWaxSeal && (
            <g transform="translate(0, 1)">
              <circle cx="0" cy="1.2" r="9.4" fill="#2c0b15" opacity="0.34" />
              <path
                d="M-3,-9 C1,-10 5,-9 8,-5 C10,-2 10,3 7,7 C4,10 -2,10 -6,8 C-10,5 -10,-1 -8,-5 C-7,-8 -5,-9 -3,-9 Z"
                fill={waxAccent}
                stroke="#3d0f1d"
                strokeOpacity="0.45"
                strokeWidth="0.7"
              />
              <circle cx="0" cy="0" r="6.2" fill="none" stroke="#f7dfc2" strokeOpacity="0.55" strokeWidth="0.9" />
              <path d="M-2.2,-1.5 C-2.2,-3.2 0,-3.2 0,-1.2 C0,-3.2 2.2,-3.2 2.2,-1.5 C2.2,0.5 0,2.2 0,2.6 C0,2.2 -2.2,0.5 -2.2,-1.5 Z" fill="#f7e3ca" opacity="0.78" />
            </g>
          )}

          {/* Optional Mini Pearl Drop Charm hanging gently below knot */}
          {hasPearlDrop && (
            <g transform={`translate(${hasBrassCharm ? -6 : 0}, 9)`}>
              <line x1="0" y1="-2" x2="0" y2="8" stroke="#d1a453" strokeWidth="1.2" />
              <circle cx="0" cy="6" r="1.7" fill={`url(#${uid}-gold)`} />
              <ellipse cx="0" cy="12" rx="4.2" ry="5.4" fill={`url(#${uid}-pearl-bead)`} stroke="#c2af9c" strokeWidth="0.55" />
              <ellipse cx="-1.3" cy="10.2" rx="1.2" ry="1.8" fill="#ffffff" opacity="0.88" />
            </g>
          )}

          {/* Optional Brushed Gold Heart Charm hanging gently below knot */}
          {hasBrassCharm && (
            <g transform={`translate(${hasPearlDrop ? 7 : 0}, 10)`}>
              <line x1="0" y1="-3" x2="0" y2="7" stroke="#d1a453" strokeWidth="1.2" />
              <circle cx="0" cy="6.2" r="1.6" fill="none" stroke="#d1a453" strokeWidth="1" />
              <path
                d="M0,18.2 C-0.5,17.7 -7.4,13.1 -7.4,9.6 C-7.4,7.4 -5.6,6 -3.6,6 C-2,6 -0.8,6.9 0,8 C0.8,6.9 2,6 3.6,6 C5.6,6 7.4,7.4 7.4,9.6 C7.4,13.1 0.5,17.7 0,18.2 Z"
                fill={`url(#${uid}-gold)`}
                stroke="#7d581f"
                strokeWidth="0.65"
              />
              <path
                d="M-3.8,8.5 C-3.2,7.6 -1.8,7.6 -1.2,8.4"
                fill="none"
                stroke="#fff7dd"
                strokeWidth="1"
                strokeLinecap="round"
                opacity="0.75"
              />
            </g>
          )}
        </g>
      </g>
    </svg>
  );
}
