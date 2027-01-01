import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import {
  DEFAULT_QR_CARD,
  MAX_QR_CAPTION,
  QR_CAPTION_PRESETS,
  QR_CARD_PRESETS,
  QR_DOT_STYLES,
  QR_EMBLEMS,
  QR_FRAME_STYLES,
  QR_INK_COLORS,
  QR_PAPER_COLORS,
  normalizeQrCard,
  resolveQrCardStyle,
} from "../../../shared/gifts.mjs";
import { encodeQrMatrix } from "./qrEncoder";
import { useModalScrollLock } from "../../components/scrollLock";

export { DEFAULT_QR_CARD };

function isFinderCell(r, c, size) {
  return (
    (r < 7 && c < 7) ||
    (r < 7 && c >= size - 7) ||
    (r >= size - 7 && c < 7)
  );
}

/**
 * Returns true if module `(r, c)` lies inside the center emblem's circular quiet zone.
 * Covers <= 4% of total matrix area — well inside Error Correction Level H's 30% budget.
 */
function isInCenterEmblemZone(r, c, size, hasEmblem) {
  if (!hasEmblem) return false;
  const center = (size - 1) / 2;
  const clearR = Math.min(4.2, size * 0.105);
  return Math.hypot(r - center, c - center) <= clearR;
}

function QrCenterEmblemSvg({ emblem, inkHex, accentHex, cx, cy, radius }) {
  if (!emblem || emblem === "none") return null;
  const scale = radius / 12;
  return (
    <g transform={`translate(${cx}, ${cy})`}>
      {/* Pure white circular quiet-zone halo guaranteeing instant scanning */}
      <circle
        cx="0"
        cy="0"
        r={radius * 1.18}
        fill="#ffffff"
        stroke={accentHex}
        strokeOpacity="0.22"
        strokeWidth={radius * 0.08}
      />
      <g transform={`scale(${scale})`}>
        {emblem === "heart" && (
          <path
            d="M0 7.6 C-0.5 7.2 -8 2.2 -8 -2.8 C-8 -5.8 -5.6 -7.8 -3 -7.8 C-1.4 -7.8 -0.4 -6.9 0 -5.9 C0.4 -6.9 1.4 -7.8 3 -7.8 C5.6 -7.8 8 -5.8 8 -2.8 C8 2.2 0.5 7.2 0 7.6 Z"
            fill={accentHex}
          />
        )}
        {emblem === "wax-seal" && (
          <g>
            {/* Organic melted wax silhouette */}
            <path
              d="M0 -9.8 C3.4 -9.9 6.6 -8.4 8.5 -5.8 C10.3 -3.3 10.1 0.4 9.1 3.5 C8.1 6.6 5.4 9.3 2 9.8 C-1.5 10.3 -5.3 9.2 -7.7 6.7 C-10 4.2 -10.3 0.2 -9.4 -3.1 C-8.5 -6.4 -3.5 -9.7 0 -9.8 Z"
              fill={accentHex}
            />
            <circle
              cx="0"
              cy="0"
              r="6.7"
              fill="none"
              stroke="#ffffff"
              strokeOpacity="0.45"
              strokeWidth="0.9"
            />
            <path
              d="M0 3.7 C-0.3 3.5 -3.9 1.1 -3.9 -1.3 C-3.9 -2.8 -2.7 -3.8 -1.4 -3.8 C-0.7 -3.8 -0.2 -3.3 0 -2.8 C0.2 -3.3 0.7 -3.8 1.4 -3.8 C2.7 -3.8 3.9 -2.8 3.9 -1.3 C3.9 1.1 0.3 3.5 0 3.7 Z"
              fill="#fffaf5"
            />
          </g>
        )}
        {emblem === "envelope" && (
          <g>
            <rect
              x="-8.2"
              y="-5.6"
              width="16.4"
              height="11.2"
              rx="1.6"
              fill="none"
              stroke={inkHex}
              strokeWidth="1.5"
            />
            <path
              d="M-7.8 -4.8 L0 1.4 L7.8 -4.8"
              fill="none"
              stroke={inkHex}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <circle cx="0" cy="1.2" r="2.1" fill={accentHex} />
          </g>
        )}
        {emblem === "star" && (
          <path
            d="M0 -8.8 L2.1 -2.3 L8.8 0 L2.1 2.3 L0 8.8 L-2.1 2.3 L-8.8 0 L-2.1 -2.3 Z"
            fill={accentHex}
          />
        )}
        {emblem === "flower" && (
          <g>
            {[0, 72, 144, 216, 288].map((deg) => (
              <ellipse
                key={deg}
                cx="0"
                cy="-4.8"
                rx="2.9"
                ry="4.3"
                transform={`rotate(${deg})`}
                fill={accentHex}
              />
            ))}
            <circle cx="0" cy="0" r="2.5" fill="#fffaf3" stroke={inkHex} strokeWidth="0.65" />
          </g>
        )}
        {emblem === "bow" && (
          <g fill="none" stroke={accentHex} strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round">
            <path
              d="M-1.2 -0.6 C-3.2 -5.4 -8.8 -5.2 -8.6 -0.8 C-8.4 2.6 -3.8 2.2 -1.2 0.4"
              fill={accentHex}
              fillOpacity="0.22"
            />
            <path
              d="M1.2 -0.6 C3.2 -5.4 8.8 -5.2 8.6 -0.8 C8.4 2.6 3.8 2.2 1.2 0.4"
              fill={accentHex}
              fillOpacity="0.22"
            />
            <path d="M-1 1.6 L-5.2 7.6 M1 1.6 L5.2 7.6" />
            <circle cx="0" cy="0" r="2.1" fill={accentHex} stroke="none" />
          </g>
        )}
        {emblem === "moon" && (
          <g>
            <path
              d="M2.6 -7.8 C-2.4 -7.5 -6.4 -3.6 -6.4 1.2 C-6.4 5.7 -2.7 9 2 9 C4.5 9 6.6 8 8 6.4 C6.8 6.7 5.7 6.8 4.4 6.5 C0.6 5.6 -1.6 1.8 -0.8 -2.1 C-0.3 -4.6 1 -6.6 2.6 -7.8 Z"
              fill={accentHex}
            />
            <path
              d="M5.4 -5.8 L6.2 -3.6 L8.4 -2.8 L6.2 -2 L5.4 0.2 L4.6 -2 L2.4 -2.8 L4.6 -3.6 Z"
              fill={inkHex}
            />
          </g>
        )}
        {emblem === "butterfly" && (
          <g>
            <path
              d="M-0.8 -1.2 C-3.2 -6.8 -9.4 -6.6 -8.8 -1.6 C-8.4 1.2 -5.6 1.8 -2.4 1.4 C-6.6 2.6 -7.2 7.2 -3.6 7.8 C-1.4 8.1 -0.6 5.2 -0.6 2.4 Z"
              fill={accentHex}
            />
            <path
              d="M0.8 -1.2 C3.2 -6.8 9.4 -6.6 8.8 -1.6 C8.4 1.2 5.6 1.8 2.4 1.4 C6.6 2.6 7.2 7.2 3.6 7.8 C1.4 8.1 0.6 5.2 0.6 2.4 Z"
              fill={accentHex}
            />
            <rect x="-0.85" y="-4.6" width="1.7" height="10.2" rx="0.85" fill={inkHex} />
          </g>
        )}
        {emblem === "quill" && (
          <g>
            <path
              d="M0 -8.8 L5.6 -0.8 L3.2 7.6 L-3.2 7.6 L-5.6 -0.8 Z"
              fill={accentHex}
            />
            <line x1="0" y1="-8.2" x2="0" y2="-0.5" stroke="#fffaf5" strokeWidth="1.15" strokeLinecap="round" />
            <circle cx="0" cy="0.6" r="1.45" fill="#fffaf5" />
            <line x1="-3.2" y1="5.2" x2="3.2" y2="5.2" stroke="#fffaf5" strokeOpacity="0.65" strokeWidth="0.9" />
          </g>
        )}
      </g>
    </g>
  );
}

/**
 * Decorative Botanical Corner Sprig SVG (used on `botanical` frame style).
 */
function BotanicalCornerSvg({ className }) {
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M5 31 C6 19 13 10 29 5" />
        <path
          d="M11 21 C7 17 7 12 11 11 C14 13 14 18 11 21 Z"
          fill="currentColor"
          fillOpacity="0.18"
        />
        <path
          d="M18 12 C16 7 20 4 24 6 C23 10 20 12 18 12 Z"
          fill="currentColor"
          fillOpacity="0.18"
        />
        <path
          d="M15 24 C19 25 22 22 21 18 C17 18 15 21 15 24 Z"
          fill="currentColor"
          fillOpacity="0.15"
        />
        <circle cx="29.5" cy="5" r="1.5" fill="currentColor" stroke="none" />
      </g>
    </svg>
  );
}

/**
 * Art Deco Geometric Corner Bracket SVG (used on `gilded` frame style).
 */
function DecoCornerSvg({ className }) {
  return (
    <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="square">
        <path d="M2 24 V2 H24" />
        <path d="M7 20 V7 H20" strokeOpacity="0.72" />
        <rect x="2" y="2" width="5" height="5" fill="currentColor" fillOpacity="0.16" />
      </g>
    </svg>
  );
}

/**
 * Finely Drawn Top Satin Ribbon Bow (used on `ribbon` frame style).
 */
function RibbonCrestSvg({ className }) {
  return (
    <svg viewBox="0 0 88 26" className={className} aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
        <line x1="2" y1="12" x2="27" y2="12" strokeOpacity="0.38" />
        <line x1="61" y1="12" x2="86" y2="12" strokeOpacity="0.38" />
        <path
          d="M42.5 11.5 C38 3.5 27 4.2 28.5 11.2 C29.6 16.2 38.4 15.2 42.5 12.6"
          fill="currentColor"
          fillOpacity="0.14"
        />
        <path
          d="M45.5 11.5 C50 3.5 61 4.2 59.5 11.2 C58.4 16.2 49.6 15.2 45.5 12.6"
          fill="currentColor"
          fillOpacity="0.14"
        />
        <path d="M42 14 L34.5 23.5 M46 14 L53.5 23.5" />
        <ellipse cx="44" cy="12" rx="3" ry="2.6" fill="currentColor" />
      </g>
    </svg>
  );
}

/**
 * Vintage Postcard Top-Right Postage Stamp Accent (used on `postcard` frame style).
 */
function PostcardStampAccent() {
  return (
    <svg viewBox="0 0 64 34" className="qr-postcard-accent" aria-hidden="true">
      {/* Subtle wavy postmark lines */}
      <g
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.34"
        strokeWidth="1.1"
        strokeLinecap="round"
      >
        <path d="M2 11 Q8 8 14 11 T26 11" />
        <path d="M2 17 Q8 14 14 17 T26 17" />
        <path d="M2 23 Q8 20 14 23 T26 23" />
      </g>
      {/* Perforated mini postage stamp */}
      <rect
        x="34"
        y="3"
        width="26"
        height="28"
        rx="2"
        fill="#fffdf9"
        stroke="currentColor"
        strokeOpacity="0.48"
        strokeWidth="1.2"
        strokeDasharray="2.4 2"
      />
      <rect
        x="38"
        y="7"
        width="18"
        height="20"
        rx="1"
        fill="currentColor"
        fillOpacity="0.08"
        stroke="currentColor"
        strokeOpacity="0.28"
        strokeWidth="0.8"
      />
      <path
        d="M47 21.2 C46.7 21 42.4 18.2 42.4 15.4 C42.4 13.7 43.7 12.6 45.2 12.6 C46.1 12.6 46.7 13.1 47 13.7 C47.3 13.1 47.9 12.6 48.8 12.6 C50.3 12.6 51.6 13.7 51.6 15.4 C51.6 18.2 47.3 21 47 21.2 Z"
        fill="currentColor"
        fillOpacity="0.72"
      />
    </svg>
  );
}

function resolveQrTitleTypography(resolved, letter) {
  if (resolved.preset === "minimalist-linen") {
    return {
      cssFamily: '"DM Sans", system-ui, sans-serif',
      cssStyle: "normal",
      canvasFont: '600 62px "DM Sans", system-ui, sans-serif',
    };
  }
  if (resolved.preset === "match-letter" && letter?.font) {
    if (letter.font === "Sans" || letter.font === "Humanist") {
      return {
        cssFamily: '"DM Sans", system-ui, sans-serif',
        cssStyle: "normal",
        canvasFont: '600 62px "DM Sans", system-ui, sans-serif',
      };
    }
    if (letter.font === "Formal") {
      return {
        cssFamily: '"Libre Baskerville", Georgia, serif',
        cssStyle: "normal",
        canvasFont: '600 66px "Libre Baskerville", Georgia, serif',
      };
    }
    if (letter.font === "Italic") {
      return {
        cssFamily: '"Cormorant Garamond", Georgia, serif',
        cssStyle: "italic",
        canvasFont: 'italic 600 86px "Cormorant Garamond", Georgia, serif',
      };
    }
    if (letter.font === "Script") {
      return {
        cssFamily: '"Caveat", Georgia, serif',
        cssStyle: "normal",
        canvasFont: '600 84px "Caveat", Georgia, serif',
      };
    }
    if (letter.font === "Typewriter") {
      return {
        cssFamily: '"Courier New", ui-monospace, monospace',
        cssStyle: "normal",
        canvasFont: '600 58px "Courier New", ui-monospace, monospace',
      };
    }
  }
  return {
    cssFamily: '"Cormorant Garamond", Georgia, serif',
    cssStyle: "normal",
    canvasFont: '600 84px "Cormorant Garamond", Georgia, serif',
  };
}

/**
 * Crisp, scannable, warm-editorial QR Keepsake Card.
 * - Automatically enforces Error Correction Level H (30%) when any center emblem is active.
 * - Renders identically across Step 5 compact preview, QR Personalization Studio stage,
 *   and 2×3 Preset thumbnails (`variant = "full" | "compact" | "mini"`).
 */
export function QrKeepsakeCard({
  value,
  recipient = "",
  config = DEFAULT_QR_CARD,
  letter = null,
  variant = "full",
  compact = false,
}) {
  const mode = compact ? "compact" : variant;
  const resolved = useMemo(
    () => resolveQrCardStyle(config, letter),
    [config, letter],
  );
  const titleTypo = useMemo(
    () => resolveQrTitleTypography(resolved, letter),
    [resolved, letter],
  );
  const paper = QR_PAPER_COLORS[resolved.paper] || QR_PAPER_COLORS.ivory;
  const ink = QR_INK_COLORS[resolved.ink] || QR_INK_COLORS.burgundy;
  const hasEmblem = resolved.emblem && resolved.emblem !== "none";
  const ecLevel = hasEmblem ? "H" : "M";

  const qr = useMemo(
    () => encodeQrMatrix(value, ecLevel),
    [value, ecLevel],
  );

  const quiet = mode === "mini" ? 2 : 3;
  const vbSize = qr.size + quiet * 2;
  const dotStyle = resolved.dotStyle || "rounded";
  const cleanRecipient = (recipient || "").trim();
  const showName = resolved.showRecipient !== false && Boolean(cleanRecipient);
  const captionText = (resolved.caption || "").trim();
  const roundedFinders = ["rounded", "dots", "soft", "classy"].includes(dotStyle);
  const dotFinders = dotStyle === "dots";
  const isDataModule = (r, c) =>
    r >= 0 &&
    r < qr.size &&
    c >= 0 &&
    c < qr.size &&
    Boolean(qr.modules[r][c]) &&
    !isFinderCell(r, c, qr.size) &&
    !isInCenterEmblemZone(r, c, qr.size, hasEmblem);

  return (
    <div
      className={`qr-keepsake-card is-mode-${mode} is-frame-${resolved.frame}`}
      data-qr-preset={resolved.preset}
      data-qr-ec={qr.ecLevel}
      style={{
        "--qr-card-bg": paper.bg,
        "--qr-card-border": paper.border,
        "--qr-ink": ink.hex,
        "--qr-accent": ink.accent,
        "--qr-muted": paper.muted,
        "--qr-title-font": titleTypo.cssFamily,
        "--qr-title-style": titleTypo.cssStyle,
      }}
    >
      {/* Frame-specific subtle editorial ornaments */}
      {resolved.frame === "hairline" && (
        <span className="qr-frame-hairline" aria-hidden="true" />
      )}
      {resolved.frame === "airmail" && (
        <span className="qr-frame-airmail" aria-hidden="true" />
      )}
      {resolved.frame === "scallop" && (
        <span className="qr-frame-scallop" aria-hidden="true" />
      )}
      {resolved.frame === "gilded" && (
        <span className="qr-deco-corners" aria-hidden="true">
          <DecoCornerSvg className="qr-deco-corner is-tl" />
          <DecoCornerSvg className="qr-deco-corner is-tr" />
          <DecoCornerSvg className="qr-deco-corner is-br" />
          <DecoCornerSvg className="qr-deco-corner is-bl" />
        </span>
      )}
      {resolved.frame === "ribbon" && (
        <>
          <span className="qr-frame-hairline is-single" aria-hidden="true" />
          {mode !== "mini" && (
            <div className="qr-ribbon-top" aria-hidden="true">
              <RibbonCrestSvg className="qr-ribbon-crest" />
            </div>
          )}
        </>
      )}
      {resolved.frame === "postcard" && mode !== "mini" && (
        <div className="qr-postcard-top" aria-hidden="true">
          <span className="qr-postcard-eyebrow">POST CARD</span>
          <PostcardStampAccent />
        </div>
      )}
      {resolved.frame === "botanical" && (
        <span className="qr-botanical-corners" aria-hidden="true">
          <BotanicalCornerSvg className="qr-bot-corner is-tl" />
          <BotanicalCornerSvg className="qr-bot-corner is-tr" />
          <BotanicalCornerSvg className="qr-bot-corner is-br" />
          <BotanicalCornerSvg className="qr-bot-corner is-bl" />
        </span>
      )}

      <div className="qr-keepsake-code-wrap">
        <svg
          viewBox={`0 0 ${vbSize} ${vbSize}`}
          className="qr-keepsake-svg"
          role={mode === "mini" ? undefined : "img"}
          aria-hidden={mode === "mini" ? "true" : undefined}
          aria-label={
            mode === "mini"
              ? undefined
              : cleanRecipient
                ? `QR code to open letter for ${cleanRecipient}`
                : "QR code to open letter"
          }
          shapeRendering="geometricPrecision"
        >
          <rect x="0" y="0" width={vbSize} height={vbSize} fill="#ffffff" rx="1.6" />
          <g fill={ink.hex}>
            {/* Three Corner Finder Patterns */}
            {[
              [0, 0],
              [0, qr.size - 7],
              [qr.size - 7, 0],
            ].map(([fr, fc], idx) => (
              <g
                key={idx}
                transform={`translate(${quiet + fc}, ${quiet + fr})`}
              >
                <rect
                  x="0"
                  y="0"
                  width="7"
                  height="7"
                  rx={roundedFinders ? "1.6" : "0"}
                  fill={ink.hex}
                />
                <rect
                  x="1"
                  y="1"
                  width="5"
                  height="5"
                  rx={roundedFinders ? "1.0" : "0"}
                  fill="#ffffff"
                />
                {dotFinders ? (
                  <circle cx="3.5" cy="3.5" r="1.55" fill={ink.accent} />
                ) : (
                  <rect
                    x="2"
                    y="2"
                    width="3"
                    height="3"
                    rx={roundedFinders ? "0.65" : "0"}
                    fill={ink.accent}
                  />
                )}
              </g>
            ))}

            {/* Data & Timing Modules */}
            {qr.modules.map((row, r) =>
              Array.from(row, (cell, c) => {
                if (
                  !cell ||
                  isFinderCell(r, c, qr.size) ||
                  isInCenterEmblemZone(r, c, qr.size, hasEmblem)
                ) {
                  return null;
                }
                const x = quiet + c;
                const y = quiet + r;
                if (dotStyle === "dots") {
                  return (
                    <circle
                      key={`${r}-${c}`}
                      cx={x + 0.5}
                      cy={y + 0.5}
                      r={0.43}
                    />
                  );
                }
                if (dotStyle === "diamond") {
                  return (
                    <polygon
                      key={`${r}-${c}`}
                      points={`${x + 0.5},${y + 0.02} ${x + 0.98},${y + 0.5} ${x + 0.5},${y + 0.98} ${x + 0.02},${y + 0.5}`}
                    />
                  );
                }
                if (dotStyle === "star") {
                  return (
                    <path
                      key={`${r}-${c}`}
                      d={`M${x + 0.5} ${y + 0.01} Q${x + 0.66} ${y + 0.34} ${x + 0.99} ${y + 0.5} Q${x + 0.66} ${y + 0.66} ${x + 0.5} ${y + 0.99} Q${x + 0.34} ${y + 0.66} ${x + 0.01} ${y + 0.5} Q${x + 0.34} ${y + 0.34} ${x + 0.5} ${y + 0.01} Z`}
                    />
                  );
                }
                if (dotStyle === "classy") {
                  const x0 = x + 0.04;
                  const y0 = y + 0.04;
                  const x1 = x + 0.96;
                  const y1 = y + 0.96;
                  const cr = 0.42;
                  return (
                    <path
                      key={`${r}-${c}`}
                      d={`M${x0 + cr} ${y0} L${x1} ${y0} L${x1} ${y1 - cr} Q${x1} ${y1} ${x1 - cr} ${y1} L${x0} ${y1} L${x0} ${y0 + cr} Q${x0} ${y0} ${x0 + cr} ${y0} Z`}
                    />
                  );
                }
                if (dotStyle === "soft") {
                  const connL = isDataModule(r, c - 1);
                  const connR = isDataModule(r, c + 1);
                  const lx = connL ? x - 0.02 : x + 0.06;
                  const rxEnd = connR ? x + 1.02 : x + 0.94;
                  const top = y + 0.08;
                  const bot = y + 0.92;
                  const rL = connL ? 0 : 0.42;
                  const rR = connR ? 0 : 0.42;
                  return (
                    <path
                      key={`${r}-${c}`}
                      d={`M${lx + rL} ${top} L${rxEnd - rR} ${top} Q${rxEnd} ${top} ${rxEnd} ${top + rR} L${rxEnd} ${bot - rR} Q${rxEnd} ${bot} ${rxEnd - rR} ${bot} L${lx + rL} ${bot} Q${lx} ${bot} ${lx} ${bot - rL} L${lx} ${top + rL} Q${lx} ${top} ${lx + rL} ${top} Z`}
                    />
                  );
                }
                if (dotStyle === "rounded") {
                  return (
                    <rect
                      key={`${r}-${c}`}
                      x={x + 0.06}
                      y={y + 0.06}
                      width={0.88}
                      height={0.88}
                      rx={0.32}
                    />
                  );
                }
                return (
                  <rect
                    key={`${r}-${c}`}
                    x={x}
                    y={y}
                    width={1.03}
                    height={1.03}
                  />
                );
              }),
            )}
          </g>

          {/* Optional Center Stationery Emblem (always guarded by EC Level H) */}
          {hasEmblem && (
            <QrCenterEmblemSvg
              emblem={resolved.emblem}
              inkHex={ink.hex}
              accentHex={ink.accent}
              cx={quiet + qr.size / 2}
              cy={quiet + qr.size / 2}
              radius={Math.min(3.4, qr.size * 0.086)}
            />
          )}
        </svg>
      </div>

      {mode !== "mini" && (showName || captionText) && (
        <div className="qr-keepsake-caption">
          {showName && (
            <strong className="qr-keepsake-to" dir="auto">
              For {cleanRecipient}
            </strong>
          )}
          {captionText && (
            <span className="qr-keepsake-sub" dir="auto">
              {captionText}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

/* =========================================================
   High-Resolution 1200×1500 Retina PNG Canvas Exporter
   ========================================================= */

function drawRoundedRect(ctx, x, y, w, h, r) {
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

function drawCanvasBotanicalCorner(ctx, x, y, scaleX, scaleY, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scaleX * 3.1, scaleY * 3.1);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.25;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.beginPath();
  ctx.moveTo(5, 31);
  ctx.bezierCurveTo(6, 19, 13, 10, 29, 5);
  ctx.stroke();

  const drawLeaf = (pathFn, alpha) => {
    ctx.save();
    ctx.beginPath();
    pathFn();
    ctx.globalAlpha = alpha;
    ctx.fill();
    ctx.globalAlpha = 0.85;
    ctx.stroke();
    ctx.restore();
  };
  drawLeaf(() => {
    ctx.moveTo(11, 21);
    ctx.bezierCurveTo(7, 17, 7, 12, 11, 11);
    ctx.bezierCurveTo(14, 13, 14, 18, 11, 21);
    ctx.closePath();
  }, 0.2);
  drawLeaf(() => {
    ctx.moveTo(18, 12);
    ctx.bezierCurveTo(16, 7, 20, 4, 24, 6);
    ctx.bezierCurveTo(23, 10, 20, 12, 18, 12);
    ctx.closePath();
  }, 0.2);
  drawLeaf(() => {
    ctx.moveTo(15, 24);
    ctx.bezierCurveTo(19, 25, 22, 22, 21, 18);
    ctx.bezierCurveTo(17, 18, 15, 21, 15, 24);
    ctx.closePath();
  }, 0.16);

  ctx.beginPath();
  ctx.arc(29.5, 5, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCanvasPostcardHeader(ctx, w, inkHex, mutedHex) {
  ctx.save();
  // Left "POST CARD" label
  ctx.fillStyle = mutedHex;
  ctx.globalAlpha = 0.78;
  ctx.font = '600 26px "DM Sans", system-ui, sans-serif';
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  const label = "P O S T  C A R D";
  ctx.fillText(label, 96, 114);
  ctx.globalAlpha = 1;

  // Top-right postmark waves & miniature perforated postage stamp
  const ox = w - 266;
  const oy = 66;
  ctx.strokeStyle = inkHex;
  ctx.globalAlpha = 0.32;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  for (let row = 0; row < 3; row++) {
    const wy = oy + 32 + row * 17;
    ctx.beginPath();
    ctx.moveTo(ox, wy);
    ctx.quadraticCurveTo(ox + 18, wy - 9, ox + 36, wy);
    ctx.quadraticCurveTo(ox + 54, wy + 9, ox + 72, wy);
    ctx.stroke();
  }

  // Stamp outline
  const sx = ox + 90;
  const sy = oy + 4;
  const sw = 80;
  const sh = 88;
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#fffdf9";
  drawRoundedRect(ctx, sx, sy, sw, sh, 6);
  ctx.fill();
  ctx.setLineDash([7, 6]);
  ctx.strokeStyle = inkHex;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 3.2;
  ctx.stroke();
  ctx.setLineDash([]);

  // Inner stamp frame & tiny heart
  ctx.fillStyle = inkHex;
  ctx.globalAlpha = 0.08;
  ctx.fillRect(sx + 12, sy + 12, sw - 24, sh - 24);
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 2;
  ctx.strokeRect(sx + 12, sy + 12, sw - 24, sh - 24);

  ctx.save();
  ctx.translate(sx + sw / 2, sy + sh / 2 + 2);
  ctx.scale(2.1, 2.1);
  ctx.globalAlpha = 0.72;
  ctx.fillStyle = inkHex;
  ctx.beginPath();
  ctx.moveTo(0, 7.6);
  ctx.bezierCurveTo(-0.5, 7.2, -8, 2.2, -8, -2.8);
  ctx.bezierCurveTo(-8, -5.8, -5.6, -7.8, -3, -7.8);
  ctx.bezierCurveTo(-1.4, -7.8, -0.4, -6.9, 0, -5.9);
  ctx.bezierCurveTo(0.4, -6.9, 1.4, -7.8, 3, -7.8);
  ctx.bezierCurveTo(5.6, -7.8, 8, -5.8, 8, -2.8);
  ctx.bezierCurveTo(8, 2.2, 0.5, 7.2, 0, 7.6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function drawCanvasCenterEmblem(ctx, emblem, cx, cy, radius, inkHex, accentHex) {
  if (!emblem || emblem === "none") return;
  ctx.save();
  ctx.translate(cx, cy);

  // Pure white quiet-zone halo
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.18, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.strokeStyle = accentHex;
  ctx.globalAlpha = 0.24;
  ctx.lineWidth = Math.max(2, radius * 0.075);
  ctx.stroke();
  ctx.globalAlpha = 1;

  const s = radius / 12;
  ctx.scale(s, s);

  if (emblem === "heart") {
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.moveTo(0, 7.6);
    ctx.bezierCurveTo(-0.5, 7.2, -8, 2.2, -8, -2.8);
    ctx.bezierCurveTo(-8, -5.8, -5.6, -7.8, -3, -7.8);
    ctx.bezierCurveTo(-1.4, -7.8, -0.4, -6.9, 0, -5.9);
    ctx.bezierCurveTo(0.4, -6.9, 1.4, -7.8, 3, -7.8);
    ctx.bezierCurveTo(5.6, -7.8, 8, -5.8, 8, -2.8);
    ctx.bezierCurveTo(8, 2.2, 0.5, 7.2, 0, 7.6);
    ctx.closePath();
    ctx.fill();
  } else if (emblem === "wax-seal") {
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.moveTo(0, -9.8);
    ctx.bezierCurveTo(3.4, -9.9, 6.6, -8.4, 8.5, -5.8);
    ctx.bezierCurveTo(10.3, -3.3, 10.1, 0.4, 9.1, 3.5);
    ctx.bezierCurveTo(8.1, 6.6, 5.4, 9.3, 2, 9.8);
    ctx.bezierCurveTo(-1.5, 10.3, -5.3, 9.2, -7.7, 6.7);
    ctx.bezierCurveTo(-10, 4.2, -10.3, 0.2, -9.4, -3.1);
    ctx.bezierCurveTo(-8.5, -6.4, -3.5, -9.7, 0, -9.8);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 0, 6.7, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.48)";
    ctx.lineWidth = 0.9;
    ctx.stroke();

    ctx.fillStyle = "#fffaf5";
    ctx.beginPath();
    ctx.moveTo(0, 3.7);
    ctx.bezierCurveTo(-0.3, 3.5, -3.9, 1.1, -3.9, -1.3);
    ctx.bezierCurveTo(-3.9, -2.8, -2.7, -3.8, -1.4, -3.8);
    ctx.bezierCurveTo(-0.7, -3.8, -0.2, -3.3, 0, -2.8);
    ctx.bezierCurveTo(0.2, -3.3, 0.7, -3.8, 1.4, -3.8);
    ctx.bezierCurveTo(2.7, -3.8, 3.9, -2.8, 3.9, -1.3);
    ctx.bezierCurveTo(3.9, 1.1, 0.3, 3.5, 0, 3.7);
    ctx.closePath();
    ctx.fill();
  } else if (emblem === "envelope") {
    ctx.strokeStyle = inkHex;
    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, -8.2, -5.6, 16.4, 11.2, 1.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-7.8, -4.8);
    ctx.lineTo(0, 1.4);
    ctx.lineTo(7.8, -4.8);
    ctx.lineJoin = "round";
    ctx.stroke();
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.arc(0, 1.2, 2.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (emblem === "star") {
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.moveTo(0, -8.8);
    ctx.lineTo(2.1, -2.3);
    ctx.lineTo(8.8, 0);
    ctx.lineTo(2.1, 2.3);
    ctx.lineTo(0, 8.8);
    ctx.lineTo(-2.1, 2.3);
    ctx.lineTo(-8.8, 0);
    ctx.lineTo(-2.1, -2.3);
    ctx.closePath();
    ctx.fill();
  } else if (emblem === "flower") {
    ctx.fillStyle = accentHex;
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.rotate((i * 72 * Math.PI) / 180);
      ctx.beginPath();
      ctx.ellipse(0, -4.8, 2.9, 4.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = "#fffaf3";
    ctx.fill();
    ctx.strokeStyle = inkHex;
    ctx.lineWidth = 0.65;
    ctx.stroke();
  } else if (emblem === "bow") {
    ctx.strokeStyle = accentHex;
    ctx.fillStyle = accentHex;
    ctx.lineWidth = 1.45;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const drawLoop = (dir) => {
      ctx.beginPath();
      ctx.moveTo(dir * 1.2, -0.6);
      ctx.bezierCurveTo(dir * 3.2, -5.4, dir * 8.8, -5.2, dir * 8.6, -0.8);
      ctx.bezierCurveTo(dir * 8.4, 2.6, dir * 3.8, 2.2, dir * 1.2, 0.4);
      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.fill();
      ctx.restore();
      ctx.stroke();
    };
    drawLoop(-1);
    drawLoop(1);
    ctx.beginPath();
    ctx.moveTo(-1, 1.6);
    ctx.lineTo(-5.2, 7.6);
    ctx.moveTo(1, 1.6);
    ctx.lineTo(5.2, 7.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 2.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (emblem === "moon") {
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.moveTo(2.6, -7.8);
    ctx.bezierCurveTo(-2.4, -7.5, -6.4, -3.6, -6.4, 1.2);
    ctx.bezierCurveTo(-6.4, 5.7, -2.7, 9, 2, 9);
    ctx.bezierCurveTo(4.5, 9, 6.6, 8, 8, 6.4);
    ctx.bezierCurveTo(6.8, 6.7, 5.7, 6.8, 4.4, 6.5);
    ctx.bezierCurveTo(0.6, 5.6, -1.6, 1.8, -0.8, -2.1);
    ctx.bezierCurveTo(-0.3, -4.6, 1, -6.6, 2.6, -7.8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = inkHex;
    ctx.beginPath();
    ctx.moveTo(5.4, -5.8);
    ctx.lineTo(6.2, -3.6);
    ctx.lineTo(8.4, -2.8);
    ctx.lineTo(6.2, -2);
    ctx.lineTo(5.4, 0.2);
    ctx.lineTo(4.6, -2);
    ctx.lineTo(2.4, -2.8);
    ctx.lineTo(4.6, -3.6);
    ctx.closePath();
    ctx.fill();
  } else if (emblem === "butterfly") {
    ctx.fillStyle = accentHex;
    const drawWing = (dir) => {
      ctx.beginPath();
      ctx.moveTo(dir * 0.8, -1.2);
      ctx.bezierCurveTo(dir * 3.2, -6.8, dir * 9.4, -6.6, dir * 8.8, -1.6);
      ctx.bezierCurveTo(dir * 8.4, 1.2, dir * 5.6, 1.8, dir * 2.4, 1.4);
      ctx.bezierCurveTo(dir * 6.6, 2.6, dir * 7.2, 7.2, dir * 3.6, 7.8);
      ctx.bezierCurveTo(dir * 1.4, 8.1, dir * 0.6, 5.2, dir * 0.6, 2.4);
      ctx.closePath();
      ctx.fill();
    };
    drawWing(-1);
    drawWing(1);
    ctx.fillStyle = inkHex;
    drawRoundedRect(ctx, -0.85, -4.6, 1.7, 10.2, 0.85);
    ctx.fill();
  } else if (emblem === "quill") {
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.moveTo(0, -8.8);
    ctx.lineTo(5.6, -0.8);
    ctx.lineTo(3.2, 7.6);
    ctx.lineTo(-3.2, 7.6);
    ctx.lineTo(-5.6, -0.8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#fffaf5";
    ctx.lineWidth = 1.15;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, -8.2);
    ctx.lineTo(0, -0.5);
    ctx.stroke();
    ctx.fillStyle = "#fffaf5";
    ctx.beginPath();
    ctx.arc(0, 0.6, 1.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-3.2, 5.2);
    ctx.lineTo(3.2, 5.2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCanvasAirmailFrame(ctx, w, h, paperBg, borderColor) {
  ctx.save();
  // Diagonal burgundy & slate-navy vintage airmail border stripes
  const pad = 26;
  const stripeW = 14;
  ctx.save();
  drawRoundedRect(ctx, pad, pad, w - pad * 2, h - pad * 2, 26);
  ctx.clip();
  ctx.fillStyle = paperBg;
  ctx.fillRect(pad, pad, w - pad * 2, h - pad * 2);
  ctx.translate(w / 2, h / 2);
  ctx.rotate((-38 * Math.PI) / 180);
  const span = Math.hypot(w, h);
  let idx = 0;
  for (let x = -span; x < span; x += 48) {
    ctx.fillStyle = idx % 2 === 0 ? "rgba(154, 52, 72, 0.62)" : "rgba(48, 82, 126, 0.6)";
    ctx.fillRect(x, -span, 24, span * 2);
    idx++;
  }
  ctx.restore();

  // Inner solid paper mat leaving crisp airmail band around all 4 edges
  const inner = pad + stripeW;
  drawRoundedRect(ctx, inner, inner, w - inner * 2, h - inner * 2, 18);
  ctx.fillStyle = paperBg;
  ctx.fill();
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

function drawCanvasScallopFrame(ctx, w, h, borderColor, accentColor) {
  ctx.save();
  const m = 42;
  drawRoundedRect(ctx, m, m, w - m * 2, h - m * 2, 24);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Delicate scalloped pearl lace trim just inside the hairline frame
  const step = 36;
  ctx.strokeStyle = accentColor;
  ctx.globalAlpha = 0.42;
  ctx.lineWidth = 2.4;
  // Top & bottom scallops
  for (let x = m + 36; x <= w - m - 36; x += step) {
    ctx.beginPath();
    ctx.arc(x, m + 4, 14, 0, Math.PI, false);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, h - m - 4, 14, Math.PI, 0, false);
    ctx.stroke();
  }
  // Left & right scallops
  for (let y = m + 36; y <= h - m - 36; y += step) {
    ctx.beginPath();
    ctx.arc(m + 4, y, 14, -Math.PI / 2, Math.PI / 2, false);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w - m - 4, y, 14, Math.PI / 2, -Math.PI / 2, false);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCanvasDecoFrame(ctx, w, h, borderColor, accentColor) {
  ctx.save();
  drawRoundedRect(ctx, 40, 40, w - 80, h - 80, 12);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 2.8;
  ctx.stroke();

  const drawCorner = (x, y, sx, sy) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sx * 3.1, sy * 3.1);
    ctx.strokeStyle = accentColor;
    ctx.fillStyle = accentColor;
    ctx.globalAlpha = 0.78;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(2, 24);
    ctx.lineTo(2, 2);
    ctx.lineTo(24, 2);
    ctx.stroke();
    ctx.globalAlpha = 0.52;
    ctx.beginPath();
    ctx.moveTo(7, 20);
    ctx.lineTo(7, 7);
    ctx.lineTo(20, 7);
    ctx.stroke();
    ctx.globalAlpha = 0.16;
    ctx.fillRect(2, 2, 5, 5);
    ctx.restore();
  };
  drawCorner(46, 46, 1, 1);
  drawCorner(w - 46, 46, -1, 1);
  drawCorner(w - 46, h - 46, -1, -1);
  drawCorner(46, h - 46, 1, -1);
  ctx.restore();
}

function drawCanvasRibbonFrame(ctx, w, h, borderColor, accentColor) {
  ctx.save();
  drawRoundedRect(ctx, 40, 40, w - 80, h - 80, 24);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Sculpted top center satin ribbon bow
  ctx.translate(w / 2, 108);
  ctx.scale(4.2, 4.2);
  ctx.strokeStyle = accentColor;
  ctx.fillStyle = accentColor;
  ctx.lineWidth = 1.35;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.save();
  ctx.globalAlpha = 0.34;
  ctx.beginPath();
  ctx.moveTo(-42, 0);
  ctx.lineTo(-17, 0);
  ctx.moveTo(17, 0);
  ctx.lineTo(42, 0);
  ctx.stroke();
  ctx.restore();

  const drawLoop = (dir) => {
    ctx.beginPath();
    ctx.moveTo(dir * 1.5, -0.5);
    ctx.bezierCurveTo(dir * 6, -8.5, dir * 17, -7.8, dir * 15.5, -0.8);
    ctx.bezierCurveTo(dir * 14.4, 4.2, dir * 5.6, 3.2, dir * 1.5, 0.6);
    ctx.save();
    ctx.globalAlpha = 0.14;
    ctx.fill();
    ctx.restore();
    ctx.stroke();
  };
  drawLoop(-1);
  drawLoop(1);
  ctx.beginPath();
  ctx.moveTo(-2, 2);
  ctx.lineTo(-9.5, 11.5);
  ctx.moveTo(2, 2);
  ctx.lineTo(9.5, 11.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 0, 3, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Renders the complete personalized QR Keepsake Card at print/social resolution
 * (`1200×1500` PNG) onto an offscreen HTML5 Canvas.
 */
export async function renderQrKeepsakeBlob({
  url,
  recipient = "",
  config = DEFAULT_QR_CARD,
  letter = null,
}) {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }
  const resolved = resolveQrCardStyle(config, letter);
  const paper = QR_PAPER_COLORS[resolved.paper] || QR_PAPER_COLORS.ivory;
  const ink = QR_INK_COLORS[resolved.ink] || QR_INK_COLORS.burgundy;
  const hasEmblem = resolved.emblem && resolved.emblem !== "none";
  const ecLevel = hasEmblem ? "H" : "M";
  const qr = encodeQrMatrix(url, ecLevel);
  const dotStyle = resolved.dotStyle || "rounded";
  const roundedFinders = ["rounded", "dots", "soft", "classy"].includes(dotStyle);
  const dotFinders = dotStyle === "dots";
  const isDataModule = (r, c) =>
    r >= 0 &&
    r < qr.size &&
    c >= 0 &&
    c < qr.size &&
    Boolean(qr.modules[r][c]) &&
    !isFinderCell(r, c, qr.size) &&
    !isInCenterEmblemZone(r, c, qr.size, hasEmblem);

  const w = 1200;
  const h = 1500;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");

  // 1. Stationery paper backdrop + soft tactile paper grain
  ctx.save();
  drawRoundedRect(ctx, 0, 0, w, h, 44);
  ctx.clip();
  ctx.fillStyle = paper.bg;
  ctx.fillRect(0, 0, w, h);

  // Whisper-fine paper grain texture
  ctx.fillStyle = "rgba(120, 82, 66, 0.032)";
  for (let gy = 18; gy < h; gy += 36) {
    for (let gx = (gy % 72 === 18 ? 16 : 34); gx < w; gx += 42) {
      ctx.beginPath();
      ctx.arc(gx, gy, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Outer card edge stroke
  drawRoundedRect(ctx, 4, 4, w - 8, h - 8, 42);
  ctx.strokeStyle = paper.border;
  ctx.lineWidth = 5;
  ctx.stroke();

  // 2. Decorative Card Frame Style
  if (resolved.frame === "hairline") {
    drawRoundedRect(ctx, 36, 36, w - 72, h - 72, 26);
    ctx.strokeStyle = paper.border;
    ctx.lineWidth = 3;
    ctx.stroke();
    drawRoundedRect(ctx, 50, 50, w - 100, h - 100, 18);
    ctx.strokeStyle = paper.border;
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.globalAlpha = 1;
  } else if (resolved.frame === "airmail") {
    drawCanvasAirmailFrame(ctx, w, h, paper.bg, paper.border);
  } else if (resolved.frame === "scallop") {
    drawCanvasScallopFrame(ctx, w, h, paper.border, ink.accent);
  } else if (resolved.frame === "gilded") {
    drawCanvasDecoFrame(ctx, w, h, paper.border, ink.accent);
  } else if (resolved.frame === "ribbon") {
    drawCanvasRibbonFrame(ctx, w, h, paper.border, ink.accent);
  } else if (resolved.frame === "postcard") {
    drawRoundedRect(ctx, 38, 38, w - 76, h - 76, 20);
    ctx.strokeStyle = paper.border;
    ctx.lineWidth = 3;
    ctx.stroke();
    drawCanvasPostcardHeader(ctx, w, ink.hex, paper.muted);
  } else if (resolved.frame === "botanical") {
    drawRoundedRect(ctx, 44, 44, w - 88, h - 88, 22);
    ctx.strokeStyle = paper.border;
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.globalAlpha = 1;
    drawCanvasBotanicalCorner(ctx, 42, 42, 1, 1, ink.accent);
    drawCanvasBotanicalCorner(ctx, w - 42, 42, -1, 1, ink.accent);
    drawCanvasBotanicalCorner(ctx, w - 42, h - 42, -1, -1, ink.accent);
    drawCanvasBotanicalCorner(ctx, 42, h - 42, 1, -1, ink.accent);
  }

  // 3. White High-Contrast QR Quiet-Zone Stage
  const hasTopCrest = resolved.frame === "postcard" || resolved.frame === "ribbon";
  const qrBoxSize = hasTopCrest ? 820 : 860;
  const qrBoxX = (w - qrBoxSize) / 2;
  const qrBoxY = hasTopCrest ? 210 : 162;

  ctx.save();
  ctx.shadowColor = "rgba(52, 22, 33, 0.08)";
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 12;
  drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 32);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.restore();

  drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 32);
  ctx.strokeStyle = paper.border;
  ctx.lineWidth = 3;
  ctx.stroke();

  // 4. Crisp Vector-Sharp QR Matrix with Generous Quiet Zone
  const quiet = 3.5;
  const totalMods = qr.size + quiet * 2;
  const mod = qrBoxSize / totalMods;
  const ox = qrBoxX + quiet * mod;
  const oy = qrBoxY + quiet * mod;

  // Finder Patterns
  const finders = [
    [0, 0],
    [0, qr.size - 7],
    [qr.size - 7, 0],
  ];
  for (const [fr, fc] of finders) {
    const fx = ox + fc * mod;
    const fy = oy + fr * mod;
    drawRoundedRect(ctx, fx, fy, 7 * mod, 7 * mod, roundedFinders ? 1.55 * mod : 0);
    ctx.fillStyle = ink.hex;
    ctx.fill();
    drawRoundedRect(
      ctx,
      fx + mod,
      fy + mod,
      5 * mod,
      5 * mod,
      roundedFinders ? 0.95 * mod : 0,
    );
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    if (dotFinders) {
      ctx.beginPath();
      ctx.arc(fx + 3.5 * mod, fy + 3.5 * mod, 1.55 * mod, 0, Math.PI * 2);
      ctx.fillStyle = ink.accent;
      ctx.fill();
    } else {
      drawRoundedRect(
        ctx,
        fx + 2 * mod,
        fy + 2 * mod,
        3 * mod,
        3 * mod,
        roundedFinders ? 0.62 * mod : 0,
      );
      ctx.fillStyle = ink.accent;
      ctx.fill();
    }
  }

  // Data & Timing Modules
  ctx.fillStyle = ink.hex;
  for (let r = 0; r < qr.size; r++) {
    for (let c = 0; c < qr.size; c++) {
      if (
        !qr.modules[r][c] ||
        isFinderCell(r, c, qr.size) ||
        isInCenterEmblemZone(r, c, qr.size, hasEmblem)
      ) {
        continue;
      }
      const x = ox + c * mod;
      const y = oy + r * mod;
      if (dotStyle === "dots") {
        ctx.beginPath();
        ctx.arc(x + 0.5 * mod, y + 0.5 * mod, 0.43 * mod, 0, Math.PI * 2);
        ctx.fill();
      } else if (dotStyle === "diamond") {
        ctx.beginPath();
        ctx.moveTo(x + 0.5 * mod, y + 0.02 * mod);
        ctx.lineTo(x + 0.98 * mod, y + 0.5 * mod);
        ctx.lineTo(x + 0.5 * mod, y + 0.98 * mod);
        ctx.lineTo(x + 0.02 * mod, y + 0.5 * mod);
        ctx.closePath();
        ctx.fill();
      } else if (dotStyle === "star") {
        ctx.beginPath();
        ctx.moveTo(x + 0.5 * mod, y + 0.01 * mod);
        ctx.quadraticCurveTo(x + 0.66 * mod, y + 0.34 * mod, x + 0.99 * mod, y + 0.5 * mod);
        ctx.quadraticCurveTo(x + 0.66 * mod, y + 0.66 * mod, x + 0.5 * mod, y + 0.99 * mod);
        ctx.quadraticCurveTo(x + 0.34 * mod, y + 0.66 * mod, x + 0.01 * mod, y + 0.5 * mod);
        ctx.quadraticCurveTo(x + 0.34 * mod, y + 0.34 * mod, x + 0.5 * mod, y + 0.01 * mod);
        ctx.closePath();
        ctx.fill();
      } else if (dotStyle === "classy") {
        const x0 = x + 0.04 * mod;
        const y0 = y + 0.04 * mod;
        const x1 = x + 0.96 * mod;
        const y1 = y + 0.96 * mod;
        const cr = 0.42 * mod;
        ctx.beginPath();
        ctx.moveTo(x0 + cr, y0);
        ctx.lineTo(x1, y0);
        ctx.lineTo(x1, y1 - cr);
        ctx.quadraticCurveTo(x1, y1, x1 - cr, y1);
        ctx.lineTo(x0, y1);
        ctx.lineTo(x0, y0 + cr);
        ctx.quadraticCurveTo(x0, y0, x0 + cr, y0);
        ctx.closePath();
        ctx.fill();
      } else if (dotStyle === "soft") {
        const connL = isDataModule(r, c - 1);
        const connR = isDataModule(r, c + 1);
        const lx = connL ? x - 0.02 * mod : x + 0.06 * mod;
        const rxEnd = connR ? x + 1.02 * mod : x + 0.94 * mod;
        const top = y + 0.08 * mod;
        const bot = y + 0.92 * mod;
        const rL = connL ? 0 : 0.42 * mod;
        const rR = connR ? 0 : 0.42 * mod;
        ctx.beginPath();
        ctx.moveTo(lx + rL, top);
        ctx.lineTo(rxEnd - rR, top);
        ctx.quadraticCurveTo(rxEnd, top, rxEnd, top + rR);
        ctx.lineTo(rxEnd, bot - rR);
        ctx.quadraticCurveTo(rxEnd, bot, rxEnd - rR, bot);
        ctx.lineTo(lx + rL, bot);
        ctx.quadraticCurveTo(lx, bot, lx, bot - rL);
        ctx.lineTo(lx, top + rL);
        ctx.quadraticCurveTo(lx, top, lx + rL, top);
        ctx.closePath();
        ctx.fill();
      } else if (dotStyle === "rounded") {
        drawRoundedRect(
          ctx,
          x + 0.06 * mod,
          y + 0.06 * mod,
          0.88 * mod,
          0.88 * mod,
          0.32 * mod,
        );
        ctx.fill();
      } else {
        ctx.fillRect(x, y, mod + 0.35, mod + 0.35);
      }
    }
  }

  // 5. Optional Center Emblem Badge
  if (hasEmblem) {
    drawCanvasCenterEmblem(
      ctx,
      resolved.emblem,
      ox + (qr.size / 2) * mod,
      oy + (qr.size / 2) * mod,
      Math.min(3.4, qr.size * 0.086) * mod,
      ink.hex,
      ink.accent,
    );
  }

  // 6. Recipient Serif Header & Caption
  const titleTypo = resolveQrTitleTypography(resolved, letter);
  const cleanRecipient = (recipient || "").trim();
  const showName = resolved.showRecipient !== false && Boolean(cleanRecipient);
  const captionText = (resolved.caption || "").trim();
  const footCenterY = qrBoxY + qrBoxSize + (h - (qrBoxY + qrBoxSize)) / 2;

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (showName && captionText) {
    ctx.fillStyle = ink.hex;
    ctx.font = titleTypo.canvasFont;
    ctx.fillText(`For ${cleanRecipient}`, w / 2, footCenterY - 46, w - 180);

    ctx.fillStyle = paper.muted;
    ctx.font = '500 36px "DM Sans", system-ui, sans-serif';
    ctx.fillText(captionText, w / 2, footCenterY + 52, w - 180);
  } else if (showName) {
    ctx.fillStyle = ink.hex;
    ctx.font = titleTypo.canvasFont;
    ctx.fillText(`For ${cleanRecipient}`, w / 2, footCenterY, w - 180);
  } else if (captionText) {
    ctx.fillStyle = paper.muted;
    ctx.font = '500 40px "DM Sans", system-ui, sans-serif';
    ctx.fillText(captionText, w / 2, footCenterY, w - 180);
  }

  ctx.restore();

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("QR export failed"))),
      "image/png",
    );
  });
}

export function buildQrFilename(recipient = "") {
  const slug = (recipient || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
  return slug ? `a-letter-closer-${slug}-qr.png` : "a-letter-closer-qr.png";
}

export async function downloadQrKeepsakePng({
  url,
  recipient = "",
  config,
  letter = null,
}) {
  const blob = await renderQrKeepsakeBlob({ url, recipient, config, letter });
  const filename = buildQrFilename(recipient);
  const dlUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = dlUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(dlUrl), 1500);
}

/* =========================================================
   Small Crisp Visual Icons for Customize Controls
   ========================================================= */

function DotStyleIcon({ style }) {
  return (
    <svg viewBox="0 0 18 18" className="qr-dot-icon" aria-hidden="true">
      {style === "dots" && (
        <g fill="currentColor">
          <circle cx="5" cy="5" r="2.6" />
          <circle cx="13" cy="5" r="2.6" />
          <circle cx="5" cy="13" r="2.6" />
          <circle cx="13" cy="13" r="2.6" />
        </g>
      )}
      {style === "rounded" && (
        <g fill="currentColor">
          <rect x="2.4" y="2.4" width="5.2" height="5.2" rx="1.7" />
          <rect x="10.4" y="2.4" width="5.2" height="5.2" rx="1.7" />
          <rect x="2.4" y="10.4" width="5.2" height="5.2" rx="1.7" />
          <rect x="10.4" y="10.4" width="5.2" height="5.2" rx="1.7" />
        </g>
      )}
      {style === "soft" && (
        <g fill="currentColor">
          <rect x="2.2" y="2.8" width="13.6" height="4.4" rx="2.2" />
          <rect x="2.2" y="10.8" width="5.2" height="4.4" rx="2.2" />
          <rect x="9.6" y="10.8" width="6.2" height="4.4" rx="2.2" />
        </g>
      )}
      {style === "classy" && (
        <g fill="currentColor">
          <path d="M5,2.4 H7.6 V5 Q7.6,7.6 5,7.6 H2.4 V5 Q2.4,2.4 5,2.4 Z" />
          <path d="M13,2.4 H15.6 V5 Q15.6,7.6 13,7.6 H10.4 V5 Q10.4,2.4 13,2.4 Z" />
          <path d="M5,10.4 H7.6 V13 Q7.6,15.6 5,15.6 H2.4 V13 Q2.4,10.4 5,10.4 Z" />
          <path d="M13,10.4 H15.6 V13 Q15.6,15.6 13,15.6 H10.4 V13 Q10.4,10.4 13,10.4 Z" />
        </g>
      )}
      {style === "diamond" && (
        <g fill="currentColor">
          <polygon points="5,2 8,5 5,8 2,5" />
          <polygon points="13,2 16,5 13,8 10,5" />
          <polygon points="5,10 8,13 5,16 2,13" />
          <polygon points="13,10 16,13 13,16 10,13" />
        </g>
      )}
      {style === "star" && (
        <g fill="currentColor">
          <path d="M5,2 Q6,4 8,5 Q6,6 5,8 Q4,6 2,5 Q4,4 5,2 Z" />
          <path d="M13,2 Q14,4 16,5 Q14,6 13,8 Q12,6 10,5 Q12,4 13,2 Z" />
          <path d="M5,10 Q6,12 8,13 Q6,14 5,16 Q4,14 2,13 Q4,12 5,10 Z" />
          <path d="M13,10 Q14,12 16,13 Q14,14 13,16 Q12,14 10,13 Q12,12 13,10 Z" />
        </g>
      )}
      {style === "classic" && (
        <g fill="currentColor">
          <rect x="2.5" y="2.5" width="5" height="5" />
          <rect x="10.5" y="2.5" width="5" height="5" />
          <rect x="2.5" y="10.5" width="5" height="5" />
          <rect x="10.5" y="10.5" width="5" height="5" />
        </g>
      )}
    </svg>
  );
}

function EmblemChipIcon({ emblem }) {
  return (
    <svg viewBox="0 0 18 18" className="qr-emblem-icon" aria-hidden="true">
      {emblem === "none" && (
        <circle
          cx="9"
          cy="9"
          r="5.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeDasharray="2 2"
        />
      )}
      {emblem === "heart" && (
        <path
          d="M9 14.2 C8.6 13.9 3 10.2 3 6.6 C3 4.5 4.7 3 6.6 3 C7.8 3 8.6 3.7 9 4.5 C9.4 3.7 10.2 3 11.4 3 C13.3 3 15 4.5 15 6.6 C15 10.2 9.4 13.9 9 14.2 Z"
          fill="currentColor"
        />
      )}
      {emblem === "wax-seal" && (
        <g>
          <circle cx="9" cy="9" r="6.5" fill="currentColor" />
          <circle
            cx="9"
            cy="9"
            r="4.3"
            fill="none"
            stroke="#fffdf9"
            strokeOpacity="0.65"
            strokeWidth="0.9"
          />
        </g>
      )}
      {emblem === "envelope" && (
        <g fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinejoin="round">
          <rect x="2.5" y="4.5" width="13" height="9" rx="1.4" />
          <path d="M3 5.2 L9 9.8 L15 5.2" />
        </g>
      )}
      {emblem === "star" && (
        <path
          d="M9 2.2 L10.8 7.2 L15.8 9 L10.8 10.8 L9 15.8 L7.2 10.8 L2.2 9 L7.2 7.2 Z"
          fill="currentColor"
        />
      )}
      {emblem === "flower" && (
        <g fill="currentColor">
          <circle cx="9" cy="5" r="2.4" />
          <circle cx="12.8" cy="7.8" r="2.4" />
          <circle cx="11.4" cy="12.2" r="2.4" />
          <circle cx="6.6" cy="12.2" r="2.4" />
          <circle cx="5.2" cy="7.8" r="2.4" />
          <circle cx="9" cy="9" r="1.6" fill="#fffdf9" />
        </g>
      )}
      {emblem === "bow" && (
        <g fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8.2 8.4 C6.5 4.8 2.4 5 2.6 8.4 C2.8 11 6.4 10.6 8.2 9.2" />
          <path d="M9.8 8.4 C11.5 4.8 15.6 5 15.4 8.4 C15.2 11 11.6 10.6 9.8 9.2" />
          <path d="M8.2 10 L5.4 14.4 M9.8 10 L12.6 14.4" />
          <circle cx="9" cy="8.8" r="1.3" fill="currentColor" />
        </g>
      )}
      {emblem === "moon" && (
        <path
          d="M11 3.2 C7.2 3.4 4.2 6.4 4.2 10 C4.2 13.3 6.9 15.6 10.4 15.6 C12.2 15.6 13.8 14.8 14.8 13.6 C13.9 13.8 13 13.9 12 13.7 C9.2 13 7.6 10.2 8.2 7.3 C8.6 5.5 9.6 4.1 11 3.2 Z"
          fill="currentColor"
        />
      )}
      {emblem === "butterfly" && (
        <g fill="currentColor">
          <path d="M8.5 8.2 C6.8 4.2 2.4 4.5 2.8 8 C3 10 5 10.4 7.2 10.2 C4.2 11 4 14.4 6.6 14.6 C8 14.8 8.5 12.6 8.5 10.8 Z" />
          <path d="M9.5 8.2 C11.2 4.2 15.6 4.5 15.2 8 C15 10 13 10.4 10.8 10.2 C13.8 11 14 14.4 11.4 14.6 C10 14.8 9.5 12.6 9.5 10.8 Z" />
        </g>
      )}
      {emblem === "quill" && (
        <g fill="currentColor">
          <path d="M9 2.4 L13 8.2 L11.2 14.8 H6.8 L5 8.2 Z" />
          <circle cx="9" cy="9.4" r="1.2" fill="#fffdf9" />
        </g>
      )}
    </svg>
  );
}

/* =========================================================
   Minimalist Two-View QR Personalization Studio Modal
   Matches Step 4's GiftBoxCustomizerModal architecture:
   - Left Stage: Centered live QR Keepsake Card preview
   - Right Controls: Styles (6 one-click presets) | Customize + single Done CTA
   ========================================================= */

export function QrPersonalizationModal({
  open,
  value,
  recipient = "",
  letter = null,
  config = DEFAULT_QR_CARD,
  onChange,
  onClose,
}) {
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const titleId = useId();
  const [tab, setTab] = useState("styles"); // "styles" | "customize"
  useModalScrollLock(open);

  const normalized = useMemo(() => normalizeQrCard(config), [config]);
  const resolved = useMemo(
    () => resolveQrCardStyle(normalized, letter),
    [normalized, letter],
  );

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!open || !dlg) return;
    setTab("styles");
    const prev = document.activeElement;
    if (!dlg.open) dlg.showModal();
    const raf = requestAnimationFrame(() =>
      closeRef.current?.focus({ preventScroll: true }),
    );
    return () => {
      cancelAnimationFrame(raf);
      if (dlg.open) dlg.close();
      prev?.focus?.({ preventScroll: true });
    };
  }, [open]);

  if (!open) return null;

  function applyPreset(preset) {
    if (preset.dynamic) {
      onChange({
        ...normalized,
        preset: preset.id,
      });
    } else {
      onChange({
        ...normalized,
        preset: preset.id,
        ...preset.config,
      });
    }
  }

  function patchCustom(fields) {
    onChange({
      ...resolved,
      preset: "custom",
      ...fields,
    });
  }

  function patchMeta(fields) {
    onChange({
      ...normalized,
      ...fields,
    });
  }

  const activePresetLabel =
    QR_CARD_PRESETS.find((p) => p.id === normalized.preset)?.name || "Custom";

  return (
    <dialog
      ref={dialogRef}
      className="gbox-customizer-dialog qr-studio-dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <div className="gbox-customizer-shell qr-studio-shell">
        {/* Left Stage: Spacious Live QR Keepsake Card Preview */}
        <div className="gbox-stage-col qr-studio-stage-col">
          <div className="qr-studio-stage-card">
            <QrKeepsakeCard
              value={value}
              recipient={recipient}
              config={normalized}
              letter={letter}
              variant="full"
            />
          </div>
          <strong className="gbox-stage-name">{activePresetLabel}</strong>
        </div>

        {/* Right Controls: Clean Styles | Customize Two-View Panel */}
        <div className="gbox-controls-col qr-studio-controls-col">
          <div className="gbox-controls-head">
            <h2 id={titleId}>QR Keepsake Card</h2>
            <button
              ref={closeRef}
              type="button"
              className="gift-studio-close"
              aria-label="Close QR studio"
              onClick={onClose}
            >
              <X aria-hidden="true" />
            </button>
          </div>

          <div
            className="gbox-tabs"
            role="tablist"
            aria-label="QR studio views"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === "styles"}
              className={`gbox-tab-btn${tab === "styles" ? " is-active" : ""}`}
              onClick={() => setTab("styles")}
            >
              Styles
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "customize"}
              className={`gbox-tab-btn${tab === "customize" ? " is-active" : ""}`}
              onClick={() => setTab("customize")}
            >
              Customize
            </button>
          </div>

          <div className="gbox-controls-body qr-studio-controls-body">
            {tab === "styles" ? (
              <div
                className="gbox-preset-grid qr-preset-grid"
                role="group"
                aria-label="QR card styles"
              >
                {QR_CARD_PRESETS.map((preset) => {
                  const active = normalized.preset === preset.id;
                  const previewCfg = preset.dynamic
                    ? { ...normalized, preset: "match-letter" }
                    : { ...normalized, preset: preset.id, ...preset.config };
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      className={`gbox-preset-card qr-preset-card${active ? " is-selected" : ""}`}
                      aria-pressed={active}
                      onClick={() => applyPreset(preset)}
                    >
                      {active && (
                        <span className="gbox-check-dot" aria-hidden="true">
                          <Check />
                        </span>
                      )}
                      <span className="qr-preset-thumb" aria-hidden="true">
                        <QrKeepsakeCard
                          value={value}
                          recipient={recipient}
                          config={previewCfg}
                          letter={letter}
                          variant="mini"
                        />
                      </span>
                      <span className="gbox-preset-name">{preset.name}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="gbox-custom-stack qr-custom-stack">
                {/* 1. Card Paper Color */}
                <fieldset className="gbox-mini-group">
                  <legend>
                    Card paper
                    <span className="qr-legend-val">
                      {" · "}
                      {QR_PAPER_COLORS[resolved.paper]?.label || "Ivory"}
                    </span>
                  </legend>
                  <div className="gbox-dot-row qr-swatch-grid is-paper">
                    {Object.entries(QR_PAPER_COLORS).map(([key, item]) => {
                      const active = resolved.paper === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          className={`gbox-dot-swatch${active ? " is-selected" : ""}`}
                          aria-label={item.label}
                          title={item.label}
                          aria-pressed={active}
                          style={{
                            background: item.bg,
                            borderColor: item.border,
                          }}
                          onClick={() => patchCustom({ paper: key })}
                        >
                          {active && <Check aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                {/* 2. QR Ink Color (High-Contrast Editorial Inks Only) */}
                <fieldset className="gbox-mini-group">
                  <legend>
                    QR ink
                    <span className="qr-legend-val">
                      {" · "}
                      {QR_INK_COLORS[resolved.ink]?.label || "Burgundy"}
                    </span>
                  </legend>
                  <div className="gbox-dot-row qr-swatch-grid is-ink">
                    {Object.entries(QR_INK_COLORS).map(([key, item]) => {
                      const active = resolved.ink === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          className={`gbox-dot-swatch${active ? " is-selected" : ""}`}
                          aria-label={item.label}
                          title={item.label}
                          aria-pressed={active}
                          style={{
                            background: item.hex,
                            borderColor: item.hex,
                          }}
                          onClick={() => patchCustom({ ink: key })}
                        >
                          {active && (
                            <Check
                              aria-hidden="true"
                              className="is-light-icon"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                {/* 3. QR Dot Style */}
                <fieldset className="gbox-mini-group">
                  <legend>Dot style</legend>
                  <div className="gbox-chip-row">
                    {QR_DOT_STYLES.map((st) => {
                      const active = resolved.dotStyle === st.value;
                      return (
                        <button
                          key={st.value}
                          type="button"
                          className={`gbox-chip-btn qr-icon-chip${active ? " is-selected" : ""}`}
                          aria-pressed={active}
                          onClick={() => patchCustom({ dotStyle: st.value })}
                        >
                          <DotStyleIcon style={st.value} />
                          <span>{st.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                {/* 4. Frame Style */}
                <fieldset className="gbox-mini-group">
                  <legend>Frame</legend>
                  <div className="gbox-chip-row">
                    {QR_FRAME_STYLES.map((fr) => {
                      const active = resolved.frame === fr.value;
                      return (
                        <button
                          key={fr.value}
                          type="button"
                          className={`gbox-chip-btn${active ? " is-selected" : ""}`}
                          aria-pressed={active}
                          onClick={() => patchCustom({ frame: fr.value })}
                        >
                          {fr.label}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                {/* 5. Center Emblem (automatically switches QR to EC Level H 30%) */}
                <fieldset className="gbox-mini-group">
                  <legend>Center emblem</legend>
                  <div className="gbox-chip-row">
                    {QR_EMBLEMS.map((em) => {
                      const active = resolved.emblem === em.value;
                      return (
                        <button
                          key={em.value}
                          type="button"
                          className={`gbox-chip-btn qr-icon-chip${active ? " is-selected" : ""}`}
                          aria-pressed={active}
                          onClick={() => patchCustom({ emblem: em.value })}
                        >
                          <EmblemChipIcon emblem={em.value} />
                          <span>{em.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                {/* 6. Card Caption & Recipient Name Toggle */}
                <div className="gbox-mini-group qr-caption-field">
                  <label className="qr-caption-label" htmlFor={`${titleId}-cap`}>
                    Card caption
                  </label>
                  <input
                    id={`${titleId}-cap`}
                    type="text"
                    className="qr-caption-input"
                    maxLength={MAX_QR_CAPTION}
                    placeholder="Scan to open your letter"
                    value={normalized.caption}
                    onChange={(e) =>
                      patchMeta({
                        caption: e.target.value.replace(/[\r\n]+/g, " ").slice(0, MAX_QR_CAPTION),
                      })
                    }
                  />
                  <div className="qr-caption-presets" role="group" aria-label="Quick caption ideas">
                    {QR_CAPTION_PRESETS.map((phrase) => {
                      const active = normalized.caption.trim() === phrase;
                      return (
                        <button
                          key={phrase}
                          type="button"
                          className={`qr-caption-chip${active ? " is-selected" : ""}`}
                          aria-pressed={active}
                          onClick={() => patchMeta({ caption: phrase })}
                        >
                          {phrase}
                        </button>
                      );
                    })}
                  </div>
                  {recipient.trim() && (
                    <label className="qr-recipient-toggle">
                      <input
                        type="checkbox"
                        checked={normalized.showRecipient !== false}
                        onChange={(e) =>
                          patchMeta({ showRecipient: e.target.checked })
                        }
                      />
                      <span>Show “For {recipient.trim()}”</span>
                    </label>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="gbox-controls-foot is-minimal">
            <button
              type="button"
              className="button primary gbox-done-btn"
              onClick={onClose}
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
