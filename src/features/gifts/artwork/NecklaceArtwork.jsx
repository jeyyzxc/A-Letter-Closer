import React, { useId } from "react";

const METALS = {
  "warm-gold": {
    hi: "#fff2c2",
    mid: "#dfb052",
    lo: "#98691b",
    rim: "#785012",
    innerHi: "#f8e7b8",
    innerLo: "#c99a42",
    engrave: "#6c4810",
    accentRim: null,
    chainType: "cable",
  },
  "rose-gold": {
    hi: "#fde7e0",
    mid: "#d79488",
    lo: "#945249",
    rim: "#753c34",
    innerHi: "#f8ded6",
    innerLo: "#c27d72",
    engrave: "#6e3630",
    accentRim: null,
    chainType: "box",
  },
  sterling: {
    hi: "#ffffff",
    mid: "#c6ceda",
    lo: "#7c8596",
    rim: "#5b6373",
    innerHi: "#f2f5f9",
    innerLo: "#aeb7c6",
    engrave: "#464e5e",
    accentRim: null,
    chainType: "snake",
  },
  "champagne-pearl": {
    hi: "#fff9eb",
    mid: "#e6cfa0",
    lo: "#a88b57",
    rim: "#856a3b",
    innerHi: "#fbf1db",
    innerLo: "#cfb582",
    engrave: "#6b5226",
    accentRim: null,
    chainType: "pearl",
  },
  "antique-brass": {
    hi: "#f0da9e",
    mid: "#b88e47",
    lo: "#74521e",
    rim: "#54380f",
    innerHi: "#e6cd91",
    innerLo: "#9d7432",
    engrave: "#4d320c",
    accentRim: null,
    chainType: "belcher",
  },
  platinum: {
    hi: "#ffffff",
    mid: "#dfe4ee",
    lo: "#9aa4b6",
    rim: "#6f798c",
    innerHi: "#f7f9fc",
    innerLo: "#c7cfdd",
    engrave: "#4b5568",
    accentRim: null,
    chainType: "herringbone",
  },
  "two-tone": {
    hi: "#ffffff",
    mid: "#cfd6e2",
    lo: "#858f9f",
    rim: "#5c6475",
    innerHi: "#fff0c4",
    innerLo: "#d2a246",
    engrave: "#5c4012",
    accentRim: "#cfa042",
    chainType: "two-tone",
  },
};

function buildStarburstPath(cx, cy, points, rOuter, rInner) {
  const step = Math.PI / points;
  let d = "";
  for (let i = 0; i < points * 2; i++) {
    const angle = i * step - Math.PI / 2;
    const r = i % 2 === 0 ? rOuter : rInner;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    d += i === 0 ? `M${x.toFixed(1)} ${y.toFixed(1)}` : ` L${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return `${d} Z`;
}

const STARBURST_OUTER = buildStarburstPath(50, 50, 12, 43, 35.5);

// Shared luxury silhouette paths inside a 100×100 centered pendant box
function pendantPath(shape) {
  switch (shape) {
    case "oval":
      return "M50 8 C74 8 88 26 88 50 C88 74 74 92 50 92 C26 92 12 74 12 50 C12 26 26 8 50 8 Z";
    case "circle":
      return "M50 9 A41 41 0 1 1 49.99 9 Z";
    case "teardrop":
      return "M50 6 C62 24 85 42 85 61 C85 80 70 93 50 93 C30 93 15 80 15 61 C15 42 38 24 50 6 Z";
    case "clover":
      return "M50 10 C62 4 76 14 72 28 C86 24 96 38 90 50 C96 62 86 76 72 72 C76 86 62 96 50 90 C38 96 24 86 28 72 C14 76 4 62 10 50 C4 38 14 24 28 28 C24 14 38 4 50 10 Z";
    case "book-locket":
      return "M16 14 Q16 10 21 10 L79 10 Q85 10 85 16 L85 84 Q85 90 79 90 L21 90 Q16 90 16 86 Z";
    case "octagon":
      return "M30 10 H70 L86 26 V74 L70 90 H30 L14 74 V26 Z";
    case "starburst":
      return STARBURST_OUTER;
    case "cushion":
      return "M50 11 C75 11 89 15 89 50 C89 85 75 89 50 89 C25 89 11 85 11 50 C11 15 25 11 50 11 Z";
    case "crescent":
      return "M50 9 A41 41 0 1 1 49.99 9 Z";
    case "heart":
    default:
      return "M50 90 C10 64 7 32 23 18 C34 8 46 15 50 25 C54 15 66 8 77 18 C93 32 90 64 50 90 Z";
  }
}

function innerWellPath(shape) {
  switch (shape) {
    case "oval":
      return "M50 16 C69 16 80 31 80 50 C80 69 69 84 50 84 C31 84 20 69 20 50 C20 31 31 16 50 16 Z";
    case "circle":
      return "M50 17 A33 33 0 1 1 49.99 17 Z";
    case "teardrop":
      return "M50 17 C60 31 76 45 76 61 C76 75 65 85 50 85 C35 85 24 75 24 61 C24 45 40 31 50 17 Z";
    case "clover":
      return "M50 19 A31 31 0 1 1 49.99 19 Z";
    case "book-locket":
      return "M24 18 L77 18 Q79 18 79 20 L79 80 Q79 82 77 82 L24 82 Z";
    case "octagon":
      return "M34 18 H66 L78 30 V70 L66 82 H34 L22 70 V30 Z";
    case "starburst":
      return "M50 20 A30 30 0 1 1 49.99 20 Z";
    case "cushion":
      return "M50 19 C70 19 81 22 81 50 C81 78 70 81 50 81 C30 81 19 78 19 50 C19 22 30 19 50 19 Z";
    case "crescent":
      return "M54 20 A30 30 0 1 1 53.99 20 Z";
    case "heart":
    default:
      return "M50 80 C19 60 16 35 28 25 C36 18 46 23 50 32 C54 23 64 18 72 25 C84 35 81 60 50 80 Z";
  }
}

/**
 * Generates curved jewelry chains along a graceful parabolic catenary arc,
 * tailored to each metal's authentic jewelry weave (cable, box, snake, pearl,
 * vintage belcher, platinum herringbone ribbon, or alternating two-tone).
 */
function LinkedChain({ uid, m, yTop = 4, yBail = 48, spread = 42, cx = 60 }) {
  const quadCtrlY = yBail + (yBail - yTop);
  const arcD = `M ${cx - spread} ${yTop} Q ${cx} ${quadCtrlY} ${cx + spread} ${yTop}`;
  const shadowD = `M ${cx - spread} ${yTop + 2} Q ${cx} ${quadCtrlY + 2} ${cx + spread} ${yTop + 2}`;

  // Smooth liquid snake chain (Sterling Silver) & flat luminous herringbone ribbon (Platinum)
  if (m.chainType === "snake" || m.chainType === "herringbone") {
    const isFlat = m.chainType === "herringbone";
    return (
      <g>
        <path d={shadowD} fill="none" stroke="rgba(54,32,42,0.14)" strokeWidth={isFlat ? "4" : "3"} strokeLinecap="round" />
        <path d={arcD} fill="none" stroke={m.rim} strokeOpacity="0.65" strokeWidth={isFlat ? "3.6" : "2.7"} strokeLinecap="round" />
        <path d={arcD} fill="none" stroke={`url(#${uid}-met)`} strokeWidth={isFlat ? "2.8" : "2.1"} strokeLinecap="round" />
        <path
          d={arcD}
          fill="none"
          stroke="#ffffff"
          strokeOpacity={isFlat ? "0.72" : "0.52"}
          strokeWidth={isFlat ? "1.05" : "0.85"}
          strokeDasharray={isFlat ? "none" : "2.2 1.6"}
          strokeLinecap="round"
        />
      </g>
    );
  }

  const count = m.chainType === "belcher" ? 17 : 21;
  const links = [];
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const u = t * 2 - 1;
    const x = cx + u * spread;
    const y = yTop + (1 - u * u) * (yBail - yTop);
    const dydu = -2 * u * (yBail - yTop);
    const dxdu = spread;
    const angle = (Math.atan2(dydu, dxdu) * 180) / Math.PI;
    const isPearl = m.chainType === "pearl" && i > 1 && i < count - 2 && i % 4 === 0 && i !== 10;
    links.push({ x, y, angle, isPearl, i });
  }

  return (
    <g>
      <path d={shadowD} fill="none" stroke="rgba(68,34,42,0.12)" strokeWidth="2.8" strokeLinecap="round" />
      {links.map(({ x, y, angle, isPearl, i }) => {
        if (isPearl) {
          return (
            <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
              <circle r="3.4" fill={`url(#${uid}-pearl)`} stroke="rgba(130,104,70,0.38)" strokeWidth="0.5" />
              <circle cx="-1" cy="-1.1" r="1.1" fill="#ffffff" opacity="0.88" />
            </g>
          );
        }
        if (m.chainType === "box") {
          return (
            <rect
              key={i}
              x={(x - 1.9).toFixed(1)}
              y={(y - 1.4).toFixed(1)}
              width="3.8"
              height="2.8"
              rx="0.6"
              transform={`rotate(${angle.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})`}
              fill={i % 2 === 0 ? `url(#${uid}-met)` : "none"}
              stroke={m.rim}
              strokeOpacity="0.65"
              strokeWidth="0.85"
            />
          );
        }
        if (m.chainType === "belcher") {
          return (
            <circle
              key={i}
              cx={x.toFixed(1)}
              cy={y.toFixed(1)}
              r={i % 2 === 0 ? "2.4" : "1.8"}
              fill="none"
              stroke={`url(#${uid}-met)`}
              strokeWidth="1.45"
            />
          );
        }
        const linkStroke =
          m.chainType === "two-tone"
            ? i % 2 === 0
              ? `url(#${uid}-met)`
              : "#d6a74b"
            : `url(#${uid}-met)`;
        return (
          <ellipse
            key={i}
            cx={x.toFixed(1)}
            cy={y.toFixed(1)}
            rx={i % 2 === 0 ? "2.6" : "2.1"}
            ry={i % 2 === 0 ? "1.35" : "1.1"}
            transform={`rotate(${angle.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})`}
            fill="none"
            stroke={linkStroke}
            strokeWidth="1.25"
          />
        );
      })}
    </g>
  );
}

/**
 * Embossed relief detailing on the closed front locket door, tailored to all 10 shapes.
 */
function LocketFrontEmbossing({ shape, m }) {
  const cy = shape === "teardrop" ? 58 : 50;
  const strokeTone = m.accentRim || m.rim;

  return (
    <g pointerEvents="none">
      {/* Recessed inner bevel line */}
      <path
        d={innerWellPath(shape)}
        fill="none"
        stroke={strokeTone}
        strokeOpacity={m.accentRim ? "0.78" : "0.36"}
        strokeWidth={m.accentRim ? "1.7" : "1.2"}
      />
      <path
        d={innerWellPath(shape)}
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.48"
        strokeWidth="0.8"
        transform="translate(0.7 0.7)"
      />

      {shape === "book-locket" && (
        <g stroke={strokeTone} strokeOpacity="0.48" fill="none">
          <line x1="25" y1="12" x2="25" y2="88" strokeWidth="1.6" />
          <line x1="28" y1="12" x2="28" y2="88" stroke="#ffffff" strokeOpacity="0.42" strokeWidth="0.9" />
          <rect x="36" y="26" width="36" height="48" rx="3" strokeWidth="1" />
          <path d="M54 38 L57 47 L66 50 L57 53 L54 62 L51 53 L42 50 L51 47 Z" fill="#ffffff" fillOpacity="0.45" strokeWidth="0.8" />
        </g>
      )}

      {shape === "octagon" && (
        <g fill="none" stroke={strokeTone} strokeOpacity="0.45">
          {/* Stepped emerald-cut corner facets */}
          <line x1="30" y1="10" x2="34" y2="18" strokeWidth="0.9" />
          <line x1="70" y1="10" x2="66" y2="18" strokeWidth="0.9" />
          <line x1="86" y1="26" x2="78" y2="30" strokeWidth="0.9" />
          <line x1="86" y1="74" x2="78" y2="70" strokeWidth="0.9" />
          <line x1="70" y1="90" x2="66" y2="82" strokeWidth="0.9" />
          <line x1="30" y1="90" x2="34" y2="82" strokeWidth="0.9" />
          <line x1="14" y1="74" x2="22" y2="70" strokeWidth="0.9" />
          <line x1="14" y1="26" x2="22" y2="30" strokeWidth="0.9" />
          <polygon points="50,33 61,50 50,67 39,50" strokeWidth="1" fill="#ffffff" fillOpacity="0.2" />
          <circle cx="50" cy="50" r="3.6" fill="#ffffff" fillOpacity="0.85" strokeWidth="0.8" />
        </g>
      )}

      {shape === "starburst" && (
        <g transform="translate(50 50)">
          <g stroke={strokeTone} strokeOpacity="0.46" strokeWidth="0.95" strokeLinecap="round">
            <line x1="0" y1="-24" x2="0" y2="24" />
            <line x1="-24" y1="0" x2="24" y2="0" />
            <line x1="-17" y1="-17" x2="17" y2="17" />
            <line x1="17" y1="-17" x2="-17" y2="17" />
            <line x1="-9" y1="-22" x2="9" y2="22" strokeOpacity="0.3" />
            <line x1="9" y1="-22" x2="-9" y2="22" strokeOpacity="0.3" />
            <line x1="-22" y1="-9" x2="22" y2="9" strokeOpacity="0.3" />
            <line x1="22" y1="-9" x2="-22" y2="9" strokeOpacity="0.3" />
          </g>
          <circle r="6" fill="#ffffff" fillOpacity="0.82" stroke={strokeTone} strokeOpacity="0.48" strokeWidth="0.85" />
          <circle cx="-1.6" cy="-1.6" r="1.8" fill="#ffffff" />
        </g>
      )}

      {shape === "crescent" && (
        <g>
          {/* Sculpted raised crescent moon embracing the left bezel */}
          <path
            d="M46 18 A31 31 0 1 0 46 82 A24 24 0 1 1 46 18 Z"
            fill="#ffffff"
            fillOpacity="0.4"
            stroke={strokeTone}
            strokeOpacity="0.48"
            strokeWidth="0.95"
          />
          <path
            d="M64 38 L66.2 44.8 L73 47 L66.2 49.2 L64 56 L61.8 49.2 L55 47 L61.8 44.8 Z"
            fill="#ffffff"
            fillOpacity="0.85"
            stroke={strokeTone}
            strokeOpacity="0.42"
            strokeWidth="0.7"
          />
          <circle cx="52" cy="34" r="1.6" fill="#ffffff" opacity="0.85" />
          <circle cx="57" cy="64" r="1.3" fill="#ffffff" opacity="0.75" />
        </g>
      )}

      {shape === "cushion" && (
        <g transform="translate(50 50)" fill="none" stroke={strokeTone} strokeOpacity="0.44">
          <rect x="-18" y="-18" width="36" height="36" rx="9" strokeWidth="0.95" />
          <g strokeLinecap="round" strokeWidth="0.9">
            <line x1="0" y1="-12" x2="0" y2="12" />
            <line x1="-12" y1="0" x2="12" y2="0" />
          </g>
          <circle r="4.4" fill="#ffffff" fillOpacity="0.86" strokeWidth="0.8" />
          <circle cx="-1.3" cy="-1.3" r="1.3" fill="#ffffff" stroke="none" />
        </g>
      )}

      {!["book-locket", "octagon", "starburst", "crescent", "cushion"].includes(shape) && (
        <g transform={`translate(50 ${cy})`}>
          <g stroke={strokeTone} strokeOpacity="0.44" strokeWidth="0.9" strokeLinecap="round">
            <line x1="0" y1="-15" x2="0" y2="15" />
            <line x1="-15" y1="0" x2="15" y2="0" />
            <line x1="-9.5" y1="-9.5" x2="9.5" y2="9.5" />
            <line x1="9.5" y1="-9.5" x2="-9.5" y2="9.5" />
          </g>
          <circle r="4.5" fill="#ffffff" fillOpacity="0.85" stroke={strokeTone} strokeOpacity="0.45" strokeWidth="0.8" />
          <circle cx="-1.3" cy="-1.3" r="1.4" fill="#ffffff" />
        </g>
      )}
    </g>
  );
}

/**
 * Luxury 3D Hinged Locket Necklace supporting 10 locket shapes & 7 metal/chain weaves:
 * - Static thumbnail (3×3 grid & tray): pure-vector crisp beveled locket (zero filter blur)
 * - Interactive mode (Modal stage, Preview & Recipient): true CSS 3D hinged door
 *   (rotateY(-155deg) around left edge) revealing recessed framed photo on right bezel
 *   + delicate brushed-metal engraved inscription on left interior door.
 */
export function NecklaceArtwork({
  config,
  className = "gift-3d-svg",
  interactive = false,
  locketOpen = false,
  onToggleLocket,
  photoUrl = "",
}) {
  const uid = useId();
  const metalKey = config.metal || "warm-gold";
  const shape = config.pendant || "heart";
  const engraving = (config.engraving || "").trim();
  const m = METALS[metalKey] || METALS["warm-gold"];
  const outerD = pendantPath(shape);
  const innerD = innerWellPath(shape);
  const wellStroke = m.accentRim || m.rim;

  if (!interactive) {
    return (
      <svg
        viewBox="0 0 120 120"
        shapeRendering="geometricPrecision"
        className={`${className} gift-necklace-svg`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`${uid}-met`} x1="12%" y1="4%" x2="88%" y2="96%">
            <stop offset="0%" stopColor={m.hi} />
            <stop offset="34%" stopColor={m.mid} />
            <stop offset="72%" stopColor={m.hi} stopOpacity="0.92" />
            <stop offset="100%" stopColor={m.lo} />
          </linearGradient>
          <radialGradient id={`${uid}-pearl`} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="65%" stopColor="#f5ece0" />
            <stop offset="100%" stopColor="#cbbca6" />
          </radialGradient>
          <linearGradient id={`${uid}-sheen`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.58" />
            <stop offset="38%" stopColor="#ffffff" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        </defs>

        <g className="necklace-pendulum-group" style={{ transformOrigin: "60px 8px" }}>
          <LinkedChain uid={uid} m={m} yTop={8} yBail={45} spread={36} cx={60} />

          {/* Sculpted 3D jewelry bail */}
          <ellipse cx="60" cy="48.5" rx="3.8" ry="6.2" fill={`url(#${uid}-met)`} stroke={m.rim} strokeOpacity="0.55" strokeWidth="0.7" />
          <ellipse cx="60" cy="48.5" rx="1.6" ry="3.4" fill="#faf3ea" />

          {/* Pure-vector ambient contact shadow below pendant (zero filter blur) */}
          <ellipse cx="60" cy="112" rx="20" ry="3.2" fill="rgba(66,33,43,0.16)" />

          {/* Sculpted beveled locket body */}
          <g transform="translate(27 49) scale(0.66)">
            <path d={outerD} transform="translate(0 3)" fill="rgba(54,26,34,0.16)" />
            <rect x="8" y="40" width="6.5" height="20" rx="2.8" fill={`url(#${uid}-met)`} stroke={m.rim} strokeOpacity="0.55" strokeWidth="1" />
            <rect x="84" y="46" width="6" height="8" rx="2.5" fill={`url(#${uid}-met)`} stroke={m.rim} strokeOpacity="0.55" strokeWidth="0.9" />
            <path d={outerD} fill={`url(#${uid}-met)`} stroke={m.rim} strokeOpacity="0.52" strokeWidth="1.4" />
            <LocketFrontEmbossing shape={shape} m={m} />
            <path d={outerD} fill={`url(#${uid}-sheen)`} />
          </g>
        </g>
      </svg>
    );
  }

  return (
    <div
      className={`locket-3d-scene${locketOpen ? " is-open" : ""}`}
      style={{
        "--lk-hi": m.hi,
        "--lk-mid": m.mid,
        "--lk-lo": m.lo,
        "--lk-rim": m.rim,
        "--lk-engrave": m.engrave,
      }}
      onClick={onToggleLocket}
    >
      <svg viewBox="0 0 140 58" shapeRendering="geometricPrecision" className="locket-chain-svg" aria-hidden="true">
        <defs>
          <linearGradient id={`${uid}-met`} x1="10%" y1="0%" x2="90%" y2="100%">
            <stop offset="0%" stopColor={m.hi} />
            <stop offset="50%" stopColor={m.mid} />
            <stop offset="100%" stopColor={m.lo} />
          </linearGradient>
          <radialGradient id={`${uid}-pearl`} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="65%" stopColor="#f5ece0" />
            <stop offset="100%" stopColor="#cbbca6" />
          </radialGradient>
        </defs>
        <LinkedChain uid={uid} m={m} yTop={4} yBail={47} spread={50} cx={70} />
        <ellipse cx="70" cy="51.5" rx="4.2" ry="6.2" fill={`url(#${uid}-met)`} stroke={m.rim} strokeOpacity="0.55" strokeWidth="0.8" />
        <ellipse cx="70" cy="51.5" rx="1.7" ry="3.2" fill="rgba(255,250,244,0.8)" />
      </svg>

      <div className="locket-3d-rig">
        {/* RIGHT INTERIOR BEZEL: Recessed photo behind curved glass sheen */}
        <div className="locket-base-right">
          <svg viewBox="0 0 100 100" shapeRendering="geometricPrecision" className="locket-layer-svg" aria-hidden="true">
            <defs>
              <linearGradient id={`${uid}-bmet`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={m.hi} />
                <stop offset="48%" stopColor={m.mid} />
                <stop offset="100%" stopColor={m.lo} />
              </linearGradient>
              <radialGradient id={`${uid}-well`} cx="45%" cy="40%" r="65%">
                <stop offset="0%" stopColor={m.innerHi} />
                <stop offset="100%" stopColor={m.innerLo} />
              </radialGradient>
              <linearGradient id={`${uid}-glass`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.42" />
                <stop offset="35%" stopColor="#ffffff" stopOpacity="0.06" />
                <stop offset="70%" stopColor="#ffffff" stopOpacity="0" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0.18" />
              </linearGradient>
              <clipPath id={`${uid}-photoclip`}>
                <path d={innerD} />
              </clipPath>
            </defs>

            <rect x="85" y="45" width="7" height="10" rx="3" fill={`url(#${uid}-bmet)`} stroke={m.rim} strokeOpacity="0.55" strokeWidth="1" />
            <rect x="7" y="38" width="7.5" height="24" rx="3.2" fill={`url(#${uid}-bmet)`} stroke={m.rim} strokeOpacity="0.6" strokeWidth="1" />
            <line x1="7.5" y1="45" x2="14" y2="45" stroke={m.rim} strokeOpacity="0.45" strokeWidth="1" />
            <line x1="7.5" y1="55" x2="14" y2="55" stroke={m.rim} strokeOpacity="0.45" strokeWidth="1" />

            <path d={outerD} fill={`url(#${uid}-bmet)`} stroke={m.rim} strokeOpacity="0.52" strokeWidth="1.5" />
            {shape === "crescent" && (
              <path
                d="M46 16 A34 34 0 1 0 46 84 A28 28 0 1 1 46 16 Z"
                fill={m.accentRim || m.hi}
                fillOpacity="0.34"
              />
            )}
            <path d={innerD} fill={`url(#${uid}-well)`} stroke={wellStroke} strokeOpacity={m.accentRim ? "0.9" : "0.5"} strokeWidth={m.accentRim ? "2.1" : "1.2"} />

            {photoUrl ? (
              <image
                href={photoUrl}
                x="14"
                y="12"
                width="72"
                height="76"
                preserveAspectRatio="xMidYMid slice"
                clipPath={`url(#${uid}-photoclip)`}
              />
            ) : (
              <g clipPath={`url(#${uid}-photoclip)`} opacity="0.55">
                <path
                  d="M50 61 C38 52 37 42 43 38 C46.5 35.5 49 38 50 40.5 C51 38 53.5 35.5 57 38 C63 42 62 52 50 61 Z"
                  fill="none"
                  stroke={m.engrave}
                  strokeWidth="1.6"
                />
              </g>
            )}

            <path d={innerD} fill="none" stroke="rgba(48,22,28,0.22)" strokeWidth="2.2" clipPath={`url(#${uid}-photoclip)`} />
            <path d={innerD} fill={`url(#${uid}-glass)`} />
          </svg>
        </div>

        {/* HINGED 3D FRONT DOOR (swings open -155deg around left hinge) */}
        <div className="locket-door">
          <div className="locket-door-front">
            <svg viewBox="0 0 100 100" shapeRendering="geometricPrecision" className="locket-layer-svg" aria-hidden="true">
              <defs>
                <linearGradient id={`${uid}-fmet`} x1="12%" y1="4%" x2="88%" y2="96%">
                  <stop offset="0%" stopColor={m.hi} />
                  <stop offset="36%" stopColor={m.mid} />
                  <stop offset="72%" stopColor={m.hi} stopOpacity="0.92" />
                  <stop offset="100%" stopColor={m.lo} />
                </linearGradient>
                <linearGradient id={`${uid}-fsheen`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.56" />
                  <stop offset="36%" stopColor="#ffffff" stopOpacity="0.06" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d={outerD} fill={`url(#${uid}-fmet)`} stroke={m.rim} strokeOpacity="0.52" strokeWidth="1.5" />
              <LocketFrontEmbossing shape={shape} m={m} />
              <path d={outerD} fill={`url(#${uid}-fsheen)`} />
            </svg>
          </div>

          <div className="locket-door-inside">
            <svg viewBox="0 0 100 100" shapeRendering="geometricPrecision" className="locket-layer-svg" aria-hidden="true">
              <defs>
                <linearGradient id={`${uid}-inmet`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={m.innerHi} />
                  <stop offset="55%" stopColor={m.mid} />
                  <stop offset="100%" stopColor={m.innerLo} />
                </linearGradient>
                <pattern id={`${uid}-brush`} width="100" height="4" patternUnits="userSpaceOnUse">
                  <line x1="0" y1="1" x2="100" y2="1" stroke="#ffffff" strokeOpacity="0.16" strokeWidth="0.6" />
                  <line x1="0" y1="3" x2="100" y2="3" stroke={m.rim} strokeOpacity="0.08" strokeWidth="0.5" />
                </pattern>
              </defs>
              <path d={outerD} fill={`url(#${uid}-inmet)`} stroke={m.rim} strokeOpacity="0.5" strokeWidth="1.4" />
              <path d={innerD} fill={`url(#${uid}-brush)`} stroke={wellStroke} strokeOpacity={m.accentRim ? "0.7" : "0.34"} strokeWidth="1.1" />
            </svg>
            <div className="locket-engraving-plate">
              {engraving ? (
                <span className="locket-engraved-text" dir="auto">
                  {engraving}
                </span>
              ) : (
                <span className="locket-engraved-flourish" aria-hidden="true">
                  ✦
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
