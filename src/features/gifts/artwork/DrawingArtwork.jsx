import React, { useId } from "react";

const CONTOUR = "#4d2330";

export const DRAWING_PAPER_HEX = {
  ivory: "#fffcf6",
  cream: "#f8efe2",
  blush: "#faeae8",
  sage: "#edf1ea",
  mist: "#eff2f6",
  sand: "#f2e6d5",
};

/**
 * Tactile artist sketch card artwork for Drawing Studio.
 * Displays the user's exported high-DPI canvas artwork (via CSP-safe blob: URL) framed
 * cleanly inside a softly shadowed cotton stationery card, or a refined botanical
 * sketch card + fountain pencil when blank.
 */
export function DrawingArtwork({
  config,
  className = "gift-3d-svg",
  interactive = false,
  drawingUrl = "",
}) {
  const uid = useId();
  const paper = DRAWING_PAPER_HEX[config.paper] || DRAWING_PAPER_HEX.ivory;
  const ink = config.ink || "#4a1f2d";
  const strokes = Array.isArray(config.strokes) ? config.strokes : [];

  if (drawingUrl) {
    return (
      <div
        className={`drawing-card-frame${interactive ? " is-interactive" : ""}`}
        style={{ "--draw-paper": paper }}
      >
        <span className="drawing-card-back" aria-hidden="true" />
        <div className="drawing-card-front">
          <img
            src={drawingUrl}
            alt="Personal hand-drawn sketch"
            className="drawing-card-img"
            draggable="false"
          />
        </div>
      </div>
    );
  }

  return (
    <svg
      viewBox="0 0 120 120"
      shapeRendering="geometricPrecision"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-pen`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#9d3c55" />
          <stop offset="55%" stopColor="#6e2136" />
          <stop offset="100%" stopColor="#461120" />
        </linearGradient>
        <linearGradient id={`${uid}-fer`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#f5de9a" />
          <stop offset="55%" stopColor="#cda14c" />
          <stop offset="100%" stopColor="#8d6820" />
        </linearGradient>
      </defs>

      {/* Pure-vector ambient desk shadow */}
      <ellipse cx="59" cy="103" rx="37" ry="5" fill="rgba(58,28,36,0.14)" />

      {/* Layered backing cotton stationery sheet */}
      <rect
        x="22"
        y="22"
        width="72"
        height="76"
        rx="4"
        transform="rotate(-5 58 60)"
        fill="#ede1d2"
        stroke="#c9b4a4"
        strokeWidth="1.15"
      />
      <g transform="rotate(2 60 60)">
        <rect
          x="25"
          y="22"
          width="72"
          height="76"
          rx="4"
          fill="rgba(64,30,38,0.09)"
        />
        <rect
          x="24"
          y="20"
          width="72"
          height="76"
          rx="4"
          fill={paper}
          stroke={CONTOUR}
          strokeOpacity="0.58"
          strokeWidth="1.3"
        />
        <rect
          x="30"
          y="26"
          width="60"
          height="64"
          rx="2"
          fill="none"
          stroke="#dfd0c4"
          strokeWidth="0.85"
        />
        {strokes.length > 0 ? (
          <g
            transform="translate(30 26) scale(0.15)"
            fill="none"
            stroke={ink}
            strokeWidth="11"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {strokes.map((pts, idx) => (
              <path
                key={idx}
                d={pts.map(([x, y], j) => `${j === 0 ? "M" : "L"}${x} ${y}`).join(" ")}
              />
            ))}
          </g>
        ) : (
          <g
            fill="none"
            stroke={ink}
            strokeWidth="1.45"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M46 76 C52 62 60 49 71 36" />
            <path d="M55 61 C47 59 44 52 49 48 C54 48 57 54 55 61 Z" fill={ink} fillOpacity="0.08" />
            <path d="M62 50 C70 50 74 44 70 40 C65 39 61 44 62 50 Z" fill={ink} fillOpacity="0.08" />
            <path d="M68 40 C63 35 66 29 72 30 C75 34 73 39 68 40 Z" fill={ink} fillOpacity="0.1" />
            <path d="M42 82 Q58 78 75 82" strokeOpacity="0.38" strokeWidth="1.1" />
          </g>
        )}
      </g>

      {/* Sculpted editorial pencil resting across corner */}
      <g transform="translate(76 82) rotate(-36)">
        <rect x="-28" y="-1.5" width="56" height="8" rx="3" fill="rgba(54,24,30,0.14)" />
        <rect x="-24" y="-4" width="40" height="8" rx="1.5" fill={`url(#${uid}-pen)`} stroke={CONTOUR} strokeOpacity="0.7" strokeWidth="1.05" />
        <line x1="-22" y1="-1.6" x2="14" y2="-1.6" stroke="#ffffff" strokeOpacity="0.28" strokeWidth="0.9" />
        <rect x="16" y="-4" width="6" height="8" fill={`url(#${uid}-fer)`} stroke={CONTOUR} strokeOpacity="0.6" strokeWidth="0.95" />
        <rect x="22" y="-4" width="5" height="8" rx="1.5" fill="#e8b7ba" stroke={CONTOUR} strokeOpacity="0.6" strokeWidth="0.95" />
        <path d="M-24 -4 L-34 0 L-24 4 Z" fill="#efd8bd" stroke={CONTOUR} strokeOpacity="0.65" strokeWidth="1" strokeLinejoin="round" />
        <path d="M-30.5 -1.4 L-34 0 L-30.5 1.4 Z" fill="#47202b" />
      </g>
    </svg>
  );
}
