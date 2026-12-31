import React, { useId } from "react";
import {
  FLOWER_PREMADE_MAP,
  FLOWER_STEM_MAP,
} from "../../../../shared/gifts.mjs";
import { BotanicalStemUnit } from "./FlowerStemSvg";

const WRAP_PALETTES = {
  ivory: {
    base: "#f7f1e6",
    light: "#fffdf9",
    mid: "#ede3d3",
    shadow: "#d9cab5",
    edge: "#e5d7c3",
    inner: "#fffdf9",
  },
  blush: {
    base: "#f3d7de",
    light: "#fcecf0",
    mid: "#e8bec8",
    shadow: "#cf9ba8",
    edge: "#e5b5c2",
    inner: "#fff8fa",
  },
  lavender: {
    base: "#e3daf1",
    light: "#f4f0fb",
    mid: "#cfc2e5",
    shadow: "#b09fcc",
    edge: "#cbbde2",
    inner: "#faf8fe",
  },
  sky: {
    base: "#d4e6f7",
    light: "#eef6fd",
    mid: "#b7d3ee",
    shadow: "#8fb3d8",
    edge: "#b3cfe9",
    inner: "#f7fbff",
  },
  sage: {
    base: "#d5e0d2",
    light: "#edf3eb",
    mid: "#bcccb8",
    shadow: "#98ae94",
    edge: "#b5c6b1",
    inner: "#f7faf6",
  },
  champagne: {
    base: "#f2e3ca",
    light: "#fbf4e6",
    mid: "#e2cca9",
    shadow: "#c5aa80",
    edge: "#ddc5a0",
    inner: "#fffbf3",
  },
  kraft: {
    base: "#d1ad86",
    light: "#e2c4a0",
    mid: "#bc9369",
    shadow: "#997049",
    edge: "#b68e66",
    inner: "#f7eee1",
  },
  burgundy: {
    base: "#6e2438",
    light: "#8c374d",
    mid: "#591b2d",
    shadow: "#3e101e",
    edge: "#9b4a5e",
    inner: "#f5e6e8",
  },
};

const RIBBON_PALETTES = {
  burgundy: { main: "#7c253b", light: "#a8465d", dark: "#4e1323", sheen: "#d68294" },
  blush: { main: "#df91a3", light: "#f2b7c5", dark: "#b56376", sheen: "#fde1e8" },
  ivory: { main: "#eee3d2", light: "#fbf7ef", dark: "#c8b8a2", sheen: "#ffffff" },
  champagne: { main: "#cfa974", light: "#e5c89a", dark: "#9e7a48", sheen: "#f8ebd2" },
  lavender: { main: "#9b84c0", light: "#bca9db", dark: "#705994", sheen: "#e4daf5" },
  sky: { main: "#7aa5d1", light: "#a4c6e8", dark: "#517ca8", sheen: "#d9ebfb" },
  sage: { main: "#7a9579", light: "#9eb89c", dark: "#546e53", sheen: "#d0e2ce" },
  twine: { main: "#b18d67", light: "#cba984", dark: "#82613f", sheen: "#e3cba8", isTwine: true },
  espresso: { main: "#52322d", light: "#754c45", dark: "#321c19", sheen: "#a57971" },
};

/** Deterministic lightweight PRNG for subtle florist shuffle variation */
function seededVal(seed, idx) {
  const x = Math.sin((seed + 1) * 93.71 + (idx + 1) * 37.19) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Computes balanced wide-fanned florist coordinates converging cleanly
 * at the pinched waist `(100, 162)` based on stem count, role, and shuffle seed.
 */
function arrangeBouquetStems(stems, arrangeSeed = 0, silhouette = "standard") {
  const list = Array.isArray(stems) ? stems : [];
  const n = list.length;
  if (n === 0) return [];

  // Hatbox / Princess Dome use a tighter lush rose-dome composition
  if (silhouette === "crimson-hatbox-dome" || silhouette === "princess-pearl-dome") {
    const isCrimson = silhouette === "crimson-hatbox-dome";
    const domeSlots = isCrimson
      ? [
          { angle: -34, scale: 0.9, yOff: 18, xOff: -7 },
          { angle: 34, scale: 0.9, yOff: 18, xOff: 7 },
          { angle: -24, scale: 0.96, yOff: 14, xOff: -4 },
          { angle: 24, scale: 0.96, yOff: 14, xOff: 4 },
          { angle: -12, scale: 1.0, yOff: 9, xOff: -2 },
          { angle: 12, scale: 1.0, yOff: 9, xOff: 2 },
          { angle: -3, scale: 1.04, yOff: 4, xOff: -1 },
          { angle: 5, scale: 0.98, yOff: 18, xOff: 1 },
        ]
      : [
          { angle: -28, scale: 0.9, yOff: 10, xOff: -4 },
          { angle: 28, scale: 0.9, yOff: 10, xOff: 4 },
          { angle: -16, scale: 0.96, yOff: 4, xOff: -2 },
          { angle: 16, scale: 0.96, yOff: 4, xOff: 2 },
          { angle: -6, scale: 1.0, yOff: 11, xOff: -2 },
          { angle: 7, scale: 0.98, yOff: 11, xOff: 2 },
          { angle: 0, scale: 1.03, yOff: -1, xOff: 0 },
        ];
    return list.map((s, idx) => {
      const slot = domeSlots[idx % domeSlots.length];
      const meta = FLOWER_STEM_MAP[s.stemId] || {};
      return {
        ...s,
        meta,
        angle: slot.angle + (s.tilt || 0) * 0.4,
        scale: slot.scale,
        xOff: slot.xOff,
        yOff: slot.yOff,
        isBackLayer: meta.role === "back" || s.layer === 0,
        sortZ: (s.layer ?? 1) * 10 + (meta.role === "back" ? 0 : 12) + idx * 0.1,
      };
    });
  }

  // Tall vertical orchid silhouette
  if (silhouette === "geometric-orchid") {
    const orchidSlots = [
      { angle: -22, scale: 0.92, yOff: 8, xOff: -4 },
      { angle: 22, scale: 0.92, yOff: 8, xOff: 4 },
      { angle: -13, scale: 1.04, yOff: -6, xOff: -3 },
      { angle: 13, scale: 1.04, yOff: -5, xOff: 3 },
      { angle: 0, scale: 1.08, yOff: -12, xOff: 0 },
      { angle: -5, scale: 0.94, yOff: 10, xOff: -1 },
    ];
    return list.map((s, idx) => {
      const slot = orchidSlots[idx % orchidSlots.length];
      const meta = FLOWER_STEM_MAP[s.stemId] || {};
      return {
        ...s,
        meta,
        angle: slot.angle,
        scale: slot.scale,
        xOff: slot.xOff,
        yOff: slot.yOff,
        isBackLayer: meta.role === "back",
        sortZ: (s.layer ?? 1) * 10 + idx * 0.2,
      };
    });
  }

  // Standard adaptive florist fan for 1..8 stems + Shuffle seed
  // Assign fan slot indices so back/tall stems naturally frame outer/upper arc and focals nestle center-front
  const enriched = list.map((s, i) => {
    const meta = FLOWER_STEM_MAP[s.stemId] || { role: "focal", height: 1.0 };
    return {
      ...s,
      origIdx: i,
      meta,
      isBack: meta.role === "back" || meta.role === "tall",
    };
  });

  // Order slots left-to-right; shuffle rotates non-center ordering gracefully
  const slotOrder = enriched.map((_, i) => i);
  if (arrangeSeed > 0 && n > 1) {
    // Deterministic Fisher-Yates shuffle on slot indices
    for (let i = slotOrder.length - 1; i > 0; i--) {
      const j = Math.floor(seededVal(arrangeSeed, i * 3 + 1) * (i + 1));
      [slotOrder[i], slotOrder[j]] = [slotOrder[j], slotOrder[i]];
    }
  } else if (n >= 3) {
    // Natural default balance: place foliage/fillers toward outer wings, focal blooms toward inner heart
    const backIdx = enriched.filter((e) => e.isBack).map((e) => e.origIdx);
    const frontIdx = enriched.filter((e) => !e.isBack).map((e) => e.origIdx);
    const balanced = new Array(n);
    let left = 0;
    let right = n - 1;
    let takeLeft = true;
    for (const bi of backIdx) {
      if (takeLeft) balanced[left++] = bi;
      else balanced[right--] = bi;
      takeLeft = !takeLeft;
    }
    for (const fi of frontIdx) {
      if (takeLeft) balanced[left++] = fi;
      else balanced[right--] = fi;
      takeLeft = !takeLeft;
    }
    for (let k = 0; k < n; k++) slotOrder[k] = balanced[k];
  }

  // Spread angle depends on stem count: 1 = gentle poised single, 2-3 = petite fan, 4-8 = wide Korean florist arc
  const maxArc =
    n === 1 ? 0 : n === 2 ? 15 : n === 3 ? 22 : n <= 5 ? 27 : 31;

  const placed = new Array(n);
  for (let slotPos = 0; slotPos < n; slotPos++) {
    const itemIdx = slotOrder[slotPos];
    const item = enriched[itemIdx];
    const t = n === 1 ? 0 : (slotPos / (n - 1)) * 2 - 1; // -1 .. +1
    const baseAngle = n === 1 ? -4 : t * maxArc;
    const jitterAngle =
      arrangeSeed > 0 ? (seededVal(arrangeSeed, itemIdx * 7 + 2) - 0.5) * 6 : 0;

    // Parabolic arch height: center & back stems rise taller, front blooms stagger lower for lush depth
    const centerLift = (1 - Math.abs(t)) * 10;
    const roleLift =
      item.meta.role === "back" || item.meta.role === "tall"
        ? 11
        : item.meta.role === "mid"
          ? 4
          : -3;
    const staggerAlt = n >= 4 ? (slotPos % 2 === 0 ? -4 : 5) : 0;
    const seedHeight =
      arrangeSeed > 0 ? (seededVal(arrangeSeed, itemIdx * 11 + 5) - 0.5) * 10 : 0;

    const scaleBase =
      n === 1 ? 1.12 : n <= 3 ? 1.03 : 0.96;
    const scale = scaleBase * (item.meta.height || 1.0) * (1 - Math.abs(t) * 0.06);

    const roleZ =
      item.meta.role === "back"
        ? 0
        : item.meta.role === "tall"
          ? 4
          : item.meta.role === "mid"
            ? 8
            : 12;

    placed[itemIdx] = {
      ...item,
      angle: Math.max(-44, Math.min(44, baseAngle + jitterAngle + (item.tilt || 0))),
      scale,
      xOff: t * (n <= 2 ? 3 : 6),
      yOff: -centerLift - roleLift + staggerAlt + seedHeight + (n === 1 ? -4 : 6),
      isBackLayer: item.meta.role === "back" && (item.layer ?? 1) <= 1,
      sortZ: (item.layer ?? 1) * 12 + roleZ + (1 - Math.abs(t)) * 3 + itemIdx * 0.05,
    };
  }

  return placed;
}

/** LAYER 1: Wide Back Wrapper Peaks & Luxury Silhouettes */
function BackWrapperLayer({
  uid,
  wrapStyle,
  wp,
  silhouette,
  wrapScale,
}) {
  // Hand-tied cascade has NO paper wrap — natural stem bundle silhouette
  if (silhouette === "hand-tied-cascade") {
    return null;
  }

  // Crimson Rose Dome sits in a dark matte cylindrical florist hatbox
  if (silhouette === "crimson-hatbox-dome") {
    return (
      <g className="bouquet-layer-back-wrap">
        {/* Back interior rim of dark matte florist bowl */}
        <ellipse cx="100" cy="134" rx="46" ry="12" fill="#21191d" />
        <ellipse cx="100" cy="134" rx="42" ry="9.5" fill="#171114" />
        {/* Deep emerald foliage halo around back rim */}
        {[-44, -32, -18, 0, 18, 32, 44].map((dx, i) => (
          <ellipse
            key={i}
            cx={100 + dx}
            cy={124 + Math.abs(dx) * 0.16}
            rx="13"
            ry="7.5"
            transform={`rotate(${dx * 0.65} ${100 + dx} ${124 + Math.abs(dx) * 0.16})`}
            fill={i % 2 === 0 ? "#2e4b35" : "#3b5e42"}
          />
        ))}
      </g>
    );
  }

  // Iconic Fairy Wings wide flared translucent organza panels (Rose Quartz & Sapphire)
  if (silhouette === "fairy-wings") {
    return (
      <g className="bouquet-layer-back-wrap">
        {/* Left & Right sweeping translucent fairy wing panels */}
        <path
          d="M100,162 C70,148 28,128 14,88 C10,70 24,50 44,54 C64,58 84,82 100,104 Z"
          fill={`url(#${uid}-wrap-back)`}
          opacity="0.88"
          stroke={wp.light}
          strokeWidth="1.4"
        />
        <path
          d="M100,162 C130,148 172,128 186,88 C190,70 176,50 156,54 C136,58 116,82 100,104 Z"
          fill={`url(#${uid}-wrap-back)`}
          opacity="0.88"
          stroke={wp.light}
          strokeWidth="1.4"
        />
        {/* Upper translucent wing crowns */}
        <path
          d="M100,152 C74,122 46,72 52,38 C64,28 84,38 100,56 C116,38 136,28 148,38 C154,72 126,122 100,152 Z"
          fill={`url(#${uid}-wrap-sheer)`}
          opacity="0.82"
          stroke={wp.light}
          strokeWidth="1.2"
        />
        {/* Delicate iridescent wing-vein shimmer pleats */}
        <path
          d="M100,150 Q62,110 24,78 M100,150 Q138,110 176,78 M100,142 Q74,90 58,46 M100,142 Q126,90 142,46"
          fill="none"
          stroke={wp.light}
          strokeWidth="1.1"
          opacity="0.72"
        />
        {/* Inner milky chiffon cushion */}
        <path
          d="M66,118 Q100,48 134,118 L100,160 Z"
          fill={wp.inner}
          opacity="0.58"
        />
      </g>
    );
  }

  // Princess Pink Pearl Dome — double-tiered opulent ruffled sheer organza fan
  if (silhouette === "princess-pearl-dome") {
    const ruffles = Array.from({ length: 11 }, (_, i) => -68 + i * 13.6);
    return (
      <g className="bouquet-layer-back-wrap">
        {/* Outer scalloped organza halo */}
        {ruffles.map((a, i) => (
          <g key={i} transform={`translate(100, 122) rotate(${a})`}>
            <path
              d="M-16,-24 C-20,-62 -8,-84 0,-86 C8,-84 20,-62 16,-24 Z"
              fill={i % 2 === 0 ? wp.light : wp.base}
              opacity="0.82"
              stroke="#fff8fa"
              strokeWidth="1.2"
            />
          </g>
        ))}
        {/* Inner soft white silk nest */}
        <ellipse cx="100" cy="100" rx="52" ry="44" fill="#fff8fa" opacity="0.65" />
      </g>
    );
  }

  // Geometric crisp origami wrap for Azure Royal Orchid
  if (silhouette === "geometric-orchid") {
    return (
      <g className="bouquet-layer-back-wrap">
        {/* Tall crisp diamond-cut architectural wrap */}
        <polygon
          points="100,26 154,78 136,144 100,166 64,144 46,78"
          fill={`url(#${uid}-wrap-back)`}
          stroke={wp.light}
          strokeWidth="1.3"
        />
        <polygon
          points="100,34 140,82 100,158 60,82"
          fill={wp.inner}
          opacity="0.58"
        />
        {/* Sharp geometric fold creases */}
        <path
          d="M100,26 L100,158 M46,78 L100,120 L154,78"
          fill="none"
          stroke={wp.shadow}
          strokeWidth="0.9"
          opacity="0.45"
        />
      </g>
    );
  }

  // Minimalist single-stem Japanese diagonal clutch (1 stem in custom mode)
  if (wrapScale === "single") {
    return (
      <g className="bouquet-layer-back-wrap">
        <path
          d="M100,174 L62,118 L78,42 L114,34 L138,110 Z"
          fill={`url(#${uid}-wrap-back)`}
          stroke={wp.edge}
          strokeWidth="1.1"
        />
        <path
          d="M100,168 L74,114 L86,48 L112,44 L126,110 Z"
          fill={wp.inner}
          opacity="0.62"
        />
      </g>
    );
  }

  // Standard Wide-Fanned Boutique Florist Wrapper (Petite 2-3 or Full 4-8 + Spring Melody / Sunset Glow / Pastel Cloud / Sakura)
  const wide = wrapScale === "petite" ? 0.82 : 1.0;
  const xL1 = 100 - 74 * wide;
  const xR1 = 100 + 74 * wide;
  const xL2 = 100 - 54 * wide;
  const xR2 = 100 + 54 * wide;
  const isOrganza = wrapStyle === "organza";
  const isFrosted = wrapStyle === "frosted" || silhouette === "frosted-iridescent";
  const isSheerPleat = silhouette === "sheer-pleated";
  const isPastelCloud = silhouette === "pastel-cloud";
  const isSatin = wrapStyle === "satin" || silhouette === "silky-draped";

  return (
    <g className="bouquet-layer-back-wrap">
      {/* Far-left & far-right wide fanned back paper sheets */}
      <path
        d={`M100,164 L${xL1},106 Q${xL1 - 4},62 ${xL2},48 L96,104 Z`}
        fill={`url(#${uid}-wrap-back)`}
        opacity={isFrosted || isOrganza ? 0.86 : 0.96}
        stroke={wp.light}
        strokeWidth="1.2"
      />
      <path
        d={`M100,164 L${xR1},106 Q${xR1 + 4},62 ${xR2},48 L104,104 Z`}
        fill={`url(#${uid}-wrap-back)`}
        opacity={isFrosted || isOrganza ? 0.86 : 0.96}
        stroke={wp.light}
        strokeWidth="1.2"
      />

      {/* Tall center-back twin Korean florist peaks */}
      <path
        d={`M100,160 L${xL2 + 6},94 Q${xL2 + 12},42 84,34 L104,96 Z`}
        fill={`url(#${uid}-wrap-sheer)`}
        opacity={isFrosted ? 0.82 : 0.95}
        stroke={wp.light}
        strokeWidth="1.15"
      />
      <path
        d={`M100,160 L${xR2 - 6},94 Q${xR2 - 12},42 116,34 L96,96 Z`}
        fill={`url(#${uid}-wrap-sheer)`}
        opacity={isFrosted ? 0.82 : 0.95}
        stroke={wp.light}
        strokeWidth="1.15"
      />

      {/* Ruffled organza scalloped outer crest */}
      {isOrganza && (
        <path
          d={`M${xL1 + 2},92 Q${xL1 + 10},64 ${xL2},54 Q72,34 86,38 Q100,26 114,38 Q128,34 ${xR2},54 Q${xR1 - 10},64 ${xR1 - 2},92`}
          fill="none"
          stroke={wp.light}
          strokeWidth="4.2"
          strokeLinecap="round"
          opacity="0.72"
        />
      )}

      {/* Sheer accordion pleats for Sunset Glow */}
      {isSheerPleat && (
        <g opacity="0.46" stroke={wp.shadow} strokeWidth="0.9">
          <path d="M100,158 L40,74 M100,158 L58,56 M100,158 L78,44 M100,158 L122,44 M100,158 L142,56 M100,158 L160,74" />
        </g>
      )}

      {/* Woven pastel lattice texture for Pastel Cloud Baby's Breath */}
      {isPastelCloud && (
        <g opacity="0.34" stroke={wp.shadow} strokeWidth="0.8">
          <path d="M44,82 L156,82 M52,98 L148,98 M62,114 L138,114 M70,56 L92,138 M130,56 L108,138" />
        </g>
      )}

      {/* Glossy liquid-satin fold sheen for Satin & Sakura Silky Dream */}
      {isSatin && (
        <g opacity="0.52">
          <path d={`M${xL1 + 14},94 Q78,66 96,120`} fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
          <path d={`M${xR1 - 14},94 Q122,66 104,120`} fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      )}

      {/* Soft translucent white crepe inner tissue backing */}
      <path
        d={`M100,158 L${xL2 + 10},106 Q100,56 ${xR2 - 10},106 Z`}
        fill={wp.inner}
        opacity={isFrosted ? 0.56 : 0.7}
      />

      {/* Crisp frosted cellophane rim reflection */}
      {isFrosted && (
        <path
          d={`M${xL1 + 4},102 Q${xL2},52 84,38 M${xR1 - 4},102 Q${xR2},52 116,38`}
          fill="none"
          stroke="#ffffff"
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.85"
        />
      )}
    </g>
  );
}

/** LAYER 4: Front Translucent / Folded Wrap Collar & Tapered Lower Skirt */
function FrontWrapperLayer({
  uid,
  wrapStyle,
  wp,
  silhouette,
  wrapScale,
}) {
  // Hand-tied cascade: neatly gathered green stem tails visible at bottom
  if (silhouette === "hand-tied-cascade") {
    return (
      <g className="bouquet-layer-front-wrap">
        {[-9, -5, -1, 3, 7, 10].map((dx, i) => (
          <path
            key={i}
            d={`M${100 + dx * 0.45},150 L${100 + dx * 1.15},204`}
            stroke={i % 2 === 0 ? "#4c704a" : "#60865c"}
            strokeWidth="2.9"
            strokeLinecap="round"
          />
        ))}
        {/* Clean diagonal freshly cut stem tips */}
        <ellipse cx="100" cy="204" rx="14" ry="2.6" fill="#7fa279" opacity="0.5" />
      </g>
    );
  }

  // Crimson Rose Dome: matte dark round cylindrical florist hatbox
  if (silhouette === "crimson-hatbox-dome") {
    return (
      <g className="bouquet-layer-front-wrap">
        {/* Front foliage overhang along hatbox lip */}
        {[-38, -22, -6, 10, 26, 40].map((dx, i) => (
          <ellipse
            key={i}
            cx={100 + dx}
            cy={132 + (i % 2) * 2}
            rx="10"
            ry="5"
            transform={`rotate(${dx * 0.35} ${100 + dx} ${132})`}
            fill={i % 2 === 0 ? "#315038" : "#3f6346"}
          />
        ))}
        {/* Matte dark charcoal-espresso cylinder body */}
        <path
          d="M54,134 L60,192 C60,201 140,201 140,192 L146,134 C146,143 54,143 54,134 Z"
          fill={`url(#${uid}-hatbox)`}
        />
        {/* Crisp top rim lip */}
        <path
          d="M54,134 C54,143 146,143 146,134"
          fill="none"
          stroke="#4c3d43"
          strokeWidth="1.6"
        />
        {/* Subtle satin gold pinstripe detail on hatbox */}
        <path
          d="M57,156 C57,164 143,164 143,156"
          fill="none"
          stroke="#c9a870"
          strokeWidth="1.25"
          opacity="0.72"
        />
        {/* Embossed keepsake crest medallion */}
        <ellipse cx="100" cy="171" rx="13" ry="8" fill="#1e161a" stroke="#c9a870" strokeWidth="0.9" opacity="0.82" />
        <path d="M95,171 L100,168 L105,171 L100,174 Z" fill="#c9a870" opacity="0.85" />
      </g>
    );
  }

  // Minimalist single-stem diagonal clutch front fold
  if (wrapScale === "single") {
    return (
      <g className="bouquet-layer-front-wrap">
        <path
          d="M72,118 L102,162 L90,202 L110,204 L106,162 L130,116 L100,136 Z"
          fill={`url(#${uid}-wrap-front)`}
          opacity={wrapStyle === "frosted" || wrapStyle === "organza" ? 0.78 : 0.96}
          stroke={wp.light}
          strokeWidth="1.1"
        />
      </g>
    );
  }

  const wide = wrapScale === "petite" ? 0.82 : 1.0;
  const xL = 100 - 54 * wide;
  const xR = 100 + 54 * wide;
  const isSheer = wrapStyle === "frosted" || wrapStyle === "organza" || silhouette === "fairy-wings" || silhouette === "frosted-iridescent" || silhouette === "sheer-pleated";
  const isOrganza = wrapStyle === "organza" || silhouette === "princess-pearl-dome" || silhouette === "fairy-wings";
  const isPrincess = silhouette === "princess-pearl-dome";

  return (
    <g className="bouquet-layer-front-wrap">
      {/* Tapered flared lower wrapper skirt below pinched waist */}
      <path
        d="M90,158 L74,205 Q100,213 126,205 L110,158 Z"
        fill={`url(#${uid}-wrap-skirt)`}
        stroke={wp.edge}
        strokeWidth="1.05"
      />
      <path d="M95,160 L86,206 M105,160 L114,206" stroke={wp.shadow} strokeWidth="0.9" opacity="0.45" />

      {/* Left overlapping folded front collar draping ACROSS the lower stems */}
      <path
        d={`M${xL},112 Q${xL + 22},122 106,160 L92,162 Q${xL + 6},144 ${xL},112 Z`}
        fill={`url(#${uid}-wrap-front)`}
        opacity={isSheer ? 0.82 : 0.97}
        stroke={wp.light}
        strokeWidth="1.2"
      />
      {/* Right overlapping folded front collar */}
      <path
        d={`M${xR},114 Q${xR - 22},124 94,160 L108,162 Q${xR - 6},144 ${xR},114 Z`}
        fill={`url(#${uid}-wrap-front2)`}
        opacity={isSheer ? 0.78 : 0.95}
        stroke={wp.light}
        strokeWidth="1.2"
      />

      {/* Soft translucent cowl drape across center-front stems */}
      <path
        d={`M${xL + 12},126 Q100,144 ${xR - 12},126 L108,162 L92,162 Z`}
        fill={wp.light}
        opacity={isSheer ? 0.44 : 0.28}
      />

      {/* Specular diagonal cellophane / silk fold highlights */}
      <path
        d={`M${xL + 6},118 Q84,136 96,158 M${xR - 6},120 Q116,136 104,158`}
        fill="none"
        stroke="#ffffff"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity={isSheer ? 0.75 : 0.45}
      />

      {/* Ruffled organza front collar scallops */}
      {isOrganza && (
        <path
          d={`M${xL + 2},116 Q${xL + 16},128 ${xL + 30},125 Q100,138 ${xR - 30},125 Q${xR - 16},128 ${xR - 2},116`}
          fill="none"
          stroke={wp.light}
          strokeWidth="3.2"
          strokeLinecap="round"
          opacity="0.82"
        />
      )}

      {/* Princess Pink Pearl Dome: draped ivory pearl garland + petite satin side bows */}
      {isPrincess && (
        <g>
          {/* Draped pearl strand across front organza collar */}
          {[
            [62, 125], [70, 130], [79, 134], [89, 136], [100, 137],
            [111, 136], [121, 134], [130, 130], [138, 125],
          ].map(([px, py], i) => (
            <g key={i}>
              <circle cx={px} cy={py} r="2.7" fill="#fdfaf4" stroke="#dfcfcf" strokeWidth="0.6" />
              <circle cx={px - 0.8} cy={py - 0.8} r="0.9" fill="#ffffff" />
            </g>
          ))}
          {/* Mini satin side bows */}
          {[58, 142].map((bx, i) => (
            <g key={i} transform={`translate(${bx}, 122) scale(0.55)`}>
              <path d="M0,0 C-10,-8 -14,2 -8,7 C-4,9 0,3 0,0 Z" fill="#e597aa" />
              <path d="M0,0 C10,-8 14,2 8,7 C4,9 0,3 0,0 Z" fill="#e597aa" />
              <circle cx="0" cy="0" r="2.6" fill="#c76e83" />
            </g>
          ))}
        </g>
      )}
    </g>
  );
}

/** LAYER 5: Sculpted Pinched-Waist Ribbon Bow + Optional Tucked Florist Mini Card */
function RibbonAndCardLayer({ rp, silhouette, note }) {
  const isHatbox = silhouette === "crimson-hatbox-dome";
  const isHandTied = silhouette === "hand-tied-cascade";
  const bowY = isHatbox ? 156 : 160;
  const hasNote = typeof note === "string" && note.trim().length > 0;

  return (
    <g className="bouquet-layer-ribbon">
      {/* Optional tucked mini cream florist stationery card when user writes a Little note */}
      {hasNote && !isHatbox && (
        <g transform="translate(124, 132) rotate(16)">
          {/* Delicate card pick stem */}
          <line x1="-2" y1="12" x2="-4" y2="28" stroke="#c8b39a" strokeWidth="1.2" />
          {/* Drop shadow */}
          <rect x="-12" y="-8" width="26" height="19" rx="2.2" fill="#3c1f28" opacity="0.14" transform="translate(1.2, 1.5)" />
          {/* Cream cotton stationery tag */}
          <rect x="-12" y="-8" width="26" height="19" rx="2.2" fill="#fffdf8" stroke="#d8c3b4" strokeWidth="0.95" />
          <rect x="-9.5" y="-5.5" width="21" height="14" rx="1.2" fill="none" stroke="#8f3d52" strokeWidth="0.5" opacity="0.45" />
          {/* Tiny handwritten script lines & mini heart */}
          <line x1="-6" y1="-1" x2="7.5" y2="-1" stroke="#7c4755" strokeWidth="0.9" strokeLinecap="round" opacity="0.65" />
          <line x1="-6" y1="2.8" x2="4.5" y2="2.8" stroke="#7c4755" strokeWidth="0.85" strokeLinecap="round" opacity="0.5" />
          <circle cx="8" cy="3.5" r="1.4" fill="#a83b54" opacity="0.85" />
        </g>
      )}

      {!isHatbox && (
        <g transform={`translate(100, ${bowY})`}>
          {/* Tight cinched waist ribbon band */}
          {rp.isTwine ? (
            <g>
              <path d="M-13,-3 Q0,1 13,-3 M-13,0.5 Q0,4 13,0.5 M-12,3.5 Q0,7 12,3.5" fill="none" stroke={rp.dark} strokeWidth="1.8" strokeLinecap="round" />
              <path d="M-13,-3 Q0,1 13,-3 M-13,0.5 Q0,4 13,0.5" fill="none" stroke={rp.light} strokeWidth="0.8" strokeDasharray="2 2" />
            </g>
          ) : (
            <g>
              <rect
                x={isHandTied ? "-13.5" : "-14"}
                y={isHandTied ? "-6" : "-4.2"}
                width={isHandTied ? "27" : "28"}
                height={isHandTied ? "12" : "8.4"}
                rx="3.2"
                fill={rp.dark}
              />
              <rect
                x={isHandTied ? "-13" : "-13.5"}
                y={isHandTied ? "-4.8" : "-3.2"}
                width={isHandTied ? "26" : "27"}
                height={isHandTied ? "9.5" : "6.4"}
                rx="2.6"
                fill={rp.main}
              />
              <path d="M-10,-1.5 L10,-1.5" stroke={rp.sheen} strokeWidth="1.1" opacity="0.6" strokeLinecap="round" />
            </g>
          )}

          {/* Flowing asymmetric trailing ribbon tails */}
          <path
            d={
              isHandTied
                ? "M-4,3 C-14,18 -20,38 -15,54 L-9,50 C-12,36 -8,20 -1,4 Z"
                : "M-4,3 C-11,16 -17,32 -13,44 L-7.5,40.5 C-10,30 -6,17 -1,4 Z"
            }
            fill={rp.main}
            stroke={rp.dark}
            strokeWidth="0.6"
          />
          <path
            d={
              isHandTied
                ? "M4,3 C14,18 22,38 17,56 L11,51 C14,36 8,20 1,4 Z"
                : "M4,3 C12,16 18,32 14,45 L8.5,41 C11,30 6,17 1,4 Z"
            }
            fill={rp.light}
            stroke={rp.dark}
            strokeWidth="0.6"
          />

          {/* Sculpted 3D satin bow loops */}
          {rp.isTwine ? (
            <g fill="none" strokeLinecap="round">
              <path d="M-1,0 C-16,-11 -22,6 -2,3" stroke={rp.dark} strokeWidth="2.4" />
              <path d="M-1,0 C-16,-11 -22,6 -2,3" stroke={rp.light} strokeWidth="1.1" />
              <path d="M1,0 C16,-11 22,6 2,3" stroke={rp.dark} strokeWidth="2.4" />
              <path d="M1,0 C16,-11 22,6 2,3" stroke={rp.light} strokeWidth="1.1" />
              <circle cx="0" cy="1" r="3.4" fill={rp.main} stroke={rp.dark} strokeWidth="0.8" />
            </g>
          ) : (
            <g>
              {/* Left bow loop (outer + shadowed inner fold + specular sheen) */}
              <path d="M-2,0 C-15,-14 -28,-6 -24,6 C-21,13 -8,10 -2,3 Z" fill={rp.main} stroke={rp.dark} strokeWidth="0.65" />
              <path d="M-4,1 C-14,-6 -20,-1 -18,4 C-16,7 -8,6 -4,2 Z" fill={rp.dark} opacity="0.38" />
              <path d="M-7,-5 C-14,-8 -20,-5 -21,0" fill="none" stroke={rp.sheen} strokeWidth="1.35" strokeLinecap="round" opacity="0.72" />

              {/* Right bow loop */}
              <path d="M2,0 C15,-14 28,-6 24,6 C21,13 8,10 2,3 Z" fill={rp.light} stroke={rp.dark} strokeWidth="0.65" />
              <path d="M4,1 C14,-6 20,-1 18,4 C16,7 8,6 4,2 Z" fill={rp.dark} opacity="0.32" />
              <path d="M7,-5 C14,-8 20,-5 21,0" fill="none" stroke={rp.sheen} strokeWidth="1.35" strokeLinecap="round" opacity="0.78" />

              {/* Pinched center silk knot */}
              <rect x="-4.5" y="-4.4" width="9" height="8.8" rx="3.4" fill={rp.main} stroke={rp.dark} strokeWidth="0.7" />
              <path d="M-2.2,-2.2 L2.2,-2.2" stroke={rp.sheen} strokeWidth="1.2" strokeLinecap="round" opacity="0.8" />
            </g>
          )}
        </g>
      )}
    </g>
  );
}

/**
 * 5-Layer Waist-Pinched, Wide-Fanned Florist Bouquet Renderer.
 * Supports both Custom Stems (1-8 upright stems with interactive selection/tilting/layering)
 * and all 10 curated Pre-made Luxury Bouquets, with zero SVG `<filter>` hover blur.
 */
export function FlowersArtwork({
  config = {},
  className = "gift-3d-svg",
  interactive = false,
  note = "",
  selectedStemId = null,
  onSelectStem,
}) {
  const uid = useId().replace(/:/g, "");
  const mode = config.mode === "premade" ? "premade" : "custom";
  const premade =
    mode === "premade"
      ? FLOWER_PREMADE_MAP[config.premadeId] || FLOWER_PREMADE_MAP["spring-melody"]
      : null;

  // Asset-ready shortcut: if a Pre-made bouquet has a custom transparent PNG `imageSrc`, use it directly
  if (premade?.imageSrc) {
    return (
      <img
        src={premade.imageSrc}
        alt={premade.label}
        className={`${className} gift-flowers-img`}
      />
    );
  }

  const silhouette = premade ? premade.silhouette : "standard";
  const wrapStyle = premade ? premade.wrapStyle : config.wrapStyle || "frosted";
  const wrapColorKey = premade ? premade.wrapColor : config.wrapColor || "blush";
  const ribbonColorKey = premade ? premade.ribbonColor : config.ribbonColor || "burgundy";
  const stems = premade ? premade.stems : Array.isArray(config.stems) ? config.stems : [];
  const arrangeSeed = premade ? 0 : config.arrangeSeed || 0;

  const wp = WRAP_PALETTES[wrapColorKey] || WRAP_PALETTES.blush;
  const rp = RIBBON_PALETTES[ribbonColorKey] || RIBBON_PALETTES.burgundy;

  const wrapScale =
    premade
      ? "full"
      : stems.length <= 1
        ? "single"
        : stems.length <= 3
          ? "petite"
          : "full";

  const arranged = arrangeBouquetStems(stems, arrangeSeed, silhouette);
  const backStems = arranged
    .filter((s) => s.isBackLayer)
    .sort((a, b) => a.sortZ - b.sortZ);
  const frontStems = arranged
    .filter((s) => !s.isBackLayer)
    .sort((a, b) => a.sortZ - b.sortZ);

  const canSelectStem = interactive && mode === "custom" && typeof onSelectStem === "function";

  const renderStemNode = (s, idx) => {
    const isSelected = canSelectStem && selectedStemId === s.id;
    const stemMeta = FLOWER_STEM_MAP[s.stemId];
    const stemLabel = stemMeta?.label || "Flower";
    const swayDelay = `${((idx % 5) * 0.42).toFixed(2)}s`;

    return (
      <g
        key={s.id}
        transform={`translate(${(100 + s.xOff).toFixed(1)}, ${(162 + s.yOff).toFixed(1)}) rotate(${s.angle.toFixed(1)}) scale(${s.scale.toFixed(3)})`}
      >
        <g
          className={`flower-sway-stem${canSelectStem ? " is-selectable" : ""}${isSelected ? " is-selected" : ""}`}
          style={{ "--sway-delay": swayDelay }}
          role={canSelectStem ? "button" : undefined}
          tabIndex={canSelectStem ? 0 : undefined}
          aria-label={canSelectStem ? `Select ${stemLabel} stem` : undefined}
          aria-pressed={canSelectStem ? isSelected : undefined}
          onClick={
            canSelectStem
              ? (e) => {
                  e.stopPropagation();
                  onSelectStem(isSelected ? null : s.id);
                }
              : undefined
          }
          onKeyDown={
            canSelectStem
              ? (e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    e.stopPropagation();
                    onSelectStem(isSelected ? null : s.id);
                  }
                }
              : undefined
          }
        >
          {/* Crisp non-blurry editorial selection ring around active stem head */}
          {isSelected && (
            <circle
              cx="0"
              cy="-86"
              r="25"
              fill="#7c253b"
              fillOpacity="0.11"
              stroke="#7c253b"
              strokeWidth="1.8"
              strokeDasharray="4 3"
              className="flower-stem-select-ring"
            />
          )}
          <BotanicalStemUnit stemId={s.stemId} />
        </g>
      </g>
    );
  };

  return (
    <svg
      viewBox="0 0 200 226"
      className={`${className} gift-flowers-svg${interactive ? " is-interactive" : ""}`}
      aria-hidden={canSelectStem ? undefined : "true"}
      role={canSelectStem ? "group" : undefined}
      aria-label={canSelectStem ? "Interactive bouquet preview" : undefined}
      shapeRendering="geometricPrecision"
      onClick={canSelectStem ? () => onSelectStem(null) : undefined}
    >
      <defs>
        <linearGradient id={`${uid}-wrap-back`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={wp.light} />
          <stop offset="52%" stopColor={wp.base} />
          <stop offset="100%" stopColor={wp.shadow} />
        </linearGradient>
        <linearGradient id={`${uid}-wrap-sheer`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={wp.light} />
          <stop offset="65%" stopColor={wp.mid} />
          <stop offset="100%" stopColor={wp.shadow} />
        </linearGradient>
        <linearGradient id={`${uid}-wrap-front`} x1="0" y1="0" x2="1" y2="0.8">
          <stop offset="0%" stopColor={wp.light} />
          <stop offset="48%" stopColor={wp.base} />
          <stop offset="100%" stopColor={wp.mid} />
        </linearGradient>
        <linearGradient id={`${uid}-wrap-front2`} x1="1" y1="0" x2="0" y2="0.8">
          <stop offset="0%" stopColor={wp.light} />
          <stop offset="45%" stopColor={wp.mid} />
          <stop offset="100%" stopColor={wp.shadow} />
        </linearGradient>
        <linearGradient id={`${uid}-wrap-skirt`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={wp.shadow} />
          <stop offset="50%" stopColor={wp.base} />
          <stop offset="100%" stopColor={wp.shadow} />
        </linearGradient>
        <linearGradient id={`${uid}-hatbox`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#21181c" />
          <stop offset="32%" stopColor="#3c2e34" />
          <stop offset="68%" stopColor="#2b2025" />
          <stop offset="100%" stopColor="#181115" />
        </linearGradient>
        <radialGradient id={`${uid}-floor`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#4c2c34" stopOpacity="0.22" />
          <stop offset="70%" stopColor="#4c2c34" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#4c2c34" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Soft grounded studio floor shadow */}
      <ellipse cx="100" cy="213" rx="48" ry="8.5" fill={`url(#${uid}-floor)`} />

      {/* LAYER 1: Back Wrapper Peaks */}
      <BackWrapperLayer
        uid={uid}
        wrapStyle={wrapStyle}
        wp={wp}
        silhouette={silhouette}
        wrapScale={wrapScale}
      />

      {/* LAYER 2: Back Foliage & Tall Filler Stems */}
      <g className="bouquet-layer-back-stems">
        {backStems.map((s, i) => renderStemNode(s, i))}
      </g>

      {/* LAYER 3: Focal & Mid Blooms (Staggered Depth) */}
      <g className="bouquet-layer-focal-stems">
        {frontStems.map((s, i) => renderStemNode(s, i + backStems.length))}
      </g>

      {/* Empty state whisper inside Custom Stems when user clears all stems */}
      {stems.length === 0 && (
        <g aria-hidden="true">
          <circle
            cx="100"
            cy="92"
            r="26"
            fill="none"
            stroke={wp.shadow}
            strokeWidth="1.2"
            strokeDasharray="3.5 3.5"
            opacity="0.7"
          />
          <path
            d="M100,82 L100,102 M90,92 L110,92"
            stroke={wp.shadow}
            strokeWidth="1.5"
            strokeLinecap="round"
            opacity="0.7"
          />
        </g>
      )}

      {/* LAYER 4: Front Translucent / Folded Wrap Collar */}
      <FrontWrapperLayer
        uid={uid}
        wrapStyle={wrapStyle}
        wp={wp}
        silhouette={silhouette}
        wrapScale={wrapScale}
      />

      {/* LAYER 5: Pinched Waist Ribbon Bow & Optional Tucked Florist Card */}
      <RibbonAndCardLayer rp={rp} silhouette={silhouette} note={note} />
    </svg>
  );
}
