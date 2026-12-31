import React, { useId } from "react";

const ACCENT_PALETTES = {
  burgundy: { hi: "#c44d67", mid: "#8d263e", lo: "#561224", check: "#6d1b30" },
  blush: { hi: "#ffe6ea", mid: "#e39ca8", lo: "#ad6270", check: "#cf7d8d" },
  gold: { hi: "#fdf0c2", mid: "#dbb057", lo: "#966c1b", check: "#c09338" },
  sage: { hi: "#b8d6c2", mid: "#739980", lo: "#456852", check: "#5b8269" },
  sky: { hi: "#c6e0f5", mid: "#7da2c6", lo: "#486b8f", check: "#6388ae" },
  lavender: { hi: "#e4d7f7", mid: "#b69fd6", lo: "#775f9c", check: "#9a81bf" },
  butter: { hi: "#fff4c9", mid: "#f0d378", lo: "#b38f34", check: "#d6b554" },
  ivory: { hi: "#ffffff", mid: "#f5ece0", lo: "#c4b29c", check: "#dfd1be" },
  coral: { hi: "#ffd4c7", mid: "#e89882", lo: "#ad5e49", check: "#cf7d67" },
  espresso: { hi: "#946d5c", mid: "#5d3b2e", lo: "#361f16", check: "#4a2c20" },
  mint: { hi: "#d1f0e2", mid: "#94cbb4", lo: "#558c76", check: "#74b098" },
  terracotta: { hi: "#e89c84", mid: "#c26950", lo: "#843d29", check: "#a6513a" },
};

function renderAccent(accent, colorKey, yNeck, yChest, yHead, uid) {
  if (accent === "none") return null;
  const a = ACCENT_PALETTES[colorKey] || ACCENT_PALETTES.burgundy;
  const gid = `${uid}-acc`;

  if (accent === "bow") {
    return (
      <g transform={`translate(60 ${yNeck})`}>
        <defs>
          <linearGradient id={gid} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={a.hi} />
            <stop offset="55%" stopColor={a.mid} />
            <stop offset="100%" stopColor={a.lo} />
          </linearGradient>
        </defs>
        <ellipse cx="0" cy="4.2" rx="14" ry="3.2" fill="rgba(56,22,30,0.16)" />
        <path d="M-14 -1.5 Q0 3.2 14 -1.5" fill="none" stroke={a.lo} strokeWidth="3.1" strokeLinecap="round" opacity="0.88" />
        <path d="M-2 2 C-7 9 -10 14 -12 18 L-6 15.8 L-1 6 Z M2 2 C7 9 10 14 12 18 L6 15.8 L1 6 Z" fill={`url(#${gid})`} />
        <path d="M-1.5 0 C-14 -9 -19 4 -5 5.5 C-2.5 5.5 -1.5 3 -1.5 0 Z" fill={`url(#${gid})`} />
        <path d="M1.5 0 C14 -9 19 4 5 5.5 C2.5 5.5 1.5 3 1.5 0 Z" fill={`url(#${gid})`} />
        <path d="M-11 -1 C-8 -2.5 -5 -1.5 -3.5 1 M11 -1 C8 -2.5 5 -1.5 3.5 1" fill="none" stroke="#ffffff" strokeOpacity="0.48" strokeWidth="1" strokeLinecap="round" />
        <ellipse rx="3.5" ry="2.9" fill={a.hi} stroke={a.lo} strokeOpacity="0.45" strokeWidth="0.65" />
      </g>
    );
  }

  if (accent === "bowtie") {
    return (
      <g transform={`translate(60 ${yNeck})`}>
        <defs>
          <pattern id={`${gid}-ging`} width="4" height="4" patternUnits="userSpaceOnUse">
            <rect width="4" height="4" fill={a.hi} />
            <rect width="2" height="4" fill={a.mid} fillOpacity="0.55" />
            <rect width="4" height="2" fill={a.mid} fillOpacity="0.55" />
            <rect width="2" height="2" fill={a.check} fillOpacity="0.72" />
          </pattern>
        </defs>
        <ellipse cx="0" cy="3.5" rx="13" ry="2.6" fill="rgba(56,22,30,0.16)" />
        <path
          d="M-2 0 L-13.5 -5.8 Q-15.6 0 -13.5 5.8 Z M2 0 L13.5 -5.8 Q15.6 0 13.5 5.8 Z"
          fill={`url(#${gid}-ging)`}
          stroke={a.lo}
          strokeOpacity="0.42"
          strokeWidth="0.7"
        />
        <path d="M-10 -1.5 L-4 -0.4 M10 -1.5 L4 -0.4" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="0.9" strokeLinecap="round" />
        <rect x="-3.1" y="-3.3" width="6.2" height="6.6" rx="2.2" fill={a.lo} />
        <rect x="-2.2" y="-2.4" width="4.4" height="4.8" rx="1.6" fill={a.hi} opacity="0.72" />
      </g>
    );
  }

  if (accent === "scarf") {
    return (
      <g transform={`translate(60 ${yNeck})`}>
        <defs>
          <linearGradient id={gid} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={a.hi} />
            <stop offset="56%" stopColor={a.mid} />
            <stop offset="100%" stopColor={a.lo} />
          </linearGradient>
        </defs>
        <ellipse cx="0" cy="4.2" rx="18" ry="3.5" fill="rgba(54,22,30,0.16)" />
        {/* Draped cozy scarf tail + soft knit fringe */}
        <path
          d="M5 1 C11 2 14.5 9 15 19.5 L6.5 21 C6 12 4.5 6 1.5 3 Z"
          fill={`url(#${gid})`}
          stroke={a.lo}
          strokeOpacity="0.35"
          strokeWidth="0.65"
        />
        <path d="M7.5 21 L7.2 24.4 M10.2 20.6 L10.2 24.2 M12.8 20.1 L13.1 23.8" stroke={a.hi} strokeWidth="1.25" strokeLinecap="round" />
        <path d="M5.5 7.5 L12.5 6.8 M6.2 12.2 L13.8 11.4 M6.6 16.5 L14.4 15.8" stroke="#ffffff" strokeOpacity="0.28" strokeWidth="1" strokeLinecap="round" />
        {/* Ribbed neck wrap */}
        <path
          d="M-17.5 -2.2 Q0 4.6 17.5 -2.2 C18.5 1.8 16.2 5.4 13 6.2 Q0 9.6 -13 6.2 C-16.2 5.4 -18.5 1.8 -17.5 -2.2 Z"
          fill={`url(#${gid})`}
          stroke={a.lo}
          strokeOpacity="0.38"
          strokeWidth="0.65"
        />
        <path d="M-11 -0.2 L-10.2 5.8 M-5.5 1.4 L-5.2 7.2 M0 2.1 V7.8 M5.5 1.4 L5.2 7.2 M11 -0.2 L10.2 5.8" stroke={a.lo} strokeOpacity="0.32" strokeWidth="0.95" strokeLinecap="round" />
        <path d="M-13 0.6 Q0 5.4 13 0.6" fill="none" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="0.9" strokeLinecap="round" />
      </g>
    );
  }

  if (accent === "heart") {
    return (
      <g transform={`translate(60 ${yChest})`}>
        <defs>
          <radialGradient id={gid} cx="35%" cy="28%" r="72%">
            <stop offset="0%" stopColor={a.hi} />
            <stop offset="58%" stopColor={a.mid} />
            <stop offset="100%" stopColor={a.lo} />
          </radialGradient>
        </defs>
        <ellipse cx="0" cy="11.2" rx="7.5" ry="2.2" fill="rgba(56,22,30,0.16)" />
        <path
          d="M0 10.5 C-12 2.5 -12 -7.5 -5 -9 C-1.4 -9.8 0 -5.8 0 -5.8 C0 -5.8 1.4 -9.8 5 -9 C12 -7.5 12 2.5 0 10.5 Z"
          fill={`url(#${gid})`}
          stroke={a.lo}
          strokeOpacity="0.32"
          strokeWidth="0.65"
        />
        <path
          d="M0 8.2 C-9.2 1.8 -9.2 -5.5 -4 -6.8"
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.38"
          strokeWidth="0.75"
          strokeDasharray="1.8 1.8"
          strokeLinecap="round"
        />
        <ellipse cx="-4" cy="-4" rx="2.4" ry="1.3" transform="rotate(-26 -4 -4)" fill="#ffffff" opacity="0.48" />
      </g>
    );
  }

  if (accent === "rose") {
    return (
      <g transform={`translate(60 ${yChest}) rotate(-10)`}>
        <ellipse cx="-1" cy="14" rx="5.5" ry="1.8" fill="rgba(56,22,30,0.14)" />
        <path d="M0 2 C-1 8 -2 12 -3 15" fill="none" stroke="#4c7a57" strokeWidth="1.9" strokeLinecap="round" />
        <ellipse cx="-4.6" cy="9.2" rx="3.9" ry="1.8" transform="rotate(-25 -4.6 9.2)" fill="#62946d" />
        <ellipse cx="3.8" cy="8.5" rx="3.6" ry="1.6" transform="rotate(22 3.8 8.5)" fill="#50805c" />
        <circle cx="0" cy="-2" r="7" fill={a.mid} />
        <circle cx="-1" cy="-2.8" r="5.1" fill={a.hi} opacity="0.86" />
        <path d="M-3.6 -2 C-3 -5.6 3 -5.6 3.6 -2 C3.8 1.6 -2 2.6 -2.5 -0.5 C-2.8 -2 1 -2.8 1.2 -1" fill="none" stroke={a.lo} strokeOpacity="0.62" strokeWidth="1.05" strokeLinecap="round" />
      </g>
    );
  }

  if (accent === "envelope") {
    return (
      <g transform={`translate(60 ${yChest}) rotate(-5)`}>
        <rect x="-11.5" y="-6.1" width="23" height="15" rx="2.2" fill="rgba(56,22,30,0.14)" />
        <rect x="-11.5" y="-7.5" width="23" height="15" rx="2.2" fill="#fffaf3" stroke="#d8c3b4" strokeWidth="0.9" />
        <path d="M-11 -7 L0 1.4 L11 -7" fill="#f7ece0" stroke="#d8c3b4" strokeWidth="0.85" strokeLinejoin="round" />
        <circle cx="0" cy="1.5" r="2.8" fill={a.mid} />
        <circle cx="-0.7" cy="0.8" r="0.85" fill="#ffffff" opacity="0.48" />
      </g>
    );
  }

  if (accent === "strawberry") {
    return (
      <g transform={`translate(60 ${yChest}) rotate(7)`}>
        <defs>
          <radialGradient id={gid} cx="35%" cy="28%" r="72%">
            <stop offset="0%" stopColor={a.hi} />
            <stop offset="52%" stopColor={a.mid} />
            <stop offset="100%" stopColor={a.lo} />
          </radialGradient>
        </defs>
        <ellipse cx="0" cy="10.2" rx="6.5" ry="2" fill="rgba(56,22,30,0.14)" />
        <path
          d="M0 -7.5 C6.8 -7.5 9.2 -2.2 7.4 3.5 C5.8 8.2 2.4 10.2 0 10.2 C-2.4 10.2 -5.8 8.2 -7.4 3.5 C-9.2 -2.2 -6.8 -7.5 0 -7.5 Z"
          fill={`url(#${gid})`}
          stroke={a.lo}
          strokeOpacity="0.32"
          strokeWidth="0.65"
        />
        {/* Leafy calyx crown */}
        <path d="M-6.2 -6.2 Q-2.8 -9.5 0 -6.6 Q2.8 -9.5 6.2 -6.2 Q2.5 -4.6 0 -5.6 Q-2.5 -4.6 -6.2 -6.2 Z" fill="#5b8e64" />
        <path d="M0 -6.8 C0.2 -9.4 1.1 -10.8 2.2 -11.4" fill="none" stroke="#45704d" strokeWidth="1.25" strokeLinecap="round" />
        {/* Delicate strawberry seeds */}
        <g fill="#fff3c9" opacity="0.82">
          <ellipse cx="-3.4" cy="-2" rx="0.65" ry="1" />
          <ellipse cx="0.2" cy="-2.6" rx="0.65" ry="1" />
          <ellipse cx="3.6" cy="-1.8" rx="0.65" ry="1" />
          <ellipse cx="-2.2" cy="2.2" rx="0.65" ry="1" />
          <ellipse cx="2.2" cy="2.4" rx="0.65" ry="1" />
          <ellipse cx="0" cy="6" rx="0.6" ry="0.95" />
        </g>
        <ellipse cx="-3.5" cy="-3.6" rx="1.6" ry="0.9" transform="rotate(-24 -3.5 -3.6)" fill="#ffffff" opacity="0.38" />
      </g>
    );
  }

  if (accent === "star-pillow") {
    return (
      <g transform={`translate(60 ${yChest})`}>
        <defs>
          <radialGradient id={gid} cx="36%" cy="28%" r="72%">
            <stop offset="0%" stopColor={a.hi} />
            <stop offset="56%" stopColor={a.mid} />
            <stop offset="100%" stopColor={a.lo} />
          </radialGradient>
        </defs>
        <ellipse cx="0" cy="11.2" rx="8.5" ry="2.2" fill="rgba(56,22,30,0.14)" />
        <path
          d="M0 -11.5 C1.7 -11.5 2.7 -5.5 4.1 -4.5 C5.5 -3.5 11.4 -4.1 11.9 -2.5 C12.4 -0.9 7.3 2.4 6.8 4.0 C6.3 5.6 8.5 11.0 7.1 12.0 C5.7 13.0 1.7 9.1 0 9.1 C-1.7 9.1 -5.7 13.0 -7.1 12.0 C-8.5 11.0 -6.3 5.6 -6.8 4.0 C-7.3 2.4 -12.4 -0.9 -11.9 -2.5 C-11.4 -4.1 -5.5 -3.5 -4.1 -4.5 C-2.7 -5.5 -1.7 -11.5 0 -11.5 Z"
          fill={`url(#${gid})`}
          stroke={a.lo}
          strokeOpacity="0.38"
          strokeWidth="0.7"
        />
        <ellipse cx="-2.4" cy="-3.2" rx="2.6" ry="1.4" transform="rotate(-22 -2.4 -3.2)" fill="#ffffff" opacity="0.46" />
        {/* Tiny cozy stitched face on the mini star pillow */}
        <circle cx="-2.6" cy="0.6" r="0.85" fill="#47202b" opacity="0.72" />
        <circle cx="2.6" cy="0.6" r="0.85" fill="#47202b" opacity="0.72" />
        <path d="M-1.2 2.4 Q0 3.5 1.2 2.4" fill="none" stroke="#47202b" strokeOpacity="0.65" strokeWidth="0.8" strokeLinecap="round" />
      </g>
    );
  }

  if (accent === "crown") {
    return (
      <g transform={`translate(60 ${yHead})`}>
        <defs>
          <linearGradient id={gid} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={a.hi} />
            <stop offset="52%" stopColor={a.mid} />
            <stop offset="100%" stopColor={a.lo} />
          </linearGradient>
        </defs>
        <ellipse cx="0" cy="4.4" rx="10" ry="2.2" fill="rgba(56,22,30,0.16)" />
        <path
          d="M-9.5 3 L-11 -6.5 L-4.8 -1.8 L0 -9.2 L4.8 -1.8 L11 -6.5 L9.5 3 Q0 5.4 -9.5 3 Z"
          fill={`url(#${gid})`}
          stroke={a.lo}
          strokeOpacity="0.52"
          strokeWidth="0.7"
          strokeLinejoin="round"
        />
        <path d="M-8.8 1.5 Q0 3.6 8.8 1.5" fill="none" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="0.85" />
        <circle cx="-11" cy="-7" r="1.45" fill={a.hi} stroke={a.lo} strokeOpacity="0.45" strokeWidth="0.45" />
        <circle cx="0" cy="-9.8" r="1.75" fill={a.hi} stroke={a.lo} strokeOpacity="0.45" strokeWidth="0.45" />
        <circle cx="11" cy="-7" r="1.45" fill={a.hi} stroke={a.lo} strokeOpacity="0.45" strokeWidth="0.45" />
        <circle cx="0" cy="-1.2" r="1.5" fill="#fffaf0" opacity="0.9" />
      </g>
    );
  }

  if (accent === "flower-crown") {
    const blooms = [
      { x: -12.5, y: 2.2, r: 3.2 },
      { x: -6.4, y: -0.4, r: 3.7 },
      { x: 0, y: -1.4, r: 4.1 },
      { x: 6.4, y: -0.4, r: 3.7 },
      { x: 12.5, y: 2.2, r: 3.2 },
    ];
    return (
      <g transform={`translate(60 ${yHead + 2})`}>
        {/* Delicate woven vine band + botanical leaves */}
        <path d="M-15 3.6 Q0 -2.6 15 3.6" fill="none" stroke="#5d8764" strokeWidth="2.1" strokeLinecap="round" />
        <ellipse cx="-14.5" cy="1" rx="3.4" ry="1.5" transform="rotate(-28 -14.5 1)" fill="#6f9c76" />
        <ellipse cx="-9.5" cy="-1.8" rx="3.2" ry="1.4" transform="rotate(-14 -9.5 -1.8)" fill="#5c8a64" />
        <ellipse cx="9.5" cy="-1.8" rx="3.2" ry="1.4" transform="rotate(14 9.5 -1.8)" fill="#5c8a64" />
        <ellipse cx="14.5" cy="1" rx="3.4" ry="1.5" transform="rotate(28 14.5 1)" fill="#6f9c76" />
        {blooms.map((b, i) => (
          <g key={i} transform={`translate(${b.x} ${b.y})`}>
            <circle cx={-b.r * 0.48} cy={-b.r * 0.25} r={b.r * 0.56} fill={i % 2 === 0 ? a.mid : a.hi} />
            <circle cx={b.r * 0.48} cy={-b.r * 0.25} r={b.r * 0.56} fill={i % 2 === 0 ? a.mid : a.hi} />
            <circle cx={-b.r * 0.34} cy={b.r * 0.44} r={b.r * 0.56} fill={a.hi} />
            <circle cx={b.r * 0.34} cy={b.r * 0.44} r={b.r * 0.56} fill={a.hi} />
            <circle cx="0" cy={-b.r * 0.5} r={b.r * 0.56} fill={a.mid} />
            <circle cx="0" cy="0" r={b.r * 0.35} fill="#f4d06f" />
          </g>
        ))}
      </g>
    );
  }

  return null;
}

function PlushEyes({ lx = 50, rx = 70, y = 45, r = 2.9, tint = "#241319" }) {
  return (
    <g>
      <circle cx={lx} cy={y} r={r + 0.6} fill="rgba(52,24,30,0.16)" />
      <circle cx={rx} cy={y} r={r + 0.6} fill="rgba(52,24,30,0.16)" />
      <circle cx={lx} cy={y} r={r} fill={tint} />
      <circle cx={rx} cy={y} r={r} fill={tint} />
      <circle cx={lx - r * 0.34} cy={y - r * 0.34} r={r * 0.35} fill="#ffffff" opacity="0.94" />
      <circle cx={rx - r * 0.34} cy={y - r * 0.34} r={r * 0.35} fill="#ffffff" opacity="0.94" />
      <circle cx={lx + r * 0.28} cy={y + r * 0.32} r={r * 0.16} fill="#ffffff" opacity="0.55" />
      <circle cx={rx + r * 0.28} cy={y + r * 0.32} r={r * 0.16} fill="#ffffff" opacity="0.55" />
    </g>
  );
}

function renderClassicBear(variant, uid, accent, accentColor) {
  const coats = {
    "honey-bear": {
      hi: "#f2ce9f",
      mid: "#cb935d",
      lo: "#8e592c",
      muzzleHi: "#fff3e0",
      muzzleLo: "#e4cca9",
      pad: "#d8b894",
      stitch: "#7a4c26",
    },
    "cocoa-bear": {
      hi: "#ba8c70",
      mid: "#7d4f39",
      lo: "#4c291a",
      muzzleHi: "#efe0ce",
      muzzleLo: "#ccb098",
      pad: "#be9e85",
      stitch: "#3f2014",
    },
    "knit-bear": {
      hi: "#fffaf2",
      mid: "#e3d4c0",
      lo: "#b09c84",
      muzzleHi: "#ffffff",
      muzzleLo: "#ece0d0",
      pad: "#d7c5b0",
      stitch: "#96816b",
    },
    "cinnamon-patchwork": {
      hi: "#dc9a6c",
      mid: "#b77146",
      lo: "#7e4626",
      muzzleHi: "#faecd9",
      muzzleLo: "#dfc5a3",
      pad: "#c99a74",
      stitch: "#63351d",
    },
  };
  const f = coats[variant] || coats["honey-bear"];
  const isKnit = variant === "knit-bear";
  const isPatch = variant === "cinnamon-patchwork";

  return (
    <g>
      <defs>
        <radialGradient id={`${uid}-fur`} cx="36%" cy="24%" r="74%">
          <stop offset="0%" stopColor={f.hi} />
          <stop offset="56%" stopColor={f.mid} />
          <stop offset="100%" stopColor={f.lo} />
        </radialGradient>
        <radialGradient id={`${uid}-muz`} cx="40%" cy="30%" r="70%">
          <stop offset="0%" stopColor={f.muzzleHi} />
          <stop offset="100%" stopColor={f.muzzleLo} />
        </radialGradient>
      </defs>

      <ellipse cx="60" cy="105.5" rx="34.5" ry="5.5" fill="rgba(68,36,42,0.16)" />

      {/* Ears with soft inner suede cup */}
      <circle cx="38" cy="30" r="11" fill={`url(#${uid}-fur)`} stroke={f.lo} strokeOpacity="0.22" strokeWidth="0.7" />
      <circle cx="82" cy="30" r="11" fill={isPatch ? "#d8ad84" : `url(#${uid}-fur)`} stroke={f.lo} strokeOpacity="0.22" strokeWidth="0.7" />
      <circle cx="38" cy="30.5" r="5.8" fill={`url(#${uid}-muz)`} />
      <circle cx="82" cy="30.5" r="5.8" fill={isPatch ? "#fff3e2" : `url(#${uid}-muz)`} />

      {/* Seated torso & belly */}
      <ellipse cx="60" cy="80" rx="26.5" ry="23.5" fill={`url(#${uid}-fur)`} stroke={f.lo} strokeOpacity="0.2" strokeWidth="0.7" />
      <ellipse cx="60" cy="82.5" rx="14.8" ry="13.8" fill={`url(#${uid}-muz)`} opacity="0.94" />

      {isKnit && (
        <g stroke={f.stitch} strokeOpacity="0.34" strokeWidth="1" fill="none">
          <path d="M40 73 Q60 69 80 73 M37 81 Q60 77 83 81 M41 89 Q60 85 79 89" strokeDasharray="3.2 2.8" />
        </g>
      )}
      {isPatch && (
        <g>
          {/* Hand-stitched heirloom patchwork belly panel */}
          <rect x="49.5" y="75.5" width="10.5" height="10" rx="2" fill="#e9caa7" stroke={f.stitch} strokeOpacity="0.45" strokeWidth="0.8" strokeDasharray="2 1.6" />
          <rect x="60.5" y="81" width="9.5" height="8.5" rx="2" fill="#d59c72" stroke={f.stitch} strokeOpacity="0.45" strokeWidth="0.8" strokeDasharray="2 1.6" />
        </g>
      )}
      {!isKnit && !isPatch && (
        <path d="M60 69 V95" stroke={f.stitch} strokeOpacity="0.24" strokeWidth="0.95" strokeDasharray="2 2.4" />
      )}

      {/* Soft rounded arms */}
      <ellipse cx="33.5" cy="76" rx="9.2" ry="14" transform="rotate(24 33.5 76)" fill={`url(#${uid}-fur)`} stroke={f.lo} strokeOpacity="0.2" strokeWidth="0.65" />
      <ellipse cx="86.5" cy="76" rx="9.2" ry="14" transform="rotate(-24 86.5 76)" fill={`url(#${uid}-fur)`} stroke={f.lo} strokeOpacity="0.2" strokeWidth="0.65" />

      {/* Seated feet with stitched paw pads */}
      <ellipse cx="42" cy="96" rx="12" ry="9.2" fill={`url(#${uid}-fur)`} stroke={f.lo} strokeOpacity="0.2" strokeWidth="0.65" />
      <ellipse cx="78" cy="96" rx="12" ry="9.2" fill={`url(#${uid}-fur)`} stroke={f.lo} strokeOpacity="0.2" strokeWidth="0.65" />
      <ellipse cx="42" cy="97.2" rx="6.8" ry="5.2" fill={`url(#${uid}-muz)`} />
      <ellipse cx="78" cy="97.2" rx="6.8" ry="5.2" fill={`url(#${uid}-muz)`} />
      <circle cx="38.5" cy="93.5" r="1.4" fill={f.pad} />
      <circle cx="42" cy="92.6" r="1.4" fill={f.pad} />
      <circle cx="45.5" cy="93.5" r="1.4" fill={f.pad} />
      <circle cx="74.5" cy="93.5" r="1.4" fill={f.pad} />
      <circle cx="78" cy="92.6" r="1.4" fill={f.pad} />
      <circle cx="81.5" cy="93.5" r="1.4" fill={f.pad} />

      {/* Head with soft neck cast shadow */}
      <ellipse cx="60" cy="66.5" rx="16.5" ry="5.2" fill="rgba(54,24,20,0.18)" />
      <circle cx="60" cy="48" r="22.5" fill={`url(#${uid}-fur)`} stroke={f.lo} strokeOpacity="0.2" strokeWidth="0.7" />
      <ellipse cx="53" cy="34" rx="10" ry="5.5" fill="#ffffff" opacity="0.16" />

      {/* Cinnamon patchwork brow patch */}
      {isPatch && (
        <path
          d="M44 33 C51 28 59 29 61 36 C55 40 48 39 44 33 Z"
          fill="#e7c7a2"
          stroke={f.stitch}
          strokeOpacity="0.45"
          strokeWidth="0.85"
          strokeDasharray="2.2 1.8"
        />
      )}

      {/* Plush muzzle, glossy nose, warm smile */}
      <ellipse cx="60" cy="54.2" rx="10.8" ry="8.2" fill={`url(#${uid}-muz)`} stroke={f.lo} strokeOpacity="0.14" strokeWidth="0.6" />
      <ellipse cx="60" cy="51.2" rx="4.2" ry="2.9" fill="#3e1b24" />
      <ellipse cx="58.6" cy="50.3" rx="1.4" ry="0.7" fill="#ffffff" opacity="0.38" />
      <path d="M60 54.1 V57.2 M56.4 57.6 Q60 60.4 63.6 57.6" fill="none" stroke="#47202b" strokeWidth="1.25" strokeLinecap="round" />

      <ellipse cx="44.5" cy="52.5" rx="4.2" ry="2.4" fill="#e894a3" opacity="0.44" />
      <ellipse cx="75.5" cy="52.5" rx="4.2" ry="2.4" fill="#e894a3" opacity="0.44" />
      <PlushEyes lx={50} rx={70} y={44.5} r={2.9} />

      {renderAccent(accent, accentColor, 68, 82, 23, uid)}
    </g>
  );
}

/**
 * Tactile Plush Companion artwork supporting 18 curated designs
 * (4 classic bears + 4 We Bare Bears-inspired trio/stack bears + 10 cozy plush companions),
 * 10 curated accents, and 12 accent colorways — pure-vector crisp shading (zero hover blur).
 */
export function TeddyBearArtwork({
  config,
  className = "gift-3d-svg",
  interactive = false,
  squishing = false,
}) {
  const uid = useId();
  const companion = config.companion || "honey-bear";
  const accent = config.accent || "bow";
  const accentColor = config.accentColor || "burgundy";

  return (
    <svg
      viewBox="0 0 120 120"
      shapeRendering="geometricPrecision"
      className={`${className} gift-plush-svg${interactive ? " is-interactive" : ""}${squishing ? " is-squishing" : ""}`}
      aria-hidden="true"
    >
      <g className="plush-squish-body" style={{ transformOrigin: "60px 104px" }}>
        {["honey-bear", "cocoa-bear", "knit-bear", "cinnamon-patchwork"].includes(companion) &&
          renderClassicBear(companion, uid, accent, accentColor)}

        {/* Warm Brown Grizzly Plush (friendly rounded silhouette, unbranded) */}
        {companion === "grizzly-bear" && (
          <g>
            <defs>
              <radialGradient id={`${uid}-gz`} cx="35%" cy="22%" r="76%">
                <stop offset="0%" stopColor="#b8845d" />
                <stop offset="56%" stopColor="#8f5b3a" />
                <stop offset="100%" stopColor="#5e371f" />
              </radialGradient>
              <radialGradient id={`${uid}-gzm`} cx="40%" cy="30%" r="72%">
                <stop offset="0%" stopColor="#d9b08e" />
                <stop offset="100%" stopColor="#b3825c" />
              </radialGradient>
            </defs>
            <ellipse cx="60" cy="105.5" rx="34" ry="5.2" fill="rgba(58,30,22,0.16)" />
            {/* Iconic small round grizzly ears */}
            <circle cx="40" cy="29.5" r="8.6" fill={`url(#${uid}-gz)`} />
            <circle cx="80" cy="29.5" r="8.6" fill={`url(#${uid}-gz)`} />
            <circle cx="40" cy="30" r="4.3" fill="#6b3f24" opacity="0.55" />
            <circle cx="80" cy="30" r="4.3" fill="#6b3f24" opacity="0.55" />
            {/* Tall, cuddly rounded bean-shaped grizzly body */}
            <path
              d="M60 25 C78 25 89 39 89 65 C89 91 79 103 60 103 C41 103 31 91 31 65 C31 39 42 25 60 25 Z"
              fill={`url(#${uid}-gz)`}
              stroke="#5a341d"
              strokeOpacity="0.22"
              strokeWidth="0.7"
            />
            <ellipse cx="52" cy="34" rx="11" ry="5" fill="#ffffff" opacity="0.14" />
            {/* Soft warm plush belly highlight */}
            <ellipse cx="60" cy="79" rx="16.5" ry="15" fill={`url(#${uid}-gzm)`} opacity="0.45" />
            {/* Friendly waving/cozy rounded arms */}
            <ellipse cx="30" cy="69" rx="8.4" ry="14.5" transform="rotate(20 30 69)" fill={`url(#${uid}-gz)`} />
            <ellipse cx="90" cy="69" rx="8.4" ry="14.5" transform="rotate(-20 90 69)" fill={`url(#${uid}-gz)`} />
            {/* Chubby seated feet */}
            <ellipse cx="44.5" cy="98" rx="11" ry="7.6" fill={`url(#${uid}-gz)`} />
            <ellipse cx="75.5" cy="98" rx="11" ry="7.6" fill={`url(#${uid}-gz)`} />
            <ellipse cx="44.5" cy="98.8" rx="5.5" ry="3.8" fill={`url(#${uid}-gzm)`} opacity="0.75" />
            <ellipse cx="75.5" cy="98.8" rx="5.5" ry="3.8" fill={`url(#${uid}-gzm)`} opacity="0.75" />
            {/* Signature grizzly snout & cheerful happy open grin */}
            <ellipse cx="60" cy="51.5" rx="11.5" ry="8.4" fill={`url(#${uid}-gzm)`} />
            <ellipse cx="60" cy="48.2" rx="4.3" ry="2.7" fill="#321814" />
            <ellipse cx="58.6" cy="47.4" rx="1.4" ry="0.65" fill="#ffffff" opacity="0.35" />
            <path d="M54.5 53.2 Q60 59.5 65.5 53.2 Z" fill="#592228" />
            <path d="M56.5 56 Q60 54.4 63.5 56 Q60 58.6 56.5 56 Z" fill="#d97b86" />
            <PlushEyes lx={48.5} rx={71.5} y={43} r={2.65} />
            <ellipse cx="42" cy="49" rx="3.8" ry="2.1" fill="#df8888" opacity="0.35" />
            <ellipse cx="78" cy="49" rx="3.8" ry="2.1" fill="#df8888" opacity="0.35" />
            {renderAccent(accent, accentColor, 65, 81, 22, uid)}
          </g>
        )}

        {/* Chubby Black-and-White Panda Plush (unbranded) */}
        {companion === "panda-bear" && (
          <g>
            <defs>
              <radialGradient id={`${uid}-pdw`} cx="38%" cy="24%" r="76%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="68%" stopColor="#f4efe8" />
                <stop offset="100%" stopColor="#d4cbc0" />
              </radialGradient>
              <radialGradient id={`${uid}-pdk`} cx="34%" cy="26%" r="76%">
                <stop offset="0%" stopColor="#585258" />
                <stop offset="56%" stopColor="#322c32" />
                <stop offset="100%" stopColor="#1b171b" />
              </radialGradient>
            </defs>
            <ellipse cx="60" cy="105.5" rx="33.5" ry="5.2" fill="rgba(42,32,38,0.16)" />
            {/* Iconic round black panda ears */}
            <circle cx="40" cy="29.5" r="8.8" fill={`url(#${uid}-pdk)`} />
            <circle cx="80" cy="29.5" r="8.8" fill={`url(#${uid}-pdk)`} />
            {/* Plump snow-white panda silhouette */}
            <path
              d="M60 25.5 C78 25.5 89 40 89 65.5 C89 91 79 103 60 103 C41 103 31 91 31 65.5 C31 40 42 25.5 60 25.5 Z"
              fill={`url(#${uid}-pdw)`}
              stroke="#b8ada2"
              strokeOpacity="0.4"
              strokeWidth="0.7"
            />
            {/* Classic panda dark shoulder saddle band */}
            <path
              d="M32 62 C41 59 51 62 60 62 C69 62 79 59 88 62 C89 69 88 74 86 77 C75 73 67 74 60 74 C53 74 45 73 34 77 C32 74 31 69 32 62 Z"
              fill={`url(#${uid}-pdk)`}
            />
            {/* Soft black panda arms & seated paws */}
            <ellipse cx="30" cy="70" rx="8.5" ry="14" transform="rotate(20 30 70)" fill={`url(#${uid}-pdk)`} />
            <ellipse cx="90" cy="70" rx="8.5" ry="14" transform="rotate(-20 90 70)" fill={`url(#${uid}-pdk)`} />
            <ellipse cx="44" cy="98" rx="11.2" ry="7.8" fill={`url(#${uid}-pdk)`} />
            <ellipse cx="76" cy="98" rx="11.2" ry="7.8" fill={`url(#${uid}-pdk)`} />
            <ellipse cx="44" cy="98.6" rx="5.2" ry="3.4" fill="#635c64" opacity="0.55" />
            <ellipse cx="76" cy="98.6" rx="5.2" ry="3.4" fill="#635c64" opacity="0.55" />
            {/* Iconic tilted black panda eye patches */}
            <ellipse cx="48" cy="45.5" rx="6.8" ry="5.4" transform="rotate(-20 48 45.5)" fill={`url(#${uid}-pdk)`} />
            <ellipse cx="72" cy="45.5" rx="6.8" ry="5.4" transform="rotate(20 72 45.5)" fill={`url(#${uid}-pdk)`} />
            <PlushEyes lx={48.8} rx={71.2} y={45} r={2.3} tint="#181318" />
            {/* Sweet blush cheeks & tidy nose/smile */}
            <ellipse cx="41.5" cy="52" rx="4.2" ry="2.3" fill="#f19dae" opacity="0.65" />
            <ellipse cx="78.5" cy="52" rx="4.2" ry="2.3" fill="#f19dae" opacity="0.65" />
            <ellipse cx="60" cy="49.6" rx="3.8" ry="2.5" fill="#2b2328" />
            <ellipse cx="58.8" cy="48.9" rx="1.2" ry="0.55" fill="#ffffff" opacity="0.4" />
            <path d="M56.6 53.5 Q58.4 55.6 60 53.9 Q61.6 55.6 63.4 53.5" fill="none" stroke="#362c32" strokeWidth="1.2" strokeLinecap="round" />
            {renderAccent(accent, accentColor, 65, 83, 22, uid)}
          </g>
        )}

        {/* Cool White Polar Bear Plush (sleek snowy minimalist silhouette, unbranded) */}
        {companion === "polar-bear" && (
          <g>
            <defs>
              <radialGradient id={`${uid}-pl`} cx="36%" cy="22%" r="78%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="66%" stopColor="#f3f6fa" />
                <stop offset="100%" stopColor="#cfd8e3" />
              </radialGradient>
            </defs>
            <ellipse cx="60" cy="105.5" rx="33.5" ry="5.2" fill="rgba(52,66,86,0.14)" />
            {/* Neat snowy polar bear ears */}
            <circle cx="42" cy="27.5" r="7.8" fill={`url(#${uid}-pl)`} stroke="#bac6d4" strokeOpacity="0.55" strokeWidth="0.7" />
            <circle cx="78" cy="27.5" r="7.8" fill={`url(#${uid}-pl)`} stroke="#bac6d4" strokeOpacity="0.55" strokeWidth="0.7" />
            <circle cx="42" cy="28" r="3.6" fill="#dce4ee" />
            <circle cx="78" cy="28" r="3.6" fill="#dce4ee" />
            {/* Sleek serene pear-ovoid polar bear body */}
            <path
              d="M60 23.5 C76 23.5 87 38 88 66 C89 92 78 103 60 103 C42 103 31 92 32 66 C33 38 44 23.5 60 23.5 Z"
              fill={`url(#${uid}-pl)`}
              stroke="#bac6d4"
              strokeOpacity="0.55"
              strokeWidth="0.75"
            />
            <ellipse cx="52" cy="34" rx="10" ry="4.6" fill="#ffffff" opacity="0.75" />
            {/* Calm tucked plush arms */}
            <ellipse cx="31" cy="70" rx="8" ry="14.5" transform="rotate(16 31 70)" fill={`url(#${uid}-pl)`} stroke="#bac6d4" strokeOpacity="0.5" strokeWidth="0.7" />
            <ellipse cx="89" cy="70" rx="8" ry="14.5" transform="rotate(-16 89 70)" fill={`url(#${uid}-pl)`} stroke="#bac6d4" strokeOpacity="0.5" strokeWidth="0.7" />
            {/* Seated snowy paws */}
            <ellipse cx="44.5" cy="98" rx="10.8" ry="7.4" fill={`url(#${uid}-pl)`} stroke="#bac6d4" strokeOpacity="0.5" strokeWidth="0.7" />
            <ellipse cx="75.5" cy="98" rx="10.8" ry="7.4" fill={`url(#${uid}-pl)`} stroke="#bac6d4" strokeOpacity="0.5" strokeWidth="0.7" />
            <ellipse cx="44.5" cy="98.6" rx="5" ry="3.2" fill="#dce4ee" />
            <ellipse cx="75.5" cy="98.6" rx="5" ry="3.2" fill="#dce4ee" />
            {/* Calm minimalist polar bear face */}
            <PlushEyes lx={50.5} rx={69.5} y={42.5} r={2.35} tint="#242933" />
            <ellipse cx="60" cy="46.8" rx="4.2" ry="2.6" fill="#2c3340" />
            <ellipse cx="58.7" cy="46.1" rx="1.3" ry="0.6" fill="#ffffff" opacity="0.4" />
            {/* Signature calm flat serene polar bear smile */}
            <path d="M56.8 51.2 Q60 52.3 63.2 51.2" fill="none" stroke="#3c4454" strokeWidth="1.15" strokeLinecap="round" />
            <ellipse cx="44" cy="48.5" rx="3.4" ry="1.8" fill="#dbe5f2" opacity="0.7" />
            <ellipse cx="76" cy="48.5" rx="3.4" ry="1.8" fill="#dbe5f2" opacity="0.7" />
            {renderAccent(accent, accentColor, 64, 81, 20, uid)}
          </g>
        )}

        {/* Stacked Bear Trio Plush — vertical 3-bear stack (brown top, panda middle, polar base!) */}
        {companion === "stacked-bears" && (
          <g>
            <defs>
              <radialGradient id={`${uid}-st-pol`} cx="36%" cy="22%" r="78%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="68%" stopColor="#f3f6fa" />
                <stop offset="100%" stopColor="#ced8e4" />
              </radialGradient>
              <radialGradient id={`${uid}-st-pan`} cx="36%" cy="24%" r="76%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="68%" stopColor="#f4efe8" />
                <stop offset="100%" stopColor="#d4cbc0" />
              </radialGradient>
              <radialGradient id={`${uid}-st-grz`} cx="35%" cy="22%" r="76%">
                <stop offset="0%" stopColor="#ba865f" />
                <stop offset="56%" stopColor="#8f5b3a" />
                <stop offset="100%" stopColor="#5d361e" />
              </radialGradient>
            </defs>

            <ellipse cx="60" cy="108.5" rx="38" ry="5" fill="rgba(54,36,44,0.16)" />

            {/* BASE LAYER: Cool White Polar Bear */}
            <g>
              <circle cx="38" cy="82.5" r="5.5" fill={`url(#${uid}-st-pol)`} stroke="#bcc7d4" strokeWidth="0.65" />
              <circle cx="82" cy="82.5" r="5.5" fill={`url(#${uid}-st-pol)`} stroke="#bcc7d4" strokeWidth="0.65" />
              <rect x="27" y="81" width="66" height="25.5" rx="13" fill={`url(#${uid}-st-pol)`} stroke="#bcc7d4" strokeWidth="0.7" />
              {/* Polar paws resting out front */}
              <ellipse cx="36" cy="103.5" rx="8.5" ry="4.5" fill={`url(#${uid}-st-pol)`} stroke="#bcc7d4" strokeWidth="0.65" />
              <ellipse cx="84" cy="103.5" rx="8.5" ry="4.5" fill={`url(#${uid}-st-pol)`} stroke="#bcc7d4" strokeWidth="0.65" />
              <PlushEyes lx={52.5} rx={67.5} y={91.5} r={1.85} tint="#242933" />
              <ellipse cx="60" cy="94.5" rx="3" ry="1.9" fill="#2c3340" />
              <path d="M57.6 97.6 Q60 98.4 62.4 97.6" fill="none" stroke="#3c4454" strokeWidth="1" strokeLinecap="round" />
            </g>

            {/* MIDDLE LAYER: Chubby Panda Plush resting cleanly on Polar Bear */}
            <g>
              <ellipse cx="60" cy="82.5" rx="28" ry="3.2" fill="rgba(42,32,38,0.12)" />
              <circle cx="40.5" cy="54" r="5.5" fill="#2b262c" />
              <circle cx="79.5" cy="54" r="5.5" fill="#2b262c" />
              <rect x="30" y="53.5" width="60" height="27.5" rx="13.5" fill={`url(#${uid}-st-pan)`} stroke="#c2b7ab" strokeWidth="0.65" />
              {/* Dark panda arm bands gripping polar bear */}
              <ellipse cx="36.5" cy="76.5" rx="8" ry="4.6" fill="#2d272e" />
              <ellipse cx="83.5" cy="76.5" rx="8" ry="4.6" fill="#2d272e" />
              {/* Classic panda eye patches & rosy cheeks */}
              <ellipse cx="51.5" cy="65.2" rx="4.8" ry="3.8" transform="rotate(-18 51.5 65.2)" fill="#2b262c" />
              <ellipse cx="68.5" cy="65.2" rx="4.8" ry="3.8" transform="rotate(18 68.5 65.2)" fill="#2b262c" />
              <PlushEyes lx={52} rx={68} y={64.8} r={1.7} tint="#181318" />
              <ellipse cx="46" cy="69.5" rx="3.1" ry="1.6" fill="#f19dae" opacity="0.65" />
              <ellipse cx="74" cy="69.5" rx="3.1" ry="1.6" fill="#f19dae" opacity="0.65" />
              <ellipse cx="60" cy="67.8" rx="2.7" ry="1.8" fill="#2b2328" />
              <path d="M57.6 70.6 Q58.8 72 60 70.9 Q61.2 72 62.4 70.6" fill="none" stroke="#362c32" strokeWidth="0.95" strokeLinecap="round" />
            </g>

            {/* TOP LAYER: Cheerful Warm Brown Grizzly Plush perched on top */}
            <g>
              <ellipse cx="60" cy="54.5" rx="25" ry="3" fill="rgba(54,28,20,0.14)" />
              <circle cx="43" cy="27" r="5.5" fill={`url(#${uid}-st-grz)`} />
              <circle cx="77" cy="27" r="5.5" fill={`url(#${uid}-st-grz)`} />
              <circle cx="43" cy="27.3" r="2.6" fill="#6b3f24" opacity="0.5" />
              <circle cx="77" cy="27.3" r="2.6" fill="#6b3f24" opacity="0.5" />
              <rect x="33.5" y="26.5" width="53" height="27.5" rx="13.5" fill={`url(#${uid}-st-grz)`} stroke="#5c351e" strokeOpacity="0.25" strokeWidth="0.65" />
              {/* Grizzly paws resting on Panda's head */}
              <ellipse cx="40" cy="51.2" rx="7.2" ry="4.1" fill={`url(#${uid}-st-grz)`} />
              <ellipse cx="80" cy="51.2" rx="7.2" ry="4.1" fill={`url(#${uid}-st-grz)`} />
              {/* Grizzly cheerful snout & smile */}
              <ellipse cx="60" cy="41.8" rx="8.2" ry="5.6" fill="#d4a884" />
              <ellipse cx="60" cy="39.5" rx="2.9" ry="1.9" fill="#321814" />
              <path d="M56.2 43 Q60 46.8 63.8 43 Z" fill="#592228" />
              <path d="M57.6 44.6 Q60 43.6 62.4 44.6 Q60 46.3 57.6 44.6 Z" fill="#d97b86" />
              <PlushEyes lx={51.5} rx={68.5} y={36.2} r={1.85} />
            </g>

            {renderAccent(accent, accentColor, 53.5, 81.5, 22, uid)}
          </g>
        )}

        {/* Sleepy Gray Forest Spirit Plush (unbranded) */}
        {companion === "forest-spirit" && (
          <g>
            <defs>
              <radialGradient id={`${uid}-fs`} cx="36%" cy="26%" r="74%">
                <stop offset="0%" stopColor="#c4cad2" />
                <stop offset="56%" stopColor="#89909a" />
                <stop offset="100%" stopColor="#5c626d" />
              </radialGradient>
            </defs>
            <ellipse cx="60" cy="105.5" rx="34" ry="5" fill="rgba(48,38,44,0.16)" />
            <path d="M43 34 L38 14 L52 29 Z" fill={`url(#${uid}-fs)`} />
            <path d="M77 34 L82 14 L68 29 Z" fill={`url(#${uid}-fs)`} />
            <path d="M60 27 C54 17 65 13 71 21 C67 25 62 27 60 27 Z" fill="#6b9a72" />
            <path d="M60 26 Q64 21 68 20" stroke="#9ec6a2" strokeWidth="0.9" fill="none" />
            <path
              d="M60 27 C78 27 91 46 92 71 C93 93 79 104 60 104 C41 104 27 93 28 71 C29 46 42 27 60 27 Z"
              fill={`url(#${uid}-fs)`}
            />
            <ellipse cx="60" cy="77" rx="23.5" ry="20.5" fill="#faf3e8" />
            <g fill="none" stroke="#7d838f" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <path d="M47 68 L51 64 L55 68 M57 67 L60 63 L63 67 M65 68 L69 64 L73 68" />
              <path d="M51 77 L54 73.5 L57 77 M63 77 L66 73.5 L69 77" />
            </g>
            <ellipse cx="44" cy="102" rx="8.2" ry="4.6" fill="#6f7680" />
            <ellipse cx="76" cy="102" rx="8.2" ry="4.6" fill="#6f7680" />
            <circle cx="46" cy="46" r="4.6" fill="#ffffff" stroke="rgba(48,42,48,0.14)" strokeWidth="0.6" />
            <circle cx="74" cy="46" r="4.6" fill="#ffffff" stroke="rgba(48,42,48,0.14)" strokeWidth="0.6" />
            <PlushEyes lx={46.4} rx={73.6} y={46} r={2.2} />
            <ellipse cx="60" cy="48.5" rx="3.4" ry="2.1" fill="#46323a" />
            <path d="M35 48 L25 46 M35 52 L24 53 M85 48 L95 46 M85 52 L96 53" stroke="#534950" strokeWidth="1.05" strokeLinecap="round" />
            {renderAccent(accent, accentColor, 59, 84, 24, uid)}
          </g>
        )}

        {/* Rosy Yellow Thunder-Ear Plush (unbranded) */}
        {companion === "thunder-pal" && (
          <g>
            <defs>
              <radialGradient id={`${uid}-tp`} cx="35%" cy="26%" r="74%">
                <stop offset="0%" stopColor="#fff4ad" />
                <stop offset="56%" stopColor="#f5cf48" />
                <stop offset="100%" stopColor="#c59119" />
              </radialGradient>
            </defs>
            <ellipse cx="60" cy="104.5" rx="31" ry="5" fill="rgba(68,48,20,0.16)" />
            <path d="M82 86 L95 76 L91 68 L104 58 L97 53 L86 64 L89 72 L79 81 Z" fill="#e6b228" />
            <path d="M44 37 C34 26 28 16 33 12 C40 14 48 24 52 34 Z" fill={`url(#${uid}-tp)`} />
            <path d="M33 12 C37 13 40 16 42 20 L34 22 C31 18 31 14 33 12 Z" fill="#3a252d" />
            <path d="M76 37 C86 26 92 16 87 12 C80 14 72 24 68 34 Z" fill={`url(#${uid}-tp)`} />
            <path d="M87 12 C83 13 80 16 78 20 L86 22 C89 18 89 14 87 12 Z" fill="#3a252d" />
            <ellipse cx="60" cy="80" rx="23.5" ry="21.5" fill={`url(#${uid}-tp)`} />
            <ellipse cx="43" cy="97" rx="9.2" ry="6.2" fill={`url(#${uid}-tp)`} />
            <ellipse cx="77" cy="97" rx="9.2" ry="6.2" fill={`url(#${uid}-tp)`} />
            <ellipse cx="60" cy="49" rx="22.5" ry="20" fill={`url(#${uid}-tp)`} />
            <circle cx="44" cy="54" r="4.8" fill="#e04a55" opacity="0.86" />
            <circle cx="76" cy="54" r="4.8" fill="#e04a55" opacity="0.86" />
            <PlushEyes lx={50} rx={70} y={46.5} r={3.1} />
            <polygon points="60,50 58.2,48.3 61.8,48.3" fill="#351822" />
            <path d="M55 53 Q57.5 55.5 60 53 Q62.5 55.5 65 53" fill="none" stroke="#4c232d" strokeWidth="1.2" strokeLinecap="round" />
            {renderAccent(accent, accentColor, 68, 82, 26, uid)}
          </g>
        )}

        {/* Fluffy White Floppy-Ear Pup Plush (unbranded) */}
        {companion === "cloud-pup" && (
          <g>
            <defs>
              <radialGradient id={`${uid}-cp`} cx="38%" cy="26%" r="74%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="65%" stopColor="#fbf4ec" />
                <stop offset="100%" stopColor="#d9cbbe" />
              </radialGradient>
            </defs>
            <ellipse cx="60" cy="104.5" rx="30" ry="5" fill="rgba(68,46,52,0.14)" />
            <ellipse cx="25.5" cy="52" rx="15.5" ry="8.8" transform="rotate(-18 25.5 52)" fill={`url(#${uid}-cp)`} stroke="#cdbcae" strokeOpacity="0.4" strokeWidth="0.7" />
            <ellipse cx="94.5" cy="52" rx="15.5" ry="8.8" transform="rotate(18 94.5 52)" fill={`url(#${uid}-cp)`} stroke="#cdbcae" strokeOpacity="0.4" strokeWidth="0.7" />
            <ellipse cx="60" cy="82" rx="22.5" ry="19.5" fill={`url(#${uid}-cp)`} stroke="#cdbcae" strokeOpacity="0.35" strokeWidth="0.7" />
            <ellipse cx="44" cy="96" rx="9.2" ry="6.5" fill={`url(#${uid}-cp)`} />
            <ellipse cx="76" cy="96" rx="9.2" ry="6.5" fill={`url(#${uid}-cp)`} />
            <ellipse cx="60" cy="49" rx="22" ry="19.5" fill={`url(#${uid}-cp)`} stroke="#cdbcae" strokeOpacity="0.35" strokeWidth="0.7" />
            <PlushEyes lx={50} rx={70} y={49} r={2.8} tint="#4b6f94" />
            <ellipse cx="43" cy="54.2" rx="4.4" ry="2.5" fill="#f4aebc" opacity="0.82" />
            <ellipse cx="77" cy="54.2" rx="4.4" ry="2.5" fill="#f4aebc" opacity="0.82" />
            <path d="M56.5 53.5 Q58.3 55.8 60 54 Q61.7 55.8 63.5 53.5" fill="none" stroke="#5d424b" strokeWidth="1.2" strokeLinecap="round" />
            {renderAccent(accent, accentColor, 68, 82, 26, uid)}
          </g>
        )}

        {/* Cream Calico Kitty Plush */}
        {companion === "calico-cat" && (
          <g>
            <defs>
              <radialGradient id={`${uid}-cc`} cx="36%" cy="26%" r="74%">
                <stop offset="0%" stopColor="#fffcf7" />
                <stop offset="65%" stopColor="#f3e5d4" />
                <stop offset="100%" stopColor="#d1bba2" />
              </radialGradient>
            </defs>
            <ellipse cx="60" cy="104.5" rx="31" ry="5" fill="rgba(68,42,36,0.15)" />
            <path d="M80 91 C96 91 101 77 92 71" fill="none" stroke="#c88d59" strokeWidth="7.5" strokeLinecap="round" />
            <path d="M40 38 L37 19 L53 31 Z" fill="#d1955e" />
            <path d="M80 38 L83 19 L67 31 Z" fill="#6b4636" />
            <path d="M42 35 L40 24 L49 31 Z" fill="#f6d5dc" opacity="0.7" />
            <path d="M78 35 L80 24 L71 31 Z" fill="#f6d5dc" opacity="0.55" />
            <ellipse cx="60" cy="81" rx="23.5" ry="20.5" fill={`url(#${uid}-cc)`} />
            <ellipse cx="45" cy="96" rx="8.8" ry="6.2" fill={`url(#${uid}-cc)`} />
            <ellipse cx="75" cy="96" rx="8.8" ry="6.2" fill={`url(#${uid}-cc)`} />
            <ellipse cx="60" cy="49" rx="22" ry="19.5" fill={`url(#${uid}-cc)`} />
            <path d="M41 38 C48 31 57 32 58 40 C52 44 45 43 41 38 Z" fill="#d49862" opacity="0.86" />
            <PlushEyes lx={50} rx={70} y={48} r={2.8} />
            <polygon points="60,52.5 57.6,50.2 62.4,50.2" fill="#e58c9b" />
            <path d="M56 54.5 Q58 56.5 60 54.8 Q62 56.5 64 54.5" fill="none" stroke="#5b3a3f" strokeWidth="1.15" strokeLinecap="round" />
            <path d="M36 50 L27 48 M36 54 L27 55 M84 50 L93 48 M84 54 L93 55" stroke="#6f5355" strokeWidth="0.95" strokeLinecap="round" />
            {renderAccent(accent, accentColor, 68, 82, 26, uid)}
          </g>
        )}

        {/* Pastel Lop-Eared Bunny Plush */}
        {companion === "sleepy-bunny" && (
          <g>
            <defs>
              <radialGradient id={`${uid}-sb`} cx="38%" cy="26%" r="74%">
                <stop offset="0%" stopColor="#fff7f9" />
                <stop offset="62%" stopColor="#f1d5dc" />
                <stop offset="100%" stopColor="#cfa6b1" />
              </radialGradient>
            </defs>
            <ellipse cx="60" cy="105.5" rx="30" ry="5" fill="rgba(76,40,52,0.14)" />
            <ellipse cx="33" cy="61" rx="9" ry="22" transform="rotate(14 33 61)" fill={`url(#${uid}-sb)`} />
            <ellipse cx="87" cy="61" rx="9" ry="22" transform="rotate(-14 87 61)" fill={`url(#${uid}-sb)`} />
            <ellipse cx="33.5" cy="63" rx="4.5" ry="15" transform="rotate(14 33.5 63)" fill="#fce9ee" opacity="0.72" />
            <ellipse cx="86.5" cy="63" rx="4.5" ry="15" transform="rotate(-14 86.5 63)" fill="#fce9ee" opacity="0.72" />
            <ellipse cx="60" cy="81" rx="22.5" ry="20.5" fill={`url(#${uid}-sb)`} />
            <ellipse cx="60" cy="83" rx="13" ry="12" fill="#fff9fb" opacity="0.88" />
            <ellipse cx="44" cy="97" rx="9.5" ry="6.5" fill={`url(#${uid}-sb)`} />
            <ellipse cx="76" cy="97" rx="9.5" ry="6.5" fill={`url(#${uid}-sb)`} />
            <circle cx="60" cy="48" r="21" fill={`url(#${uid}-sb)`} />
            <PlushEyes lx={50.5} rx={69.5} y={47.5} r={2.7} />
            <ellipse cx="43.5" cy="53" rx="4" ry="2.2" fill="#ec9eb0" opacity="0.65" />
            <ellipse cx="76.5" cy="53" rx="4" ry="2.2" fill="#ec9eb0" opacity="0.65" />
            <polygon points="60,52.2 57.8,50 62.2,50" fill="#d87d92" />
            <path d="M56.5 54.5 Q58.3 56.4 60 54.8 Q61.7 56.4 63.5 54.5" fill="none" stroke="#5b3440" strokeWidth="1.15" strokeLinecap="round" />
            {renderAccent(accent, accentColor, 68, 82, 24, uid)}
          </g>
        )}

        {/* Chubby Penguin Plush */}
        {companion === "chubby-penguin" && (
          <g>
            <defs>
              <radialGradient id={`${uid}-pg`} cx="36%" cy="24%" r="76%">
                <stop offset="0%" stopColor="#8ca5be" />
                <stop offset="58%" stopColor="#5d7791" />
                <stop offset="100%" stopColor="#3c5269" />
              </radialGradient>
              <radialGradient id={`${uid}-pgb`} cx="45%" cy="32%" r="72%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="100%" stopColor="#ece2d7" />
              </radialGradient>
            </defs>
            <ellipse cx="60" cy="105.5" rx="33" ry="5" fill="rgba(42,50,62,0.16)" />
            <ellipse cx="44" cy="100" rx="10" ry="5.2" fill="#efb451" />
            <ellipse cx="76" cy="100" rx="10" ry="5.2" fill="#efb451" />
            <ellipse cx="27" cy="70" rx="9" ry="18" transform="rotate(20 27 70)" fill={`url(#${uid}-pg)`} />
            <ellipse cx="93" cy="70" rx="9" ry="18" transform="rotate(-20 93 70)" fill={`url(#${uid}-pg)`} />
            <path
              d="M60 26 C81 26 93 48 92 74 C91 96 78 103 60 103 C42 103 29 96 28 74 C27 48 39 26 60 26 Z"
              fill={`url(#${uid}-pg)`}
            />
            <path
              d="M60 44 C52 36 39 40 39 53 C39 60 35 67 35 77 C35 93 46 99 60 99 C74 99 85 93 85 77 C85 67 81 60 81 53 C81 40 68 36 60 44 Z"
              fill={`url(#${uid}-pgb)`}
            />
            <PlushEyes lx={48.5} rx={71.5} y={50} r={2.9} />
            <ellipse cx="42" cy="55.5" rx="4.2" ry="2.3" fill="#f3a6b4" opacity="0.68" />
            <ellipse cx="78" cy="55.5" rx="4.2" ry="2.3" fill="#f3a6b4" opacity="0.68" />
            <path d="M54 53.5 Q60 50 66 53.5 Q60 59.5 54 53.5 Z" fill="#f3b649" />
            <path d="M56.5 53 Q60 51.8 63.5 53" stroke="#fff3c4" strokeWidth="0.9" fill="none" strokeLinecap="round" />
            {renderAccent(accent, accentColor, 65, 81, 23, uid)}
          </g>
        )}

        {/* Cozy Shiba Inu Plush */}
        {companion === "cozy-shiba" && (
          <g>
            <defs>
              <radialGradient id={`${uid}-sh`} cx="36%" cy="24%" r="74%">
                <stop offset="0%" stopColor="#f5c687" />
                <stop offset="58%" stopColor="#da9b58" />
                <stop offset="100%" stopColor="#a86b32" />
              </radialGradient>
            </defs>
            <ellipse cx="60" cy="105.5" rx="32" ry="5" fill="rgba(72,44,24,0.16)" />
            <path d="M81 87 C98 86 102 68 90 64 C83 62 82 70 88 73" fill="none" stroke="#da9b58" strokeWidth="8.5" strokeLinecap="round" />
            <path d="M39 40 L35 19 L54 31 Z" fill={`url(#${uid}-sh)`} />
            <path d="M81 40 L85 19 L66 31 Z" fill={`url(#${uid}-sh)`} />
            <path d="M41 36 L39 24 L50 31 Z" fill="#faece0" />
            <path d="M79 36 L81 24 L70 31 Z" fill="#faece0" />
            <ellipse cx="60" cy="80" rx="24" ry="21.5" fill={`url(#${uid}-sh)`} />
            <ellipse cx="60" cy="82" rx="15" ry="15" fill="#fff7ec" />
            <ellipse cx="44" cy="96" rx="9" ry="6.2" fill="#fff7ec" />
            <ellipse cx="76" cy="96" rx="9" ry="6.2" fill="#fff7ec" />
            <ellipse cx="60" cy="49" rx="23" ry="19.5" fill={`url(#${uid}-sh)`} />
            <path
              d="M38 51 C38 62 48 68 60 68 C72 68 82 62 82 51 C76 54 68 51 60 47 C52 51 44 54 38 51 Z"
              fill="#fff7ec"
            />
            <ellipse cx="51" cy="41.5" rx="2.6" ry="1.6" fill="#fff7ec" />
            <ellipse cx="69" cy="41.5" rx="2.6" ry="1.6" fill="#fff7ec" />
            <PlushEyes lx={50} rx={70} y={48} r={2.8} />
            <ellipse cx="43.5" cy="54" rx="3.8" ry="2.1" fill="#f09ca8" opacity="0.58" />
            <ellipse cx="76.5" cy="54" rx="3.8" ry="2.1" fill="#f09ca8" opacity="0.58" />
            <ellipse cx="60" cy="52.5" rx="3.4" ry="2.3" fill="#3a2024" />
            <ellipse cx="59" cy="51.8" rx="1" ry="0.5" fill="#ffffff" opacity="0.4" />
            <path d="M56 56 Q60 59.5 64 56" fill="none" stroke="#4c2b2f" strokeWidth="1.2" strokeLinecap="round" />
            {renderAccent(accent, accentColor, 68, 82, 26, uid)}
          </g>
        )}

        {/* Capybara with Mini Orange Perched on Head */}
        {companion === "capybara-orange" && (
          <g>
            <defs>
              <radialGradient id={`${uid}-cap`} cx="36%" cy="24%" r="76%">
                <stop offset="0%" stopColor="#d2a582" />
                <stop offset="56%" stopColor="#a87956" />
                <stop offset="100%" stopColor="#724c32" />
              </radialGradient>
              <radialGradient id={`${uid}-org`} cx="34%" cy="28%" r="72%">
                <stop offset="0%" stopColor="#ffd17a" />
                <stop offset="54%" stopColor="#f09235" />
                <stop offset="100%" stopColor="#bd6018" />
              </radialGradient>
            </defs>
            <ellipse cx="60" cy="105.5" rx="34" ry="5.2" fill="rgba(68,42,26,0.16)" />
            {/* Tiny rounded capybara ears tucked back */}
            <ellipse cx="40.5" cy="36" rx="5.6" ry="4.4" transform="rotate(-24 40.5 36)" fill="#7f563a" />
            <ellipse cx="79.5" cy="36" rx="5.6" ry="4.4" transform="rotate(24 79.5 36)" fill="#7f563a" />
            {/* Plump pear-shaped cozy capybara body */}
            <path
              d="M60 33 C78 33 88 47 90 73 C91 94 79 104 60 104 C41 104 29 94 30 73 C32 47 42 33 60 33 Z"
              fill={`url(#${uid}-cap)`}
            />
            <ellipse cx="60" cy="83" rx="18" ry="15" fill="#c79a76" opacity="0.52" />
            {/* Little tucked paws */}
            <ellipse cx="41" cy="79" rx="7.2" ry="9.5" transform="rotate(20 41 79)" fill="#8d6041" />
            <ellipse cx="79" cy="79" rx="7.2" ry="9.5" transform="rotate(-20 79 79)" fill="#8d6041" />
            <ellipse cx="44" cy="100" rx="10" ry="6" fill="#7c5337" />
            <ellipse cx="76" cy="100" rx="10" ry="6" fill="#7c5337" />
            {/* Iconic calm squared capybara snout */}
            <rect x="46" y="47" width="28" height="17" rx="8.5" fill="#8f6344" />
            <ellipse cx="60" cy="54" rx="12" ry="6.5" fill="#9c6f4e" opacity="0.85" />
            {/* Nostrils & gentle zen capybara mouth */}
            <ellipse cx="55.5" cy="51.5" rx="1.6" ry="1" fill="#3a2016" />
            <ellipse cx="64.5" cy="51.5" rx="1.6" ry="1" fill="#3a2016" />
            <path d="M60 53.5 V57.5 M56.5 58 Q60 60 63.5 58" fill="none" stroke="#3f2318" strokeWidth="1.2" strokeLinecap="round" />
            {/* Calm half-closed zen capybara eyes */}
            <path d="M44 45.5 Q47.5 47.2 51 45.5" fill="none" stroke="#3a2016" strokeWidth="1.75" strokeLinecap="round" />
            <path d="M69 45.5 Q72.5 47.2 76 45.5" fill="none" stroke="#3a2016" strokeWidth="1.75" strokeLinecap="round" />
            <ellipse cx="43.5" cy="51" rx="3.8" ry="2" fill="#e59792" opacity="0.45" />
            <ellipse cx="76.5" cy="51" rx="3.8" ry="2" fill="#e59792" opacity="0.45" />
            {/* Iconic mini tangerine / orange balanced calmly on its head! */}
            <g transform="translate(60 25.5)">
              <ellipse cx="0" cy="7.2" rx="7" ry="1.8" fill="rgba(54,28,16,0.22)" />
              <ellipse cx="0" cy="0" rx="8.4" ry="7.4" fill={`url(#${uid}-org)`} />
              <ellipse cx="-2.8" cy="-2.4" rx="2.5" ry="1.3" transform="rotate(-24 -2.8 -2.4)" fill="#fff4d2" opacity="0.58" />
              <path d="M0 -7.2 L0.5 -10.5" stroke="#537846" strokeWidth="1.35" strokeLinecap="round" />
              <path d="M0.6 -9.4 C4.2 -12.2 8.2 -10.2 7.2 -7.4 C4.6 -6.8 2 -7.6 0.6 -9.4 Z" fill="#639857" />
            </g>
            {renderAccent(accent, accentColor, 69, 83, 18, uid)}
          </g>
        )}

        {/* Sleepy Peach Koala Plush */}
        {companion === "peach-koala" && (
          <g>
            <defs>
              <radialGradient id={`${uid}-kl`} cx="36%" cy="24%" r="76%">
                <stop offset="0%" stopColor="#e2cfc9" />
                <stop offset="56%" stopColor="#bea59e" />
                <stop offset="100%" stopColor="#8a716b" />
              </radialGradient>
            </defs>
            <ellipse cx="60" cy="105.5" rx="32.5" ry="5" fill="rgba(68,42,46,0.15)" />
            {/* Big fluffy round koala ears with creamy inner tufts */}
            <circle cx="31.5" cy="40" r="14.5" fill={`url(#${uid}-kl)`} />
            <circle cx="88.5" cy="40" r="14.5" fill={`url(#${uid}-kl)`} />
            <circle cx="33" cy="41.5" r="8.6" fill="#fff3ec" />
            <circle cx="87" cy="41.5" r="8.6" fill="#fff3ec" />
            <ellipse cx="34.5" cy="42" rx="5.5" ry="6" fill="#f7dfd8" opacity="0.65" />
            <ellipse cx="85.5" cy="42" rx="5.5" ry="6" fill="#f7dfd8" opacity="0.65" />
            {/* Plump seated koala torso & warm cream tummy */}
            <ellipse cx="60" cy="81" rx="24" ry="21.5" fill={`url(#${uid}-kl)`} />
            <ellipse cx="60" cy="83" rx="14.2" ry="13.8" fill="#fff5ee" />
            <ellipse cx="36" cy="77" rx="8.4" ry="13" transform="rotate(24 36 77)" fill={`url(#${uid}-kl)`} />
            <ellipse cx="84" cy="77" rx="8.4" ry="13" transform="rotate(-24 84 77)" fill={`url(#${uid}-kl)`} />
            <ellipse cx="44" cy="97" rx="10.5" ry="7.4" fill={`url(#${uid}-kl)`} />
            <ellipse cx="76" cy="97" rx="10.5" ry="7.4" fill={`url(#${uid}-kl)`} />
            <ellipse cx="44" cy="97.8" rx="5.6" ry="4" fill="#fff5ee" />
            <ellipse cx="76" cy="97.8" rx="5.6" ry="4" fill="#fff5ee" />
            {/* Soft round koala head */}
            <ellipse cx="60" cy="66" rx="15" ry="4.5" fill="rgba(54,32,36,0.14)" />
            <ellipse cx="60" cy="49" rx="22.5" ry="20.5" fill={`url(#${uid}-kl)`} />
            {/* Iconic oval dark velvety koala nose */}
            <ellipse cx="60" cy="51.5" rx="5.2" ry="7.2" fill="#46353a" />
            <ellipse cx="58.4" cy="48.8" rx="1.6" ry="2.2" fill="#ffffff" opacity="0.28" />
            {/* Cozy sleepy smiling eyes & soft peach cheeks */}
            <path d="M44.5 47.5 Q48.2 50.5 52 47.5" fill="none" stroke="#463137" strokeWidth="1.65" strokeLinecap="round" />
            <path d="M68 47.5 Q71.8 50.5 75.5 47.5" fill="none" stroke="#463137" strokeWidth="1.65" strokeLinecap="round" />
            <ellipse cx="43.5" cy="53.5" rx="4.6" ry="2.6" fill="#f3a69c" opacity="0.62" />
            <ellipse cx="76.5" cy="53.5" rx="4.6" ry="2.6" fill="#f3a69c" opacity="0.62" />
            <path d="M56.5 60.2 Q60 62.5 63.5 60.2" fill="none" stroke="#4d373d" strokeWidth="1.15" strokeLinecap="round" />
            {renderAccent(accent, accentColor, 68.5, 83, 25, uid)}
          </g>
        )}

        {/* Mint Baby Dinosaur Plush */}
        {companion === "mint-dino" && (
          <g>
            <defs>
              <radialGradient id={`${uid}-dn`} cx="36%" cy="24%" r="76%">
                <stop offset="0%" stopColor="#c4e6d2" />
                <stop offset="56%" stopColor="#8ec2a5" />
                <stop offset="100%" stopColor="#588e71" />
              </radialGradient>
            </defs>
            <ellipse cx="60" cy="105.5" rx="34" ry="5.2" fill="rgba(42,68,54,0.15)" />
            {/* Cute chubby plush dino tail peeking right */}
            <path d="M77 95 C94 94 102 84 99 75 C94 79 87 82 79 81 Z" fill={`url(#${uid}-dn)`} />
            {/* Rounded soft pastel dorsal plates along crown & side */}
            <circle cx="52" cy="24.5" r="5.2" fill="#f2d68d" />
            <circle cx="62" cy="23.5" r="5.6" fill="#f2d68d" />
            <circle cx="72" cy="27.5" r="5" fill="#f2d68d" />
            <circle cx="80" cy="36" r="4.5" fill="#f2d68d" />
            {/* Plump seated baby dino body */}
            <ellipse cx="60" cy="80" rx="25" ry="22.5" fill={`url(#${uid}-dn)`} />
            {/* Cream stitched horizontal ribbed belly */}
            <ellipse cx="60" cy="83" rx="15" ry="15" fill="#fdf8ec" />
            <path d="M47 77 Q60 79.5 73 77 M46 83 Q60 85.5 74 83 M48 89 Q60 91.2 72 89" fill="none" stroke="#dce4d2" strokeWidth="1.2" strokeLinecap="round" />
            {/* Little stubby plush arms & plump seated feet */}
            <ellipse cx="35.5" cy="75" rx="7.6" ry="10.5" transform="rotate(32 35.5 75)" fill={`url(#${uid}-dn)`} />
            <ellipse cx="84.5" cy="75" rx="7.6" ry="10.5" transform="rotate(-32 84.5 75)" fill={`url(#${uid}-dn)`} />
            <ellipse cx="44" cy="98" rx="11.2" ry="7.4" fill={`url(#${uid}-dn)`} />
            <ellipse cx="76" cy="98" rx="11.2" ry="7.4" fill={`url(#${uid}-dn)`} />
            <ellipse cx="44" cy="98.8" rx="5.8" ry="3.8" fill="#fdf8ec" />
            <ellipse cx="76" cy="98.8" rx="5.8" ry="3.8" fill="#fdf8ec" />
            {/* Soft rounded baby dino head */}
            <ellipse cx="60" cy="65.5" rx="15.5" ry="4.5" fill="rgba(42,68,54,0.14)" />
            <ellipse cx="60" cy="48" rx="23.5" ry="19.5" fill={`url(#${uid}-dn)`} />
            <ellipse cx="52" cy="36" rx="9" ry="4.2" fill="#ffffff" opacity="0.22" />
            {/* Cute dino nostrils, warm happy smile, rosy cheeks & resin eyes */}
            <PlushEyes lx={48.5} rx={71.5} y={47} r={2.85} tint="#203028" />
            <ellipse cx="42" cy="52.5" rx="4.2" ry="2.3" fill="#f3a6ad" opacity="0.62" />
            <ellipse cx="78" cy="52.5" rx="4.2" ry="2.3" fill="#f3a6ad" opacity="0.62" />
            <circle cx="57" cy="49.5" r="1.05" fill="#3a634c" />
            <circle cx="63" cy="49.5" r="1.05" fill="#3a634c" />
            <path d="M54.5 54 Q60 58.6 65.5 54" fill="none" stroke="#315240" strokeWidth="1.35" strokeLinecap="round" />
            {renderAccent(accent, accentColor, 67, 83, 21, uid)}
          </g>
        )}
      </g>
    </svg>
  );
}
