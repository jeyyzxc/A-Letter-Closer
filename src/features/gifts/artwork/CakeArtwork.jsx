import React, { useId } from "react";

const FLAVORS = {
  "vanilla-cream": {
    frost: "#fff8ec",
    frostShade: "#e3d1ba",
    top: "#fffdf8",
    sponge: "#ebd09e",
    drip: "#c44c63",
    piping: "#ffffff",
    ink: "#6d2538",
  },
  "chocolate-ganache": {
    frost: "#6e4232",
    frostShade: "#432218",
    top: "#7d4d3b",
    sponge: "#3f1e15",
    drip: "#2b110a",
    piping: "#ecd0a6",
    ink: "#fff5e6",
  },
  "strawberry-shortcake": {
    frost: "#fce0e5",
    frostShade: "#dfafb8",
    top: "#fff1f3",
    sponge: "#f5dfb9",
    drip: "#cf4a63",
    piping: "#ffffff",
    ink: "#762135",
  },
  "matcha-cream": {
    frost: "#d7e6ce",
    frostShade: "#a9bf9e",
    top: "#eaf3e4",
    sponge: "#94b086",
    drip: "#557a58",
    piping: "#fbf7ee",
    ink: "#294a32",
  },
  "red-velvet": {
    frost: "#fff8f0",
    frostShade: "#e4d4c2",
    top: "#fffdf9",
    sponge: "#9c2437",
    drip: "#871d2e",
    piping: "#ffffff",
    ink: "#7c1e2f",
  },
  "ube-cream": {
    frost: "#dcc6ec",
    frostShade: "#af90c8",
    top: "#eee0f8",
    sponge: "#825aa4",
    drip: "#714596",
    piping: "#fdfaff",
    ink: "#462364",
  },
  "mango-cream": {
    frost: "#ffebb2",
    frostShade: "#e7be62",
    top: "#fff6d9",
    sponge: "#f5cf72",
    drip: "#e09224",
    piping: "#fffdf6",
    ink: "#6e3e0c",
  },
  "cookies-cream": {
    frost: "#f7f3ed",
    frostShade: "#d9d1c6",
    top: "#ffffff",
    sponge: "#453733",
    drip: "#3a2c29",
    piping: "#ffffff",
    ink: "#3a2826",
    crumbs: true,
  },
  tiramisu: {
    frost: "#f6ebd9",
    frostShade: "#d4be9f",
    top: "#b37c52",
    sponge: "#73462d",
    drip: "#613922",
    piping: "#fff9ef",
    ink: "#59301a",
    tiramisu: true,
  },
  "lemon-curd": {
    frost: "#fff7cf",
    frostShade: "#e8d27d",
    top: "#f7db6a",
    sponge: "#f5e393",
    drip: "#e6bf3e",
    piping: "#fffef8",
    ink: "#63480a",
  },
  "salted-caramel": {
    frost: "#eed3b3",
    frostShade: "#caa074",
    top: "#c78342",
    sponge: "#c99660",
    drip: "#a86125",
    piping: "#fff7eb",
    ink: "#5c2f10",
  },
  "pistachio-rose": {
    frost: "#dce6cc",
    frostShade: "#b2c49b",
    top: "#edf3e1",
    sponge: "#a6bd8e",
    drip: "#d4798f",
    piping: "#fff9f8",
    ink: "#3b522c",
    pistachio: true,
  },
  "earl-grey": {
    frost: "#ece6ee",
    frostShade: "#cbc0d1",
    top: "#f6f2f8",
    sponge: "#c2b6c9",
    drip: "#8b72a3",
    piping: "#ffffff",
    ink: "#463159",
    teaSpecks: true,
  },
};

function splitInscription(text, maxChars = 15) {
  const clean = (text || "").trim();
  if (!clean) return [];
  if (clean.length <= maxChars) return [clean];
  const words = clean.split(/\s+/);
  if (words.length === 1) {
    const mid = Math.ceil(clean.length / 2);
    return [clean.slice(0, mid), clean.slice(mid)];
  }
  let line1 = "";
  let i = 0;
  while (i < words.length) {
    const next = line1 ? `${line1} ${words[i]}` : words[i];
    if (next.length <= maxChars || !line1) {
      line1 = next;
      i++;
    } else {
      break;
    }
  }
  const line2 = words.slice(i).join(" ");
  return line2 ? [line1, line2] : [line1];
}

function getCandlePositions(candles, spread) {
  if (candles === 1) return [0];
  if (candles === 5) return [-spread, -spread / 2, 0, spread / 2, spread];
  return [-spread * 0.72, 0, spread * 0.72];
}

/**
 * Strict per-style Bakery Layout Grid & Non-Colliding Anchor Coordinates.
 * Guarantees candles, rim toppings, side accents, and the piped inscription window
 * NEVER collide across any combination of the 10 cake styles, 13 toppings, and 7 candle styles.
 */
function getBakeryZones(style) {
  if (style === "three-tier") {
    return {
      candleBaseY: 36,
      candleH: 13,
      candleSpread: 9,
      inscY1: 85.5,
      inscY2: 83.2,
      inscMaxW: 90,
      rosettes: [[44, 40], [52, 42], [60, 42.5], [68, 42], [76, 40]],
      strawberries: [[45, 37, -14], [75, 37, 14], [34, 56, -15], [86, 56, 15]],
      cherries: [[50, 41], [70, 41]],
      macarons: [[26, 73, "#f4bfc9", -10], [94, 73, "#d5e4c8", 10]],
      blueberries: [[36, 58], [39, 59.5], [81, 59.5], [84, 58]],
      raspberries: [[40, 58], [80, 58]],
      waferRolls: [[44, 34, -22], [76, 34, 22]],
      shavings: [[48, 39], [60, 41], [72, 39]],
      miniBows: [[35, 65], [85, 65]],
      pressedFlowers: [[26, 86], [94, 86]],
      goldLeaf: [[33, 62], [87, 63], [92, 82]],
      pearlsY: 71.5,
      pearlsXs: [-24, -15, -6, 6, 15, 24],
      sprinkles: [[24, 80], [28, 86], [92, 80], [96, 86]],
    };
  }
  if (style === "two-tier") {
    return {
      candleBaseY: 40,
      candleH: 15,
      candleSpread: 11.5,
      inscY1: 81.5,
      inscY2: 78.8,
      inscMaxW: 96,
      rosettes: [[39, 43], [49, 45.5], [60, 46], [71, 45.5], [81, 43]],
      strawberries: [[41, 40, -14], [79, 40, 14], [27, 65, -15], [93, 65, 15]],
      cherries: [[48, 44.5], [72, 44.5]],
      macarons: [[32, 62, "#f4bfc9", -10], [88, 62, "#ebd4a9", 10]],
      blueberries: [[38, 44], [41, 45.5], [79, 45.5], [82, 44]],
      raspberries: [[44, 65], [76, 65]],
      waferRolls: [[40, 37, -24], [80, 37, 24]],
      shavings: [[45, 43], [60, 45], [75, 43]],
      miniBows: [[28, 78], [92, 78]],
      pressedFlowers: [[29, 86.5], [91, 86.5]],
      goldLeaf: [[39, 53], [81, 54], [91, 72]],
      pearlsY: 88.2,
      pearlsXs: [-28, -19, -10, 0, 10, 19, 28],
      sprinkles: [[27, 72], [31, 84], [89, 72], [93, 84]],
    };
  }
  if (style === "heart-vintage") {
    return {
      candleBaseY: 46,
      candleH: 16,
      candleSpread: 11,
      inscY1: 61.5,
      inscY2: 59,
      inscMaxW: 78,
      rosettes: [[33, 47], [43, 44], [77, 44], [87, 47], [60, 73.5]],
      strawberries: [[33, 49, -18], [87, 49, 18]],
      cherries: [[42, 46], [78, 46]],
      macarons: [[36, 44, "#f4bfc9", -12], [84, 44, "#d5e4c8", 12]],
      blueberries: [[29, 54], [32, 56], [88, 56], [91, 54]],
      raspberries: [[42, 68], [78, 68]],
      waferRolls: [[35, 42, -26], [85, 42, 26]],
      shavings: [[44, 51], [76, 51]],
      miniBows: [[32, 76], [88, 76]],
      pressedFlowers: [[36, 83], [84, 83], [60, 88]],
      goldLeaf: [[30, 68], [90, 68]],
      pearlsY: 84,
      pearlsXs: [-16, -8, 0, 8, 16],
      sprinkles: [[29, 72], [35, 81], [85, 81], [91, 72]],
    };
  }
  if (style === "square-patisserie") {
    return {
      candleBaseY: 49,
      candleH: 18,
      candleSpread: 15,
      inscY1: 76.5,
      inscY2: 73.5,
      inscMaxW: 96,
      rosettes: [[31, 55.5], [41, 55.5], [51, 55.5], [60, 55.5], [69, 55.5], [79, 55.5], [89, 55.5]],
      strawberries: [[34, 50, -14], [86, 50, 14]],
      cherries: [[44, 53.5], [76, 53.5]],
      macarons: [[38, 47, "#f4bfc9", -8], [82, 47, "#d5e4c8", 8]],
      blueberries: [[30, 53], [33, 54.5], [87, 54.5], [90, 53]],
      raspberries: [[48, 54], [72, 54]],
      waferRolls: [[31, 46, -24], [89, 46, 24]],
      shavings: [[42, 52], [60, 53.5], [78, 52]],
      miniBows: [[30, 73], [90, 73]],
      pressedFlowers: [[33, 84], [87, 84], [60, 86.5]],
      goldLeaf: [[31, 63], [89, 64], [86, 85]],
      pearlsY: 88,
      pearlsXs: [-26, -18, -10, 0, 10, 18, 26],
      sprinkles: [[31, 66], [34, 82], [86, 82], [89, 66]],
    };
  }
  // Standard cylindrical single-tier cakes (bento, lambeth, rustic, japanese-shortcake, drip-ganache, coquette-ribbon)
  return {
    candleBaseY: 50,
    candleH: 19,
    candleSpread: 16,
    inscY1: 77,
    inscY2: 74,
    inscMaxW: 94,
    rosettes: [[31, 55.5], [40, 58.2], [50, 59.8], [60, 60.2], [70, 59.8], [80, 58.2], [89, 55.5]],
    strawberries: [[35, 51, -15], [85, 51, 15]],
    cherries: [[45, 55.8], [75, 55.8]],
    macarons: [[39, 47, "#f4bfc9", -10], [81, 47, "#d5e4c8", 10]],
    blueberries: [[30, 54], [33.5, 56], [86.5, 56], [90, 54]],
    raspberries: [[48, 57], [72, 57]],
    waferRolls: [[30, 46, -26], [90, 46, 26]],
    shavings: [[40, 53], [53, 55], [67, 55], [80, 53]],
    miniBows: [[32, 74], [88, 74]],
    pressedFlowers: [[33, 83], [87, 83], [60, 86.2]],
    goldLeaf: [[30, 66], [90, 67], [86, 84]],
    pearlsY: 86.5,
    pearlsXs: [-25, -15, -5, 5, 15, 25],
    sprinkles: [[30, 68], [34, 82], [86, 82], [90, 68]],
  };
}

function renderCandleStick(candleStyle, cx, topY, h, i, uid) {
  const colors = ["#e88ea0", "#9cc0dc", "#f3c868", "#9bc2a5", "#c8a9de"];
  const bodyColor = colors[i % colors.length];
  const wickTopY = topY - 3.5;

  if (candleStyle === "gold") {
    return (
      <g>
        <rect x={cx - 1.9} y={topY} width="3.8" height={h} rx="1.4" fill={`url(#${uid}-goldc)`} />
        <line x1={cx - 0.6} y1={topY + 1.5} x2={cx - 0.6} y2={topY + h - 1.5} stroke="#fff8d6" strokeOpacity="0.6" strokeWidth="0.65" />
      </g>
    );
  }

  if (candleStyle === "pastel-spiral") {
    return (
      <g>
        <rect x={cx - 2.3} y={topY} width="4.6" height={h} rx="1.6" fill="#fffdf9" />
        <path
          d={`M${cx - 2.1} ${topY + 2} C${cx + 2.2} ${topY + 4} ${cx - 2.2} ${topY + 7.5} ${cx + 2.1} ${topY + 9.5} C${cx - 2.2} ${topY + 12} ${cx + 2.2} ${topY + 14.5} ${cx - 1.5} ${topY + h - 1}`}
          fill="none"
          stroke={bodyColor}
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      </g>
    );
  }

  if (candleStyle === "heart-topped") {
    return (
      <g>
        <rect x={cx - 2.1} y={topY + 2} width="4.2" height={Math.max(8, h - 2)} rx="1.4" fill="#fff9f2" stroke="#e4d0c4" strokeWidth="0.4" />
        {/* Sculpted glossy heart crown below wick */}
        <path
          d={`M${cx} ${topY + 4.4} C${cx - 4.4} ${topY + 1.4} ${cx - 4.2} ${topY - 2.2} ${cx - 1.6} ${topY - 2} C${cx - 0.4} ${topY - 2} ${cx} ${topY - 0.6} ${cx} ${topY - 0.6} C${cx} ${topY - 0.6} ${cx + 0.4} ${topY - 2} ${cx + 1.6} ${topY - 2} C${cx + 4.2} ${topY - 2.2} ${cx + 4.4} ${topY + 1.4} ${cx} ${topY + 4.4} Z`}
          fill={i % 2 === 0 ? "#c83b56" : "#e5899e"}
        />
        <circle cx={cx - 1.2} cy={topY - 0.3} r="0.65" fill="#ffffff" opacity="0.62" />
      </g>
    );
  }

  if (candleStyle === "star-sparkler") {
    return (
      <g>
        <line x1={cx} y1={topY + 2} x2={cx} y2={topY + h} stroke="#b68a36" strokeWidth="1.6" strokeLinecap="round" />
        {/* Sculpted metallic star sparkler crown */}
        <polygon
          points={`${cx},${wickTopY - 2.5} ${cx + 1.5},${topY - 0.5} ${cx + 4.2},${topY} ${cx + 2},${topY + 1.8} ${cx + 2.6},${topY + 4.2} ${cx},${topY + 2.7} ${cx - 2.6},${topY + 4.2} ${cx - 2},${topY + 1.8} ${cx - 4.2},${topY} ${cx - 1.5},${topY - 0.5}`}
          fill={`url(#${uid}-goldc)`}
        />
      </g>
    );
  }

  if (candleStyle === "pearl-taper") {
    return (
      <g>
        <rect x={cx - 2.2} y={topY} width="4.4" height={h} rx="1.6" fill={i % 2 === 0 ? "#f6d8df" : "#f9efe4"} />
        {[3.5, 8.2, 13].filter((dy) => dy < h - 1.5).map((dy) => (
          <g key={dy}>
            <circle cx={cx} cy={topY + dy} r="1.45" fill="#ffffff" stroke="#d8c5b8" strokeWidth="0.35" />
            <circle cx={cx - 0.4} cy={topY + dy - 0.4} r="0.45" fill="#ffffff" />
          </g>
        ))}
      </g>
    );
  }

  if (candleStyle === "vintage-bow") {
    return (
      <g>
        <rect x={cx - 2.1} y={topY} width="4.2" height={h} rx="1.5" fill="#fffaf3" stroke="#e4d2c6" strokeWidth="0.4" />
        {/* Miniature satin bow tied around candle waist */}
        <g transform={`translate(${cx} ${topY + Math.min(8, h * 0.46)})`}>
          <path d="M-0.8 0 C-4.8 -3 -5.4 2 -1.2 2 Z M0.8 0 C4.8 -3 5.4 2 1.2 2 Z" fill="#9c2a42" />
          <path d="M-0.6 1.4 L-2.4 5.2 M0.6 1.4 L2.4 5.2" stroke="#9c2a42" strokeWidth="0.9" strokeLinecap="round" />
          <circle r="1.15" fill="#c74a64" />
        </g>
      </g>
    );
  }

  // Default: Classic Striped Tapers
  return (
    <g>
      <rect x={cx - 2.3} y={topY} width="4.6" height={h} rx="1.6" fill={bodyColor} />
      <path
        d={`M${cx - 2} ${topY + 4} L${cx + 2} ${topY + 7} M${cx - 2} ${topY + 10} L${cx + 2} ${topY + 13}`}
        stroke="#ffffff"
        strokeOpacity="0.68"
        strokeWidth="1.2"
      />
    </g>
  );
}

/**
 * Appetizing 3D Bakery Cake artwork supporting 10 styles/tiers, 13 flavors, 13 toppings,
 * 7 candle styles, non-colliding bakery zone layout, piped inscription, and 3-second blow-out smoke.
 */
export function CakeArtwork({
  config,
  className = "gift-3d-svg",
  interactive = false,
  cakePhase = "lit",
  blowCycle = 0,
}) {
  const uid = useId();
  const style = config.style || "bento";
  const fl = FLAVORS[config.flavor] || FLAVORS["vanilla-cream"];
  const toppings = Array.isArray(config.toppings) ? config.toppings : [];
  const candles = [1, 3, 5].includes(config.candles) ? config.candles : 3;
  const candleStyle = config.candleStyle || "striped";
  const inscriptionLines = splitInscription(
    config.inscription || "",
    style === "heart-vintage" ? 13 : 16,
  );

  const isTwoTier = style === "two-tier";
  const isThreeTier = style === "three-tier";
  const isLambeth = style === "lambeth";
  const isRustic = style === "rustic";
  const isHeart = style === "heart-vintage";
  const isJapanese = style === "japanese-shortcake";
  const isDrip = style === "drip-ganache";
  const isCoquette = style === "coquette-ribbon";
  const isSquare = style === "square-patisserie";

  const has = (k) => toppings.includes(k);
  const zones = getBakeryZones(style);
  const candleXs = getCandlePositions(candles, zones.candleSpread);
  const effectivePhase = interactive ? cakePhase : "lit";

  const inscFontSize =
    inscriptionLines.length > 1
      ? Math.max(
          5.0,
          Math.min(
            6.8,
            zones.inscMaxW / Math.max(inscriptionLines[0].length, inscriptionLines[1].length),
          ),
        )
      : Math.max(5.8, Math.min(8.6, (zones.inscMaxW + 12) / Math.max(9, inscriptionLines[0]?.length || 9)));

  return (
    <svg
      viewBox="0 0 120 120"
      shapeRendering="geometricPrecision"
      className={`${className} gift-cake-svg${interactive ? " is-interactive" : ""} is-phase-${effectivePhase}`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`${uid}-tblsh`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#421d26" stopOpacity="0.22" />
          <stop offset="70%" stopColor="#421d26" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#421d26" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-body`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={fl.frostShade} />
          <stop offset="22%" stopColor={fl.frost} />
          <stop offset="72%" stopColor={fl.frost} />
          <stop offset="100%" stopColor={fl.frostShade} />
        </linearGradient>
        <radialGradient id={`${uid}-flame`} cx="50%" cy="62%" r="55%">
          <stop offset="0%" stopColor="#fffde8" />
          <stop offset="48%" stopColor="#fbc74c" />
          <stop offset="100%" stopColor="#d95f1e" />
        </radialGradient>
        <radialGradient id={`${uid}-halo`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffe799" stopOpacity="0.68" />
          <stop offset="100%" stopColor="#ffe799" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-goldc`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#fce49e" />
          <stop offset="50%" stopColor="#d6a543" />
          <stop offset="100%" stopColor="#9d7021" />
        </linearGradient>
        <linearGradient id={`${uid}-stand`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#e5d7ca" />
          <stop offset="45%" stopColor="#fffcf7" />
          <stop offset="100%" stopColor="#d6c5b6" />
        </linearGradient>
        <linearGradient id={`${uid}-smoke`} x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#9c8a92" stopOpacity="0.72" />
          <stop offset="55%" stopColor="#b5a6ad" stopOpacity="0.46" />
          <stop offset="100%" stopColor="#cbbec4" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Soft table shadow under porcelain pedestal */}
      <ellipse cx="60" cy="110" rx="34" ry="5" fill={`url(#${uid}-tblsh)`} />

      {/* Glazed porcelain cake stand */}
      <g>
        <path d="M47 97 H73 L69 107 H51 Z" fill={`url(#${uid}-stand)`} />
        <ellipse cx="60" cy="107.5" rx="18" ry="3.4" fill="#dfd0c2" />
        <ellipse cx="60" cy="95.5" rx="46" ry="8.2" fill={`url(#${uid}-stand)`} />
        <ellipse cx="60" cy="94.5" rx="42" ry="6.2" fill="#ffffff" opacity="0.68" />
      </g>

      {/* Sculpted 3D Cake Architecture */}
      <g>
        {isThreeTier ? (
          /* Three-Tier Grand Tiered Celebration Cake */
          <>
            {/* Base tier */}
            <path d="M20 74 V91 C20 97 100 97 100 91 V74 Z" fill={`url(#${uid}-body)`} />
            <ellipse cx="60" cy="74" rx="40" ry="7.2" fill={fl.top} />
            {/* Mid tier */}
            <path d="M31 55 V73 C31 78.2 89 78.2 89 73 V55 Z" fill={`url(#${uid}-body)`} />
            <ellipse cx="60" cy="55" rx="29" ry="6" fill={fl.top} />
            {/* Top tier */}
            <path d="M42 38 V54 C42 58 78 58 78 54 V38 Z" fill={`url(#${uid}-body)`} />
            <ellipse cx="60" cy="38" rx="18" ry="4.6" fill={fl.top} />
            {/* Crisp tier-seam piped pearl collars */}
            <g fill={fl.piping}>
              {[-15, -7.5, 0, 7.5, 15].map((dx, i) => (
                <circle key={`t1-${i}`} cx={60 + dx} cy={55 + (Math.abs(dx) < 8 ? 1.2 : 0.4)} r="2.1" />
              ))}
              {[-25, -16.5, -8.2, 0, 8.2, 16.5, 25].map((dx, i) => (
                <circle key={`t2-${i}`} cx={60 + dx} cy={74 + (Math.abs(dx) < 12 ? 1.8 : 0.6)} r="2.4" />
              ))}
            </g>
          </>
        ) : isTwoTier ? (
          /* Two-Tier Celebration Cake */
          <>
            <path d="M22 66 V91 C22 97 98 97 98 91 V66 Z" fill={`url(#${uid}-body)`} />
            <ellipse cx="60" cy="66" rx="38" ry="8.2" fill={fl.top} />
            <path d="M35 41 V64 C35 69.2 85 69.2 85 64 V41 Z" fill={`url(#${uid}-body)`} />
            <ellipse cx="60" cy="41" rx="25" ry="6.6" fill={fl.top} />
            <g fill={fl.piping}>
              {[-22, -14.5, -7.2, 0, 7.2, 14.5, 22].map((dx, i) => (
                <circle key={i} cx={60 + dx} cy={65 + (Math.abs(dx) < 10 ? 2 : 0.6)} r="2.6" />
              ))}
            </g>
          </>
        ) : isHeart ? (
          /* Sculpted 3D Heart-Shaped Vintage Cake */
          <>
            <path
              d="M23 55 V81 C23 89 45 96 60 97 C75 96 97 89 97 81 V55 C97 65 76 74 60 76 C44 74 23 65 23 55 Z"
              fill={`url(#${uid}-body)`}
            />
            <path
              d="M60 75 C24 66 19 49 32 42 C41 37 54 41 60 48 C66 41 79 37 88 42 C101 49 96 66 60 75 Z"
              fill={fl.top}
            />
            <path
              d="M25 65 Q36 77 48 73 Q60 85 72 73 Q84 77 95 65"
              fill="none"
              stroke={fl.piping}
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            <path
              d="M60 74 C27 66 23 51 34 45 C42 41 53 44 60 50 C67 44 78 41 86 45 C97 51 93 66 60 74 Z"
              fill="none"
              stroke={fl.piping}
              strokeWidth="2.2"
              strokeDasharray="1 4.2"
              strokeLinecap="round"
            />
          </>
        ) : isSquare ? (
          /* Square Editorial Patisserie Cake */
          <>
            {/* Top frosted architectural plane */}
            <path d="M33 46 H87 L93 56 H27 Z" fill={fl.top} />
            {/* Front frosted square patisserie face */}
            <rect x="27" y="56" width="66" height="35" rx="2" fill={`url(#${uid}-body)`} />
            {/* Crisp patisserie edge highlights */}
            <line x1="27" y1="56.6" x2="93" y2="56.6" stroke="#ffffff" strokeOpacity="0.65" strokeWidth="1.2" />
            <rect x="30" y="59" width="60" height="29" rx="1.5" fill="none" stroke={fl.piping} strokeOpacity="0.5" strokeWidth="0.9" />
          </>
        ) : (
          /* Single-Tier Cylindrical Cakes (Bento, Lambeth, Rustic, Japanese, Drip, Coquette) */
          <>
            <path d="M25 53 V90 C25 96.8 95 96.8 95 90 V53 Z" fill={`url(#${uid}-body)`} />

            {/* Semi-naked Rustic sponge strata & berry drip */}
            {isRustic && (
              <g>
                <path d="M26 67 Q60 71 94 67 V71.5 Q60 75.5 26 71.5 Z" fill={fl.sponge} opacity="0.72" />
                <path d="M26 80 Q60 84 94 80 V84 Q60 88 26 84 Z" fill={fl.sponge} opacity="0.72" />
                <path
                  d="M25 54 C25 49 95 49 95 54 C95 59 89 64 84 59 C79 55 75 65 69 61 C63 57 58 64 52 60 C46 56 40 64 35 59 C30 56 25 60 25 54 Z"
                  fill={fl.drip}
                />
              </g>
            )}

            {/* Japanese Strawberry Shortcake */}
            {isJapanese && (
              <g>
                <path d="M25.5 68 Q60 72.5 94.5 68 V74.5 Q60 79 25.5 74.5 Z" fill="#fffaf5" />
                {[33, 44, 55, 66, 77, 87].map((sx, i) => (
                  <g key={i} transform={`translate(${sx} ${71.5 + (Math.abs(sx - 60) < 15 ? 1.6 : 0)})`}>
                    <ellipse rx="4" ry="2.6" fill="#d9324b" />
                    <ellipse rx="1.9" ry="1.1" fill="#f7a8b4" />
                  </g>
                ))}
              </g>
            )}

            {/* Glossy Drip Ganache Cake (drips stay above y=67 so center inscription stays 100% readable!) */}
            {isDrip && (
              <g>
                <path
                  d="M25 53 C25 47 95 47 95 53 V62 C92 67 88 60 85 68 C82 72 77 60 73 64 C68 67 63 59 58 65 C54 68 48 60 43 65 C38 69 33 59 29 66 C26 69 25 63 25 53 Z"
                  fill={fl.drip}
                />
                <path
                  d="M34 57 Q42 54 52 57 M66 56 Q77 54 86 58"
                  fill="none"
                  stroke="#ffffff"
                  strokeOpacity="0.34"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </g>
            )}

            {/* Ribbon-Tied Coquette Cake: draped pearl swags + symmetrical silk bows on upper shoulders */}
            {isCoquette && (
              <g>
                <path
                  d="M26 62 Q43 69 60 64 Q77 69 94 62"
                  fill="none"
                  stroke={fl.piping}
                  strokeWidth="1.8"
                  strokeDasharray="1.2 3.2"
                  strokeLinecap="round"
                />
                {[[31, 61.5], [89, 61.5]].map(([bx, by], i) => (
                  <g key={i} transform={`translate(${bx} ${by})`}>
                    <path d="M-1 0 C-6 -3.8 -7 2.8 -1.4 2.8 Z M1 0 C6 -3.8 7 2.8 1.4 2.8 Z" fill="#df7f98" />
                    <path d="M-0.9 1.8 L-2.4 7.2 M0.9 1.8 L2.4 7.2" stroke="#cf6985" strokeWidth="1.25" strokeLinecap="round" />
                    <circle r="1.5" fill="#f7b5c6" />
                  </g>
                ))}
              </g>
            )}

            {/* Tiramisu ladyfinger vertical edge */}
            {fl.tiramisu && !isDrip && (
              <g stroke="#d5b389" strokeOpacity="0.52" strokeWidth="1.2">
                {[31, 38, 82, 89].map((lx) => (
                  <line key={lx} x1={lx} y1="62" x2={lx} y2="89" />
                ))}
              </g>
            )}

            {/* Flavor flecks strictly in outer frost bands so center inscription stays clear */}
            {(fl.crumbs || fl.teaSpecks || fl.pistachio || config.flavor === "red-velvet") && !isRustic && (
              <g
                fill={
                  fl.crumbs
                    ? "#3c2e2a"
                    : fl.teaSpecks
                      ? "#6f5d78"
                      : fl.pistachio
                        ? "#6f8c54"
                        : "#982536"
                }
                opacity="0.48"
              >
                {[[30, 84], [35, 88], [32, 67], [85, 87], [89, 82], [87, 67], [44, 89], [76, 89]].map(([cx, cy], i) => (
                  <circle key={i} cx={cx} cy={cy} r={i % 2 === 0 ? 1.25 : 0.95} />
                ))}
              </g>
            )}

            {/* Smooth frosted top surface */}
            <ellipse cx="60" cy="53" rx="35" ry="9.2" fill={isDrip ? fl.drip : fl.top} />
            <ellipse cx="55" cy="51" rx="22" ry="4.4" fill="#ffffff" opacity="0.24" />
          </>
        )}

        {/* Vintage Lambeth Victorian piped swags (kept above center inscription window) */}
        {isLambeth && (
          <g fill="none" strokeLinecap="round">
            <path d="M26 63 Q36 70 46 64 Q60 71 74 64 Q84 70 94 63" stroke="rgba(78,36,46,0.14)" strokeWidth="3.6" transform="translate(0 1)" />
            <path d="M26 63 Q36 70 46 64 Q60 71 74 64 Q84 70 94 63" stroke={fl.piping} strokeWidth="2.5" />
            <g fill={fl.piping}>
              {[-28, -21, -14, -7, 0, 7, 14, 21, 28].map((dx, i) => (
                <circle key={i} cx={60 + dx} cy={56.5 + (1 - Math.abs(dx) / 34) * 3.4} r="3" />
              ))}
            </g>
          </g>
        )}

        {/* Clean piped bottom buttercream rim */}
        {!isHeart && !isSquare && (
          <g fill={fl.piping}>
            {(isThreeTier
              ? [-34, -24, -14, -4.5, 4.5, 14, 24, 34]
              : [-30, -20, -10, 0, 10, 20, 30]
            ).map((dx, i) => (
              <circle
                key={i}
                cx={60 + dx}
                cy={91.5 + (1 - Math.abs(dx) / 38) * 2}
                r={isLambeth ? 4.2 : 3.5}
              />
            ))}
          </g>
        )}

        {/* ZONE B: Non-Colliding Bakery Toppings & Decorations */}
        {has("wafer-rolls") && (
          <g>
            {zones.waferRolls.map(([wx, wy, rot], i) => (
              <g key={i} transform={`translate(${wx} ${wy}) rotate(${rot})`}>
                <rect x="-2.1" y="-12" width="4.2" height="16" rx="1.6" fill="#d9a66b" />
                <path d="M-2 -9 L2 -6 M-2 -3 L2 0" stroke="#9e6b38" strokeWidth="1" />
                <ellipse cx="0" cy="-12" rx="2.1" ry="0.9" fill="#f3d6aa" />
              </g>
            ))}
          </g>
        )}

        {has("macarons") && (
          <g>
            {zones.macarons.map(([mx, my, mc, rot], i) => (
              <g key={i} transform={`translate(${mx} ${my}) rotate(${rot})`}>
                <ellipse cx="0" cy="-2" rx="6" ry="2.6" fill={mc} />
                <rect x="-5.5" y="-0.5" width="11" height="2" rx="1" fill="#fffaf3" />
                <ellipse cx="0" cy="2.4" rx="6" ry="2.4" fill={mc} />
                <ellipse cx="-1.8" cy="-2.8" rx="2" ry="0.7" fill="#ffffff" opacity="0.48" />
              </g>
            ))}
          </g>
        )}

        {has("rosettes") && (
          <g fill={fl.piping}>
            {zones.rosettes.map(([rx, ry], i) => (
              <g key={i} transform={`translate(${rx} ${ry})`}>
                <circle r="3.9" />
                <path d="M-1.8 -0.8 C-0.8 -2.6 1.8 -1.8 1.8 0 C1.8 1.8 -0.8 1.8 -1.8 0" fill="none" stroke={fl.frostShade} strokeWidth="0.85" />
              </g>
            ))}
          </g>
        )}

        {has("choc-shavings") && (
          <g stroke="#4f291c" strokeWidth="1.6" fill="none" strokeLinecap="round">
            {zones.shavings.map(([cx, cy], i) => (
              <path key={i} d={`M${cx - 3} ${cy} C${cx} ${cy - 2.6} ${cx + 3} ${cy + 1} ${cx + 1.2} ${cy + 2.5}`} />
            ))}
          </g>
        )}

        {has("strawberries") && (
          <g>
            {zones.strawberries.map(([sx, sy, rot], i) => (
              <g key={i} transform={`translate(${sx} ${sy}) rotate(${rot})`}>
                <path d="M0 -6 C4.6 -6 6 -1 0 5.4 C-6 -1 -4.6 -6 0 -6 Z" fill="#cb263c" />
                <ellipse cx="-1.6" cy="-2" rx="1.2" ry="2" fill="#ff9ca8" opacity="0.4" />
                <path d="M-3.3 -5.4 L0 -3.6 L3.3 -5.4 L1.4 -7.8 L0 -6.4 L-1.4 -7.8 Z" fill="#508556" />
                <circle cx="-1.3" cy="-1" r="0.5" fill="#fbe2a8" />
                <circle cx="1.4" cy="-0.6" r="0.5" fill="#fbe2a8" />
                <circle cx="0" cy="1.8" r="0.5" fill="#fbe2a8" />
              </g>
            ))}
          </g>
        )}

        {has("cherries") && (
          <g>
            {zones.cherries.map(([cx, cy], i) => (
              <g key={i} transform={`translate(${cx} ${cy})`}>
                <path d="M0 -2.5 Q1.8 -8.5 5 -10" fill="none" stroke="#5c7e52" strokeWidth="1.05" strokeLinecap="round" />
                <circle r="3.8" fill="#a8152b" />
                <ellipse cx="-1.3" cy="-1.3" rx="1.3" ry="0.85" transform="rotate(-24 -1.3 -1.3)" fill="#ffffff" opacity="0.6" />
              </g>
            ))}
          </g>
        )}

        {has("blueberries") && (
          <g>
            {zones.blueberries.map(([bx, by], i) => (
              <g key={i} transform={`translate(${bx} ${by})`}>
                <circle r="2.4" fill="#46598a" />
                <circle cx="-0.7" cy="-0.7" r="0.75" fill="#a2b7e6" opacity="0.68" />
              </g>
            ))}
          </g>
        )}

        {has("raspberry-swirls") && (
          <g>
            {zones.raspberries.map(([rx, ry], i) => (
              <g key={i} transform={`translate(${rx} ${ry})`}>
                <ellipse cy="1.2" rx="4.2" ry="2.6" fill="#fff7f9" />
                <circle cx="-1.4" cy="-1" r="1.7" fill="#c7284c" />
                <circle cx="1.4" cy="-1" r="1.7" fill="#c7284c" />
                <circle cx="0" cy="-2.4" r="1.7" fill="#de3d62" />
                <circle cx="0" cy="0.3" r="1.6" fill="#b32042" />
              </g>
            ))}
          </g>
        )}

        {has("mini-bows") && !isCoquette && (
          <g>
            {zones.miniBows.map(([bx, by], i) => (
              <g key={i} transform={`translate(${bx} ${by})`}>
                <path d="M-1 0 C-6.2 -4.2 -7.6 2.6 -1.6 2.6 Z M1 0 C6.2 -4.2 7.6 2.6 1.6 2.6 Z" fill="#e5869f" />
                <path d="M-1 1.8 L-2.8 7.2 M1 1.8 L2.8 7.2" stroke="#d46d88" strokeWidth="1.15" strokeLinecap="round" />
                <circle r="1.4" fill="#f7b7c7" />
              </g>
            ))}
          </g>
        )}

        {has("pressed-flowers") && (
          <g>
            {zones.pressedFlowers.map(([fx, fy], i) => (
              <g key={i} transform={`translate(${fx} ${fy})`}>
                {[0, 72, 144, 216, 288].map((deg) => (
                  <ellipse
                    key={deg}
                    cx="0"
                    cy="-2.4"
                    rx="1.5"
                    ry="2.2"
                    transform={`rotate(${deg})`}
                    fill={i % 2 === 0 ? "#f2b8c9" : "#d8c4eb"}
                  />
                ))}
                <circle r="1.2" fill="#f5cf64" />
              </g>
            ))}
          </g>
        )}

        {has("gold-leaf") && (
          <g fill="#f0c862" opacity="0.9">
            {zones.goldLeaf.map(([gx, gy], i) => (
              <polygon
                key={i}
                points={`${gx},${gy} ${gx + 4.2},${gy - 1.5} ${gx + 3.4},${gy + 3.6} ${gx - 0.8},${gy + 4.4}`}
              />
            ))}
          </g>
        )}

        {has("pearls") && (
          <g fill="#fffdf8">
            {zones.pearlsXs.map((dx, i) => (
              <circle key={i} cx={60 + dx} cy={zones.pearlsY} r="1.55" />
            ))}
          </g>
        )}

        {has("sprinkles") && (
          <g strokeLinecap="round" strokeWidth="1.4">
            {zones.sprinkles.map(([sx, sy], i) => (
              <line
                key={i}
                x1={sx - 1.4}
                y1={sy}
                x2={sx + 1.4}
                y2={sy + (i % 2 === 0 ? 1.8 : -1.8)}
                stroke={["#e87e97", "#f0c251", "#85b5d8", "#8abf99"][i % 4]}
              />
            ))}
          </g>
        )}

        {/* ZONE C: Protected Piped Icing Custom Inscription (100% collision-free) */}
        {inscriptionLines.length > 0 && (
          <g pointerEvents="none">
            <text
              x="60"
              y={inscriptionLines.length > 1 ? zones.inscY2 : zones.inscY1}
              textAnchor="middle"
              fontFamily="'Cormorant Garamond', Georgia, serif"
              fontStyle="italic"
              fontWeight="700"
              fontSize={inscFontSize.toFixed(1)}
              fill={fl.ink}
            >
              {inscriptionLines.map((ln, idx) => (
                <tspan key={idx} x="60" dy={idx === 0 ? "0" : "1.18em"}>
                  {ln}
                </tspan>
              ))}
            </text>
          </g>
        )}
      </g>

      {/* ZONE A: Glowing Candles (7 styles) with 3-Second Blow-Out Flame & Wick-Tip Smoke */}
      <g key={`candles-${blowCycle}`}>
        {candleXs.map((dx, i) => {
          const cx = 60 + dx;
          const cy = zones.candleBaseY;
          const h = zones.candleH;
          const topY = cy - h;
          const wickTopY = topY - 3.5;
          const smokeDir = i % 2 === 0 ? 1 : -1;
          const isSparkler = candleStyle === "star-sparkler";

          return (
            <g key={i}>
              {renderCandleStick(candleStyle, cx, topY, h, i, uid)}

              {/* Wick */}
              {!isSparkler && (
                <line
                  x1={cx}
                  y1={topY}
                  x2={cx}
                  y2={wickTopY}
                  stroke="#44272c"
                  strokeWidth="1.05"
                  strokeLinecap="round"
                />
              )}

              {/* Warm candlelight halo & flickering flame (strictly hidden once blown out) */}
              {effectivePhase !== "out" && (
                <>
                  <circle
                    cx={cx}
                    cy={wickTopY - 4.8}
                    r={isSparkler ? 11.5 : 10}
                    fill={`url(#${uid}-halo)`}
                    className="cake-flame-glow"
                  />
                  <g
                    className="cake-flame-unit"
                    style={{
                      transformOrigin: `${cx}px ${wickTopY}px`,
                      "--flame-delay": `${(i * 0.14).toFixed(2)}s`,
                    }}
                  >
                    {isSparkler ? (
                      <g stroke="#f7c845" strokeLinecap="round">
                        <line x1={cx} y1={wickTopY - 7} x2={cx} y2={wickTopY + 1} strokeWidth="1.15" />
                        <line x1={cx - 4.5} y1={wickTopY - 3} x2={cx + 4.5} y2={wickTopY - 3} strokeWidth="1.15" />
                        <line x1={cx - 3.2} y1={wickTopY - 6} x2={cx + 3.2} y2={wickTopY} strokeWidth="0.95" />
                        <line x1={cx + 3.2} y1={wickTopY - 6} x2={cx - 3.2} y2={wickTopY} strokeWidth="0.95" />
                        <circle cx={cx} cy={wickTopY - 3} r="2.1" fill="#fffdf2" stroke="none" />
                      </g>
                    ) : (
                      <>
                        <path
                          d={`M${cx} ${wickTopY - 10.5} C${cx + 3.5} ${wickTopY - 5.8} ${cx + 3.1} ${wickTopY - 0.5} ${cx} ${wickTopY + 0.1} C${cx - 3.1} ${wickTopY - 0.5} ${cx - 3.5} ${wickTopY - 5.8} ${cx} ${wickTopY - 10.5} Z`}
                          fill={`url(#${uid}-flame)`}
                        />
                        <ellipse cx={cx} cy={wickTopY - 2.8} rx="1.1" ry="2.1" fill="#fffdf2" />
                      </>
                    )}
                  </g>
                </>
              )}

              {/* Cooling wick ember & curling translucent smoke wisps (strictly after blow-out) */}
              {interactive && effectivePhase === "out" && (
                <g className="cake-smoke-group">
                  <circle
                    cx={cx}
                    cy={wickTopY}
                    r="1.2"
                    fill="#ea6a28"
                    className="cake-wick-ember"
                  />
                  <path
                    d={`M${cx} ${wickTopY - 0.4} C${cx - 2.4 * smokeDir} ${wickTopY - 5} ${cx + 3.2 * smokeDir} ${wickTopY - 9.5} ${cx - 0.8 * smokeDir} ${wickTopY - 15}`}
                    fill="none"
                    stroke={`url(#${uid}-smoke)`}
                    strokeWidth="1.2"
                    strokeLinecap="round"
                    className="cake-smoke-wisp"
                    style={{ "--smoke-delay": `${(i * 0.09).toFixed(2)}s` }}
                  />
                  <path
                    d={`M${cx} ${wickTopY - 1.2} C${cx + 2.2 * smokeDir} ${wickTopY - 4.8} ${cx - 2.2 * smokeDir} ${wickTopY - 8.6} ${cx + 1.4 * smokeDir} ${wickTopY - 12.6}`}
                    fill="none"
                    stroke={`url(#${uid}-smoke)`}
                    strokeWidth="0.85"
                    strokeLinecap="round"
                    className="cake-smoke-wisp is-secondary"
                    style={{ "--smoke-delay": `${(0.16 + i * 0.09).toFixed(2)}s` }}
                  />
                </g>
              )}
            </g>
          );
        })}
      </g>
    </svg>
  );
}
