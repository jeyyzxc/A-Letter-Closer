import React from "react";
import { FLOWER_STEM_MAP } from "../../../../shared/gifts.mjs";

/**
 * Pure-vector botanical palette map for the 10 curated Rose colorways.
 * Each entry provides 5 painterly stops from deep velvet core to sunlit rolled petal rim.
 */
const ROSE_PALETTES = {
  "velvet-red-rose": {
    outer: "#84192d",
    mid: "#ad243d",
    light: "#d4455d",
    rim: "#eb8394",
    core: "#520d1b",
  },
  "pure-white-rose": {
    outer: "#dfd6c9",
    mid: "#f1ebe1",
    light: "#faf7f2",
    rim: "#ffffff",
    core: "#c7baa8",
  },
  "soft-pink-rose": {
    outer: "#d68ba0",
    mid: "#eaa8ba",
    light: "#f6c9d5",
    rim: "#fde7ed",
    core: "#b8647c",
  },
  "dusty-rose": {
    outer: "#9f606d",
    mid: "#be7d8a",
    light: "#d7a0ab",
    rim: "#ead0d5",
    core: "#79414d",
  },
  "magenta-rose": {
    outer: "#921951",
    mid: "#be296e",
    light: "#df5493",
    rim: "#f497c1",
    core: "#620d35",
  },
  "royal-blue-rose": {
    outer: "#23468a",
    mid: "#3864b4",
    light: "#5f8dd8",
    rim: "#a2c3f2",
    core: "#172d5d",
  },
  "sunny-yellow-rose": {
    outer: "#c98b18",
    mid: "#e5ac2f",
    light: "#f5cd5e",
    rim: "#fdf0b2",
    core: "#9d660c",
  },
  "sunset-peach-rose": {
    outer: "#cf6c4c",
    mid: "#ea8d6b",
    light: "#f7b597",
    rim: "#fde0cf",
    core: "#a64c30",
  },
  "lavender-rose": {
    outer: "#785aa2",
    mid: "#9c7ec4",
    light: "#bfa6df",
    rim: "#e4d7f5",
    core: "#553b7c",
  },
  "midnight-black-rose": {
    outer: "#1f121a",
    mid: "#351e2c",
    light: "#553145",
    rim: "#845870",
    core: "#10080d",
  },
};

/**
 * Natural botanical stem & species-appropriate paired foliage.
 * Coordinate system: stem base = (0, 0), rises straight up to bloom attach `(0, -stemTop)`.
 */
function BotanicalStemShaft({
  stemTop = 76,
  curve = 2.5,
  stemColor = "#4e704c",
  stemLight = "#789a70",
  leafVariant = "rose",
}) {
  const midY = -stemTop * 0.5;
  const leafY1 = -stemTop * 0.34;
  const leafY2 = -stemTop * 0.56;
  const wood = leafVariant === "wood";
  const strokeMain = wood ? "#6d4c3d" : stemColor;
  const strokeHi = wood ? "#916b58" : stemLight;

  return (
    <g className="botanical-stem-shaft">
      {/* Subtle paper-cutout contour beneath stem for clean layering */}
      <path
        d={`M0,2 Q${curve},${midY} 0,${-stemTop}`}
        fill="none"
        stroke="#fffbf4"
        strokeWidth="5.2"
        strokeLinecap="round"
        opacity="0.72"
      />
      {/* Main cylindrical stem */}
      <path
        d={`M0,2 Q${curve},${midY} 0,${-stemTop}`}
        fill="none"
        stroke={strokeMain}
        strokeWidth={wood ? "2.8" : "2.6"}
        strokeLinecap="round"
      />
      <path
        d={`M-0.5,1 Q${curve - 0.5},${midY} -0.5,${-stemTop + 2}`}
        fill="none"
        stroke={strokeHi}
        strokeWidth="0.95"
        strokeLinecap="round"
        opacity="0.78"
      />

      {/* Species-accurate paired foliage along the stem */}
      {leafVariant === "rose" && (
        <g>
          {/* Left compound rose leaf */}
          <g transform={`translate(${curve * 0.55 - 0.5}, ${leafY1}) rotate(-34)`}>
            <path
              d="M0,0 C-5,-4 -12,-5 -17,-1 C-12,4 -5,4 0,0 Z"
              fill="#4d6f49"
              stroke="#fffbf4"
              strokeWidth="0.8"
            />
            <path d="M-1,0 C-6,-3 -11,-3 -15,-1 C-10,1.5 -5,1.5 -1,0 Z" fill="#6f9368" opacity="0.6" />
            <path d="M-1,0 L-14,-0.8" stroke="#8fb186" strokeWidth="0.55" fill="none" />
          </g>
          {/* Right upper rose leaf */}
          <g transform={`translate(${curve * 0.72 + 0.5}, ${leafY2}) rotate(30)`}>
            <path
              d="M0,0 C5,-4 12,-5 17,-1 C12,4 5,4 0,0 Z"
              fill="#567a51"
              stroke="#fffbf4"
              strokeWidth="0.8"
            />
            <path d="M1,0 C6,-3 11,-3 15,-1 C10,1.5 5,1.5 1,0 Z" fill="#7da275" opacity="0.55" />
            <path d="M1,0 L14,-0.8" stroke="#99bb90" strokeWidth="0.55" fill="none" />
          </g>
        </g>
      )}

      {leafVariant === "tulip" && (
        <g>
          {/* Tall clasping glaucous tulip sword leaves */}
          <path
            d={`M-0.5,-6 C-9,-22 -14,-44 -10,-62 C-6,-46 -3,-24 0,-8 Z`}
            fill="#567d5e"
            stroke="#fffbf4"
            strokeWidth="0.8"
          />
          <path
            d={`M-1,-10 C-7,-24 -10,-42 -8.5,-56 C-5.5,-42 -3,-24 -0.5,-10 Z`}
            fill="#7da482"
            opacity="0.52"
          />
          <path
            d={`M0.8,-10 C8,-24 12,-42 9,-56 C5,-42 2.5,-24 0,-10 Z`}
            fill="#4c7054"
            stroke="#fffbf4"
            strokeWidth="0.8"
          />
        </g>
      )}

      {leafVariant === "lance" && (
        <g>
          <path
            d={`M0,${leafY1} C-7,${leafY1 - 4} -14,${leafY1 - 12} -16,${leafY1 - 19} C-9,${leafY1 - 14} -4,${leafY1 - 6} 0,${leafY1} Z`}
            fill="#4f734d"
            stroke="#fffbf4"
            strokeWidth="0.7"
          />
          <path
            d={`M0,${leafY2} C7,${leafY2 - 4} 14,${leafY2 - 12} 16,${leafY2 - 18} C9,${leafY2 - 14} 4,${leafY2 - 6} 0,${leafY2} Z`}
            fill="#5f865b"
            stroke="#fffbf4"
            strokeWidth="0.7"
          />
        </g>
      )}

      {leafVariant === "broad" && (
        <g>
          <g transform={`translate(${curve * 0.5}, ${leafY1}) rotate(-38)`}>
            <path
              d="M0,0 C-4,-8 -14,-10 -19,-2 C-15,6 -6,7 0,0 Z"
              fill="#4c7049"
              stroke="#fffbf4"
              strokeWidth="0.8"
            />
            <path d="M-1,0 L-16,-1.6" stroke="#85a87d" strokeWidth="0.6" />
          </g>
          <g transform={`translate(${curve * 0.65}, ${leafY2}) rotate(35)`}>
            <path
              d="M0,0 C4,-7 13,-9 18,-1.5 C14,5.5 6,6.5 0,0 Z"
              fill="#5d8458"
              stroke="#fffbf4"
              strokeWidth="0.8"
            />
            <path d="M1,0 L15,-1.2" stroke="#8eb385" strokeWidth="0.6" />
          </g>
        </g>
      )}

      {leafVariant === "fine" && (
        <g>
          <path
            d={`M0,${leafY1} Q-8,${leafY1 - 7} -13,${leafY1 - 14}`}
            fill="none"
            stroke="#628564"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d={`M0,${leafY2} Q8,${leafY2 - 6} 12,${leafY2 - 13}`}
            fill="none"
            stroke="#6f9270"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </g>
      )}
    </g>
  );
}

/** High-centered editorial garden rose bloom head */
function RoseHead({ pal }) {
  return (
    <g>
      {/* Crisp cutout contour halo */}
      <circle cx="0" cy="-2" r="19.5" fill="#fffbf4" opacity="0.82" />
      {/* Subtle shaded base silhouette */}
      <ellipse cx="1" cy="1" rx="17.5" ry="15.5" fill="#3a1c26" opacity="0.12" />
      {/* Green calyx sepals peeking underneath */}
      <path d="M-7,12 L-12,18 L-3,14 Z M7,12 L12,18 L3,14 Z M0,13 L0,19 L3,14 Z" fill="#4f734a" />
      {/* Outer reflexed guard petals */}
      <path
        d="M-16,2 C-21,-7 -13,-18 -2,-17 C-1,-22 10,-21 15,-13 C22,-8 19,6 11,11 C4,16 -10,15 -16,2 Z"
        fill={pal.outer}
      />
      <ellipse cx="-11" cy="-5" rx="8.5" ry="9.5" transform="rotate(-28 -11 -5)" fill={pal.mid} />
      <ellipse cx="11" cy="-5" rx="8.5" ry="9.5" transform="rotate(26 11 -5)" fill={pal.mid} />
      <ellipse cx="0" cy="-12" rx="9.5" ry="7.2" fill={pal.light} />
      <ellipse cx="-7" cy="6" rx="9" ry="7.2" transform="rotate(14 -7 6)" fill={pal.mid} />
      <ellipse cx="7" cy="6" rx="9" ry="7.2" transform="rotate(-14 7 6)" fill={pal.mid} />
      {/* Rolled sunlit highlights on outer petal rims */}
      <path
        d="M-14,-8 C-11,-15 -2,-18 6,-15"
        fill="none"
        stroke={pal.rim}
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.8"
      />
      <path
        d="M14,-7 C17,0 14,7 8,10"
        fill="none"
        stroke={pal.rim}
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.65"
      />
      {/* Mid cupped whorl */}
      <ellipse cx="0" cy="-2" rx="11.5" ry="10.2" fill={pal.outer} />
      <path
        d="M-9,-3 C-10,-11 1,-13 8,-8 C12,-3 9,6 1,7 C-6,8 -10,3 -9,-3 Z"
        fill={pal.light}
      />
      <path
        d="M-7,1 C-3,6 6,6 9,-1 C8,-7 2,-10 -4,-8"
        fill="none"
        stroke={pal.rim}
        strokeWidth="1.25"
        strokeLinecap="round"
        opacity="0.82"
      />
      {/* Velvet inner spiral heart */}
      <ellipse cx="0" cy="-2.5" rx="6.2" ry="5.4" fill={pal.core} />
      <path
        d="M-4.5,-2 C-4,-6.5 3.5,-6.5 4.8,-2 C5.2,1.8 0.5,3.2 -2,1.4 C-3.2,0.4 -2,-2.2 0.8,-2.2"
        fill="none"
        stroke={pal.light}
        strokeWidth="1.65"
        strokeLinecap="round"
      />
      <path
        d="M-2.2,-3.2 C-0.5,-4.8 2.6,-4.2 3,-1.6"
        fill="none"
        stroke={pal.rim}
        strokeWidth="0.9"
        strokeLinecap="round"
        opacity="0.88"
      />
    </g>
  );
}

/** Lush ruffled Blush Peony */
function PeonyHead() {
  return (
    <g>
      <circle cx="0" cy="-2" r="21" fill="#fffbf4" opacity="0.85" />
      <ellipse cx="1" cy="2" rx="19" ry="16" fill="#441e2a" opacity="0.1" />
      {/* Wide scalloped outer bowl petals */}
      <path
        d="M-19,2 C-22,-9 -12,-19 -2,-17 C3,-22 15,-19 18,-9 C22,0 16,12 6,13 C-4,17 -16,13 -19,2 Z"
        fill="#d7859a"
      />
      <ellipse cx="-11" cy="-6" rx="9" ry="8" transform="rotate(-22 -11 -6)" fill="#ebafc0" />
      <ellipse cx="11" cy="-6" rx="9" ry="8" transform="rotate(22 11 -6)" fill="#ebafc0" />
      <ellipse cx="0" cy="-12" rx="10" ry="7.5" fill="#f5cbd6" />
      <ellipse cx="-9" cy="6" rx="9.5" ry="7" transform="rotate(15 -9 6)" fill="#e49db0" />
      <ellipse cx="9" cy="6" rx="9.5" ry="7" transform="rotate(-15 9 6)" fill="#e49db0" />
      {/* Fluffy ruffled inner pompon layers */}
      <path
        d="M-12,-2 C-13,-10 -5,-14 0,-11 C6,-15 13,-9 12,-1 C14,6 6,11 0,9 C-7,11 -13,5 -12,-2 Z"
        fill="#f7d5df"
      />
      <path
        d="M-8,-2 C-8,-8 -2,-10 1,-7 C5,-10 9,-6 8,-1 C9,4 4,7 0,5 C-5,7 -9,3 -8,-2 Z"
        fill="#fce7ed"
      />
      {/* Delicate crinkled petal highlights */}
      <path
        d="M-11,-7 C-7,-12 2,-13 8,-9 M-7,4 C-2,8 5,7 9,2"
        fill="none"
        stroke="#fff7fa"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.9"
      />
      {/* Soft warm golden stamens peeking from center */}
      <circle cx="-1.5" cy="-2" r="2.2" fill="#e5b34f" opacity="0.88" />
      <circle cx="1.8" cy="-1.2" r="1.9" fill="#f2cc6c" opacity="0.9" />
      <circle cx="0" cy="-3.5" r="1.4" fill="#d9942c" />
    </g>
  );
}

/** Dutch goblet Tulip (pink or blue) */
function TulipHead({ blue = false }) {
  const dark = blue ? "#3c6db0" : "#c85b77";
  const mid = blue ? "#6b9bd8" : "#e588a0";
  const light = blue ? "#a6c9f2" : "#f7bccb";
  const rim = blue ? "#ddecfb" : "#fde5ec";
  return (
    <g>
      <ellipse cx="0" cy="-3" rx="14.5" ry="18.5" fill="#fffbf4" opacity="0.84" />
      <ellipse cx="1" cy="2" rx="12" ry="14" fill="#3a2028" opacity="0.1" />
      {/* Center back cup petal */}
      <path d="M-8,8 C-11,-5 -6,-18 0,-20 C6,-18 11,-5 8,8 Z" fill={dark} />
      {/* Left & right embracing outer cup petals */}
      <path d="M0,12 C-12,11 -15,-3 -9,-16 C-3,-10 0,0 0,12 Z" fill={mid} />
      <path d="M0,12 C12,11 15,-3 9,-16 C3,-10 0,0 0,12 Z" fill={mid} />
      {/* Front center glowing tulip petal */}
      <path d="M-6.5,11 C-9,-1 -5,-14 0,-17 C5,-14 9,-1 6.5,11 C3,13 -3,13 -6.5,11 Z" fill={light} />
      {/* Subtle petal veining & sheen */}
      <path d="M0,-15 L0,9 M-4.5,-8 Q-3,2 -2,9 M4.5,-8 Q3,2 2,9" stroke={rim} strokeWidth="0.85" fill="none" opacity="0.72" />
      <path d="M-8,-12 C-5,-15 -2,-16 0,-17 C2,-16 5,-15 8,-12" fill="none" stroke={rim} strokeWidth="1.2" strokeLinecap="round" opacity="0.85" />
    </g>
  );
}

/** 6-Pointed Reflexed Lily (Stargazer Pink or Golden Sunlight) */
function LilyHead({ golden = false }) {
  const outer = golden ? "#d69216" : "#c43f6f";
  const mid = golden ? "#f0ba3c" : "#e97ca5";
  const tip = golden ? "#fdf0b8" : "#fdf2f6";
  const spot = golden ? "#9a5708" : "#871742";
  const angles = [0, 60, 120, 180, 240, 300];
  return (
    <g>
      <circle cx="0" cy="-2" r="23" fill="#fffbf4" opacity="0.78" />
      {/* Back 3 sepals */}
      {[30, 150, 270].map((a) => (
        <g key={a} transform={`translate(0, -2) rotate(${a})`}>
          <path d="M0,0 C-5,-6 -5,-16 0,-22 C5,-16 5,-6 0,0 Z" fill={outer} />
          <path d="M0,-2 C-3,-7 -3,-15 0,-20 C3,-15 3,-7 0,-2 Z" fill={tip} opacity="0.45" />
        </g>
      ))}
      {/* Front 3 broad pointed petals */}
      {[90, 210, 330].map((a) => (
        <g key={a} transform={`translate(0, -2) rotate(${a})`}>
          <path d="M0,1 C-6.5,-6 -6.5,-17 0,-23 C6.5,-17 6.5,-6 0,1 Z" fill={mid} />
          <path d="M0,-2 C-4,-7 -3.5,-16 0,-22 C3.5,-16 4,-7 0,-2 Z" fill={tip} opacity="0.65" />
          <path d="M0,-1 L0,-18" stroke={outer} strokeWidth="0.75" opacity="0.6" />
          {/* Characteristic lily freckles */}
          <circle cx="-1.5" cy="-6" r="0.75" fill={spot} />
          <circle cx="1.6" cy="-8" r="0.7" fill={spot} />
          <circle cx="-0.8" cy="-10.5" r="0.65" fill={spot} />
          <circle cx="1.2" cy="-5" r="0.65" fill={spot} />
        </g>
      ))}
      {/* Pale lime star throat */}
      <circle cx="0" cy="-2" r="3.4" fill="#d9e4a7" />
      {/* Protruding curved filaments & rust-brown pollen anthers */}
      {angles.map((a, i) => {
        const rad = ((a - 90) * Math.PI) / 180;
        const x = Math.cos(rad) * (i % 2 === 0 ? 10.5 : 8.5);
        const y = -2 + Math.sin(rad) * (i % 2 === 0 ? 10.5 : 8.5);
        return (
          <g key={a}>
            <path d={`M0,-2 Q${x * 0.55},${y * 0.65 - 1.5} ${x},${y}`} stroke="#e5ebc7" strokeWidth="0.95" fill="none" />
            <ellipse cx={x} cy={y} rx="1.8" ry="0.95" transform={`rotate(${a} ${x} ${y})`} fill="#8b3b24" />
          </g>
        );
      })}
    </g>
  );
}

/** Sculptural White Calla Lily */
function CallaLilyHead() {
  return (
    <g>
      <ellipse cx="0" cy="-5" rx="14" ry="20" fill="#fffbf4" opacity="0.82" />
      {/* Curled cream spathe funnel */}
      <path
        d="M0,12 C-9,7 -13,-4 -8,-14 C-4,-20 3,-23 8,-25 C6,-18 11,-11 12,-3 C12,5 6,11 0,12 Z"
        fill="#ece4d6"
      />
      <path
        d="M0,12 C-7,6 -9,-4 -5,-12 C-1,-18 4,-21 7,-23 C5,-15 8,-9 8,-2 C8,5 4,10 0,12 Z"
        fill="#fcf9f4"
      />
      {/* Shadowed inner throat pocket */}
      <path
        d="M-3,4 C-5,-4 -2,-11 3,-12 C6,-9 5,0 1,5 Z"
        fill="#ddd2be"
      />
      {/* Golden upright spadix */}
      <path d="M0,4 C0.5,-3 2,-9 3.2,-14" stroke="#e4b138" strokeWidth="2.7" strokeLinecap="round" fill="none" />
      <path d="M0.3,3 C0.7,-3 2,-8 3,-13" stroke="#f7dc82" strokeWidth="1.1" strokeLinecap="round" fill="none" />
      {/* Front overlapping cream fold */}
      <path
        d="M-6,4 C-2,1 4,1 8,4 C6,9 2,12 0,12 C-3,12 -6,8 -6,4 Z"
        fill="#f7f2e8"
      />
    </g>
  );
}

/** Ruffled Blush Carnation */
function CarnationHead() {
  return (
    <g>
      <circle cx="0" cy="-2" r="19" fill="#fffbf4" opacity="0.84" />
      {/* Tubular green calyx */}
      <path d="M-5,8 L-3.5,16 L3.5,16 L5,8 Z" fill="#597d56" />
      {/* Tiered ruffled pink serrated tiers */}
      {[
        { r: 16.5, cy: -1, fill: "#cb6880", pts: 18 },
        { r: 13.2, cy: -2.5, fill: "#e38da2", pts: 16 },
        { r: 9.8, cy: -4, fill: "#f2b7c5", pts: 14 },
        { r: 6.2, cy: -5, fill: "#fce1e8", pts: 12 },
      ].map((tier, ti) => {
        const d = [];
        for (let i = 0; i < tier.pts * 2; i++) {
          const ang = (i * Math.PI) / tier.pts;
          const rad = i % 2 === 0 ? tier.r : tier.r * 0.78;
          const x = Math.cos(ang) * rad;
          const y = tier.cy + Math.sin(ang) * rad * 0.86;
          d.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`);
        }
        return <path key={ti} d={`${d.join(" ")} Z`} fill={tier.fill} />;
      })}
    </g>
  );
}

/** Radiant Coral Gerbera Daisy */
function GerberaHead() {
  const outerPetals = Array.from({ length: 18 }, (_, i) => i * 20);
  const innerPetals = Array.from({ length: 14 }, (_, i) => i * (360 / 14) + 10);
  return (
    <g>
      <circle cx="0" cy="-2" r="21" fill="#fffbf4" opacity="0.82" />
      {outerPetals.map((a) => (
        <ellipse
          key={a}
          cx="0"
          cy="-13"
          rx="2.7"
          ry="8.5"
          transform={`translate(0,-2) rotate(${a})`}
          fill="#df614f"
        />
      ))}
      {innerPetals.map((a) => (
        <ellipse
          key={a}
          cx="0"
          cy="-10.5"
          rx="2.3"
          ry="7.2"
          transform={`translate(0,-2) rotate(${a})`}
          fill="#f28c77"
        />
      ))}
      <circle cx="0" cy="-2" r="6.4" fill="#5e3229" />
      <circle cx="0" cy="-2" r="4.6" fill="#d88f38" opacity="0.9" />
      <circle cx="0" cy="-2" r="2.7" fill="#4f2720" />
    </g>
  );
}

/** Cloud-like Blue Hydrangea Umbel */
function HydrangeaHead() {
  const florets = [
    [-11, -7, "#82afdf", 1],
    [0, -13, "#9ec4ec", 1.05],
    [11, -7, "#7aa7d8", 1],
    [-13, 3, "#6d9bd1", 0.95],
    [13, 3, "#78a6da", 0.95],
    [-6, -3, "#b2d3f5", 1.08],
    [6, -3, "#a4c9f0", 1.08],
    [0, -5, "#c5e0fb", 1.12],
    [-7, 6, "#8eb8e5", 1],
    [7, 6, "#96bfe9", 1],
    [0, 5, "#b7d6f7", 1.05],
    [0, 11, "#7ca9db", 0.88],
  ];
  return (
    <g>
      <circle cx="0" cy="-1" r="21.5" fill="#fffbf4" opacity="0.82" />
      <circle cx="0" cy="0" r="18" fill="#5b87bd" opacity="0.32" />
      {florets.map(([fx, fy, col, sc], i) => (
        <g key={i} transform={`translate(${fx},${fy}) scale(${sc})`}>
          <ellipse cx="0" cy="-3.2" rx="2.9" ry="3.2" fill={col} />
          <ellipse cx="0" cy="3.2" rx="2.9" ry="3.2" fill={col} />
          <ellipse cx="-3.2" cy="0" rx="3.2" ry="2.9" fill={col} />
          <ellipse cx="3.2" cy="0" rx="3.2" ry="2.9" fill={col} />
          <circle cx="0" cy="0" r="1.2" fill="#f7f5ed" />
        </g>
      ))}
    </g>
  );
}

/** Bright Sunflower */
function SunflowerHead() {
  const outer = Array.from({ length: 16 }, (_, i) => i * 22.5);
  const inner = Array.from({ length: 16 }, (_, i) => i * 22.5 + 11.25);
  return (
    <g>
      <circle cx="0" cy="-2" r="22" fill="#fffbf4" opacity="0.84" />
      {outer.map((a) => (
        <path
          key={a}
          d="M0,-6 C-3,-12 -2.4,-18.5 0,-22 C2.4,-18.5 3,-12 0,-6 Z"
          transform={`translate(0,-2) rotate(${a})`}
          fill="#d99212"
        />
      ))}
      {inner.map((a) => (
        <path
          key={a}
          d="M0,-6 C-2.8,-12 -2,-17.5 0,-20.5 C2,-17.5 2.8,-12 0,-6 Z"
          transform={`translate(0,-2) rotate(${a})`}
          fill="#f4c236"
        />
      ))}
      <circle cx="0" cy="-2" r="8.6" fill="#4f2a1d" />
      <circle cx="0" cy="-2" r="7.2" fill="none" stroke="#855129" strokeWidth="1.2" strokeDasharray="1.8 1.5" />
      <circle cx="0" cy="-2" r="4.6" fill="#3b1d14" />
      <circle cx="-2" cy="-4" r="0.8" fill="#a87039" />
      <circle cx="2" cy="-1" r="0.8" fill="#a87039" />
      <circle cx="-1" cy="0.8" r="0.8" fill="#a87039" />
    </g>
  );
}

/** Sculptural Quilted Royal Dahlia */
function DahliaHead() {
  const ring1 = Array.from({ length: 14 }, (_, i) => i * (360 / 14));
  const ring2 = Array.from({ length: 12 }, (_, i) => i * 30 + 15);
  const ring3 = Array.from({ length: 8 }, (_, i) => i * 45);
  return (
    <g>
      <circle cx="0" cy="-2" r="20.5" fill="#fffbf4" opacity="0.84" />
      {ring1.map((a) => (
        <path
          key={a}
          d="M0,-4 C-3.6,-10 -3.2,-17 0,-20 C3.2,-17 3.6,-10 0,-4 Z"
          transform={`translate(0,-2) rotate(${a})`}
          fill="#7a203e"
        />
      ))}
      {ring2.map((a) => (
        <path
          key={a}
          d="M0,-3 C-3,-8 -2.8,-13.5 0,-16 C2.8,-13.5 3,-8 0,-3 Z"
          transform={`translate(0,-2) rotate(${a})`}
          fill="#a9365a"
        />
      ))}
      {ring3.map((a) => (
        <path
          key={a}
          d="M0,-2 C-2.4,-6 -2,-10 0,-12 C2,-10 2.4,-6 0,-2 Z"
          transform={`translate(0,-2) rotate(${a})`}
          fill="#d96b8c"
        />
      ))}
      <circle cx="0" cy="-2" r="4.2" fill="#591229" />
      <circle cx="0" cy="-2" r="2.2" fill="#e6a662" />
    </g>
  );
}

/** Dramatic Crimson Red Spider Lily (Lycoris radiata) */
function SpiderLilyHead() {
  const petals = [-72, -46, -22, 0, 22, 46, 72];
  const filaments = [-58, -36, -18, 0, 18, 36, 58];
  return (
    <g>
      <ellipse cx="0" cy="-6" rx="22" ry="18" fill="#fffbf4" opacity="0.72" />
      {/* Recurved wavy crimson crown petals */}
      {petals.map((a) => (
        <g key={a} transform={`translate(0,4) rotate(${a})`}>
          <path
            d="M0,0 C-3,-7 -4,-14 -1,-18 C1,-15 2,-8 0,0 Z"
            fill="#c92434"
          />
          <path
            d="M-0.4,-2 C-2,-8 -2.5,-13 -1,-16"
            stroke="#f06e7b"
            strokeWidth="0.7"
            fill="none"
          />
        </g>
      ))}
      {/* Long gossamer sweeping stamens */}
      {filaments.map((a, i) => {
        const len = i % 2 === 0 ? 27 : 23;
        return (
          <g key={a} transform={`translate(0,3) rotate(${a})`}>
            <path
              d={`M0,0 Q${a > 0 ? 4 : -4},${-len * 0.55} 0,${-len}`}
              stroke="#df3848"
              strokeWidth="0.9"
              fill="none"
            />
            <circle cx="0" cy={-len} r="1.2" fill="#f3cd5d" />
          </g>
        );
      })}
      <circle cx="0" cy="4" r="3" fill="#8b1420" />
    </g>
  );
}

/** 5-Pointed Violet Balloon Flower + Plump Bud */
function BalloonFlowerHead() {
  const pts = [0, 72, 144, 216, 288];
  return (
    <g>
      <circle cx="0" cy="-2" r="18.5" fill="#fffbf4" opacity="0.82" />
      {/* Side plump puffed "balloon" bud */}
      <g transform="translate(12, 10) rotate(26)">
        <path d="M0,8 L0,2" stroke="#53784f" strokeWidth="1.4" />
        <path d="M0,3 C-5,0 -5,-7 0,-11 C5,-7 5,0 0,3 Z" fill="#775fb8" stroke="#fffbf4" strokeWidth="0.7" />
        <path d="M0,2 L0,-10" stroke="#9e88dc" strokeWidth="0.7" />
      </g>
      {/* 5-pointed star bell blossom */}
      {pts.map((a) => (
        <g key={a} transform={`translate(0,-2) rotate(${a})`}>
          <path d="M0,1 C-6,-4 -6.5,-13 0,-18 C6.5,-13 6,-4 0,1 Z" fill="#7f64c2" />
          <path d="M0,-1 C-3.5,-5 -3.5,-11.5 0,-16 C3.5,-11.5 3.5,-5 0,-1 Z" fill="#a28be0" opacity="0.6" />
          <path d="M0,-1 L0,-15" stroke="#5c429c" strokeWidth="0.75" opacity="0.7" />
        </g>
      ))}
      <circle cx="0" cy="-2" r="3.4" fill="#ece8f8" />
      <circle cx="0" cy="-2" r="1.6" fill="#d9c66c" />
    </g>
  );
}

/** Arching Phalaenopsis Orchid Spike (Azure Blue or Golden) */
function OrchidStem({ golden = false }) {
  const outer = golden ? "#d49a1e" : "#3a6fb5";
  const wing = golden ? "#f2c954" : "#679ee0";
  const highlight = golden ? "#fdf1b8" : "#bdd8f6";
  const lip = golden ? "#b34432" : "#254482";

  const blooms = [
    { x: 5, y: -96, s: 0.72, rot: 14 },
    { x: -4, y: -82, s: 0.88, rot: -12 },
    { x: 5, y: -67, s: 0.96, rot: 10 },
    { x: -3, y: -52, s: 1.0, rot: -8 },
  ];

  return (
    <g>
      {/* Graceful arching orchid spike */}
      <path d="M0,2 C-2,-34 1,-68 6,-106" fill="none" stroke="#fffbf4" strokeWidth="4.8" strokeLinecap="round" opacity="0.72" />
      <path d="M0,2 C-2,-34 1,-68 6,-106" fill="none" stroke="#4c724d" strokeWidth="2.4" strokeLinecap="round" />
      {/* Glossy basal orchid leaf */}
      <path d="M-1,-8 C-10,-16 -14,-28 -11,-40 C-5,-30 -2,-18 -0.5,-8 Z" fill="#476c47" stroke="#fffbf4" strokeWidth="0.7" />
      {/* Apical tip bud */}
      <ellipse cx="7" cy="-108" rx="3" ry="4.2" transform="rotate(20 7 -108)" fill={wing} stroke="#fffbf4" strokeWidth="0.7" />
      {/* Cascading moth-orchid blossoms */}
      {blooms.map((b, i) => (
        <g key={i} transform={`translate(${b.x},${b.y}) rotate(${b.rot}) scale(${b.s})`}>
          <circle cx="0" cy="0" r="12.5" fill="#fffbf4" opacity="0.72" />
          {/* 3 pointed sepals */}
          <ellipse cx="0" cy="-7" rx="3.4" ry="6.2" fill={outer} />
          <ellipse cx="-5" cy="5.5" rx="3.2" ry="5.5" transform="rotate(36 -5 5.5)" fill={outer} />
          <ellipse cx="5" cy="5.5" rx="3.2" ry="5.5" transform="rotate(-36 5 5.5)" fill={outer} />
          {/* 2 broad winged lateral petals */}
          <ellipse cx="-6.8" cy="-1" rx="6.8" ry="5.2" transform="rotate(-12 -6.8 -1)" fill={wing} />
          <ellipse cx="6.8" cy="-1" rx="6.8" ry="5.2" transform="rotate(12 6.8 -1)" fill={wing} />
          <ellipse cx="-5.8" cy="-1.5" rx="4.2" ry="2.8" fill={highlight} opacity="0.55" />
          <ellipse cx="5.8" cy="-1.5" rx="4.2" ry="2.8" fill={highlight} opacity="0.55" />
          {/* Contrasting orchid labellum (lip) */}
          <path d="M-2.6,0 C-3.2,4.8 -1.2,6.8 0,7.2 C1.2,6.8 3.2,4.8 2.6,0 Z" fill={lip} />
          <circle cx="0" cy="0.5" r="1.5" fill="#f7e188" />
        </g>
      ))}
    </g>
  );
}

/** Delicate Airy Baby's Breath Spray (Ivory or Sky Blue) */
function BabysBreathStem({ blue = false }) {
  const petal = blue ? "#c9e2fa" : "#fffdf9";
  const ring = blue ? "#8cb8e4" : "#e3d9cc";
  const center = blue ? "#f4f9ff" : "#efe5c6";
  const dots = [
    [-14, -84, 3.3],
    [-8, -94, 3.6],
    [0, -101, 3.8],
    [9, -95, 3.5],
    [15, -85, 3.2],
    [-12, -73, 3.2],
    [-4, -83, 3.7],
    [5, -84, 3.6],
    [12, -74, 3.1],
    [-7, -64, 3.0],
    [2, -72, 3.5],
    [9, -64, 2.9],
    [-1, -92, 3.4],
    [-15, -93, 2.7],
    [15, -94, 2.7],
    [0, -61, 2.8],
  ];
  return (
    <g>
      {/* Fine branching green panicle */}
      <path
        d="M0,2 Q1,-34 0,-100 M0,-54 Q-8,-68 -14,-84 M0,-58 Q8,-70 15,-85 M0,-70 Q-5,-82 -8,-94 M0,-72 Q6,-84 9,-95 M-5,-76 L-12,-73 M5,-76 L12,-74"
        fill="none"
        stroke="#638762"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      {/* Cloud of tiny star-like gypsophila florets */}
      {dots.map(([x, y, r], i) => (
        <g key={i} transform={`translate(${x},${y})`}>
          <circle cx="0" cy="0" r={r + 0.9} fill={ring} opacity="0.55" />
          <circle cx="0" cy="0" r={r} fill={petal} />
          <circle cx="0" cy="0" r={r * 0.34} fill={center} />
        </g>
      ))}
    </g>
  );
}

/** Graceful Nodding Lily of the Valley */
function LilyOfTheValleyStem() {
  const bells = [
    { x: -1, y: -96, s: 0.72 },
    { x: 5, y: -88, s: 0.84 },
    { x: 9, y: -79, s: 0.94 },
    { x: 11, y: -69, s: 1.0 },
    { x: 8, y: -59, s: 0.98 },
    { x: 3, y: -51, s: 0.9 },
  ];
  return (
    <g>
      {/* Tall sheathing emerald leaf */}
      <path
        d="M-1,0 C-14,-22 -18,-56 -8,-88 C-4,-60 -2,-28 0,0 Z"
        fill="#4c744c"
        stroke="#fffbf4"
        strokeWidth="0.9"
      />
      <path d="M-2,-4 C-11,-24 -13,-52 -7.5,-80" stroke="#759e72" strokeWidth="0.8" fill="none" opacity="0.65" />
      {/* Arching flower stalk */}
      <path d="M0,2 C-2,-34 1,-70 11,-84 C8,-92 3,-96 -2,-97" fill="none" stroke="#5c845a" strokeWidth="1.9" strokeLinecap="round" />
      {/* Porcelain nodding bell florets */}
      {bells.map((b, i) => (
        <g key={i} transform={`translate(${b.x},${b.y}) scale(${b.s})`}>
          <path d="M0,-2 C-4.2,-1 -5.2,3.2 -4.8,6.2 L-2.4,4.8 L0,6.6 L2.4,4.8 L4.8,6.2 C5.2,3.2 4.2,-1 0,-2 Z" fill="#fffdf8" stroke="#d9d1c5" strokeWidth="0.7" />
          <ellipse cx="-1.3" cy="1.8" rx="1.2" ry="2.2" fill="#ffffff" opacity="0.9" />
        </g>
      ))}
    </g>
  );
}

/** Crisp White Daisy */
function WhiteDaisyHead() {
  const petals = Array.from({ length: 14 }, (_, i) => i * (360 / 14));
  return (
    <g>
      <circle cx="0" cy="-2" r="19" fill="#fffbf4" opacity="0.85" />
      {petals.map((a) => (
        <ellipse
          key={a}
          cx="0"
          cy="-11.5"
          rx="2.6"
          ry="7.4"
          transform={`translate(0,-2) rotate(${a})`}
          fill="#fbf8f2"
          stroke="#e2d9cb"
          strokeWidth="0.55"
        />
      ))}
      <circle cx="0" cy="-2" r="5.5" fill="#e6ac2b" />
      <circle cx="-1" cy="-3" r="3.4" fill="#f5cf5e" opacity="0.85" />
    </g>
  );
}

/** Aromatic French Lavender Spike */
function LavenderStem() {
  const whorls = [-98, -91, -84, -77, -70, -63, -56];
  return (
    <g>
      <path d="M0,2 Q1,-44 0,-98" fill="none" stroke="#fffbf4" strokeWidth="4.2" strokeLinecap="round" opacity="0.72" />
      <path d="M0,2 Q1,-44 0,-98" fill="none" stroke="#627f69" strokeWidth="2.1" strokeLinecap="round" />
      {/* Secondary petite lavender side sprig */}
      <path d="M0,-38 Q10,-52 12,-74" fill="none" stroke="#627f69" strokeWidth="1.5" strokeLinecap="round" />
      {/* Narrow silvery leaves */}
      <path d="M0,-24 L-9,-38 M0,-20 L9,-33" stroke="#76947c" strokeWidth="1.6" strokeLinecap="round" />
      {/* Tiered purple florets on main spire */}
      {whorls.map((y, i) => {
        const w = i === 0 ? 2.6 : i < 3 ? 4.4 : 5.2;
        return (
          <g key={y} transform={`translate(0,${y})`}>
            <ellipse cx={-w * 0.55} cy="0" rx={w * 0.52} ry="3.2" transform="rotate(-18)" fill="#7d5db0" />
            <ellipse cx={w * 0.55} cy="0" rx={w * 0.52} ry="3.2" transform="rotate(18)" fill="#9677c9" />
            <ellipse cx="0" cy="-1.2" rx={w * 0.48} ry="2.8" fill="#b79de2" />
          </g>
        );
      })}
      {/* Side sprig florets */}
      {[-74, -68, -62].map((y, i) => (
        <g key={y} transform={`translate(${12 - i * 0.7},${y})`}>
          <ellipse cx="-2" cy="0" rx="2.4" ry="2.5" fill="#8969bc" />
          <ellipse cx="2" cy="0" rx="2.4" ry="2.5" fill="#ad92d8" />
        </g>
      ))}
    </g>
  );
}

/** Stately Sky Delphinium Spire */
function DelphiniumStem() {
  const nodes = [
    { x: 0, y: -104, s: 0.55 },
    { x: -4, y: -95, s: 0.72 },
    { x: 4, y: -88, s: 0.78 },
    { x: -5, y: -79, s: 0.88 },
    { x: 5, y: -71, s: 0.92 },
    { x: -4, y: -62, s: 0.96 },
    { x: 4, y: -54, s: 0.92 },
  ];
  return (
    <g>
      <path d="M0,2 L0,-104" stroke="#fffbf4" strokeWidth="4.4" strokeLinecap="round" opacity="0.72" />
      <path d="M0,2 L0,-104" stroke="#577d56" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M0,-28 L-10,-39 M0,-24 L10,-35" stroke="#577d56" strokeWidth="1.6" strokeLinecap="round" />
      {nodes.map((n, i) => (
        <g key={i} transform={`translate(${n.x},${n.y}) scale(${n.s})`}>
          <circle cx="0" cy="0" r="8.2" fill="#fffbf4" opacity="0.75" />
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx="0" cy="-4.2" rx="3.4" ry="4.4" transform={`rotate(${a})`} fill={i % 2 === 0 ? "#7daee3" : "#97c1ed"} />
          ))}
          <circle cx="0" cy="0" r="2.2" fill="#fdfaf2" />
        </g>
      ))}
    </g>
  );
}

/** Forget Me Not Branching Spray */
function ForgetMeNotStem() {
  const flowers = [
    [-9, -90, 0.9],
    [2, -98, 0.95],
    [11, -87, 0.88],
    [-11, -76, 0.85],
    [1, -82, 1.0],
    [10, -72, 0.85],
    [-3, -68, 0.86],
  ];
  return (
    <g>
      <path
        d="M0,2 Q1,-34 1,-96 M0,-54 Q-8,-68 -11,-76 M0,-62 Q-7,-78 -9,-90 M0,-58 Q8,-68 11,-87"
        fill="none"
        stroke="#5a8057"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path d="M0,-32 C-6,-36 -11,-42 -12,-48 C-6,-45 -2,-38 0,-32 Z" fill="#597f57" />
      <path d="M0,-28 C6,-32 11,-38 12,-44 C6,-41 2,-34 0,-28 Z" fill="#688f64" />
      {flowers.map(([x, y, s], i) => (
        <g key={i} transform={`translate(${x},${y}) scale(${s})`}>
          <circle cx="0" cy="0" r="6.8" fill="#fffbf4" opacity="0.82" />
          {[0, 72, 144, 216, 288].map((a) => (
            <circle key={a} cx={Math.cos((a * Math.PI) / 180) * 3.3} cy={Math.sin((a * Math.PI) / 180) * 3.3} r="2.7" fill="#77ace4" />
          ))}
          <circle cx="0" cy="0" r="2.1" fill="#f3c74d" />
          <circle cx="0" cy="0" r="0.9" fill="#fffdf6" />
        </g>
      ))}
    </g>
  );
}

/** Romantic Blush & Violet Sweet Pea with Delicate Tendrils */
function SweetPeaStem() {
  const peas = [
    { x: -2, y: -96, col1: "#f0b4c6", col2: "#cf83a4", rot: -14, s: 0.82 },
    { x: 6, y: -84, col1: "#c7a4dc", col2: "#9a72ba", rot: 16, s: 0.94 },
    { x: -6, y: -73, col1: "#f2bacb", col2: "#d4859d", rot: -18, s: 0.98 },
    { x: 5, y: -61, col1: "#d0b0e4", col2: "#a47ac2", rot: 14, s: 0.92 },
  ];
  return (
    <g>
      <path d="M0,2 C-2,-34 2,-68 -2,-98" fill="none" stroke="#fffbf4" strokeWidth="4.2" strokeLinecap="round" opacity="0.7" />
      <path d="M0,2 C-2,-34 2,-68 -2,-98" fill="none" stroke="#5d8258" strokeWidth="2.0" strokeLinecap="round" />
      {/* Curling sweet-pea tendril */}
      <path d="M-1,-44 C-11,-46 -13,-56 -7,-57 C-4,-57 -5,-51 -9,-53" fill="none" stroke="#769b6f" strokeWidth="1.05" strokeLinecap="round" />
      {peas.map((p, i) => (
        <g key={i} transform={`translate(${p.x},${p.y}) rotate(${p.rot}) scale(${p.s})`}>
          <circle cx="0" cy="0" r="9.5" fill="#fffbf4" opacity="0.75" />
          {/* Ruffled standard banner petal */}
          <path d="M0,2 C-9,-2 -10,-11 -1,-10 C8,-12 10,-2 0,2 Z" fill={p.col1} />
          {/* Lower folded wings */}
          <ellipse cx="-3.5" cy="2.5" rx="4.2" ry="3.2" fill={p.col2} />
          <ellipse cx="3.5" cy="2.5" rx="4.2" ry="3.2" fill={p.col2} />
          <path d="M-5,-5 C-1,-8 3,-8 6,-5" stroke="#fff7fb" strokeWidth="1.0" fill="none" opacity="0.8" />
        </g>
      ))}
    </g>
  );
}

/** Woody Cherry Blossom (Sakura) Branch */
function SakuraBranchStem() {
  const blossoms = [
    { x: -12, y: -90, s: 0.78 },
    { x: 0, y: -100, s: 0.88 },
    { x: 12, y: -88, s: 0.82 },
    { x: -7, y: -76, s: 0.96 },
    { x: 8, y: -72, s: 0.94 },
    { x: -2, y: -60, s: 0.88 },
    { x: 12, y: -56, s: 0.74 },
  ];
  return (
    <g>
      {/* Woody branching sakura twig */}
      <path
        d="M0,2 C-1,-32 1,-66 0,-100 M0,-54 C-6,-64 -10,-76 -13,-91 M0,-58 C7,-68 11,-78 13,-89 M1,-46 L12,-56"
        fill="none"
        stroke="#fffbf4"
        strokeWidth="4.6"
        strokeLinecap="round"
        opacity="0.7"
      />
      <path
        d="M0,2 C-1,-32 1,-66 0,-100 M0,-54 C-6,-64 -10,-76 -13,-91 M0,-58 C7,-68 11,-78 13,-89 M1,-46 L12,-56"
        fill="none"
        stroke="#6a483c"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
      {/* Rosy unopened buds */}
      <ellipse cx="-14" cy="-94" rx="2.4" ry="3.5" transform="rotate(-24 -14 -94)" fill="#e792a9" />
      <ellipse cx="14" cy="-92" rx="2.3" ry="3.4" transform="rotate(24 14 -92)" fill="#e792a9" />
      {/* 5-notched cherry blossoms */}
      {blossoms.map((b, i) => (
        <g key={i} transform={`translate(${b.x},${b.y}) scale(${b.s})`}>
          <circle cx="0" cy="0" r="8.6" fill="#fffbf4" opacity="0.78" />
          {[0, 72, 144, 216, 288].map((a) => (
            <path
              key={a}
              d="M0,0 C-3.2,-2.2 -3.6,-6.8 -1,-8.4 L0,-6.8 L1,-8.4 C3.6,-6.8 3.2,-2.2 0,0 Z"
              transform={`rotate(${a})`}
              fill="#f8cdd8"
            />
          ))}
          <circle cx="0" cy="0" r="2.2" fill="#d96a88" />
          <circle cx="-1" cy="-1" r="0.6" fill="#f7de88" />
          <circle cx="1.2" cy="-0.4" r="0.6" fill="#f7de88" />
          <circle cx="0" cy="1.2" r="0.6" fill="#f7de88" />
        </g>
      ))}
    </g>
  );
}

/** Silver or Blush Coin-Leaf Eucalyptus Branch */
function EucalyptusStem({ blush = false }) {
  const leafDark = blush ? "#9d6b75" : "#678579";
  const leafMid = blush ? "#bd8a95" : "#89a89b";
  const leafHi = blush ? "#dab4bc" : "#b5cec2";
  const pairs = [
    { y: -44, s: 1.05 },
    { y: -57, s: 1.0 },
    { y: -70, s: 0.92 },
    { y: -82, s: 0.82 },
    { y: -93, s: 0.68 },
  ];
  return (
    <g>
      <path d="M0,2 Q2,-48 0,-102" fill="none" stroke="#fffbf4" strokeWidth="4.4" strokeLinecap="round" opacity="0.7" />
      <path d="M0,2 Q2,-48 0,-102" fill="none" stroke={leafDark} strokeWidth="2.1" strokeLinecap="round" />
      {pairs.map((p, i) => (
        <g key={i} transform={`translate(0,${p.y}) scale(${p.s})`}>
          <ellipse cx="-8.5" cy="-1" rx="7.2" ry="5.6" transform="rotate(-20 -8.5 -1)" fill={leafMid} stroke="#fffbf4" strokeWidth="0.85" />
          <ellipse cx="-8" cy="-2" rx="4.2" ry="2.6" transform="rotate(-20 -8 -2)" fill={leafHi} opacity="0.55" />
          <ellipse cx="8.5" cy="-1" rx="7.2" ry="5.6" transform="rotate(20 8.5 -1)" fill={leafDark} stroke="#fffbf4" strokeWidth="0.85" />
          <ellipse cx="8" cy="-2" rx="4.2" ry="2.6" transform="rotate(20 8 -2)" fill={leafHi} opacity="0.45" />
        </g>
      ))}
      <ellipse cx="0" cy="-103" rx="4.5" ry="5.5" fill={leafMid} stroke="#fffbf4" strokeWidth="0.8" />
    </g>
  );
}

/** Painterly Autumn Japanese Maple Branch */
function AutumnMapleStem() {
  const MapleLeaf = ({ x, y, rot, s, fill, hi }) => (
    <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}>
      <path
        d="M0,6 L-3,1 L-12,3 L-7,-3 L-13,-10 L-4,-8 L0,-17 L4,-8 L13,-10 L7,-3 L12,3 L3,1 Z"
        fill={fill}
        stroke="#fffbf4"
        strokeWidth="0.95"
        strokeLinejoin="round"
      />
      <path d="M0,5 L0,-14 M0,1 L-9,-7 M0,1 L9,-7 M0,2 L-9,1 M0,2 L9,1" stroke={hi} strokeWidth="0.65" opacity="0.7" />
    </g>
  );
  return (
    <g>
      <path d="M0,2 Q2,-44 0,-86 M0,-54 L-9,-68 M0,-62 L10,-75" fill="none" stroke="#fffbf4" strokeWidth="4.4" strokeLinecap="round" opacity="0.7" />
      <path d="M0,2 Q2,-44 0,-86 M0,-54 L-9,-68 M0,-62 L10,-75" fill="none" stroke="#6c4534" strokeWidth="2.2" strokeLinecap="round" />
      <MapleLeaf x={-10} y={-72} rot={-28} s={0.86} fill="#c4472c" hi="#f09760" />
      <MapleLeaf x={11} y={-78} rot={26} s={0.84} fill="#d86c2f" hi="#f6be68" />
      <MapleLeaf x={0} y={-92} rot={-4} s={1.0} fill="#b5332a" hi="#ea8052" />
    </g>
  );
}

/** Golden Ginkgo Biloba Sprig */
function GinkgoStem() {
  const GinkgoFan = ({ x, y, rot, s, fill }) => (
    <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}>
      <path
        d="M0,6 C-5,0 -13,-4 -12,-11 C-9,-15 -3,-14 -1,-10 L0,-7 L1,-10 C3,-14 9,-15 12,-11 C13,-4 5,0 0,6 Z"
        fill={fill}
        stroke="#fffbf4"
        strokeWidth="0.9"
      />
      <path d="M0,4 L-7,-10 M0,4 L-3,-11 M0,4 L3,-11 M0,4 L7,-10" stroke="#f7e396" strokeWidth="0.6" opacity="0.75" />
    </g>
  );
  return (
    <g>
      <path d="M0,2 Q-1,-46 1,-92 M0,-54 L-9,-66 M0,-66 L9,-76" fill="none" stroke="#fffbf4" strokeWidth="4.2" strokeLinecap="round" opacity="0.7" />
      <path d="M0,2 Q-1,-46 1,-92 M0,-54 L-9,-66 M0,-66 L9,-76" fill="none" stroke="#7d6742" strokeWidth="2.1" strokeLinecap="round" />
      <GinkgoFan x={-10} y={-70} rot={-32} s={0.86} fill="#cfa336" />
      <GinkgoFan x={10} y={-79} rot={30} s={0.88} fill="#dfb848" />
      <GinkgoFan x={0} y={-95} rot={-4} s={1.0} fill="#e8c75c" />
    </g>
  );
}

/** Velvety Frosted Dusty Miller Greenery */
function DustyMillerStem() {
  return (
    <g>
      <path d="M0,2 L0,-92" stroke="#fffbf4" strokeWidth="4.4" strokeLinecap="round" opacity="0.72" />
      <path d="M0,2 L0,-92" stroke="#8ea098" strokeWidth="2.2" strokeLinecap="round" />
      {[
        { y: -44, s: 1.0 },
        { y: -62, s: 0.94 },
        { y: -79, s: 0.84 },
      ].map((tier, i) => (
        <g key={i} transform={`translate(0,${tier.y}) scale(${tier.s})`}>
          <path
            d="M0,2 C-5,-1 -9,-6 -14,-5 C-12,-1 -15,3 -10,5 C-6,6 -2,4 0,2 Z"
            fill="#a9bab2"
            stroke="#fffbf4"
            strokeWidth="0.85"
          />
          <path
            d="M0,2 C5,-1 9,-6 14,-5 C12,-1 15,3 10,5 C6,6 2,4 0,2 Z"
            fill="#b8c9c1"
            stroke="#fffbf4"
            strokeWidth="0.85"
          />
        </g>
      ))}
      <path
        d="M0,-88 C-5,-91 -7,-98 -3,-102 C-1,-99 0,-104 2,-102 C6,-98 5,-91 0,-88 Z"
        fill="#c3d3cc"
        stroke="#fffbf4"
        strokeWidth="0.85"
      />
    </g>
  );
}

/**
 * Renders a complete upright botanical stem anchored at stem base `(0, 0)` extending UPWARD.
 * Used both inside the 5-layer bouquet canvas (`FlowersArtwork`) and inside upright catalog thumbnails.
 */
export function BotanicalStemUnit({ stemId }) {
  // 10 Rose colorways
  if (ROSE_PALETTES[stemId]) {
    return (
      <g>
        <BotanicalStemShaft stemTop={78} curve={2.2} leafVariant="rose" />
        <g transform="translate(0, -84)">
          <RoseHead pal={ROSE_PALETTES[stemId]} />
        </g>
      </g>
    );
  }

  switch (stemId) {
    case "blush-peony":
      return (
        <g>
          <BotanicalStemShaft stemTop={76} curve={-2} leafVariant="broad" />
          <g transform="translate(0, -83)">
            <PeonyHead />
          </g>
        </g>
      );
    case "pink-tulip":
      return (
        <g>
          <BotanicalStemShaft stemTop={82} curve={1.8} leafVariant="tulip" stemColor="#517859" stemLight="#7aa380" />
          <g transform="translate(0, -88)">
            <TulipHead blue={false} />
          </g>
        </g>
      );
    case "blue-tulip":
      return (
        <g>
          <BotanicalStemShaft stemTop={82} curve={-1.8} leafVariant="tulip" stemColor="#517859" stemLight="#7aa380" />
          <g transform="translate(0, -88)">
            <TulipHead blue={true} />
          </g>
        </g>
      );
    case "stargazer-lily":
      return (
        <g>
          <BotanicalStemShaft stemTop={86} curve={2.4} leafVariant="lance" />
          <g transform="translate(0, -91)">
            <LilyHead golden={false} />
          </g>
        </g>
      );
    case "golden-lily":
      return (
        <g>
          <BotanicalStemShaft stemTop={86} curve={-2.4} leafVariant="lance" />
          <g transform="translate(0, -91)">
            <LilyHead golden={true} />
          </g>
        </g>
      );
    case "white-calla-lily":
      return (
        <g>
          <BotanicalStemShaft stemTop={82} curve={2} leafVariant="tulip" stemColor="#527b52" stemLight="#7aa578" />
          <g transform="translate(0, -89)">
            <CallaLilyHead />
          </g>
        </g>
      );
    case "blush-carnation":
      return (
        <g>
          <BotanicalStemShaft stemTop={76} curve={-1.5} leafVariant="fine" stemColor="#597d5f" stemLight="#81a385" />
          <g transform="translate(0, -83)">
            <CarnationHead />
          </g>
        </g>
      );
    case "coral-gerbera":
      return (
        <g>
          <BotanicalStemShaft stemTop={79} curve={1.5} leafVariant="broad" />
          <g transform="translate(0, -86)">
            <GerberaHead />
          </g>
        </g>
      );
    case "blue-hydrangea":
      return (
        <g>
          <BotanicalStemShaft stemTop={74} curve={1.4} leafVariant="broad" />
          <g transform="translate(0, -83)">
            <HydrangeaHead />
          </g>
        </g>
      );
    case "bright-sunflower":
      return (
        <g>
          <BotanicalStemShaft stemTop={80} curve={-2} leafVariant="broad" />
          <g transform="translate(0, -87)">
            <SunflowerHead />
          </g>
        </g>
      );
    case "royal-dahlia":
      return (
        <g>
          <BotanicalStemShaft stemTop={78} curve={1.8} leafVariant="rose" />
          <g transform="translate(0, -85)">
            <DahliaHead />
          </g>
        </g>
      );
    case "red-spider-lily":
      return (
        <g>
          <BotanicalStemShaft stemTop={82} curve={1.5} leafVariant="fine" />
          <g transform="translate(0, -85)">
            <SpiderLilyHead />
          </g>
        </g>
      );
    case "violet-balloon-flower":
      return (
        <g>
          <BotanicalStemShaft stemTop={80} curve={-1.8} leafVariant="lance" />
          <g transform="translate(0, -87)">
            <BalloonFlowerHead />
          </g>
        </g>
      );
    case "blue-orchid":
      return <OrchidStem golden={false} />;
    case "golden-orchid":
      return <OrchidStem golden={true} />;
    case "babys-breath":
      return <BabysBreathStem blue={false} />;
    case "blue-babys-breath":
      return <BabysBreathStem blue={true} />;
    case "lily-of-the-valley":
      return <LilyOfTheValleyStem />;
    case "white-daisy":
      return (
        <g>
          <BotanicalStemShaft stemTop={80} curve={-1.8} leafVariant="fine" />
          <g transform="translate(0, -86)">
            <WhiteDaisyHead />
          </g>
        </g>
      );
    case "french-lavender":
      return <LavenderStem />;
    case "sky-delphinium":
      return <DelphiniumStem />;
    case "forget-me-not":
      return <ForgetMeNotStem />;
    case "sweet-pea":
      return <SweetPeaStem />;
    case "sakura-branch":
      return <SakuraBranchStem />;
    case "silver-eucalyptus":
      return <EucalyptusStem blush={false} />;
    case "blush-eucalyptus":
      return <EucalyptusStem blush={true} />;
    case "autumn-maple":
      return <AutumnMapleStem />;
    case "ginkgo-sprig":
      return <GinkgoStem />;
    case "dusty-miller":
      return <DustyMillerStem />;
    default:
      return (
        <g>
          <BotanicalStemShaft stemTop={78} curve={2} leafVariant="rose" />
          <g transform="translate(0, -84)">
            <RoseHead pal={ROSE_PALETTES["velvet-red-rose"]} />
          </g>
        </g>
      );
  }
}

/**
 * Tall upright botanical stem thumbnail for the Custom Stems selector grid.
 * Asset-ready: renders `item.imageSrc` when supplied, falling back seamlessly to SVG.
 */
export function UprightStemThumb({ stemId, className = "flower-stem-thumb" }) {
  const item = FLOWER_STEM_MAP[stemId];
  if (item?.imageSrc) {
    return (
      <img
        src={item.imageSrc}
        alt=""
        aria-hidden="true"
        className={`${className} is-img`}
        loading="lazy"
        decoding="async"
      />
    );
  }
  return (
    <svg
      viewBox="0 0 64 128"
      className={className}
      aria-hidden="true"
      shapeRendering="geometricPrecision"
    >
      <g transform="translate(32, 121)">
        <BotanicalStemUnit stemId={stemId} />
      </g>
    </svg>
  );
}
