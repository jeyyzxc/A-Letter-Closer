import React, { useId } from "react";

const RIBBON_TONES = {
  burgundy: { hi: "#c84d67", mid: "#822338", lo: "#470e1c", deep: "#330812" },
  gold: { hi: "#fff0be", mid: "#dbb052", lo: "#946918", deep: "#6e4b0c" },
  blush: { hi: "#ffedf0", mid: "#e4a2ae", lo: "#a86270", deep: "#824552" },
  ivory: { hi: "#ffffff", mid: "#f3e8d8", lo: "#c0ae9a", deep: "#998672" },
  forest: { hi: "#62967c", mid: "#355e4b", lo: "#1d382b", deep: "#12261c" },
  "dusty-rose": { hi: "#e8b0bc", mid: "#c27a8b", lo: "#874757", deep: "#63303d" },
  navy: { hi: "#526e9e", mid: "#283c61", lo: "#16223a", deep: "#0d1526" },
  sage: { hi: "#b6cfb9", mid: "#84a48b", lo: "#517058", deep: "#39523f" },
  lavender: { hi: "#dfd0f2", mid: "#b096d1", lo: "#755c99", deep: "#543e73" },
  terracotta: { hi: "#e08c74", mid: "#bd6047", lo: "#803723", deep: "#5c2415" },
  peach: { hi: "#ffdfd0", mid: "#e8ac8d", lo: "#b07253", deep: "#855036" },
  crimson: { hi: "#e64a5b", mid: "#b31e2e", lo: "#720d19", deep: "#4d0710" },
};

/**
 * Pure-vector 3D Satin Ribbon & Bow (zero SVG blur filters so Chromium/Brave never blurs on hover!).
 * Features layered back silk folds, puffed curved front loops with specular sheen,
 * pinched center knot with shadow pleats, and draped V-notched ribbon tails.
 */
function SatinBow({ x, y, color, scale = 1, uid }) {
  const r = RIBBON_TONES[color] || RIBBON_TONES.burgundy;
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className="choc-ribbon-bow" style={{ transformOrigin: "0px 0px" }}>
        <defs>
          <linearGradient id={`${uid}-loopL`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={r.hi} />
            <stop offset="48%" stopColor={r.mid} />
            <stop offset="100%" stopColor={r.lo} />
          </linearGradient>
          <linearGradient id={`${uid}-loopR`} x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={r.hi} />
            <stop offset="48%" stopColor={r.mid} />
            <stop offset="100%" stopColor={r.lo} />
          </linearGradient>
          <linearGradient id={`${uid}-knot`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={r.hi} />
            <stop offset="55%" stopColor={r.mid} />
            <stop offset="100%" stopColor={r.deep} />
          </linearGradient>
        </defs>

        {/* Soft crisp vector cast shadow directly underneath bow */}
        <ellipse cx="0" cy="4.2" rx="14.5" ry="4.4" fill="rgba(42, 16, 22, 0.22)" />

        {/* Gracefully draped V-notched silk ribbon tails */}
        <path
          d="M-2.2 2.5 C-7.8 9.2 -11.5 15.5 -14.8 22.2 L-9.6 19.2 L-6.8 23.2 C-4.8 16.5 -2.6 10.5 -0.4 4.2 Z"
          fill={`url(#${uid}-loopL)`}
        />
        <path
          d="M2.2 2.5 C7.8 9.2 11.5 15.5 14.8 22.2 L9.6 19.2 L6.8 23.2 C4.8 16.5 2.6 10.5 0.4 4.2 Z"
          fill={`url(#${uid}-loopR)`}
        />
        {/* Inner shadow fold near knot on tails */}
        <path d="M-2.4 3.5 L-6.2 11 M2.4 3.5 L6.2 11" stroke={r.deep} strokeOpacity="0.34" strokeWidth="1" strokeLinecap="round" />

        {/* Darker rear inside silk loop hollows (creates true 3D folded depth) */}
        <path d="M-2.5 1 C-13 -4.5 -18.5 3.5 -11.5 6.8 C-7.5 8 -3.5 5 -2.5 1 Z" fill={r.deep} />
        <path d="M2.5 1 C13 -4.5 18.5 3.5 11.5 6.8 C7.5 8 3.5 5 2.5 1 Z" fill={r.deep} />

        {/* Sculpted front 3D puffed silk loops */}
        <path d="M-2.2 -0.8 C-14.8 -12.5 -23.5 1.5 -11.2 6.2 C-6.4 7.8 -3 4.2 -2.2 -0.8 Z" fill={`url(#${uid}-loopL)`} />
        <path d="M2.2 -0.8 C14.8 -12.5 23.5 1.5 11.2 6.2 C6.4 7.8 3 4.2 2.2 -0.8 Z" fill={`url(#${uid}-loopR)`} />

        {/* Curved satin specular light highlights along upper loop arches */}
        <path d="M-15.2 -1.2 C-11.5 -5.2 -6.5 -4.2 -3.8 -0.6" fill="none" stroke="#ffffff" strokeOpacity="0.56" strokeWidth="1.35" strokeLinecap="round" />
        <path d="M15.2 -1.2 C11.5 -5.2 6.5 -4.2 3.8 -0.6" fill="none" stroke="#ffffff" strokeOpacity="0.56" strokeWidth="1.35" strokeLinecap="round" />
        {/* Delicate crease pleats tucked into the pinched knot */}
        <path d="M-4.2 0.2 L-10.5 2.5 M4.2 0.2 L10.5 2.5" stroke={r.lo} strokeOpacity="0.48" strokeWidth="0.95" strokeLinecap="round" />

        {/* Pinched center silk knot with specular sheen */}
        <rect x="-4.4" y="-3.8" width="8.8" height="7.6" rx="3.2" fill={`url(#${uid}-knot)`} />
        <ellipse cx="-1" cy="-1.4" rx="2.2" ry="1.15" fill="#ffffff" opacity="0.42" />
      </g>
    </g>
  );
}

function SatinBand({ x, y, width, height, color, uid, horizontal = false }) {
  const r = RIBBON_TONES[color] || RIBBON_TONES.burgundy;
  const gId = `${uid}-band-${horizontal ? "h" : "v"}`;
  return (
    <g>
      <defs>
        <linearGradient id={gId} x1="0%" y1="0%" x2={horizontal ? "0%" : "100%"} y2={horizontal ? "100%" : "0%"}>
          <stop offset="0%" stopColor={r.lo} />
          <stop offset="28%" stopColor={r.hi} />
          <stop offset="56%" stopColor={r.mid} />
          <stop offset="100%" stopColor={r.lo} />
        </linearGradient>
      </defs>
      <rect x={x} y={y} width={width} height={height} fill={`url(#${gId})`} />
      {/* Subtle satin edge piping */}
      {horizontal ? (
        <>
          <line x1={x} y1={y + 1.1} x2={x + width} y2={y + 1.1} stroke="#ffffff" strokeOpacity="0.34" strokeWidth="0.7" />
          <line x1={x} y1={y + height - 0.8} x2={x + width} y2={y + height - 0.8} stroke={r.deep} strokeOpacity="0.3" strokeWidth="0.7" />
        </>
      ) : (
        <>
          <line x1={x + 1.2} y1={y} x2={x + 1.2} y2={y + height} stroke="#ffffff" strokeOpacity="0.34" strokeWidth="0.7" />
          <line x1={x + width - 0.9} y1={y} x2={x + width - 0.9} y2={y + height} stroke={r.deep} strokeOpacity="0.3" strokeWidth="0.7" />
        </>
      )}
    </g>
  );
}

/**
 * Razor-sharp 3D Confection & Chocolate Box artwork (12 iconic styles — ZERO brand text).
 * Built with 100% pure vector gradients & crisp layered contact shadows (zero SVG Gaussian blur
 * filters!) so Brave/Chrome keeps every foil facet, chocolate bevel, and satin bow pin-sharp on hover.
 */
export function ChocolatesArtwork({
  config,
  className = "gift-3d-svg",
  interactive = false,
  peeking = false,
}) {
  const uid = useId();
  const style = config.style || "gold-truffles";
  const hasRibbon = config.hasRibbon !== false;
  const ribbonColor = config.ribbonColor || "burgundy";
  const rib = RIBBON_TONES[ribbonColor] || RIBBON_TONES.burgundy;

  return (
    <svg
      viewBox="0 0 120 120"
      shapeRendering="geometricPrecision"
      className={`${className} gift-choc-svg${interactive ? " is-interactive" : ""}${peeking ? " is-peeking" : ""}`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`${uid}-tblsh`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#3c1922" stopOpacity="0.24" />
          <stop offset="68%" stopColor="#3c1922" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#3c1922" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-sheen`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="44%" stopColor="#fffdf6" stopOpacity="0.54" />
          <stop offset="56%" stopColor="#fffdf6" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`${uid}-goldfoil`} cx="30%" cy="24%" r="74%">
          <stop offset="0%" stopColor="#fffbe0" />
          <stop offset="32%" stopColor="#f0c458" />
          <stop offset="74%" stopColor="#be851e" />
          <stop offset="100%" stopColor="#7a4e0c" />
        </radialGradient>
        <linearGradient id={`${uid}-goldtray`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f4d074" />
          <stop offset="52%" stopColor="#d19d3a" />
          <stop offset="100%" stopColor="#8d5e14" />
        </linearGradient>
        <linearGradient id={`${uid}-silverfoil`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="38%" stopColor="#dde3ec" />
          <stop offset="72%" stopColor="#aab4c4" />
          <stop offset="100%" stopColor="#798294" />
        </linearGradient>
        <radialGradient id={`${uid}-darkbon`} cx="30%" cy="24%" r="72%">
          <stop offset="0%" stopColor="#9c654d" />
          <stop offset="52%" stopColor="#562d1e" />
          <stop offset="100%" stopColor="#2a120a" />
        </radialGradient>
      </defs>

      {/* Pure-vector radial ambient table shadow */}
      <ellipse cx="60" cy="104" rx="42" ry="7.2" fill={`url(#${uid}-tblsh)`} />

      {/* 1. Gold Foil Hazelnut Truffles in Clear & Gold Presentation Box */}
      {style === "gold-truffles" && (
        <g>
          <rect x="17" y="27" width="88" height="69" rx="6" fill="rgba(54,24,28,0.12)" />
          <rect x="16" y="24" width="88" height="69" rx="6" fill="#fcf8f0" fillOpacity="0.82" stroke="#d5b884" strokeWidth="1.1" />
          <path d="M16 74 H104 V88 Q104 94 98 94 H22 Q16 94 16 88 Z" fill={`url(#${uid}-goldtray)`} />
          <rect x="20" y="77.5" width="80" height="12" rx="2.5" fill="#7d520e" opacity="0.28" />
          {[
            [36, 52, 0.88], [60, 50, 0.9], [84, 52, 0.88],
            [42, 72, 1.0], [60, 74, 1.02], [78, 72, 1.0],
          ].map(([tx, ty, sc], i) => (
            <g key={i} transform={`translate(${tx} ${ty}) scale(${sc})`}>
              <path d="M-13 1 L-10 11 Q0 14.5 10 11 L13 1 Z" fill="#3a1e16" />
              <path d="M-8 2 L-7 10 M-3 3 L-3 11.5 M3 3 L3 11.5 M8 2 L7 10" stroke="#7d5344" strokeWidth="0.9" />
              <circle cy="-3" r="11.4" fill={`url(#${uid}-goldfoil)`} />
              {/* Crisp crinkled metallic foil facets */}
              <path d="M-7 -8 L-1 -3 L6 -9 M-8 1 L-1 -1 L7 3 M-1 -3 L-2 5 M-5 -4 L-9 -1" fill="none" stroke="#fffbe8" strokeOpacity="0.78" strokeWidth="1" strokeLinecap="round" />
              <path d="M2 -6 L6 0 M-4 3 L3 5" fill="none" stroke="#85560e" strokeOpacity="0.4" strokeWidth="0.85" strokeLinecap="round" />
              <ellipse cx="0" cy="-10.2" rx="5.2" ry="1.9" fill="#fffdf6" stroke="#c79b44" strokeWidth="0.6" />
            </g>
          ))}
          <g className="choc-peek-layer">
            <rect x="14" y="22" width="92" height="14.5" rx="4" fill="#ffffff" fillOpacity="0.54" stroke="#d5b378" strokeWidth="1.1" />
            <path d="M22 26 L44 26 L26 84 L18 84 Z" fill={`url(#${uid}-sheen)`} className="choc-foil-shimmer" />
            {hasRibbon && (
              <>
                <SatinBand x={55} y={22} width={10} height={72} color={ribbonColor} uid={`${uid}-g`} />
                <SatinBow x={60} y={24} color={ribbonColor} scale={0.95} uid={`${uid}-g`} />
              </>
            )}
          </g>
        </g>
      )}

      {/* 2. Crimson Crispy Wafer Bar */}
      {style === "red-wafer" && (
        <g transform="rotate(-8 60 62)">
          <defs>
            <linearGradient id={`${uid}-redwrap`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#eb4252" />
              <stop offset="48%" stopColor="#b5192a" />
              <stop offset="100%" stopColor="#6b0a16" />
            </linearGradient>
          </defs>
          <path d="M15 30 L82 30 L67 96 L15 96 Z" fill="rgba(54,20,26,0.14)" />
          <g className="choc-peek-layer">
            {[0, 1, 2, 3].map((k) => (
              <g key={k} transform={`translate(${66 + k * 8.5} 30)`}>
                <rect width="7.6" height="58" rx="2" fill="#592e1f" />
                <rect x="1.3" y="2.5" width="4.8" height="53" rx="1" fill="#824c37" />
                <line x1="2" y1="4" x2="2" y2="54" stroke="#c48a70" strokeOpacity="0.52" strokeWidth="0.85" />
                {k === 3 && (
                  <g>
                    <rect x="0.8" y="0.5" width="6" height="6.2" rx="1" fill="#e5c397" />
                    <line x1="1" y1="2.5" x2="6.6" y2="2.5" stroke="#6a3c2a" strokeWidth="1" />
                    <line x1="1" y1="4.8" x2="6.6" y2="4.8" stroke="#6a3c2a" strokeWidth="1" />
                  </g>
                )}
              </g>
            ))}
          </g>
          <path d="M14 27 L78 27 L64 93 L14 93 Z" fill={`url(#${uid}-redwrap)`} />
          <path d="M9 29 L14 27 L14 93 L9 91 Z" fill="#8a1220" />
          <ellipse cx="42" cy="60" rx="18" ry="12" transform="rotate(-14 42 60)" fill="#fff8f2" />
          <ellipse cx="42" cy="60" rx="13.5" ry="8.2" transform="rotate(-14 42 60)" fill="#b81c2c" />
          <path d="M78 27 L64 93 L68 93 L82 27 Z" fill={`url(#${uid}-silverfoil)`} />
          <path d="M22 28 L46 28 L30 92 L16 92 Z" fill={`url(#${uid}-sheen)`} className="choc-foil-shimmer" />
          {hasRibbon && (
            <>
              <SatinBand x={33} y={27} width={9.5} height={66} color={ribbonColor} uid={`${uid}-rw`} />
              <SatinBow x={37.8} y={40} color={ribbonColor} scale={0.86} uid={`${uid}-rw`} />
            </>
          )}
        </g>
      )}

      {/* 3. Royal-Purple Milk Bar */}
      {style === "purple-milk" && (
        <g transform="rotate(-6 60 60)">
          <defs>
            <linearGradient id={`${uid}-purp`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#8550ba" />
              <stop offset="52%" stopColor="#552785" />
              <stop offset="100%" stopColor="#2f1054" />
            </linearGradient>
          </defs>
          <rect x="21" y="47" width="81" height="58" rx="5" fill="rgba(48,20,66,0.14)" />
          <g className="choc-peek-layer">
            <rect x="24" y="18" width="72" height="80" rx="5" fill="#5e3322" />
            {[0, 1, 2].map((col) =>
              [0, 1].map((row) => (
                <g key={`${col}-${row}`} transform={`translate(${29 + col * 21.5} ${23 + row * 19})`}>
                  <rect width="19" height="16.5" rx="3" fill="#87523b" />
                  <rect x="2.8" y="2.6" width="13.4" height="11.2" rx="1.8" fill="#633625" />
                  <path d="M3 4.2 H16" stroke="#c48a70" strokeWidth="1" opacity="0.74" />
                </g>
              )),
            )}
          </g>
          <path d="M20 46 L52 46 L100 32 L100 98 Q100 103 95 103 L25 103 Q20 103 20 98 Z" fill={`url(#${uid}-purp)`} />
          <path d="M28 74 C44 62 64 84 92 68" fill="none" stroke="#f0d588" strokeWidth="2.4" strokeLinecap="round" opacity="0.92" />
          <path d="M32 82 C48 72 66 90 88 77" fill="none" stroke="#faf0d7" strokeWidth="1.2" strokeLinecap="round" opacity="0.62" />
          <path d="M52 46 L72 34 L77 45 Z" fill={`url(#${uid}-silverfoil)`} />
          <path d="M32 47 L58 47 L42 102 L24 102 Z" fill={`url(#${uid}-sheen)`} className="choc-foil-shimmer" />
          {hasRibbon && (
            <>
              <SatinBand x={20} y={66} width={80} height={9.5} color={ribbonColor} uid={`${uid}-pm`} horizontal />
              <SatinBow x={60} y={70.5} color={ribbonColor} scale={0.92} uid={`${uid}-pm`} />
            </>
          )}
        </g>
      )}

      {/* 4. Classic Cocoa & Silver Foil Bar */}
      {style === "brown-silver" && (
        <g transform="rotate(-7 60 60)">
          <defs>
            <linearGradient id={`${uid}-cocoa`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#754735" />
              <stop offset="55%" stopColor="#4c281c" />
              <stop offset="100%" stopColor="#2a120b" />
            </linearGradient>
          </defs>
          <rect x="21" y="50" width="81" height="54" rx="4" fill="rgba(48,20,16,0.14)" />
          <g className="choc-peek-layer">
            <rect x="26" y="16" width="68" height="44" rx="4" fill="#4b261a" />
            {[0, 1, 2].map((col) => (
              <g key={col} transform={`translate(${31 + col * 20} 21)`}>
                <rect width="17.5" height="22" rx="2.5" fill="#6d3d2c" />
                <rect x="2.5" y="2.5" width="12.5" height="17" rx="1.5" fill="#4c271b" />
                <line x1="3.5" y1="4.5" x2="14" y2="4.5" stroke="#b37960" strokeWidth="1" opacity="0.68" />
              </g>
            ))}
          </g>
          <path d="M22 44 L44 37 L62 43 L80 36 L98 44 L98 54 L22 54 Z" fill={`url(#${uid}-silverfoil)`} />
          <rect x="20" y="48" width="80" height="54" rx="4" fill={`url(#${uid}-cocoa)`} />
          <rect x="26" y="56" width="68" height="38" rx="3" fill="none" stroke="#dce2ec" strokeOpacity="0.68" strokeWidth="1.2" />
          <rect x="38" y="69" width="44" height="12" rx="6" fill="#dce2ec" opacity="0.24" />
          <path d="M30 49 L52 49 L36 101 L22 101 Z" fill={`url(#${uid}-sheen)`} className="choc-foil-shimmer" />
          {hasRibbon && (
            <>
              <SatinBand x={55} y={48} width={10} height={54} color={ribbonColor} uid={`${uid}-bs`} />
              <SatinBow x={60} y={51} color={ribbonColor} scale={0.88} uid={`${uid}-bs`} />
            </>
          )}
        </g>
      )}

      {/* 5. Silver Foil Drops Pouch */}
      {style === "silver-drops" && (
        <g>
          <path d="M34 32 C38 22 46 22 50 28 C54 22 66 22 70 28 C74 22 82 22 86 32 L78 44 H42 Z" fill="#ebd7d9" />
          <path d="M40 42 C24 54 20 82 32 94 C44 100 76 100 88 94 C100 82 96 54 80 42 Z" fill="#f5e6e8" stroke="#dfc7ca" strokeWidth="0.9" />
          <path d="M39 42 Q60 47 81 42" fill="none" stroke={rib.mid} strokeWidth="3.8" strokeLinecap="round" />
          {hasRibbon && <SatinBow x={60} y={44} color={ribbonColor} scale={0.86} uid={`${uid}-sd`} />}
          <g className="choc-peek-layer">
            {[
              [34, 86, 0.92, -8],
              [52, 82, 0.96, -3],
              [70, 83, 0.96, 4],
              [86, 87, 0.9, 10],
              [60, 92, 1.05, 0],
            ].map(([dx, dy, sc, rot], i) => (
              <g key={i} transform={`translate(${dx} ${dy}) rotate(${rot}) scale(${sc})`}>
                <ellipse cx="0" cy="11" rx="11" ry="2.8" fill="rgba(52,24,30,0.16)" />
                <path d="M0 -18 C4 -25 10 -26 12 -22 C7 -21 3 -19 1 -15 Z" fill="#ffffff" stroke="#d4dae4" strokeWidth="0.65" />
                <path d="M0 -18 C5 -7 12 -2 12 4 C12 9 7 11 0 11 C-7 11 -12 9 -12 4 C-12 -2 -5 -7 0 -18 Z" fill={`url(#${uid}-silverfoil)`} />
                <path d="M-3 -10 L-5 6 M3 -8 L5 5" stroke="#ffffff" strokeOpacity="0.68" strokeWidth="1" strokeLinecap="round" />
              </g>
            ))}
          </g>
        </g>
      )}

      {/* 6. Matcha Green Truffle Box */}
      {style === "matcha-truffles" && (
        <g>
          <defs>
            <linearGradient id={`${uid}-mbg`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#85ae70" />
              <stop offset="60%" stopColor="#5d844b" />
              <stop offset="100%" stopColor="#3c5a2f" />
            </linearGradient>
          </defs>
          <rect x="19" y="29" width="84" height="72" rx="6" fill="rgba(46,56,36,0.14)" />
          <rect x="18" y="26" width="84" height="72" rx="6" fill="#f7f1e5" stroke="#d7c6b0" strokeWidth="1.2" />
          <rect x="23" y="31" width="74" height="62" rx="4" fill="#3a522e" />
          {[0, 1, 2].map((col) =>
            [0, 1].map((row) => (
              <g key={`${col}-${row}`} transform={`translate(${27 + col * 23} ${36 + row * 27})`}>
                <rect width="20" height="23" rx="3" fill={`url(#${uid}-mbg)`} />
                <rect x="2" y="2" width="16" height="19" rx="2" fill="#9fc788" opacity="0.28" />
                <circle cx="6" cy="7" r="1.2" fill="#b7d9a0" opacity="0.68" />
                <circle cx="14" cy="14" r="1.1" fill="#b7d9a0" opacity="0.62" />
                <circle cx="12" cy="6" r="0.9" fill="#d3ebbf" opacity="0.58" />
              </g>
            )),
          )}
          <g transform="translate(97 36) rotate(8)" className="choc-peek-layer">
            <rect x="-1.5" y="0" width="3" height="52" rx="1.5" fill={`url(#${uid}-goldtray)`} />
            <path d="M-3 0 H3 L2 9 H-2 Z" fill={`url(#${uid}-goldtray)`} />
          </g>
          {hasRibbon && (
            <>
              <SatinBand x={18} y={75} width={84} height={9.5} color={ribbonColor} uid={`${uid}-mt`} horizontal />
              <SatinBow x={60} y={79.5} color={ribbonColor} scale={0.9} uid={`${uid}-mt`} />
            </>
          )}
        </g>
      )}

      {/* 7. Assorted Praline Heart Box */}
      {style === "praline-box" && (
        <g>
          <defs>
            <linearGradient id={`${uid}-hbox`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#a33750" />
              <stop offset="55%" stopColor="#721d32" />
              <stop offset="100%" stopColor="#460d1c" />
            </linearGradient>
          </defs>
          <path d="M60 103 C18 79 14 45 31 31 C43 21 55 27 60 37 C65 27 77 21 89 31 C106 45 102 79 60 103 Z" fill="rgba(64,18,28,0.14)" />
          <path d="M60 100 C18 76 14 42 31 28 C43 18 55 24 60 34 C65 24 77 18 89 28 C106 42 102 76 60 100 Z" fill={`url(#${uid}-hbox)`} />
          <path d="M60 93 C24 72 21 44 35 33 C44 25 55 30 60 39 C65 30 76 25 85 33 C99 44 96 72 60 93 Z" fill="#fff4ea" />
          {[
            [43, 46, "dark"], [77, 46, "berry"],
            [38, 63, "white"], [60, 56, "gold"], [82, 63, "dark"],
            [50, 74, "pistachio"], [70, 74, "white"],
          ].map(([bx, by, kind], i) => (
            <g key={i} transform={`translate(${bx} ${by})`}>
              <circle r="8.2" fill="#472219" opacity="0.22" cy="1.2" />
              <circle
                r="7.6"
                fill={
                  kind === "white"
                    ? "#f8eee0"
                    : kind === "berry"
                      ? "#d86b82"
                      : kind === "pistachio"
                        ? "#8fb07a"
                        : kind === "gold"
                          ? `url(#${uid}-goldfoil)`
                          : `url(#${uid}-darkbon)`
                }
              />
              <path
                d="M-4.5 -2 Q0 -5 4.5 -1 M-4.5 2 Q0 -1 4.5 3"
                fill="none"
                stroke={kind === "white" ? "#8b533c" : "#fff4e2"}
                strokeOpacity="0.68"
                strokeWidth="1.05"
                strokeLinecap="round"
              />
              <ellipse cx="-2.4" cy="-3" rx="2" ry="1.1" transform="rotate(-24 -2.4 -3)" fill="#ffffff" opacity="0.48" />
            </g>
          ))}
          {hasRibbon && (
            <g className="choc-peek-layer">
              <SatinBow x={60} y={32} color={ribbonColor} scale={0.96} uid={`${uid}-pb`} />
            </g>
          )}
        </g>
      )}

      {/* 8. Strawberry Biscuit Sticks */}
      {style === "berry-sticks" && (
        <g>
          <defs>
            <linearGradient id={`${uid}-pbox`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffedf2" />
              <stop offset="55%" stopColor="#f4b7c7" />
              <stop offset="100%" stopColor="#db879f" />
            </linearGradient>
          </defs>
          <g className="choc-peek-layer">
            {[[42, -11], [50, -5], [59, 0], [68, 6], [76, 13]].map(([sx, rot], i) => (
              <g key={i} transform={`translate(${sx} 44) rotate(${rot})`}>
                <rect x="-2.2" y="2" width="4.4" height="32" rx="2" fill="#dfb074" />
                <rect x="-3.1" y="-28" width="6.2" height="36" rx="3.1" fill="#f39ab2" />
                <line x1="-1.2" y1="-24" x2="-1.2" y2="3" stroke="#ffffff" strokeOpacity="0.54" strokeWidth="1.2" strokeLinecap="round" />
                <circle cx="1.2" cy="-18" r="0.9" fill="#d14b6a" />
                <circle cx="-0.5" cy="-9" r="0.85" fill="#d14b6a" />
                <circle cx="1" cy="-2" r="0.8" fill="#d14b6a" />
              </g>
            ))}
          </g>
          <rect x="29" y="45" width="64" height="58" rx="4" fill="rgba(72,24,38,0.12)" />
          <rect x="28" y="42" width="64" height="58" rx="4" fill={`url(#${uid}-pbox)`} />
          <rect x="28" y="42" width="64" height="12" rx="3" fill="#e56d8c" opacity="0.88" />
          <g transform="translate(60 76)">
            <circle r="13.5" fill="#fffaf9" opacity="0.92" />
            <path d="M0 -8 C6 -8 8 -1 0 8 C-8 -1 -6 -8 0 -8 Z" fill="#d93855" />
            <path d="M-4.5 -7.5 L0 -5 L4.5 -7.5 L2 -10.5 L0 -8.5 L-2 -10.5 Z" fill="#5b9162" />
            <circle cx="-2" cy="-2" r="0.7" fill="#ffe6b0" />
            <circle cx="2" cy="-1" r="0.7" fill="#ffe6b0" />
            <circle cx="0" cy="2.5" r="0.7" fill="#ffe6b0" />
          </g>
          <path d="M34 43 L52 43 L40 99 L29 99 Z" fill={`url(#${uid}-sheen)`} className="choc-foil-shimmer" />
          {hasRibbon && (
            <>
              <SatinBand x={28} y={54} width={64} height={8} color={ribbonColor} uid={`${uid}-bsk`} horizontal />
              <SatinBow x={60} y={58} color={ribbonColor} scale={0.84} uid={`${uid}-bsk`} />
            </>
          )}
        </g>
      )}

      {/* 9. Dark Sea-Salt Artisan Bar */}
      {style === "sea-salt-dark" && (
        <g transform="rotate(-6 60 60)">
          <defs>
            <linearGradient id={`${uid}-obs`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#46373b" />
              <stop offset="52%" stopColor="#291e22" />
              <stop offset="100%" stopColor="#160f12" />
            </linearGradient>
          </defs>
          <rect x="21" y="48" width="80" height="55" rx="4" fill="rgba(26,14,18,0.18)" />
          {/* Peeking 72% dark tempered chocolate studded with sparkling flaky sea salt */}
          <g className="choc-peek-layer">
            <rect x="25" y="16" width="70" height="44" rx="4" fill="#321812" />
            {[0, 1, 2].map((col) => (
              <g key={col} transform={`translate(${30 + col * 20.5} 21)`}>
                <rect width="18" height="23" rx="2.5" fill="#462219" />
                <rect x="2.5" y="2.5" width="13" height="18" rx="1.5" fill="#331711" />
                <line x1="3.5" y1="4.2" x2="14.5" y2="4.2" stroke="#8c5a48" strokeOpacity="0.55" strokeWidth="0.9" />
                {/* Glistening flaky pyramid sea-salt crystals */}
                <polygon points="6,9 8,8 8.5,10 6.2,10.6" fill="#fffdf9" opacity="0.9" />
                <polygon points="12,14 14,13.2 14.3,15.2 12.2,15.6" fill="#f7f3ed" opacity="0.82" />
                <circle cx="9.5" cy="17" r="0.85" fill="#ffffff" opacity="0.72" />
              </g>
            ))}
          </g>
          {/* Matte obsidian craft sleeve with champagne gold embossed wave & border */}
          <path d="M22 44 L98 44 L98 52 L22 52 Z" fill={`url(#${uid}-goldtray)`} />
          <rect x="20" y="47" width="80" height="55" rx="4" fill={`url(#${uid}-obs)`} />
          <rect x="25" y="53" width="70" height="43" rx="2.5" fill="none" stroke="#e2bd6a" strokeOpacity="0.72" strokeWidth="1.1" />
          <path d="M32 76 Q46 69 60 76 T88 76" fill="none" stroke="#ebd08a" strokeOpacity="0.7" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="48" cy="66" r="1.4" fill="#fff8e8" opacity="0.8" />
          <circle cx="62" cy="63" r="1.8" fill="#fff8e8" opacity="0.9" />
          <circle cx="72" cy="68" r="1.2" fill="#fff8e8" opacity="0.75" />
          <path d="M30 48 L52 48 L36 101 L22 101 Z" fill={`url(#${uid}-sheen)`} className="choc-foil-shimmer" />
          {hasRibbon && (
            <>
              <SatinBand x={55} y={47} width={10} height={55} color={ribbonColor} uid={`${uid}-ssd`} />
              <SatinBow x={60} y={51} color={ribbonColor} scale={0.9} uid={`${uid}-ssd`} />
            </>
          )}
        </g>
      )}

      {/* 10. White Chocolate Berry Bark Box */}
      {style === "white-berry-bark" && (
        <g>
          <defs>
            <linearGradient id={`${uid}-wbark`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fffef9" />
              <stop offset="60%" stopColor="#f5e9d5" />
              <stop offset="100%" stopColor="#decbb0" />
            </linearGradient>
          </defs>
          <rect x="19" y="29" width="84" height="70" rx="6" fill="rgba(72,40,46,0.12)" />
          <rect x="18" y="26" width="84" height="70" rx="6" fill="#fcf7ef" stroke="#d8c5b4" strokeWidth="1.2" />
          <rect x="23" y="31" width="74" height="60" rx="4" fill="#eadbc9" />
          {/* Sculpted hand-broken artisan white-chocolate bark shards */}
          <g className="choc-peek-layer">
            <path d="M27 36 L60 34 L64 62 L30 66 Z" fill={`url(#${uid}-wbark)`} stroke="#d4c0a5" strokeWidth="0.7" />
            <path d="M62 35 L93 38 L91 68 L61 63 Z" fill={`url(#${uid}-wbark)`} stroke="#d4c0a5" strokeWidth="0.7" />
            <path d="M31 66 L76 62 L89 88 L29 88 Z" fill={`url(#${uid}-wbark)`} stroke="#d4c0a5" strokeWidth="0.7" />
            {/* Ruby raspberry swirl marbling */}
            <path d="M34 44 Q48 40 56 54 M68 46 Q80 42 86 58 M40 76 Q58 68 74 82" fill="none" stroke="#d85b78" strokeOpacity="0.48" strokeWidth="2.2" strokeLinecap="round" />
            {/* Freeze-dried ruby raspberries & emerald pistachio bits */}
            {[[38, 46], [52, 52], [75, 44], [83, 56], [46, 75], [66, 72], [74, 82]].map(([rx, ry], i) => (
              <circle key={`rb-${i}`} cx={rx} cy={ry} r={i % 2 === 0 ? 3.2 : 2.5} fill="#c82948" />
            ))}
            {[[46, 41], [68, 56], [84, 46], [38, 82], [58, 80], [78, 74]].map(([px, py], i) => (
              <ellipse key={`ps-${i}`} cx={px} cy={py} rx="2.8" ry="1.8" transform={`rotate(${i * 35} ${px} ${py})`} fill="#7ca45e" />
            ))}
          </g>
          {hasRibbon && (
            <>
              <SatinBand x={18} y={76} width={84} height={9.5} color={ribbonColor} uid={`${uid}-wb`} horizontal />
              <SatinBow x={60} y={80.5} color={ribbonColor} scale={0.9} uid={`${uid}-wb`} />
            </>
          )}
        </g>
      )}

      {/* 11. Belgian Seashell Pralines */}
      {style === "belgian-seashells" && (
        <g>
          <defs>
            <linearGradient id={`${uid}-marble`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fff3e2" />
              <stop offset="38%" stopColor="#b07550" />
              <stop offset="68%" stopColor="#f2dcc2" />
              <stop offset="100%" stopColor="#5b311f" />
            </linearGradient>
          </defs>
          <rect x="17" y="29" width="88" height="69" rx="6" fill="rgba(64,34,26,0.14)" />
          <rect x="16" y="26" width="88" height="69" rx="6" fill="#f9f2e6" stroke="#d5be9e" strokeWidth="1.2" />
          <rect x="21" y="31" width="78" height="59" rx="4" fill="#d8b682" opacity="0.45" />
          {/* 6 Marbled Belgian chocolate sculpted seashells */}
          <g className="choc-peek-layer">
            {[
              [37, 46, "scallop"], [60, 46, "spiral"], [83, 46, "scallop"],
              [37, 73, "spiral"], [60, 73, "star"], [83, 73, "scallop"],
            ].map(([sx, sy, shape], i) => (
              <g key={i} transform={`translate(${sx} ${sy})`}>
                <ellipse cy="1.8" rx="9.5" ry="7.8" fill="rgba(54,24,18,0.18)" />
                {shape === "scallop" && (
                  <>
                    <path d="M0 9 C-9 8 -11 -2 -6 -7 C-2 -10 2 -10 6 -7 C11 -2 9 8 0 9 Z" fill={`url(#${uid}-marble)`} />
                    <path d="M0 8 L-5 -5 M0 8 L0 -7 M0 8 L5 -5" stroke="#4f2718" strokeOpacity="0.45" strokeWidth="0.9" strokeLinecap="round" />
                  </>
                )}
                {shape === "spiral" && (
                  <>
                    <path d="M-9 5 C-8 -6 3 -10 9 -4 C11 2 4 9 -3 8 Z" fill={`url(#${uid}-marble)`} />
                    <path d="M-5 3 Q0 -4 5 -1 M-2 5 Q3 1 6 3" stroke="#fff4e4" strokeOpacity="0.55" strokeWidth="1" fill="none" strokeLinecap="round" />
                  </>
                )}
                {shape === "star" && (
                  <polygon points="0,-9 2.6,-2.5 9,-2 4,2 5.8,8.5 0,4.8 -5.8,8.5 -4,2 -9,-2 -2.6,-2.5" fill={`url(#${uid}-marble)`} />
                )}
              </g>
            ))}
          </g>
          {hasRibbon && (
            <>
              <SatinBand x={55} y={26} width={10} height={69} color={ribbonColor} uid={`${uid}-bsl`} />
              <SatinBow x={60} y={29} color={ribbonColor} scale={0.92} uid={`${uid}-bsl`} />
            </>
          )}
        </g>
      )}

      {/* 12. Mint Dark Chocolate Thins */}
      {style === "mint-thins" && (
        <g>
          <defs>
            <linearGradient id={`${uid}-mintbox`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#356950" />
              <stop offset="56%" stopColor="#1f4634" />
              <stop offset="100%" stopColor="#112b1f" />
            </linearGradient>
          </defs>
          {/* Fanned crisp dark-chocolate thins peeking out of slim dark-green envelopes */}
          <g className="choc-peek-layer">
            {[[-14, 44], [-5, 52], [4, 60], [13, 68]].map(([rot, tx], i) => (
              <g key={i} transform={`translate(${tx} 46) rotate(${rot})`}>
                <rect x="-11" y="-26" width="22" height="32" rx="2" fill="#234d3a" stroke="#d9be76" strokeWidth="0.65" />
                <rect x="-8.5" y="-29" width="17" height="20" rx="1.5" fill="#3a1c14" />
                <line x1="-6" y1="-26" x2="6" y2="-26" stroke="#855240" strokeOpacity="0.55" strokeWidth="0.9" />
              </g>
            ))}
          </g>
          <rect x="23" y="47" width="76" height="54" rx="4" fill="rgba(18,40,28,0.16)" />
          <rect x="22" y="44" width="76" height="54" rx="4" fill={`url(#${uid}-mintbox)`} />
          <rect x="27" y="49" width="66" height="44" rx="2.5" fill="none" stroke="#e2c374" strokeOpacity="0.72" strokeWidth="1.1" />
          {/* Delicate mint leaf crest in champagne gold */}
          <g transform="translate(60 72)">
            <path d="M0 7 C-7 3 -9 -4 -2 -8 C4 -4 3 3 0 7 Z" fill="#8bc9a4" opacity="0.88" />
            <path d="M1 7 C8 4 10 -2 5 -7 C-1 -3 -1 3 1 7 Z" fill="#63a681" opacity="0.88" />
            <line x1="0" y1="7" x2="-2" y2="-5" stroke="#fff9eb" strokeOpacity="0.6" strokeWidth="0.8" />
          </g>
          <path d="M30 45 L49 45 L35 97 L23 97 Z" fill={`url(#${uid}-sheen)`} className="choc-foil-shimmer" />
          {hasRibbon && (
            <>
              <SatinBand x={22} y={54} width={76} height={8.5} color={ribbonColor} uid={`${uid}-mth`} horizontal />
              <SatinBow x={60} y={58} color={ribbonColor} scale={0.86} uid={`${uid}-mth`} />
            </>
          )}
        </g>
      )}
    </svg>
  );
}
