import React, { useEffect, useId, useRef, useState } from "react";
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

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Deterministic lightweight PRNG for subtle florist shuffle variation */
function seededVal(seed, idx) {
  const x = Math.sin((seed + 1) * 93.71 + (idx + 1) * 37.19) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Computes balanced wide-fanned florist coordinates converging cleanly
 * at the pinched waist `(100, 162)` based on stem count, role, shuffle seed,
 * and per-stem manual position (`offsetX`, `offsetY`) & orientation (`tilt`).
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
      const baseAngle = slot.angle;
      return {
        ...s,
        meta,
        baseAngle,
        angle: baseAngle + (s.tilt || 0) * 0.4,
        scale: slot.scale,
        xOff: slot.xOff,
        yOff: slot.yOff,
        finalX: 100 + slot.xOff,
        finalY: 162 + slot.yOff,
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
        baseAngle: slot.angle,
        angle: slot.angle,
        scale: slot.scale,
        xOff: slot.xOff,
        yOff: slot.yOff,
        finalX: 100 + slot.xOff,
        finalY: 162 + slot.yOff,
        isBackLayer: meta.role === "back",
        sortZ: (s.layer ?? 1) * 10 + idx * 0.2,
      };
    });
  }

  // Standard adaptive florist fan for 1..8 stems + Shuffle seed + manual drag offsets
  const enriched = list.map((s, i) => {
    const meta = FLOWER_STEM_MAP[s.stemId] || { role: "focal", height: 1.0 };
    return {
      ...s,
      origIdx: i,
      meta,
      isBack: meta.role === "back" || meta.role === "tall",
    };
  });

  const slotOrder = enriched.map((_, i) => i);
  if (arrangeSeed > 0 && n > 1) {
    for (let i = slotOrder.length - 1; i > 0; i--) {
      const j = Math.floor(seededVal(arrangeSeed, i * 3 + 1) * (i + 1));
      [slotOrder[i], slotOrder[j]] = [slotOrder[j], slotOrder[i]];
    }
  } else if (n >= 3) {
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

  const maxArc =
    n === 1 ? 0 : n === 2 ? 15 : n === 3 ? 21 : n <= 5 ? 27 : 31;

  const placed = new Array(n);
  for (let slotPos = 0; slotPos < n; slotPos++) {
    const itemIdx = slotOrder[slotPos];
    const item = enriched[itemIdx];
    const t = n === 1 ? 0 : (slotPos / (n - 1)) * 2 - 1;
    const baseFan = n === 1 ? -3 : t * maxArc;
    const jitterAngle =
      arrangeSeed > 0 ? (seededVal(arrangeSeed, itemIdx * 7 + 2) - 0.5) * 6 : 0;
    const baseAngle = baseFan + jitterAngle;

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

    const scaleBase = n === 1 ? 1.12 : n <= 3 ? 1.03 : 0.96;
    const scale = scaleBase * (item.meta.height || 1.0) * (1 - Math.abs(t) * 0.06);

    const roleZ =
      item.meta.role === "back"
        ? 0
        : item.meta.role === "tall"
          ? 4
          : item.meta.role === "mid"
            ? 8
            : 12;

    const xOff = t * (n <= 2 ? 3 : 6);
    const yOff = -centerLift - roleLift + staggerAlt + seedHeight + (n === 1 ? -4 : 6);
    const manualX = typeof item.offsetX === "number" ? item.offsetX : 0;
    const manualY = typeof item.offsetY === "number" ? item.offsetY : 0;

    placed[itemIdx] = {
      ...item,
      baseAngle,
      angle: clamp(baseAngle + (item.tilt || 0), -78, 78),
      scale,
      xOff,
      yOff,
      finalX: 100 + xOff + manualX,
      finalY: 162 + yOff + manualY,
      isBackLayer: item.meta.role === "back" && (item.layer ?? 1) <= 1,
      sortZ: (item.layer ?? 1) * 12 + roleZ + (1 - Math.abs(t)) * 3 + itemIdx * 0.05,
    };
  }

  return placed;
}

/** LAYER 1: Wide Back Wrapper Peaks, 1–3 Stem Wraps & Luxury Silhouettes */
function BackWrapperLayer({
  uid,
  wrapStyle,
  petiteWrap,
  wp,
  silhouette,
  wrapScale,
  stemCount,
}) {
  // Unwrapped hand-tied silhouette OR 1–3 stem "Ribbon-Tied Only"
  if (silhouette === "hand-tied-cascade") return null;
  if ((wrapScale === "single" || wrapScale === "petite") && petiteWrap === "none") {
    return null;
  }

  // Dedicated 1–3 Stem Wraps (Cellophane Sleeve, Mini Paper Cone, Organza Pouch, Diagonal Clutch)
  if (wrapScale === "single" || wrapScale === "petite") {
    const w = stemCount <= 1 ? 0.78 : stemCount === 2 ? 0.92 : 1.04;

    if (petiteWrap === "sleeve") {
      // Tall tapered crystal-clear florist cellophane sleeve with tinted tissue back sheet
      const topHalf = 40 * w;
      const midHalf = 32 * w;
      return (
        <g className="bouquet-layer-back-wrap">
          {/* Crystal sleeve transparent back sheet */}
          <path
            d={`M${100 - topHalf},30 L${100 + topHalf},30 L${100 + midHalf},124 L111,164 L89,164 L${100 - midHalf},124 Z`}
            fill="#f7fafd"
            opacity="0.56"
            stroke="#d9e4ee"
            strokeWidth="1.25"
          />
          {/* Colored inner boutique tissue sheet tucked behind blooms */}
          <path
            d={`M${100 - topHalf * 0.78},42 Q100,34 ${100 + topHalf * 0.78},42 L${100 + midHalf * 0.8},124 L107,162 L93,162 L${100 - midHalf * 0.8},124 Z`}
            fill={`url(#${uid}-wrap-back)`}
            opacity="0.88"
            stroke={wp.light}
            strokeWidth="1"
          />
          {/* Crisp top translucent cellophane rim sheen */}
          <line
            x1={100 - topHalf + 3}
            y1="32"
            x2={100 + topHalf - 3}
            y2="32"
            stroke="#ffffff"
            strokeWidth="2"
            opacity="0.85"
          />
        </g>
      );
    }

    if (petiteWrap === "cone") {
      // Petite boutique cornet paper cone with graceful high curved lip
      const lipHalf = 46 * w;
      return (
        <g className="bouquet-layer-back-wrap">
          <path
            d={`M${100 - lipHalf},106 C${100 - lipHalf * 0.92},48 ${100 - lipHalf * 0.35},36 100,36 C${100 + lipHalf * 0.35},36 ${100 + lipHalf * 0.92},48 ${100 + lipHalf},106 L109,164 L91,164 Z`}
            fill={`url(#${uid}-wrap-back)`}
            stroke={wp.edge}
            strokeWidth="1.2"
          />
          {/* Soft ivory inner cone lining */}
          <path
            d={`M${100 - lipHalf * 0.82},104 C${100 - lipHalf * 0.74},56 ${100 - lipHalf * 0.25},44 100,44 C${100 + lipHalf * 0.25},44 ${100 + lipHalf * 0.74},56 ${100 + lipHalf * 0.82},104 L106,160 L94,160 Z`}
            fill={wp.inner}
            opacity="0.72"
          />
          {/* Delicate scalloped crest detail */}
          <path
            d={`M${100 - lipHalf * 0.86},88 C${100 - lipHalf * 0.65},46 ${100 + lipHalf * 0.65},46 ${100 + lipHalf * 0.86},88`}
            fill="none"
            stroke={wp.light}
            strokeWidth="1.35"
            strokeDasharray="3 2.5"
            opacity="0.75"
          />
        </g>
      );
    }

    if (petiteWrap === "pouch") {
      // Soft airy sheer ruched organza pouch framing 1–3 stems
      const span = 50 * w;
      return (
        <g className="bouquet-layer-back-wrap">
          <path
            d={`M100,164 C${100 - span * 0.85},144 ${100 - span},96 ${100 - span * 0.75},54 Q${100 - span * 0.35},34 100,42 Q${100 + span * 0.35},34 ${100 + span * 0.75},54 C${100 + span},96 ${100 + span * 0.85},144 100,164 Z`}
            fill={`url(#${uid}-wrap-sheer)`}
            opacity="0.74"
            stroke={wp.light}
            strokeWidth="1.5"
          />
          {/* Ruched sheer organza vertical folds */}
          <path
            d={`M100,158 Q${100 - span * 0.45},102 ${100 - span * 0.45},48 M100,158 Q${100 + span * 0.45},102 ${100 + span * 0.45},48 M100,158 L100,44`}
            fill="none"
            stroke={wp.light}
            strokeWidth="1.2"
            opacity="0.65"
          />
          {/* Fluffy white inner tulle cloud */}
          <ellipse cx="100" cy="94" rx={span * 0.64} ry="46" fill={wp.inner} opacity="0.48" />
        </g>
      );
    }

    // Default 1–3 stem "clutch": Chic diagonal Japanese/Korean folded clutch scaled cleanly to 1, 2, or 3 stems
    if (stemCount <= 1) {
      return (
        <g className="bouquet-layer-back-wrap">
          <path
            d="M100,174 L62,118 L78,42 L114,34 L138,110 Z"
            fill={`url(#${uid}-wrap-back)`}
            opacity={wrapStyle === "frosted" || wrapStyle === "organza" ? 0.86 : 0.97}
            stroke={wp.edge}
            strokeWidth="1.15"
          />
          <path
            d="M100,168 L74,114 L86,48 L112,44 L126,110 Z"
            fill={wp.inner}
            opacity="0.62"
          />
        </g>
      );
    }
    const xL1 = 100 - 58 * w;
    const xR1 = 100 + 58 * w;
    const xL2 = 100 - 40 * w;
    const xR2 = 100 + 40 * w;
    return (
      <g className="bouquet-layer-back-wrap">
        <path
          d={`M100,166 L${xL1},112 L${xL2},48 L96,104 Z`}
          fill={`url(#${uid}-wrap-back)`}
          opacity={wrapStyle === "frosted" || wrapStyle === "organza" ? 0.86 : 0.97}
          stroke={wp.light}
          strokeWidth="1.2"
        />
        <path
          d={`M100,166 L${xR1},112 L${xR2},44 L104,104 Z`}
          fill={`url(#${uid}-wrap-sheer)`}
          opacity={wrapStyle === "frosted" || wrapStyle === "organza" ? 0.84 : 0.96}
          stroke={wp.light}
          strokeWidth="1.2"
        />
        <path
          d={`M100,160 L${xL2 + 8},106 Q100,52 ${xR2 - 8},106 Z`}
          fill={wp.inner}
          opacity="0.65"
        />
      </g>
    );
  }

  // Crimson Rose Dome sits in a dark matte cylindrical florist hatbox
  if (silhouette === "crimson-hatbox-dome") {
    return (
      <g className="bouquet-layer-back-wrap">
        <ellipse cx="100" cy="134" rx="46" ry="12" fill="#21191d" />
        <ellipse cx="100" cy="134" rx="42" ry="9.5" fill="#171114" />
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

  // Iconic Fairy Wings wide flared translucent organza panels
  if (silhouette === "fairy-wings") {
    return (
      <g className="bouquet-layer-back-wrap">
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
        <path
          d="M100,152 C74,122 46,72 52,38 C64,28 84,38 100,56 C116,38 136,28 148,38 C154,72 126,122 100,152 Z"
          fill={`url(#${uid}-wrap-sheer)`}
          opacity="0.82"
          stroke={wp.light}
          strokeWidth="1.2"
        />
        <path
          d="M100,150 Q62,110 24,78 M100,150 Q138,110 176,78 M100,142 Q74,90 58,46 M100,142 Q126,90 142,46"
          fill="none"
          stroke={wp.light}
          strokeWidth="1.1"
          opacity="0.72"
        />
        <path
          d="M66,118 Q100,48 134,118 L100,160 Z"
          fill={wp.inner}
          opacity="0.58"
        />
      </g>
    );
  }

  // Princess Pink Pearl Dome
  if (silhouette === "princess-pearl-dome") {
    const ruffles = Array.from({ length: 11 }, (_, i) => -68 + i * 13.6);
    return (
      <g className="bouquet-layer-back-wrap">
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
        <ellipse cx="100" cy="100" rx="52" ry="44" fill="#fff8fa" opacity="0.65" />
      </g>
    );
  }

  // Geometric crisp origami wrap for Azure Royal Orchid
  if (silhouette === "geometric-orchid") {
    return (
      <g className="bouquet-layer-back-wrap">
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

  // Full Lush Wide-Fanned Boutique Florist Wrapper (4–8 stems & full pre-made bouquets)
  const xL1 = 26;
  const xR1 = 174;
  const xL2 = 46;
  const xR2 = 154;
  const isOrganza = wrapStyle === "organza";
  const isFrosted = wrapStyle === "frosted" || silhouette === "frosted-iridescent";
  const isSheerPleat = silhouette === "sheer-pleated";
  const isPastelCloud = silhouette === "pastel-cloud";
  const isSatin = wrapStyle === "satin" || silhouette === "silky-draped";

  return (
    <g className="bouquet-layer-back-wrap">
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
      {isSheerPleat && (
        <g opacity="0.46" stroke={wp.shadow} strokeWidth="0.9">
          <path d="M100,158 L40,74 M100,158 L58,56 M100,158 L78,44 M100,158 L122,44 M100,158 L142,56 M100,158 L160,74" />
        </g>
      )}
      {isPastelCloud && (
        <g opacity="0.34" stroke={wp.shadow} strokeWidth="0.8">
          <path d="M44,82 L156,82 M52,98 L148,98 M62,114 L138,114 M70,56 L92,138 M130,56 L108,138" />
        </g>
      )}
      {isSatin && (
        <g opacity="0.52">
          <path d={`M${xL1 + 14},94 Q78,66 96,120`} fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
          <path d={`M${xR1 - 14},94 Q122,66 104,120`} fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      )}
      <path
        d={`M100,158 L${xL2 + 10},106 Q100,56 ${xR2 - 10},106 Z`}
        fill={wp.inner}
        opacity={isFrosted ? 0.56 : 0.7}
      />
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

/** LAYER 4: Front Translucent / Folded Wrap Collar, 1–3 Stem Fronts & Tapered Lower Skirt */
function FrontWrapperLayer({
  uid,
  wrapStyle,
  petiteWrap,
  wp,
  silhouette,
  wrapScale,
  stemCount,
}) {
  // Hand-tied cascade OR 1–3 stem "Ribbon-Tied Only": natural freshly cut stem ends below ribbon tie
  if (
    silhouette === "hand-tied-cascade" ||
    ((wrapScale === "single" || wrapScale === "petite") && petiteWrap === "none")
  ) {
    const offsets =
      silhouette === "hand-tied-cascade"
        ? [-9, -5, -1, 3, 7, 10]
        : stemCount <= 1
          ? [0]
          : stemCount === 2
            ? [-3.5, 3.5]
            : [-5.5, 0, 5.5];
    return (
      <g className="bouquet-layer-front-wrap" pointerEvents="none">
        {offsets.map((dx, i) => (
          <path
            key={i}
            d={`M${100 + dx * 0.45},150 L${100 + dx * 1.15},204`}
            stroke={i % 2 === 0 ? "#4c704a" : "#60865c"}
            strokeWidth={stemCount <= 1 ? "3.2" : "2.9"}
            strokeLinecap="round"
          />
        ))}
        <ellipse
          cx="100"
          cy="204"
          rx={stemCount <= 1 ? "4.5" : stemCount <= 3 ? "9" : "14"}
          ry="2.2"
          fill="#7fa279"
          opacity="0.48"
        />
      </g>
    );
  }

  // Dedicated 1–3 Stem Front Collars
  if (wrapScale === "single" || wrapScale === "petite") {
    const w = stemCount <= 1 ? 0.78 : stemCount === 2 ? 0.92 : 1.04;

    if (petiteWrap === "sleeve") {
      // Crystal-clear front cellophane sheen showing stems cleanly through the wrap
      const midHalf = 32 * w;
      return (
        <g className="bouquet-layer-front-wrap" pointerEvents="none">
          {/* Tapered lower clear cellophane tail */}
          <path
            d="M91,160 L82,204 Q100,209 118,204 L109,160 Z"
            fill="#f7fafd"
            opacity="0.62"
            stroke="#d4e0ec"
            strokeWidth="1.05"
          />
          {/* Semi-transparent glossy front cellophane overlay */}
          <path
            d={`M${100 - midHalf},106 Q100,122 ${100 + midHalf},106 L109,162 L91,162 Z`}
            fill="#ffffff"
            opacity="0.34"
            stroke="#e4edf5"
            strokeWidth="1"
          />
          {/* Crisp specular diagonal plastic-film light streaks */}
          <path
            d={`M${100 - midHalf * 0.72},94 L95,156 M${100 + midHalf * 0.6},102 L104,156`}
            stroke="#ffffff"
            strokeWidth="2.1"
            strokeLinecap="round"
            opacity="0.72"
          />
        </g>
      );
    }

    if (petiteWrap === "cone") {
      // Petite cornet cone front body
      const half = 42 * w;
      return (
        <g className="bouquet-layer-front-wrap" pointerEvents="none">
          <path
            d={`M${100 - half},108 Q100,128 ${100 + half},108 L108,162 L117,204 Q100,211 83,204 L92,162 Z`}
            fill={`url(#${uid}-wrap-front)`}
            stroke={wp.edge}
            strokeWidth="1.15"
          />
          <path
            d={`M${100 - half + 4},112 Q100,130 ${100 + half - 4},112`}
            fill="none"
            stroke={wp.light}
            strokeWidth="1.5"
            opacity="0.78"
          />
        </g>
      );
    }

    if (petiteWrap === "pouch") {
      // Sheer ruffled organza cuff draped across lower stems
      const half = 42 * w;
      return (
        <g className="bouquet-layer-front-wrap" pointerEvents="none">
          <path
            d="M91,160 L78,204 Q100,212 122,204 L109,160 Z"
            fill={`url(#${uid}-wrap-skirt)`}
            opacity="0.76"
            stroke={wp.light}
            strokeWidth="1"
          />
          <path
            d={`M${100 - half},118 Q${100 - half * 0.45},132 100,124 Q${100 + half * 0.45},132 ${100 + half},118 L109,162 L91,162 Z`}
            fill={`url(#${uid}-wrap-front)`}
            opacity="0.72"
            stroke={wp.light}
            strokeWidth="1.4"
          />
          <path
            d={`M${100 - half + 2},119 Q${100 - half * 0.45},133 100,125 Q${100 + half * 0.45},133 ${100 + half - 2},119`}
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity="0.78"
          />
        </g>
      );
    }

    // Default 1–3 stem "clutch" front fold
    if (stemCount <= 1) {
      return (
        <g className="bouquet-layer-front-wrap" pointerEvents="none">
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
    const xL = 100 - 44 * w;
    const xR = 100 + 44 * w;
    const isSheer = wrapStyle === "frosted" || wrapStyle === "organza";
    return (
      <g className="bouquet-layer-front-wrap" pointerEvents="none">
        <path
          d="M91,158 L78,204 Q100,211 122,204 L109,158 Z"
          fill={`url(#${uid}-wrap-skirt)`}
          stroke={wp.edge}
          strokeWidth="1.05"
        />
        <path
          d={`M${xL},114 Q${xL + 18},124 105,160 L92,162 Q${xL + 5},144 ${xL},114 Z`}
          fill={`url(#${uid}-wrap-front)`}
          opacity={isSheer ? 0.8 : 0.97}
          stroke={wp.light}
          strokeWidth="1.15"
        />
        <path
          d={`M${xR},116 Q${xR - 18},126 95,160 L108,162 Q${xR - 5},144 ${xR},116 Z`}
          fill={`url(#${uid}-wrap-front2)`}
          opacity={isSheer ? 0.76 : 0.95}
          stroke={wp.light}
          strokeWidth="1.15"
        />
      </g>
    );
  }

  // Crimson Rose Dome: matte dark round cylindrical florist hatbox
  if (silhouette === "crimson-hatbox-dome") {
    return (
      <g className="bouquet-layer-front-wrap" pointerEvents="none">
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
        <path
          d="M54,134 L60,192 C60,201 140,201 140,192 L146,134 C146,143 54,143 54,134 Z"
          fill={`url(#${uid}-hatbox)`}
        />
        <path
          d="M54,134 C54,143 146,143 146,134"
          fill="none"
          stroke="#4c3d43"
          strokeWidth="1.6"
        />
        <path
          d="M57,156 C57,164 143,164 143,156"
          fill="none"
          stroke="#c9a870"
          strokeWidth="1.25"
          opacity="0.72"
        />
        <ellipse cx="100" cy="171" rx="13" ry="8" fill="#1e161a" stroke="#c9a870" strokeWidth="0.9" opacity="0.82" />
        <path d="M95,171 L100,168 L105,171 L100,174 Z" fill="#c9a870" opacity="0.85" />
      </g>
    );
  }

  // Full Wide-Fanned Front Collar (4–8 stems & full pre-made bouquets)
  const xL = 46;
  const xR = 154;
  const isSheer =
    wrapStyle === "frosted" ||
    wrapStyle === "organza" ||
    silhouette === "fairy-wings" ||
    silhouette === "frosted-iridescent" ||
    silhouette === "sheer-pleated";
  const isOrganza =
    wrapStyle === "organza" ||
    silhouette === "princess-pearl-dome" ||
    silhouette === "fairy-wings";
  const isPrincess = silhouette === "princess-pearl-dome";

  return (
    <g className="bouquet-layer-front-wrap" pointerEvents="none">
      <path
        d="M90,158 L74,205 Q100,213 126,205 L110,158 Z"
        fill={`url(#${uid}-wrap-skirt)`}
        stroke={wp.edge}
        strokeWidth="1.05"
      />
      <path d="M95,160 L86,206 M105,160 L114,206" stroke={wp.shadow} strokeWidth="0.9" opacity="0.45" />
      <path
        d={`M${xL},112 Q${xL + 22},122 106,160 L92,162 Q${xL + 6},144 ${xL},112 Z`}
        fill={`url(#${uid}-wrap-front)`}
        opacity={isSheer ? 0.82 : 0.97}
        stroke={wp.light}
        strokeWidth="1.2"
      />
      <path
        d={`M${xR},114 Q${xR - 22},124 94,160 L108,162 Q${xR - 6},144 ${xR},114 Z`}
        fill={`url(#${uid}-wrap-front2)`}
        opacity={isSheer ? 0.78 : 0.95}
        stroke={wp.light}
        strokeWidth="1.2"
      />
      <path
        d={`M${xL + 12},126 Q100,144 ${xR - 12},126 L108,162 L92,162 Z`}
        fill={wp.light}
        opacity={isSheer ? 0.44 : 0.28}
      />
      <path
        d={`M${xL + 6},118 Q84,136 96,158 M${xR - 6},120 Q116,136 104,158`}
        fill="none"
        stroke="#ffffff"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity={isSheer ? 0.75 : 0.45}
      />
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
      {isPrincess && (
        <g>
          {[
            [62, 125], [70, 130], [79, 134], [89, 136], [100, 137],
            [111, 136], [121, 134], [130, 130], [138, 125],
          ].map(([px, py], i) => (
            <g key={i}>
              <circle cx={px} cy={py} r="2.7" fill="#fdfaf4" stroke="#dfcfcf" strokeWidth="0.6" />
              <circle cx={px - 0.8} cy={py - 0.8} r="0.9" fill="#ffffff" />
            </g>
          ))}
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
function RibbonAndCardLayer({ rp, silhouette, note, compact = false }) {
  const isHatbox = silhouette === "crimson-hatbox-dome";
  const isHandTied = silhouette === "hand-tied-cascade";
  const bowY = isHatbox ? 156 : 160;
  const hasNote = typeof note === "string" && note.trim().length > 0;

  return (
    <g className="bouquet-layer-ribbon" pointerEvents="none">
      {hasNote && !isHatbox && (
        <g transform="translate(124, 132) rotate(16)">
          <line x1="-2" y1="12" x2="-4" y2="28" stroke="#c8b39a" strokeWidth="1.2" />
          <rect x="-12" y="-8" width="26" height="19" rx="2.2" fill="#3c1f28" opacity="0.14" transform="translate(1.2, 1.5)" />
          <rect x="-12" y="-8" width="26" height="19" rx="2.2" fill="#fffdf8" stroke="#d8c3b4" strokeWidth="0.95" />
          <rect x="-9.5" y="-5.5" width="21" height="14" rx="1.2" fill="none" stroke="#8f3d52" strokeWidth="0.5" opacity="0.45" />
          <line x1="-6" y1="-1" x2="7.5" y2="-1" stroke="#7c4755" strokeWidth="0.9" strokeLinecap="round" opacity="0.65" />
          <line x1="-6" y1="2.8" x2="4.5" y2="2.8" stroke="#7c4755" strokeWidth="0.85" strokeLinecap="round" opacity="0.5" />
          <circle cx="8" cy="3.5" r="1.4" fill="#a83b54" opacity="0.85" />
        </g>
      )}

      {!isHatbox && (
        <g transform={`translate(100, ${bowY}) scale(${compact ? 0.88 : 1})`}>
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
              <path d="M-2,0 C-15,-14 -28,-6 -24,6 C-21,13 -8,10 -2,3 Z" fill={rp.main} stroke={rp.dark} strokeWidth="0.65" />
              <path d="M-4,1 C-14,-6 -20,-1 -18,4 C-16,7 -8,6 -4,2 Z" fill={rp.dark} opacity="0.38" />
              <path d="M-7,-5 C-14,-8 -20,-5 -21,0" fill="none" stroke={rp.sheen} strokeWidth="1.35" strokeLinecap="round" opacity="0.72" />
              <path d="M2,0 C15,-14 28,-6 24,6 C21,13 8,10 2,3 Z" fill={rp.light} stroke={rp.dark} strokeWidth="0.65" />
              <path d="M4,1 C14,-6 20,-1 18,4 C16,7 8,6 4,2 Z" fill={rp.dark} opacity="0.32" />
              <path d="M7,-5 C14,-8 20,-5 21,0" fill="none" stroke={rp.sheen} strokeWidth="1.35" strokeLinecap="round" opacity="0.78" />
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
 * Supports:
 * - Direct pointer drag-to-reposition and drag-to-rotate handles on any custom stem
 * - Dedicated 1–3 stem wrappers (Diagonal Clutch, Cellophane Sleeve, Mini Paper Cone, Organza Pouch, Ribbon-Tied Only)
 * - Full 4–8 stem wide-fanned wraps & all 10 curated Pre-made Luxury Bouquets
 * - Zero SVG `<filter>` hover blur.
 */
export function FlowersArtwork({
  config = {},
  className = "gift-3d-svg",
  interactive = false,
  note = "",
  selectedStemId = null,
  onSelectStem,
  onUpdateStem,
  onDraggingChange,
}) {
  const uid = useId().replace(/:/g, "");
  const svgRef = useRef(null);
  const dragRef = useRef(null);
  const suppressBgClickRef = useRef(false);
  const onUpdateStemRef = useRef(onUpdateStem);
  const onDraggingChangeRef = useRef(onDraggingChange);
  onUpdateStemRef.current = onUpdateStem;
  onDraggingChangeRef.current = onDraggingChange;

  const [activeDragMode, setActiveDragMode] = useState(null); // null | "move" | "rotate"

  const mode = config.mode === "premade" ? "premade" : "custom";
  const premade =
    mode === "premade"
      ? FLOWER_PREMADE_MAP[config.premadeId] || FLOWER_PREMADE_MAP["spring-melody"]
      : null;

  // Window-level pointer listeners for smooth direct drag-to-move & drag-to-rotate
  useEffect(() => {
    function clientToSvg(clientX, clientY) {
      const svg = svgRef.current;
      if (!svg) return { x: 100, y: 113 };
      const rect = svg.getBoundingClientRect();
      if (!rect.width || !rect.height) return { x: 100, y: 113 };
      return {
        x: ((clientX - rect.left) / rect.width) * 200,
        y: ((clientY - rect.top) / rect.height) * 226,
      };
    }

    function onMove(e) {
      const d = dragRef.current;
      if (!d) return;
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      if (d.type === "move") {
        const dx = ((e.clientX - d.startClientX) / rect.width) * 200;
        const dy = ((e.clientY - d.startClientY) / rect.height) * 226;
        if (!d.moved && Math.hypot(dx, dy) < 2.2) return;
        d.moved = true;
        onUpdateStemRef.current?.(d.id, {
          offsetX: clamp(Math.round(d.origOffX + dx), -32, 32),
          offsetY: clamp(Math.round(d.origOffY + dy), -26, 20),
        });
      } else if (d.type === "rotate") {
        const pt = clientToSvg(e.clientX, e.clientY);
        const rawDeg =
          (Math.atan2(pt.x - d.pivotX, -(pt.y - d.pivotY)) * 180) / Math.PI;
        const nextTilt = clamp(Math.round(rawDeg - d.baseAngle), -60, 60);
        d.moved = true;
        onUpdateStemRef.current?.(d.id, { tilt: nextTilt });
      }
    }

    function onUp() {
      const d = dragRef.current;
      if (!d) return;
      if (d.moved || d.type === "rotate") {
        suppressBgClickRef.current = true;
        window.setTimeout(() => {
          suppressBgClickRef.current = false;
        }, 80);
      }
      dragRef.current = null;
      setActiveDragMode(null);
      onDraggingChangeRef.current?.(false);
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, []);

  // Asset-ready shortcut for custom transparent PNG pre-made bouquets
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
  const petiteWrap = premade ? "clutch" : config.petiteWrap || "clutch";
  const wrapColorKey = premade ? premade.wrapColor : config.wrapColor || "blush";
  const ribbonColorKey = premade ? premade.ribbonColor : config.ribbonColor || "burgundy";
  const stems = premade ? premade.stems : Array.isArray(config.stems) ? config.stems : [];
  const arrangeSeed = premade ? 0 : config.arrangeSeed || 0;

  const wp = WRAP_PALETTES[wrapColorKey] || WRAP_PALETTES.blush;
  const rp = RIBBON_PALETTES[ribbonColorKey] || RIBBON_PALETTES.burgundy;

  const wrapScale = premade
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

  const canEditStems =
    interactive &&
    mode === "custom" &&
    typeof onSelectStem === "function";
  const canDragStems = canEditStems && typeof onUpdateStem === "function";

  function beginMoveDrag(e, s) {
    if (!canEditStems || e.button > 0) return;
    e.stopPropagation();
    onSelectStem(s.id);
    if (!canDragStems) return;
    dragRef.current = {
      type: "move",
      id: s.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origOffX: typeof s.offsetX === "number" ? s.offsetX : 0,
      origOffY: typeof s.offsetY === "number" ? s.offsetY : 0,
      moved: false,
    };
    setActiveDragMode("move");
    onDraggingChange?.(true);
  }

  function beginRotateDrag(e, s) {
    if (!canDragStems || e.button > 0) return;
    e.stopPropagation();
    e.preventDefault();
    dragRef.current = {
      type: "rotate",
      id: s.id,
      pivotX: s.finalX,
      pivotY: s.finalY,
      baseAngle: s.baseAngle,
      moved: false,
    };
    setActiveDragMode("rotate");
    onDraggingChange?.(true);
  }

  function handleStemKeyDown(e, s) {
    if (!canEditStems) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      e.stopPropagation();
      onSelectStem(selectedStemId === s.id ? null : s.id);
      return;
    }
    if (e.key === "Escape" && selectedStemId === s.id) {
      e.preventDefault();
      e.stopPropagation();
      onSelectStem(null);
      return;
    }
    if (!canDragStems || selectedStemId !== s.id) return;
    const ox = typeof s.offsetX === "number" ? s.offsetX : 0;
    const oy = typeof s.offsetY === "number" ? s.offsetY : 0;
    const curTilt = typeof s.tilt === "number" ? s.tilt : 0;
    if (e.key === "ArrowLeft" && e.shiftKey) {
      e.preventDefault();
      onUpdateStem(s.id, { tilt: clamp(curTilt - 6, -60, 60) });
    } else if (e.key === "ArrowRight" && e.shiftKey) {
      e.preventDefault();
      onUpdateStem(s.id, { tilt: clamp(curTilt + 6, -60, 60) });
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      onUpdateStem(s.id, { offsetX: clamp(ox - 4, -32, 32) });
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      onUpdateStem(s.id, { offsetX: clamp(ox + 4, -32, 32) });
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      onUpdateStem(s.id, { offsetY: clamp(oy - 4, -26, 20) });
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      onUpdateStem(s.id, { offsetY: clamp(oy + 4, -26, 20) });
    } else if (e.key === "[" || e.key === "q" || e.key === "Q") {
      e.preventDefault();
      onUpdateStem(s.id, { tilt: clamp(curTilt - 6, -60, 60) });
    } else if (e.key === "]" || e.key === "e" || e.key === "E") {
      e.preventDefault();
      onUpdateStem(s.id, { tilt: clamp(curTilt + 6, -60, 60) });
    }
  }

  const selectedArranged =
    canEditStems && selectedStemId
      ? arranged.find((s) => s.id === selectedStemId) || null
      : null;

  const renderStemNode = (s, idx) => {
    const isSelected = canEditStems && selectedStemId === s.id;
    const isDraggingThis = isSelected && activeDragMode !== null;
    const stemMeta = FLOWER_STEM_MAP[s.stemId];
    const stemLabel = stemMeta?.label || "Flower";
    const swayDelay = `${((idx % 5) * 0.42).toFixed(2)}s`;

    return (
      <g
        key={s.id}
        transform={`translate(${s.finalX.toFixed(1)}, ${s.finalY.toFixed(1)}) rotate(${s.angle.toFixed(1)}) scale(${s.scale.toFixed(3)})`}
      >
        <g
          className={`flower-sway-stem${canEditStems ? " is-selectable" : ""}${isSelected ? " is-selected" : ""}${isDraggingThis ? " is-dragging" : ""}`}
          style={{ "--sway-delay": swayDelay }}
          data-stem-id={s.id}
          role={canEditStems ? "button" : undefined}
          tabIndex={canEditStems ? 0 : undefined}
          aria-label={
            canEditStems
              ? `${stemLabel} stem — drag to move, use arrow keys to nudge or Shift+Arrows to rotate`
              : undefined
          }
          aria-pressed={canEditStems ? isSelected : undefined}
          onPointerDown={(e) => beginMoveDrag(e, s)}
          onClick={
            canEditStems
              ? (e) => {
                  e.stopPropagation();
                }
              : undefined
          }
          onKeyDown={(e) => handleStemKeyDown(e, s)}
        >
          {/* Invisible enlarged touch/pointer hit target over bloom head & upper stem */}
          {canEditStems && (
            <circle cx="0" cy="-84" r="24" fill="transparent" />
          )}
          <BotanicalStemUnit stemId={s.stemId} />
        </g>
      </g>
    );
  };

  // Compute top-layer selection ring + direct drag-to-rotate handle for the active stem
  let handleOverlay = null;
  if (selectedArranged && canEditStems) {
    const rad = (selectedArranged.angle * Math.PI) / 180;
    const sinA = Math.sin(rad);
    const cosA = Math.cos(rad);
    const headDist = 85 * selectedArranged.scale;
    const headX = selectedArranged.finalX + sinA * headDist;
    const headY = selectedArranged.finalY - cosA * headDist;
    const ringR = 23 * selectedArranged.scale;

    // Keep the rotate handle comfortably inside the 200x226 viewBox even if dragged near top/sides
    const handleDist = headDist + ringR + 15;
    const rawHx = selectedArranged.finalX + sinA * handleDist;
    const rawHy = selectedArranged.finalY - cosA * handleDist;
    const hx = clamp(rawHx, 14, 186);
    const hy = clamp(rawHy, 14, 200);
    const stemMeta = FLOWER_STEM_MAP[selectedArranged.stemId];
    const stemLabel = stemMeta?.label || "Flower";
    const angleDisplay = Math.round(selectedArranged.angle);

    handleOverlay = (
      <g className="bouquet-layer-handles">
        {/* Crisp dashed editorial selection ring around active bloom */}
        <circle
          cx={headX.toFixed(1)}
          cy={headY.toFixed(1)}
          r={ringR.toFixed(1)}
          fill="#7c253b"
          fillOpacity="0.09"
          stroke="#7c253b"
          strokeWidth="1.65"
          strokeDasharray="4 3"
          pointerEvents="none"
          className="flower-stem-select-ring"
        />
        {canDragStems && (
          <>
            {/* Connecting line from ring rim to circular rotate handle */}
            <line
              x1={(headX + sinA * ringR).toFixed(1)}
              y1={(headY - cosA * ringR).toFixed(1)}
              x2={hx.toFixed(1)}
              y2={hy.toFixed(1)}
              stroke="#7c253b"
              strokeWidth="1.3"
              strokeDasharray="2.5 2.5"
              pointerEvents="none"
            />
            {/* Direct Drag-to-Rotate Handle */}
            <g
              className={`flower-rotate-handle${activeDragMode === "rotate" ? " is-rotating" : ""}`}
              transform={`translate(${hx.toFixed(1)}, ${hy.toFixed(1)})`}
              role="button"
              tabIndex={0}
              aria-label={`Drag to rotate ${stemLabel} stem (${angleDisplay}°)`}
              onPointerDown={(e) => beginRotateDrag(e, selectedArranged)}
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => {
                const cur = typeof selectedArranged.tilt === "number" ? selectedArranged.tilt : 0;
                if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
                  e.preventDefault();
                  onUpdateStem(selectedArranged.id, { tilt: clamp(cur - 6, -60, 60) });
                } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
                  e.preventDefault();
                  onUpdateStem(selectedArranged.id, { tilt: clamp(cur + 6, -60, 60) });
                }
              }}
            >
              {/* Generous invisible hit circle for touch & mouse */}
              <circle cx="0" cy="0" r="14" fill="transparent" />
              <circle
                cx="0"
                cy="0"
                r="8.5"
                fill="#fffdf9"
                stroke="#6d2438"
                strokeWidth="1.6"
              />
              {/* Crisp circular rotate arrow glyph */}
              <path
                d="M-3.5,-0.5 A3.8,3.8 0 1,1 0.8,3.6 M-3.5,-0.5 L-5.2,-2.2 M-3.5,-0.5 L-1.6,-2.1"
                fill="none"
                stroke="#6d2438"
                strokeWidth="1.35"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
            {/* Subtle live angle pill while actively rotating */}
            {activeDragMode === "rotate" && (
              <g transform={`translate(${clamp(hx + 22, 24, 174).toFixed(1)}, ${clamp(hy - 2, 16, 210).toFixed(1)})`} pointerEvents="none">
                <rect x="-15" y="-8.5" width="30" height="17" rx="8.5" fill="#5c2234" />
                <text
                  x="0"
                  y="3.2"
                  textAnchor="middle"
                  fill="#fffaf5"
                  fontSize="8.5"
                  fontWeight="600"
                  fontFamily="system-ui, sans-serif"
                >
                  {angleDisplay > 0 ? `+${angleDisplay}°` : `${angleDisplay}°`}
                </text>
              </g>
            )}
          </>
        )}
      </g>
    );
  }

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 200 226"
      className={`${className} gift-flowers-svg${interactive ? " is-interactive" : ""}${activeDragMode ? ` is-drag-${activeDragMode}` : ""}`}
      aria-hidden={canEditStems ? undefined : "true"}
      role={canEditStems ? "group" : undefined}
      aria-label={canEditStems ? "Interactive bouquet preview" : undefined}
      shapeRendering="geometricPrecision"
      onClick={
        canEditStems
          ? () => {
              if (suppressBgClickRef.current) {
                suppressBgClickRef.current = false;
                return;
              }
              onSelectStem(null);
            }
          : undefined
      }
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

      {/* LAYER 1: Back Wrapper Peaks & 1–3 Stem Wraps */}
      <BackWrapperLayer
        uid={uid}
        wrapStyle={wrapStyle}
        petiteWrap={petiteWrap}
        wp={wp}
        silhouette={silhouette}
        wrapScale={wrapScale}
        stemCount={stems.length}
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
        petiteWrap={petiteWrap}
        wp={wp}
        silhouette={silhouette}
        wrapScale={wrapScale}
        stemCount={stems.length}
      />

      {/* LAYER 5: Pinched Waist Ribbon Bow & Optional Tucked Florist Card */}
      <RibbonAndCardLayer
        rp={rp}
        silhouette={silhouette}
        note={note}
        compact={wrapScale === "single"}
      />

      {/* TOP OVERLAY: Active Stem Selection Ring & Direct Drag-to-Rotate Handle */}
      {handleOverlay}
    </svg>
  );
}
