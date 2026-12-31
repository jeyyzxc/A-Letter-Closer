import React, { useId } from "react";
import {
  BALLOON_CHARACTER_VALUES,
  getBalloonSlotDescriptors,
  resolveBalloonItems,
} from "../../../../shared/gifts.mjs";

const PALETTES = {
  "blush-gold": [
    { hi: "#fff0f2", mid: "#e89ca8", lo: "#9e495a", glow: "#ffd4dc", ink: "#4a1b28" },
    { hi: "#fff8db", mid: "#e7ba5c", lo: "#996a1b", glow: "#ffe9a8", ink: "#4a2e0d" },
    { hi: "#ffffff", mid: "#f7e6dc", lo: "#bfa091", glow: "#fff5ee", ink: "#4f2832" },
    { hi: "#fce0e5", mid: "#d16f82", lo: "#7f293d", glow: "#f5b0be", ink: "#fff9f4" },
    { hi: "#fffcf2", mid: "#edd6aa", lo: "#ab8b54", glow: "#faebd0", ink: "#4c3214" },
  ],
  "pastel-macaron": [
    { hi: "#fff0f4", mid: "#f2aebf", lo: "#b36a7e", glow: "#ffd6e0", ink: "#542231" },
    { hi: "#f0f9ec", mid: "#b8d9ac", lo: "#719665", glow: "#d7f0ce", ink: "#294726" },
    { hi: "#fffbe6", mid: "#f4dc89", lo: "#b39436", glow: "#fff0b8", ink: "#4f3c10" },
    { hi: "#f5efff", mid: "#c7b2e6", lo: "#7e65a3", glow: "#e3d6f8", ink: "#3d275c" },
    { hi: "#eef7fc", mid: "#a6cde6", lo: "#5c86a3", glow: "#d0e9f8", ink: "#204057" },
  ],
  "ivory-wine": [
    { hi: "#db7387", mid: "#912c44", lo: "#4a1020", glow: "#c95b72", ink: "#fff8f2" },
    { hi: "#ffffff", mid: "#f6ecdf", lo: "#c2ae98", glow: "#fff9f0", ink: "#4f2330" },
    { hi: "#f8d4da", mid: "#d08794", lo: "#864654", glow: "#f2b8c3", ink: "#fff8f4" },
    { hi: "#fbf0d4", mid: "#dbb46a", lo: "#8f6926", glow: "#f5dca3", ink: "#472c10" },
    { hi: "#c46276", mid: "#732035", lo: "#3b0c19", glow: "#b34d63", ink: "#fff8f2" },
  ],
  "sky-cream": [
    { hi: "#ebf5fc", mid: "#82add0", lo: "#45698a", glow: "#c4e0f5", ink: "#fffdf9" },
    { hi: "#ffffff", mid: "#f6ede0", lo: "#c4b29c", glow: "#fffaf2", ink: "#31475c" },
    { hi: "#f2f7fc", mid: "#b8cfe4", lo: "#7391ad", glow: "#dcebf8", ink: "#243a4f" },
    { hi: "#fdf0d5", mid: "#e2be76", lo: "#997635", glow: "#fae1ad", ink: "#493214" },
    { hi: "#dfeef8", mid: "#6f96b8", lo: "#3b5875", glow: "#b4d2eb", ink: "#fffdf9" },
  ],
  "sage-peach": [
    { hi: "#ebf5ec", mid: "#8bae96", lo: "#496b56", glow: "#c6e0cb", ink: "#fffdf8" },
    { hi: "#ffebe0", mid: "#e7ae8a", lo: "#a36643", glow: "#ffd5bd", ink: "#4f2719" },
    { hi: "#ffffff", mid: "#f5e8d8", lo: "#c2ae97", glow: "#fff7ec", ink: "#334d3e" },
    { hi: "#eff6ec", mid: "#afc7b2", lo: "#6b8770", glow: "#d7e8d8", ink: "#263e30" },
    { hi: "#fce0cb", mid: "#da946e", lo: "#965434", glow: "#f7c4a6", ink: "#fffaf5" },
  ],
  "sunset-coral": [
    { hi: "#ffebe6", mid: "#ea8879", lo: "#a64538", glow: "#ffc8be", ink: "#fffaf7" },
    { hi: "#fff0e2", mid: "#f0b284", lo: "#ad6d3e", glow: "#ffd9ba", ink: "#522a12" },
    { hi: "#fff7ed", mid: "#f6d6c3", lo: "#b89079", glow: "#ffeadc", ink: "#592b24" },
    { hi: "#fff4d6", mid: "#ebbd63", lo: "#a3731f", glow: "#ffe3a3", ink: "#4f330d" },
    { hi: "#fde2e6", mid: "#dc8290", lo: "#943e4e", glow: "#f5bac4", ink: "#fff9f8" },
  ],
  "lavender-lilac": [
    { hi: "#f6efff", mid: "#bfa3de", lo: "#735499", glow: "#e3d3f7", ink: "#382052" },
    { hi: "#fbf5ff", mid: "#d7c2eb", lo: "#927aa8", glow: "#eee0fa", ink: "#432959" },
    { hi: "#ffffff", mid: "#f5eff7", lo: "#bfb5c4", glow: "#fffcff", ink: "#493357" },
    { hi: "#eedcf5", mid: "#9e7ab8", lo: "#593b73", glow: "#cfaee3", ink: "#fffaff" },
    { hi: "#f0f2ff", mid: "#a6b2de", lo: "#5d6a99", glow: "#d2dbf7", ink: "#283359" },
  ],
  "champagne-pearl": [
    { hi: "#fffcf5", mid: "#ebd4ad", lo: "#a68a5d", glow: "#faecd4", ink: "#4e3319" },
    { hi: "#ffffff", mid: "#f6f0e8", lo: "#c6bab0", glow: "#fffdf9", ink: "#4f2a34" },
    { hi: "#fceae4", mid: "#dda9a0", lo: "#98645d", glow: "#f5d3cc", ink: "#4a2028" },
    { hi: "#fff8e0", mid: "#e3c378", lo: "#9a7a32", glow: "#f7e3b0", ink: "#493112" },
    { hi: "#fdf8f2", mid: "#e2d4c6", lo: "#a69585", glow: "#f5ece2", ink: "#4a2630" },
  ],
  "butter-mint": [
    { hi: "#fffce6", mid: "#f2d67c", lo: "#ab8b2c", glow: "#ffefb8", ink: "#4c380d" },
    { hi: "#ebfaf3", mid: "#9ad4be", lo: "#4f8d77", glow: "#c9f0e0", ink: "#1e4a3b" },
    { hi: "#ffffff", mid: "#f7f3e8", lo: "#c2bba8", glow: "#fffdf5", ink: "#3c4738" },
    { hi: "#eff7ed", mid: "#b0ccb0", lo: "#68876a", glow: "#d5ebd5", ink: "#244228" },
    { hi: "#fff6d6", mid: "#e6c36c", lo: "#9c7926", glow: "#fae2a8", ink: "#4a3410" },
  ],
  "fiesta-pastel": [
    { hi: "#ffeff3", mid: "#ee9db2", lo: "#ad566d", glow: "#ffd1de", ink: "#541e2e" },
    { hi: "#fffbe3", mid: "#f4d672", lo: "#b08e26", glow: "#ffefb3", ink: "#4f390c" },
    { hi: "#e9faf2", mid: "#8fd1b5", lo: "#478a6e", glow: "#c4f0dc", ink: "#1c4736" },
    { hi: "#ebf6ff", mid: "#8fc2e8", lo: "#487ba3", glow: "#c7e4fa", ink: "#1c3c57" },
    { hi: "#f5efff", mid: "#c1a6e3", lo: "#765a9c", glow: "#e2d4f7", ink: "#3a2257" },
  ],
};

const SINGLE_TONES = {
  blush: { hi: "#fff0f2", mid: "#e89ca8", lo: "#9e495a", ink: "#4a1b28" },
  gold: { hi: "#fff8db", mid: "#e7ba5c", lo: "#996a1b", ink: "#4a2e0d" },
  ivory: { hi: "#ffffff", mid: "#f7e6dc", lo: "#bfa091", ink: "#4f2832" },
  wine: { hi: "#db7387", mid: "#912c44", lo: "#4a1020", ink: "#fff8f2" },
  sky: { hi: "#ebf5fc", mid: "#82add0", lo: "#45698a", ink: "#fffdf9" },
  sage: { hi: "#ebf5ec", mid: "#8bae96", lo: "#496b56", ink: "#fffdf8" },
  peach: { hi: "#ffebe0", mid: "#e7ae8a", lo: "#a36643", ink: "#4f2719" },
  lavender: { hi: "#f6efff", mid: "#bfa4dc", lo: "#775999", ink: "#392252" },
  mint: { hi: "#ebfaf3", mid: "#9ad4be", lo: "#4f8d77", ink: "#1e4a3b" },
  butter: { hi: "#fffbe6", mid: "#f2d67c", lo: "#ab8b2c", ink: "#4e390e" },
  coral: { hi: "#ffece9", mid: "#ea867e", lo: "#a6453e", ink: "#fffaf7" },
  charcoal: { hi: "#877580", mid: "#4b3d46", lo: "#22171e", ink: "#fff7f0" },
};

const CHARACTER_STYLES = new Set(BALLOON_CHARACTER_VALUES);

function splitTextLines(text, maxPerLine = 14) {
  const clean = (text || "").trim();
  if (!clean) return [];
  if (clean.length <= maxPerLine) return [clean];
  const words = clean.split(/\s+/);
  if (words.length === 1) {
    const mid = Math.ceil(clean.length / 2);
    return [clean.slice(0, mid), clean.slice(mid)];
  }
  let line1 = "";
  let idx = 0;
  while (idx < words.length) {
    const candidate = line1 ? `${line1} ${words[idx]}` : words[idx];
    if (candidate.length <= maxPerLine || !line1) {
      line1 = candidate;
      idx++;
    } else {
      break;
    }
  }
  const line2 = words.slice(idx).join(" ");
  return line2 ? [line1, line2] : [line1];
}

function renderCurvedText(lines, uid, inkColor, yOffset = 0, radius = 19) {
  if (!lines.length) return null;
  const isTwo = lines.length > 1;
  const longest = Math.max(...lines.map((l) => l.length), 6);
  const usableWidth = radius * 1.72;
  const estCharRatio = 0.54;
  const fittedSize = usableWidth / (longest * estCharRatio);
  const fontSize = isTwo
    ? Math.max(3.6, Math.min(5.6, fittedSize))
    : Math.max(4.0, Math.min(7.4, fittedSize));

  const arc1 = `${uid}-arc1`;
  const arc2 = `${uid}-arc2`;
  const lineGap = fontSize * 1.18;
  const y1 = isTwo ? yOffset - lineGap * 0.45 : yOffset + 1.2;
  const y2 = yOffset + lineGap * 0.62;
  const arch = Math.max(2.1, radius * 0.14);

  return (
    <g pointerEvents="none">
      <defs>
        <path id={arc1} d={`M ${-radius} ${y1 + arch * 0.7} Q 0 ${y1 - arch} ${radius} ${y1 + arch * 0.7}`} />
        {isTwo && (
          <path id={arc2} d={`M ${-radius} ${y2 + arch * 0.65} Q 0 ${y2 - arch * 0.9} ${radius} ${y2 + arch * 0.65}`} />
        )}
      </defs>
      <text
        fontSize={fontSize.toFixed(2)}
        fontFamily="'Cormorant Garamond', Georgia, serif"
        fontWeight="700"
        fontStyle="italic"
        fill={inkColor}
        letterSpacing="0.01em"
      >
        <textPath href={`#${arc1}`} startOffset="50%" textAnchor="middle">
          {lines[0]}
        </textPath>
      </text>
      {isTwo && (
        <text
          fontSize={fontSize.toFixed(2)}
          fontFamily="'Cormorant Garamond', Georgia, serif"
          fontWeight="700"
          fontStyle="italic"
          fill={inkColor}
          letterSpacing="0.01em"
        >
          <textPath href={`#${arc2}`} startOffset="50%" textAnchor="middle">
            {lines[1]}
          </textPath>
        </text>
      )}
    </g>
  );
}

function renderCharacterBalloon(style, uid, textLines) {
  const glossId = `${uid}-chgloss`;
  return (
    <g>
      <defs>
        <linearGradient id={glossId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.62" />
          <stop offset="38%" stopColor="#ffffff" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Metallic foil tie neck tucked seamlessly behind balloon bottom seam */}
      <polygon points="0,15.5 -3.3,24.5 3.3,24.5" fill="#d4c2b6" />

      {/* 1. Sunny Sea-Square */}
      {style === "sea-sponge" && (
        <g>
          <defs>
            <radialGradient id={`${uid}-ss`} cx="35%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#fff399" />
              <stop offset="60%" stopColor="#f5d547" />
              <stop offset="100%" stopColor="#c79e1b" />
            </radialGradient>
          </defs>
          <path
            d="M-19 -20 Q-12 -24 -6 -20 Q0 -24 6 -20 Q12 -24 19 -20 Q23 -12 20 -4 Q23 4 19 14 L18 20 Q0 23 -18 20 L-19 14 Q-23 4 -20 -4 Q-23 -12 -19 -20 Z"
            fill={`url(#${uid}-ss)`}
          />
          <path d="M-18 12 H18 L17 17 H-17 Z" fill="#fffdf8" />
          <path d="M-17 17 H17 L16 20 Q0 22 -16 20 Z" fill="#8b5536" />
          <path d="M-2.5 12 L2.5 12 L1.5 19 L0 21 L-1.5 19 Z" fill="#c72c3c" />
          <circle cx="-13" cy="-13" r="2.2" fill="#d9b72c" opacity="0.6" />
          <circle cx="14" cy="-12" r="1.9" fill="#d9b72c" opacity="0.6" />
          <circle cx="-6.5" cy="-4.5" r="5.3" fill="#ffffff" />
          <circle cx="6.5" cy="-4.5" r="5.3" fill="#ffffff" />
          <circle cx="-5.8" cy="-4.5" r="2.7" fill="#5da6d6" />
          <circle cx="5.8" cy="-4.5" r="2.7" fill="#5da6d6" />
          <circle cx="-5.8" cy="-4.5" r="1.4" fill="#2d1820" />
          <circle cx="5.8" cy="-4.5" r="1.4" fill="#2d1820" />
          <circle cx="-6.7" cy="-5.6" r="0.9" fill="#fff" />
          <circle cx="4.9" cy="-5.6" r="0.9" fill="#fff" />
          <ellipse cx="-12.5" cy="1.5" rx="2.6" ry="1.6" fill="#eb8a8a" opacity="0.72" />
          <ellipse cx="12.5" cy="1.5" rx="2.6" ry="1.6" fill="#eb8a8a" opacity="0.72" />
          <path d="M-9 2.2 Q0 9 9 2.2" fill="none" stroke="#5e3220" strokeWidth="1.2" strokeLinecap="round" />
          <rect x="-3.4" y="4.8" width="2.8" height="3.1" rx="0.5" fill="#ffffff" />
          <rect x="0.6" y="4.8" width="2.8" height="3.1" rx="0.5" fill="#ffffff" />
          {renderCurvedText(textLines, uid, "#4f2616", -15.5, 17)}
          <ellipse cx="-9" cy="-12" rx="5.5" ry="9.5" transform="rotate(-18 -9 -12)" fill={`url(#${glossId})`} />
        </g>
      )}

      {/* 2. Goggle Buddy */}
      {style === "goggle-pal" && (
        <g>
          <defs>
            <radialGradient id={`${uid}-gp`} cx="36%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#fff094" />
              <stop offset="60%" stopColor="#f2c83a" />
              <stop offset="100%" stopColor="#bf9019" />
            </radialGradient>
          </defs>
          <rect x="-17" y="-23" width="34" height="46" rx="17" fill={`url(#${uid}-gp)`} />
          <path d="M-16.5 6 H16.5 V8 C16.5 16.5 9.2 23 0 23 C-9.2 23 -16.5 16.5 -16.5 8 Z" fill="#466ca0" />
          <rect x="-7" y="9" width="14" height="7" rx="2" fill="#355582" />
          <rect x="-17" y="-10" width="34" height="5" fill="#3c2f34" />
          <circle cx="-6" cy="-7.5" r="7.2" fill="#dce1e9" />
          <circle cx="6" cy="-7.5" r="7.2" fill="#dce1e9" />
          <circle cx="-6" cy="-7.5" r="5" fill="#ffffff" />
          <circle cx="6" cy="-7.5" r="5" fill="#ffffff" />
          <circle cx="-5.5" cy="-7.5" r="2.5" fill="#704a32" />
          <circle cx="5.5" cy="-7.5" r="2.5" fill="#704a32" />
          <circle cx="-5.5" cy="-7.5" r="1.2" fill="#221318" />
          <circle cx="5.5" cy="-7.5" r="1.2" fill="#221318" />
          <circle cx="-6.5" cy="-8.5" r="0.85" fill="#fff" />
          <circle cx="4.5" cy="-8.5" r="0.85" fill="#fff" />
          <path d="M-6 2.5 Q0 6.5 6 2.5" fill="none" stroke="#4d321c" strokeWidth="1.2" strokeLinecap="round" />
          {renderCurvedText(textLines, uid, "#fffaf0", 14.5, 14.5)}
          <ellipse cx="-8" cy="-14" rx="4.5" ry="9" transform="rotate(-16 -8 -14)" fill={`url(#${glossId})`} />
        </g>
      )}

      {/* 3. Bow Kitten */}
      {style === "ribbon-kitten" && (
        <g>
          <defs>
            <radialGradient id={`${uid}-rk`} cx="35%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="72%" stopColor="#faf5ef" />
              <stop offset="100%" stopColor="#dcd1c6" />
            </radialGradient>
          </defs>
          <path
            d="M-19 -5 C-22 -14 -19 -24 -12 -22 C-8 -21 -5 -18 -3 -17 H3 C5 -18 8 -21 12 -22 C19 -24 22 -14 19 -5 C23 2 22 14 13 19 C5 23 -5 23 -13 19 C-22 14 -23 2 -19 -5 Z"
            fill={`url(#${uid}-rk)`}
          />
          <ellipse cx="-8.5" cy="-2.2" rx="1.8" ry="2.4" fill="#2f1922" />
          <ellipse cx="8.5" cy="-2.2" rx="1.8" ry="2.4" fill="#2f1922" />
          <ellipse cx="0" cy="0.8" rx="2.5" ry="1.7" fill="#ecb840" />
          <g stroke="#6c5258" strokeWidth="1" strokeLinecap="round">
            <path d="M-15 -2.5 L-22 -4.5 M-15.5 0.5 L-23 0.5 M-14.5 3.8 L-21.5 5.5" />
            <path d="M15 -2.5 L22 -4.5 M15.5 0.5 L23 0.5 M14.5 3.8 L21.5 5.5" />
          </g>
          <g transform="translate(12 -14) rotate(22)">
            <ellipse cx="-5.5" cy="0" rx="5.2" ry="3.8" fill="#cc263a" />
            <ellipse cx="5.5" cy="0" rx="5.2" ry="3.8" fill="#cc263a" />
            <circle r="3" fill="#e64256" />
          </g>
          {renderCurvedText(textLines, uid, "#6e2639", 11.2, 16.5)}
          <ellipse cx="-8" cy="-10" rx="5.5" ry="7.5" transform="rotate(-22 -8 -10)" fill={`url(#${glossId})`} />
        </g>
      )}

      {/* 4. Cloud Puppy */}
      {style === "floppy-pup" && (
        <g>
          <defs>
            <radialGradient id={`${uid}-fp`} cx="35%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="70%" stopColor="#faf4ec" />
              <stop offset="100%" stopColor="#dcd0c4" />
            </radialGradient>
          </defs>
          <ellipse cx="-22" cy="2" rx="11" ry="6.4" transform="rotate(-14 -22 2)" fill={`url(#${uid}-fp)`} />
          <ellipse cx="22" cy="2" rx="11" ry="6.4" transform="rotate(14 22 2)" fill={`url(#${uid}-fp)`} />
          <ellipse cx="0" cy="0" rx="18.5" ry="17.5" fill={`url(#${uid}-fp)`} />
          <ellipse cx="-7.5" cy="-2.2" rx="2" ry="2.5" fill="#4f6d8c" />
          <ellipse cx="7.5" cy="-2.2" rx="2" ry="2.5" fill="#4f6d8c" />
          <circle cx="-8.1" cy="-3" r="0.7" fill="#fff" />
          <circle cx="6.9" cy="-3" r="0.7" fill="#fff" />
          <ellipse cx="-11.5" cy="1.8" rx="3.2" ry="1.8" fill="#f3b0bc" opacity="0.82" />
          <ellipse cx="11.5" cy="1.8" rx="3.2" ry="1.8" fill="#f3b0bc" opacity="0.82" />
          <path d="M-3 1.2 Q-1.5 3 0 1.5 Q1.5 3 3 1.2" fill="none" stroke="#5c424a" strokeWidth="1.15" strokeLinecap="round" />
          {renderCurvedText(textLines, uid, "#693142", 10.2, 14.5)}
          <ellipse cx="-7" cy="-9" rx="5.5" ry="6.5" transform="rotate(-24 -7 -9)" fill={`url(#${glossId})`} />
        </g>
      )}

      {/* 5. Classic Ears */}
      {style === "classic-ears" && (
        <g>
          <defs>
            <radialGradient id={`${uid}-ce`} cx="34%" cy="26%" r="74%">
              <stop offset="0%" stopColor="#755d68" />
              <stop offset="48%" stopColor="#3c2a33" />
              <stop offset="100%" stopColor="#1c1016" />
            </radialGradient>
          </defs>
          <circle cx="-14.5" cy="-16" r="10.2" fill={`url(#${uid}-ce)`} />
          <circle cx="14.5" cy="-16" r="10.2" fill={`url(#${uid}-ce)`} />
          <circle cx="0" cy="1" r="18.5" fill={`url(#${uid}-ce)`} />
          <ellipse cx="-17" cy="-19" rx="2.6" ry="4" transform="rotate(-24 -17 -19)" fill="#ffffff" opacity="0.34" />
          <ellipse cx="12" cy="-19" rx="2.6" ry="4" transform="rotate(-24 12 -19)" fill="#ffffff" opacity="0.28" />
          {renderCurvedText(textLines, uid, "#fdf5eb", 1, 16.5)}
          <ellipse cx="-7" cy="-6" rx="4.5" ry="9" transform="rotate(-20 -7 -6)" fill={`url(#${glossId})`} />
        </g>
      )}

      {/* 6. Honey Bear Foil */}
      {style === "happy-bear" && (
        <g>
          <defs>
            <radialGradient id={`${uid}-hb`} cx="34%" cy="26%" r="74%">
              <stop offset="0%" stopColor="#fae0b8" />
              <stop offset="56%" stopColor="#da9e62" />
              <stop offset="100%" stopColor="#9c642e" />
            </radialGradient>
          </defs>
          <circle cx="-14" cy="-15" r="7.8" fill={`url(#${uid}-hb)`} />
          <circle cx="14" cy="-15" r="7.8" fill={`url(#${uid}-hb)`} />
          <circle cx="-14" cy="-15" r="4" fill="#fff0d8" opacity="0.72" />
          <circle cx="14" cy="-15" r="4" fill="#fff0d8" opacity="0.72" />
          <ellipse cx="0" cy="1" rx="19" ry="17.5" fill={`url(#${uid}-hb)`} />
          <ellipse cx="0" cy="4" rx="7.5" ry="5.5" fill="#fff2de" />
          <circle cx="-7" cy="-2" r="2" fill="#321820" />
          <circle cx="7" cy="-2" r="2" fill="#321820" />
          <circle cx="-7.6" cy="-2.7" r="0.7" fill="#ffffff" />
          <circle cx="6.4" cy="-2.7" r="0.7" fill="#ffffff" />
          <ellipse cx="-11.5" cy="2.5" rx="3" ry="1.7" fill="#eb8a98" opacity="0.62" />
          <ellipse cx="11.5" cy="2.5" rx="3" ry="1.7" fill="#eb8a98" opacity="0.62" />
          <ellipse cx="0" cy="2.3" rx="2.6" ry="1.7" fill="#46221c" />
          {renderCurvedText(textLines, uid, "#4f2514", 11.2, 15)}
          <ellipse cx="-8" cy="-8" rx="5" ry="8" transform="rotate(-22 -8 -8)" fill={`url(#${glossId})`} />
        </g>
      )}

      {/* 7. Pastel Bunny Foil */}
      {style === "pastel-bunny" && (
        <g>
          <defs>
            <radialGradient id={`${uid}-pbun`} cx="36%" cy="26%" r="74%">
              <stop offset="0%" stopColor="#fff3f6" />
              <stop offset="58%" stopColor="#f2c4d0" />
              <stop offset="100%" stopColor="#c58c9c" />
            </radialGradient>
          </defs>
          <ellipse cx="-8" cy="-20" rx="5.2" ry="13.5" transform="rotate(-8 -8 -20)" fill={`url(#${uid}-pbun)`} />
          <ellipse cx="8" cy="-20" rx="5.2" ry="13.5" transform="rotate(8 8 -20)" fill={`url(#${uid}-pbun)`} />
          <ellipse cx="-8" cy="-20" rx="2.4" ry="8.5" transform="rotate(-8 -8 -20)" fill="#ffe6ec" />
          <ellipse cx="8" cy="-20" rx="2.4" ry="8.5" transform="rotate(8 8 -20)" fill="#ffe6ec" />
          <ellipse cx="0" cy="1" rx="18" ry="16.5" fill={`url(#${uid}-pbun)`} />
          <circle cx="-6.8" cy="-2" r="2" fill="#321822" />
          <circle cx="6.8" cy="-2" r="2" fill="#321822" />
          <circle cx="-7.4" cy="-2.7" r="0.7" fill="#ffffff" />
          <circle cx="6.2" cy="-2.7" r="0.7" fill="#ffffff" />
          <ellipse cx="-11" cy="2" rx="3.2" ry="1.8" fill="#eb8ea4" opacity="0.68" />
          <ellipse cx="11" cy="2" rx="3.2" ry="1.8" fill="#eb8ea4" opacity="0.68" />
          <polygon points="0,1.8 -2,0 2,0" fill="#d46b85" />
          {renderCurvedText(textLines, uid, "#5e2135", 10.5, 14.5)}
          <ellipse cx="-7" cy="-7" rx="5" ry="7.5" transform="rotate(-22 -7 -7)" fill={`url(#${glossId})`} />
        </g>
      )}

      {/* 8. Spark Mouse Foil */}
      {style === "spark-mouse" && (
        <g>
          <defs>
            <radialGradient id={`${uid}-sm`} cx="35%" cy="26%" r="74%">
              <stop offset="0%" stopColor="#fff4a8" />
              <stop offset="56%" stopColor="#f5cf42" />
              <stop offset="100%" stopColor="#c49518" />
            </radialGradient>
          </defs>
          {/* Long pointed ears with charcoal tips */}
          <g transform="translate(-11 -14) rotate(-26)">
            <ellipse cx="0" cy="-7" rx="4.2" ry="12.5" fill={`url(#${uid}-sm)`} />
            <path d="M-3.4 -13.5 C-2 -20 2 -20 3.4 -13.5 Q0 -12 -3.4 -13.5 Z" fill="#2f2228" />
          </g>
          <g transform="translate(11 -14) rotate(26)">
            <ellipse cx="0" cy="-7" rx="4.2" ry="12.5" fill={`url(#${uid}-sm)`} />
            <path d="M-3.4 -13.5 C-2 -20 2 -20 3.4 -13.5 Q0 -12 -3.4 -13.5 Z" fill="#2f2228" />
          </g>
          <ellipse cx="0" cy="2" rx="19" ry="17" fill={`url(#${uid}-sm)`} />
          <circle cx="-7" cy="-1.5" r="2.4" fill="#271920" />
          <circle cx="7" cy="-1.5" r="2.4" fill="#271920" />
          <circle cx="-7.7" cy="-2.4" r="0.9" fill="#ffffff" />
          <circle cx="6.3" cy="-2.4" r="0.9" fill="#ffffff" />
          <circle cx="-12.2" cy="3.6" r="3.4" fill="#e24b4b" opacity="0.88" />
          <circle cx="12.2" cy="3.6" r="3.4" fill="#e24b4b" opacity="0.88" />
          <ellipse cx="0" cy="0.5" rx="1.4" ry="0.9" fill="#2e1e22" />
          <path d="M-3.6 3 Q-1.8 5 0 3.3 Q1.8 5 3.6 3" fill="none" stroke="#4c2c16" strokeWidth="1.15" strokeLinecap="round" />
          {renderCurvedText(textLines, uid, "#4c2c14", 11.4, 15)}
          <ellipse cx="-7.5" cy="-7.5" rx="5" ry="7.5" transform="rotate(-22 -7.5 -7.5)" fill={`url(#${glossId})`} />
        </g>
      )}

      {/* 9. Forest Spirit Foil */}
      {style === "forest-spirit" && (
        <g>
          <defs>
            <radialGradient id={`${uid}-fs`} cx="35%" cy="26%" r="74%">
              <stop offset="0%" stopColor="#d4d8dd" />
              <stop offset="56%" stopColor="#949ca4" />
              <stop offset="100%" stopColor="#5c636b" />
            </radialGradient>
          </defs>
          <path d="M-12 -12 L-15 -28 Q-10 -29 -6 -16 Z" fill={`url(#${uid}-fs)`} />
          <path d="M12 -12 L15 -28 Q10 -29 6 -16 Z" fill={`url(#${uid}-fs)`} />
          <ellipse cx="0" cy="2" rx="19.5" ry="18.2" fill={`url(#${uid}-fs)`} />
          {/* Soft cream belly crest with 3 chevron stripes */}
          <path d="M-14 6 C-12 -1 12 -1 14 6 C12 17 -12 17 -14 6 Z" fill="#f6f0e4" />
          <g fill="none" stroke="#787f87" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
            <path d="M-8 6.8 L-5.8 5 L-3.6 6.8" />
            <path d="M-2.2 6.2 L0 4.4 L2.2 6.2" />
            <path d="M3.6 6.8 L5.8 5 L8 6.8" />
          </g>
          <circle cx="-7.6" cy="-5.2" r="3" fill="#ffffff" />
          <circle cx="7.6" cy="-5.2" r="3" fill="#ffffff" />
          <circle cx="-7.2" cy="-5.2" r="1.4" fill="#27242a" />
          <circle cx="7.2" cy="-5.2" r="1.4" fill="#27242a" />
          <circle cx="-7.8" cy="-5.9" r="0.55" fill="#ffffff" />
          <circle cx="6.6" cy="-5.9" r="0.55" fill="#ffffff" />
          <path d="M-2.5 -4.2 Q0 -5.6 2.5 -4.2 Q0 -2.2 -2.5 -4.2 Z" fill="#464b52" />
          <g stroke="#50565e" strokeWidth="0.95" strokeLinecap="round">
            <path d="M-14.5 -3 L-21.5 -4.4 M-15 -0.6 L-22 -0.6 M-14.5 1.8 L-21 3.2" />
            <path d="M14.5 -3 L21.5 -4.4 M15 -0.6 L22 -0.6 M14.5 1.8 L21 3.2" />
          </g>
          {renderCurvedText(textLines, uid, "#424850", 12.6, 13.5)}
          <ellipse cx="-8" cy="-9" rx="5" ry="7.5" transform="rotate(-20 -8 -9)" fill={`url(#${glossId})`} />
        </g>
      )}

      {/* 10. Mint Frog Foil */}
      {style === "mint-frog" && (
        <g>
          <defs>
            <radialGradient id={`${uid}-mf`} cx="35%" cy="26%" r="74%">
              <stop offset="0%" stopColor="#d9f5dc" />
              <stop offset="56%" stopColor="#84c98b" />
              <stop offset="100%" stopColor="#4c8c56" />
            </radialGradient>
          </defs>
          <circle cx="-10" cy="-14" r="7.4" fill={`url(#${uid}-mf)`} />
          <circle cx="10" cy="-14" r="7.4" fill={`url(#${uid}-mf)`} />
          <ellipse cx="0" cy="2" rx="19.5" ry="16.5" fill={`url(#${uid}-mf)`} />
          <circle cx="-10" cy="-14" r="4.6" fill="#ffffff" />
          <circle cx="10" cy="-14" r="4.6" fill="#ffffff" />
          <circle cx="-9.5" cy="-14" r="2.2" fill="#233229" />
          <circle cx="9.5" cy="-14" r="2.2" fill="#233229" />
          <circle cx="-10.3" cy="-15" r="0.85" fill="#ffffff" />
          <circle cx="8.7" cy="-15" r="0.85" fill="#ffffff" />
          <ellipse cx="-12" cy="1.8" rx="3.4" ry="2" fill="#f398a6" opacity="0.78" />
          <ellipse cx="12" cy="1.8" rx="3.4" ry="2" fill="#f398a6" opacity="0.78" />
          <path d="M-7 1.5 Q0 6.8 7 1.5" fill="none" stroke="#2c5936" strokeWidth="1.3" strokeLinecap="round" />
          {renderCurvedText(textLines, uid, "#21472a", 11, 15.5)}
          <ellipse cx="-8" cy="-6" rx="5" ry="7.2" transform="rotate(-22 -8 -6)" fill={`url(#${glossId})`} />
        </g>
      )}

      {/* 11. Cozy Panda Foil */}
      {style === "cozy-panda" && (
        <g>
          <defs>
            <radialGradient id={`${uid}-cp`} cx="35%" cy="26%" r="74%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="68%" stopColor="#f6f1ea" />
              <stop offset="100%" stopColor="#d4cbc0" />
            </radialGradient>
            <radialGradient id={`${uid}-cpdark`} cx="35%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#5e5158" />
              <stop offset="60%" stopColor="#31272d" />
              <stop offset="100%" stopColor="#1b1418" />
            </radialGradient>
          </defs>
          <circle cx="-14.5" cy="-14.5" r="7.2" fill={`url(#${uid}-cpdark)`} />
          <circle cx="14.5" cy="-14.5" r="7.2" fill={`url(#${uid}-cpdark)`} />
          <ellipse cx="0" cy="1.5" rx="19" ry="17.2" fill={`url(#${uid}-cp)`} />
          <ellipse cx="-7.6" cy="-2" rx="4.7" ry="5.8" transform="rotate(18 -7.6 -2)" fill={`url(#${uid}-cpdark)`} />
          <ellipse cx="7.6" cy="-2" rx="4.7" ry="5.8" transform="rotate(-18 7.6 -2)" fill={`url(#${uid}-cpdark)`} />
          <circle cx="-7" cy="-2.8" r="1.55" fill="#ffffff" />
          <circle cx="7" cy="-2.8" r="1.55" fill="#ffffff" />
          <circle cx="-6.6" cy="-2.6" r="0.7" fill="#23191e" />
          <circle cx="6.6" cy="-2.6" r="0.7" fill="#23191e" />
          <ellipse cx="0" cy="2" rx="2.7" ry="1.8" fill="#31272d" />
          <path d="M-3 4.6 Q0 6.8 3 4.6" fill="none" stroke="#45363e" strokeWidth="1.15" strokeLinecap="round" />
          <ellipse cx="-12.5" cy="3.8" rx="2.8" ry="1.6" fill="#f19ca8" opacity="0.75" />
          <ellipse cx="12.5" cy="3.8" rx="2.8" ry="1.6" fill="#f19ca8" opacity="0.75" />
          {renderCurvedText(textLines, uid, "#3c2832", 11.4, 15)}
          <ellipse cx="-8" cy="-8.5" rx="5" ry="7.2" transform="rotate(-22 -8 -8.5)" fill={`url(#${glossId})`} />
        </g>
      )}

      {/* 12. Star Unicorn Foil */}
      {style === "star-unicorn" && (
        <g>
          <defs>
            <radialGradient id={`${uid}-su`} cx="35%" cy="26%" r="74%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="62%" stopColor="#f5e9fa" />
              <stop offset="100%" stopColor="#cbb2d9" />
            </radialGradient>
            <linearGradient id={`${uid}-horn`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fff3bd" />
              <stop offset="50%" stopColor="#e6bd57" />
              <stop offset="100%" stopColor="#a87a20" />
            </linearGradient>
          </defs>
          {/* Ears */}
          <path d="M-14 -10 L-16 -24 Q-10 -24 -7 -13 Z" fill={`url(#${uid}-su)`} />
          <path d="M14 -10 L16 -24 Q10 -24 7 -13 Z" fill={`url(#${uid}-su)`} />
          <path d="M-13 -13 L-14.2 -20.5 Q-10.8 -20 -9 -14 Z" fill="#f4bfd2" />
          <path d="M13 -13 L14.2 -20.5 Q10.8 -20 9 -14 Z" fill="#f4bfd2" />
          {/* Twisted golden horn */}
          <path d="M-4 -14 L0 -29.5 L4 -14 Z" fill={`url(#${uid}-horn)`} />
          <path d="M-2.8 -17.5 L2.4 -19 M-2 -21.5 L1.6 -23" stroke="#fff7d6" strokeWidth="0.9" strokeLinecap="round" />
          {/* Face */}
          <ellipse cx="0" cy="2" rx="18.5" ry="16.8" fill={`url(#${uid}-su)`} />
          {/* Pastel scalloped mane swoop */}
          <path d="M-14 -9 C-9 -16 -2 -16 3 -11 C6 -15 12 -14 14 -8 C9 -6 4 -7 0 -9 C-4 -6 -10 -6 -14 -9 Z" fill="#f2b2ca" />
          <path d="M-4 -13 C1 -17 9 -15 12 -9 C7 -8 2 -9 -4 -13 Z" fill="#b4d5ee" opacity="0.88" />
          {/* Peaceful curved lashes */}
          <path d="M-10.5 -0.5 Q-7.5 2.5 -4.5 -0.5 M4.5 -0.5 Q7.5 2.5 10.5 -0.5" fill="none" stroke="#4f3354" strokeWidth="1.3" strokeLinecap="round" />
          <ellipse cx="-11.5" cy="3.6" rx="3" ry="1.7" fill="#f29cb5" opacity="0.72" />
          <ellipse cx="11.5" cy="3.6" rx="3" ry="1.7" fill="#f29cb5" opacity="0.72" />
          <path d="M-2.5 4.8 Q0 6.8 2.5 4.8" fill="none" stroke="#6c4972" strokeWidth="1.1" strokeLinecap="round" />
          {renderCurvedText(textLines, uid, "#5b3266", 11.2, 14.5)}
          <ellipse cx="-7.5" cy="-6" rx="4.8" ry="7.2" transform="rotate(-22 -7.5 -6)" fill={`url(#${glossId})`} />
        </g>
      )}

      {/* 13. Baby Dino Foil */}
      {style === "peach-dino" && (
        <g>
          <defs>
            <radialGradient id={`${uid}-pd`} cx="35%" cy="26%" r="74%">
              <stop offset="0%" stopColor="#dff5e9" />
              <stop offset="56%" stopColor="#89c2a4" />
              <stop offset="100%" stopColor="#4c8468" />
            </radialGradient>
          </defs>
          {/* Soft buttercream crown spikes */}
          <circle cx="-5" cy="-17.5" r="4.3" fill="#f5d57d" />
          <circle cx="3" cy="-16.5" r="4.6" fill="#f5d57d" />
          <circle cx="10.5" cy="-12.5" r="4" fill="#f5d57d" />
          <ellipse cx="0" cy="1.5" rx="19" ry="17.5" fill={`url(#${uid}-pd)`} />
          <ellipse cx="0" cy="8.5" rx="12.5" ry="7.5" fill="#fff4df" opacity="0.88" />
          <circle cx="-7.2" cy="-2.2" r="2.3" fill="#23382c" />
          <circle cx="7.2" cy="-2.2" r="2.3" fill="#23382c" />
          <circle cx="-7.9" cy="-3" r="0.85" fill="#ffffff" />
          <circle cx="6.5" cy="-3" r="0.85" fill="#ffffff" />
          <ellipse cx="-11.8" cy="2.2" rx="3" ry="1.8" fill="#f09b8f" opacity="0.72" />
          <ellipse cx="11.8" cy="2.2" rx="3" ry="1.8" fill="#f09b8f" opacity="0.72" />
          <path d="M-5.5 2.8 Q0 7.2 5.5 2.8" fill="none" stroke="#2c5942" strokeWidth="1.25" strokeLinecap="round" />
          {renderCurvedText(textLines, uid, "#27523c", 10.6, 14.5)}
          <ellipse cx="-8" cy="-8" rx="5" ry="7.5" transform="rotate(-22 -8 -8)" fill={`url(#${glossId})`} />
        </g>
      )}

      {/* 14. Golden Crown Foil */}
      {style === "royal-crown" && (
        <g>
          <defs>
            <linearGradient id={`${uid}-rc`} x1="10%" y1="6%" x2="90%" y2="94%">
              <stop offset="0%" stopColor="#fff7cc" />
              <stop offset="30%" stopColor="#f0ca63" />
              <stop offset="68%" stopColor="#d4a036" />
              <stop offset="100%" stopColor="#946716" />
            </linearGradient>
          </defs>
          <path
            d="M-19 14 L-21 -9 L-9 0 L0 -17 L9 0 L21 -9 L19 14 C12 19 -12 19 -19 14 Z"
            fill={`url(#${uid}-rc)`}
          />
          {/* Pearl crown spire orbs */}
          <circle cx="-21" cy="-10.5" r="3" fill="#fff8df" />
          <circle cx="0" cy="-18.5" r="3.6" fill="#fff8df" />
          <circle cx="21" cy="-10.5" r="3" fill="#fff8df" />
          {/* Band & ruby/pearl gems */}
          <path d="M-18.5 11.5 Q0 15.5 18.5 11.5 L18 15.2 Q0 19 -18 15.2 Z" fill="#b38022" opacity="0.55" />
          <circle cx="0" cy="14" r="2.2" fill="#a8243c" />
          <circle cx="-9.5" cy="13.2" r="1.6" fill="#fff8ee" />
          <circle cx="9.5" cy="13.2" r="1.6" fill="#fff8ee" />
          {renderCurvedText(textLines, uid, "#4a2e0a", 5.5, 16)}
          <ellipse cx="-8" cy="-2" rx="4.2" ry="7.5" transform="rotate(-18 -8 -2)" fill={`url(#${glossId})`} />
        </g>
      )}

      {/* 15. Penguin Pal Foil */}
      {style === "sleepy-penguin" && (
        <g>
          <defs>
            <radialGradient id={`${uid}-sp`} cx="35%" cy="26%" r="74%">
              <stop offset="0%" stopColor="#b8cfe6" />
              <stop offset="54%" stopColor="#6c88aa" />
              <stop offset="100%" stopColor="#3c5372" />
            </radialGradient>
          </defs>
          <ellipse cx="0" cy="1" rx="19" ry="18" fill={`url(#${uid}-sp)`} />
          {/* Heart-shaped snow-white face */}
          <path
            d="M0 17.5 C-14 17 -16 6 -13 -3 C-10 -10 -3 -10 0 -5.5 C3 -10 10 -10 13 -3 C16 6 14 17 0 17.5 Z"
            fill="#fffdf9"
          />
          <circle cx="-6.8" cy="-1.2" r="2.1" fill="#232c3a" />
          <circle cx="6.8" cy="-1.2" r="2.1" fill="#232c3a" />
          <circle cx="-7.4" cy="-2" r="0.8" fill="#ffffff" />
          <circle cx="6.2" cy="-2" r="0.8" fill="#ffffff" />
          <ellipse cx="-10.8" cy="2.8" rx="2.8" ry="1.6" fill="#f3a1ae" opacity="0.8" />
          <ellipse cx="10.8" cy="2.8" rx="2.8" ry="1.6" fill="#f3a1ae" opacity="0.8" />
          {/* Golden-orange diamond beak */}
          <path d="M-3.4 1.5 Q0 0 3.4 1.5 Q0 5.4 -3.4 1.5 Z" fill="#f2a638" />
          {/* Cozy burgundy mini bow on top */}
          <g transform="translate(0 -16.2)">
            <ellipse cx="-3.6" cy="0" rx="3.4" ry="2.2" fill="#9c2940" />
            <ellipse cx="3.6" cy="0" rx="3.4" ry="2.2" fill="#9c2940" />
            <circle r="1.8" fill="#c4425b" />
          </g>
          {renderCurvedText(textLines, uid, "#344963", 11.4, 14.5)}
          <ellipse cx="-8" cy="-8.5" rx="4.8" ry="7.2" transform="rotate(-22 -8 -8.5)" fill={`url(#${glossId})`} />
        </g>
      )}
    </g>
  );
}

function renderStandardBalloon(style, tone, uid, textLines) {
  const gradId = `${uid}-grad`;
  const isMetallic = style === "metallic";
  const isConfetti = style === "confetti";
  const isHeart = style === "heart";
  const isStar = style === "star";
  const isCrescent = style === "crescent";

  return (
    <g>
      <defs>
        {isMetallic ? (
          <linearGradient id={gradId} x1="6%" y1="4%" x2="94%" y2="96%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="18%" stopColor={tone.hi} />
            <stop offset="44%" stopColor={tone.mid} />
            <stop offset="64%" stopColor={tone.lo} />
            <stop offset="80%" stopColor={tone.hi} />
            <stop offset="100%" stopColor={tone.lo} />
          </linearGradient>
        ) : (
          <radialGradient id={gradId} cx="32%" cy="24%" r="74%">
            <stop offset="0%" stopColor={tone.hi} stopOpacity={isConfetti ? 0.56 : 0.98} />
            <stop offset="52%" stopColor={tone.mid} stopOpacity={isConfetti ? 0.34 : 0.96} />
            <stop offset="88%" stopColor={tone.lo} stopOpacity={isConfetti ? 0.44 : 1} />
            <stop offset="100%" stopColor={tone.glow || tone.hi} stopOpacity={isConfetti ? 0.36 : 0.92} />
          </radialGradient>
        )}
      </defs>

      {isHeart ? (
        <g>
          <path
            d="M0 22 C-24 7 -24 -15 -10 -19 C-2 -21 0 -12 0 -12 C0 -12 2 -21 10 -19 C24 -15 24 7 0 22 Z"
            fill={`url(#${gradId})`}
          />
          {/* Realistic rolled neck collar + tie knot */}
          <ellipse cx="0" cy="22.4" rx="2.4" ry="1.1" fill={tone.lo} />
          <path d="M-2 22.8 L-3.4 26.2 Q0 27.4 3.4 26.2 L2 22.8 Z" fill={tone.mid} />
          {renderCurvedText(textLines, uid, tone.ink, 1, 15.5)}
          <ellipse cx="-8.5" cy="-9.5" rx="3.4" ry="6.2" transform="rotate(-24 -8.5 -9.5)" fill="#ffffff" opacity="0.58" />
          <circle cx="-11.5" cy="-2" r="1.4" fill="#ffffff" opacity="0.42" />
        </g>
      ) : isStar ? (
        <g>
          <polygon
            points="0,-24 7,-8 24,-6 11,5 15,22 0,13 -15,22 -11,5 -24,-6 -7,-8"
            fill={`url(#${gradId})`}
          />
          <ellipse cx="0" cy="13.5" rx="2.2" ry="1" fill={tone.lo} />
          <path d="M-1.8 14 L-3 17.8 Q0 18.8 3 17.8 L1.8 14 Z" fill={tone.mid} />
          {renderCurvedText(textLines, uid, tone.ink, 1.5, 13.5)}
          <ellipse cx="-5.5" cy="-7.5" rx="2.6" ry="5.5" transform="rotate(-22 -5.5 -7.5)" fill="#ffffff" opacity="0.54" />
        </g>
      ) : isCrescent ? (
        <g>
          <path
            d="M6 -23 C-10 -23 -22 -10 -22 4 C-22 17 -10 25 6 24 C-6 20 -11 11 -11 2 C-11 -9 -4 -18 6 -23 Z"
            fill={`url(#${gradId})`}
          />
          <line x1="2" y1="-15" x2="2" y2="-3" stroke="#e2bc68" strokeWidth="0.9" />
          <polygon points="2,-6 3.5,-2 7.5,-1.5 4.5,1 5.3,5 2,3 -1.3,5 -0.5,1 -3.5,-1.5 0.5,-2" fill="#f7cf62" />
          <ellipse cx="-14" cy="-7" rx="2.4" ry="6.5" transform="rotate(14 -14 -7)" fill="#ffffff" opacity="0.52" />
          {renderCurvedText(textLines, uid, tone.ink, 4, 13)}
        </g>
      ) : (
        <g>
          <path
            d="M0 -24 C14.5 -24 21 -12.5 20.5 1 C20 12.5 10.5 21 0 22.5 C-10.5 21 -20 12.5 -20.5 1 C-21 -12.5 -14.5 -24 0 -24 Z"
            fill={`url(#${gradId})`}
          />
          {isConfetti && (
            <g opacity="0.9">
              <circle cx="-8" cy="-8" r="2.3" fill="#e894a2" />
              <circle cx="8" cy="-10" r="2.1" fill="#f0c254" />
              <circle cx="-11" cy="5" r="2.2" fill="#f0c254" />
              <circle cx="10" cy="4" r="2.4" fill="#90bddb" />
              <circle cx="-2" cy="12" r="2.1" fill="#e894a2" />
              <circle cx="3" cy="-2" r="1.9" fill="#9bc7a4" />
              <rect x="-5" y="4" width="3.8" height="2.2" rx="0.6" transform="rotate(28 -5 4)" fill="#f0c254" />
              <rect x="4" y="-14" width="3.5" height="2" rx="0.6" transform="rotate(-18 4 -14)" fill="#e894a2" />
            </g>
          )}
          {/* Realistic pinched rubber balloon neck & rolled knot collar */}
          <ellipse cx="0" cy="22.8" rx="2.6" ry="1.15" fill={tone.lo} />
          <path d="M-2.2 23.2 L-3.6 26.8 Q0 28 3.6 26.8 L2.2 23.2 Z" fill={tone.mid} />
          {renderCurvedText(textLines, uid, isConfetti ? "#4d2330" : tone.ink, 0, 17)}
          {/* Soft curved specular gloss over the lettering */}
          <ellipse
            cx="-8.5"
            cy="-9"
            rx={isMetallic ? 4.8 : 3.6}
            ry={isMetallic ? 9.4 : 7.8}
            transform="rotate(-22 -8.5 -9)"
            fill="#ffffff"
            opacity={isMetallic ? 0.72 : 0.58}
          />
          <circle cx="-12.5" cy="1" r="1.6" fill="#ffffff" opacity="0.46" />
          {/* Translucent subsurface bounce light along lower right curve */}
          <path d="M13.5 7 C11.5 14 7.5 18.2 3 19.8" fill="none" stroke={tone.glow || "#ffffff"} strokeOpacity="0.48" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )}
    </g>
  );
}

/**
 * Glossy 3D Latex & Foil Balloons artwork supporting 1–5 individually customizable balloons,
 * 6 classic finishes, 15 recognizable character-inspired foils (zero trademarked names),
 * per-balloon colors & curved specular text, click-to-select editing, and curling satin ribbons.
 */
export function BalloonsArtwork({
  config,
  className = "gift-3d-svg",
  interactive = false,
  selectedBalloon = null,
  onSelectBalloon,
}) {
  const uid = useId();
  const count = Math.max(1, Math.min(5, Number(config.count) || 3));
  const paletteKey = config.palette || "blush-gold";
  const tones = PALETTES[paletteKey] || PALETTES["blush-gold"];
  const slots = getBalloonSlotDescriptors(count);
  const items = resolveBalloonItems(config);
  const paintOrder = [...slots].sort((a, b) => a.z - b.z);
  const canPick = Boolean(interactive && typeof onSelectBalloon === "function" && count > 1);

  return (
    <svg
      viewBox="0 0 120 120"
      className={`${className} gift-balloons-svg${interactive ? " is-interactive" : ""}`}
      aria-hidden="true"
    >
      <defs>
        <filter id={`${uid}-sh`} x="-25%" y="-25%" width="150%" height="150%">
          <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#46202b" floodOpacity="0.18" />
        </filter>
      </defs>

      {/* Delicate curling ribbons meeting at a satin bow knot */}
      <g className="balloon-ribbons" fill="none" stroke="#a6817f" strokeWidth="1.15" strokeLinecap="round">
        {slots.map((b) => (
          <path
            key={`str-${b.index}`}
            d={`M ${b.x} ${b.y + 24 * b.s} Q ${(b.x + 60) / 2 + (b.x < 60 ? -5.5 : 5.5)} 84 60 106`}
          />
        ))}
        {/* Curled festive satin ribbon tails & miniature tie bow */}
        <path d="M60 106 C54 109 54 114 48 114 C45 114 44 112 46 111" stroke="#c78594" strokeWidth="1.25" />
        <path d="M60 106 C66 109 66 114 72 114 C75 114 76 112 74 111" stroke="#c78594" strokeWidth="1.25" />
        <path d="M59 106 C53 102 52 108 58 108 Z M61 106 C67 102 68 108 62 108 Z" fill="#9c334a" stroke="none" />
        <circle cx="60" cy="106.5" r="2.2" fill="#822238" stroke="none" />
      </g>

      {/* Layered Floating Glossy Balloons */}
      <g filter={`url(#${uid}-sh)`}>
        {paintOrder.map((b) => {
          const item = items[b.index] || { style: "latex", color: "auto", text: "" };
          const bUid = `${uid}-b${b.index}`;
          const isChar = CHARACTER_STYLES.has(item.style);
          const tone =
            item.color && item.color !== "auto" && SINGLE_TONES[item.color]
              ? SINGLE_TONES[item.color]
              : tones[b.index % tones.length];
          const bLines = splitTextLines(item.text || "", 15);
          const isSelected = canPick && selectedBalloon === b.index;

          return (
            <g
              key={b.index}
              className={`balloon-float-unit${canPick ? " is-selectable" : ""}${isSelected ? " is-selected" : ""}`}
              style={{
                "--float-delay": `${(b.phase * 0.55).toFixed(2)}s`,
                transformOrigin: `${b.x}px ${b.y}px`,
                cursor: canPick ? "pointer" : undefined,
              }}
              onClick={
                canPick
                  ? (e) => {
                      e.stopPropagation();
                      onSelectBalloon(b.index);
                    }
                  : undefined
              }
            >
              <g transform={`translate(${b.x} ${b.y}) rotate(${b.tilt}) scale(${b.s})`}>
                {isSelected && (
                  <ellipse
                    cx="0"
                    cy="0"
                    rx="25"
                    ry="26.5"
                    fill="none"
                    stroke="#7b2b40"
                    strokeOpacity="0.52"
                    strokeWidth="1.35"
                    strokeDasharray="3.2 2.8"
                  />
                )}
                {isChar
                  ? renderCharacterBalloon(item.style, bUid, bLines)
                  : renderStandardBalloon(item.style, tone, bUid, bLines)}
              </g>
            </g>
          );
        })}
      </g>
    </svg>
  );
}
