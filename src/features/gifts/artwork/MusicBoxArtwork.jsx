import React, { useId } from "react";

const DESIGNS = {
  walnut: {
    top: "#8f5c3e",
    front: "#663c24",
    side: "#442414",
    liner: "#661d30",
    lidInner: "#f5ebdc",
    trim: "#e0b55e",
    metal: "#e8bf68",
    glass: false,
  },
  "ivory-porcelain": {
    top: "#fffcf7",
    front: "#eee3d5",
    side: "#cbbba7",
    liner: "#ebd0d8",
    lidInner: "#ffffff",
    trim: "#cfa04d",
    metal: "#e5be6e",
    glass: false,
  },
  "brass-filigree": {
    top: "#e2bc6d",
    front: "#b88a38",
    side: "#825c1b",
    liner: "#4b1c28",
    lidInner: "#faf0d8",
    trim: "#fff0b8",
    metal: "#f6d784",
    glass: false,
  },
  "frosted-crystal": {
    top: "#f0f5f7",
    front: "#dde7ec",
    side: "#bac8cf",
    liner: "#f5f1ec",
    lidInner: "#ffffff",
    trim: "#cca35a",
    metal: "#e7c375",
    glass: true,
  },
  "midnight-enamel": {
    top: "#34496e",
    front: "#1f304f",
    side: "#131e34",
    liner: "#361c2e",
    lidInner: "#1a2842",
    trim: "#ebd086",
    metal: "#f0d690",
    glass: false,
  },
  "rose-carousel": {
    top: "#f7d4dc",
    front: "#e0a9b6",
    side: "#b97f8e",
    liner: "#fff4f7",
    lidInner: "#fff9fb",
    trim: "#e3bc68",
    metal: "#ecc878",
    glass: false,
  },
  "sakura-wood": {
    top: "#e3b9aa",
    front: "#c89585",
    side: "#9e6d5f",
    liner: "#f4dae0",
    lidInner: "#fdf4f0",
    trim: "#e5be72",
    metal: "#e8c276",
    glass: false,
  },
  "victorian-velvet": {
    top: "#7c2c46",
    front: "#5c1d33",
    side: "#3b1020",
    liner: "#3a1020",
    lidInner: "#efe8ec",
    trim: "#e6c06d",
    metal: "#ecc878",
    glass: false,
  },
  "pearl-shell": {
    top: "#f5eff6",
    front: "#e5dce8",
    side: "#bfb5c7",
    liner: "#f7eef2",
    lidInner: "#fffdff",
    trim: "#d4b46c",
    metal: "#e6c87e",
    glass: false,
  },
  "emerald-conservatory": {
    top: "#2f6b55",
    front: "#1e4e3d",
    side: "#123328",
    liner: "#173c2e",
    lidInner: "#eef5f0",
    trim: "#e4be67",
    metal: "#ecc878",
    glass: false,
  },
};

/**
 * Artistic 3D open-lid Music Box supporting 10 collectible finishes with crisp vector
 * material textures (wood grain, beveled crystal refraction, porcelain gloss, tufted velvet,
 * opalescent mother-of-pearl, emerald conservatory archwork), velvet cavity depth,
 * 10-tine steel comb, rotating pinned brass cylinder, and synced side wind-up key.
 */
export function MusicBoxArtwork({
  config,
  className = "gift-3d-svg",
  interactive = false,
  playing = false,
}) {
  const uid = useId();
  const designKey = config.design || "walnut";
  const d = DESIGNS[designKey] || DESIGNS.walnut;
  const isGlass = d.glass;
  const isMidnight = designKey === "midnight-enamel";
  const isWalnut = designKey === "walnut";
  const isPorcelain = designKey === "ivory-porcelain";
  const isBrass = designKey === "brass-filigree";
  const isCarousel = designKey === "rose-carousel";
  const isSakura = designKey === "sakura-wood";
  const isVelvet = designKey === "victorian-velvet";
  const isPearl = designKey === "pearl-shell";
  const isEmerald = designKey === "emerald-conservatory";

  return (
    <svg
      viewBox="0 0 120 120"
      shapeRendering="geometricPrecision"
      className={`${className} gift-musicbox-svg${interactive ? " is-interactive" : ""}${playing ? " is-playing" : ""}`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`${uid}-tblsh`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#3b1b24" stopOpacity="0.24" />
          <stop offset="70%" stopColor="#3b1b24" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#3b1b24" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-front`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={d.top} stopOpacity={isGlass ? 0.54 : 1} />
          <stop offset="100%" stopColor={d.front} stopOpacity={isGlass ? 0.44 : 1} />
        </linearGradient>
        <linearGradient id={`${uid}-velvet`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#1b0a10" stopOpacity="0.45" />
          <stop offset="40%" stopColor={d.liner} stopOpacity="1" />
          <stop offset="100%" stopColor={d.liner} stopOpacity="1" />
        </linearGradient>
        <linearGradient id={`${uid}-gold`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fff5cc" />
          <stop offset="48%" stopColor={d.metal} />
          <stop offset="100%" stopColor="#8a5e18" />
        </linearGradient>
        <linearGradient id={`${uid}-cyl`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fff3c4" />
          <stop offset="35%" stopColor="#dfa948" />
          <stop offset="76%" stopColor="#a67422" />
          <stop offset="100%" stopColor="#6e4712" />
        </linearGradient>
        <linearGradient id={`${uid}-opal`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fff4f9" />
          <stop offset="33%" stopColor="#e5f2f7" />
          <stop offset="66%" stopColor="#f8eefb" />
          <stop offset="100%" stopColor="#f2e6d8" />
        </linearGradient>
        <linearGradient id={`${uid}-mirror`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="42%" stopColor="#e7e1ea" />
          <stop offset="65%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#d4ccd9" />
        </linearGradient>
      </defs>

      {/* Pure-vector radial cabinet contact shadow */}
      <ellipse cx="56" cy="103" rx="43" ry="6.8" fill={`url(#${uid}-tblsh)`} />

      {/* Open beveled lid */}
      <g>
        <path
          d="M20 53 L31 19 L90 19 L82 53 Z"
          fill={isPearl ? `url(#${uid}-opal)` : d.top}
          fillOpacity={isGlass ? 0.46 : 1}
          stroke={d.side}
          strokeOpacity="0.45"
          strokeWidth="0.9"
        />
        <path
          d="M27 49 L36 25 L83 25 L76 49 Z"
          fill={isVelvet ? `url(#${uid}-mirror)` : isPearl ? `url(#${uid}-opal)` : d.lidInner}
          fillOpacity={isGlass ? 0.58 : 1}
          stroke={d.trim}
          strokeWidth="1.05"
        />

        {/* Lid interior inlay craftsmanship */}
        {isMidnight && (
          <g stroke={d.trim} fill="none" strokeWidth="1" opacity="0.92">
            <path d="M51 31 A6.5 6.5 0 1 0 58 41 A4.8 4.8 0 1 1 51 31 Z" fill={d.trim} />
            <circle cx="64" cy="31" r="1.2" fill={d.trim} />
            <circle cx="70" cy="36" r="0.9" fill={d.trim} />
            <circle cx="63" cy="41" r="0.9" fill={d.trim} />
            <path d="M64 31 L70 36 L63 41" strokeOpacity="0.48" strokeWidth="0.7" />
          </g>
        )}
        {(isPorcelain || isCarousel) && (
          <g stroke={d.trim} fill="none" strokeWidth="1" opacity="0.9">
            <path d="M40 42 C46 33 56 31 66 35 C70 37 72 40 70 43" strokeLinecap="round" />
            <circle cx="53" cy="35" r="2.5" fill="#eaadb9" stroke={d.trim} />
            <circle cx="61" cy="34" r="1.9" fill="#f8e3a8" stroke={d.trim} />
          </g>
        )}
        {isSakura && (
          <g transform="translate(57 37)">
            {[0, 72, 144, 216, 288].map((deg) => (
              <ellipse
                key={deg}
                cx="0"
                cy="-4.5"
                rx="2.3"
                ry="4"
                transform={`rotate(${deg})`}
                fill="#f7c4d0"
              />
            ))}
            <circle r="1.8" fill="#e5b75a" />
          </g>
        )}
        {isVelvet && (
          /* Beveled vanity mirror glint + pearl inner border */
          <g>
            <path d="M39 27 L48 27 L38 47 L31 47 Z" fill="#ffffff" opacity="0.58" />
            <path d="M53 27 L58 27 L48 47 L44 47 Z" fill="#ffffff" opacity="0.34" />
          </g>
        )}
        {isPearl && (
          /* Scalloped opalescent shell medallion inside lid */
          <g stroke={d.trim} strokeWidth="0.9" fill="none">
            <path d="M57 44 C49 43 46 34 51 30 C54 27 60 27 63 30 C68 34 65 43 57 44 Z" fill="#fff7fb" />
            <path d="M57 43 L52 32 M57 43 L57 30 M57 43 L62 32" strokeOpacity="0.55" strokeWidth="0.7" />
          </g>
        )}
        {isEmerald && (
          /* Gilded botanical conservatory arch motif inside lid */
          <g stroke={d.trim} strokeWidth="0.95" fill="none" opacity="0.92">
            <path d="M44 46 V35 C44 29 51 27 57 27 C63 27 70 29 70 35 V46" />
            <path d="M57 27 V46 M44 37 H70" strokeOpacity="0.55" strokeWidth="0.7" />
            <circle cx="57" cy="34" r="2.2" fill="#2f6b55" />
          </g>
        )}
        {(isWalnut || isBrass || isGlass) && (
          <g stroke={isGlass ? "#8a6840" : "#8b5c3c"} fill="none" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
            <path d="M52 43 V31 L65 29 V41" />
            <circle cx="50" cy="43.5" r="2.3" fill={isGlass ? "#8a6840" : "#8b5c3c"} stroke="none" />
            <circle cx="63" cy="41.5" r="2.3" fill={isGlass ? "#8a6840" : "#8b5c3c"} stroke="none" />
          </g>
        )}

        {/* Brass lid hinges */}
        <rect x="33" y="48.5" width="7" height="3.2" rx="1" fill={`url(#${uid}-gold)`} />
        <rect x="68" y="48.5" width="7" height="3.2" rx="1" fill={`url(#${uid}-gold)`} />

        {/* Recessed plush velvet cavity with deep top shadow */}
        <path d="M17 56 L29 48 L91 48 L82 58 Z" fill={`url(#${uid}-velvet)`} />

        {/* Detailed clockwork gear + pinned brass cylinder + 10-tine steel comb */}
        <g>
          <g transform="translate(35 53)">
            <g className="mb-gear-spin" style={{ transformOrigin: "0px 0px" }}>
              <circle r="5.5" fill={`url(#${uid}-gold)`} />
              {[0, 45, 90, 135].map((deg) => (
                <line key={deg} x1="-6.8" y1="0" x2="6.8" y2="0" transform={`rotate(${deg})`} stroke="#8d621e" strokeWidth="1.15" />
              ))}
              <circle r="2" fill="#5b3b15" />
            </g>
          </g>

          <rect x="43" y="49.2" width="32" height="8.2" rx="3.2" fill={`url(#${uid}-cyl)`} />
          <line x1="45" y1="51.2" x2="73" y2="51.2" stroke="#fff8d8" strokeOpacity="0.6" strokeWidth="0.9" strokeLinecap="round" />
          <g className="mb-pins-scroll" fill="#4f2f0d">
            <circle cx="47.5" cy="52" r="0.8" />
            <circle cx="51.5" cy="55" r="0.8" />
            <circle cx="55.5" cy="52.4" r="0.8" />
            <circle cx="59.5" cy="55.2" r="0.8" />
            <circle cx="63.5" cy="52" r="0.8" />
            <circle cx="67.5" cy="54.6" r="0.8" />
            <circle cx="71" cy="52.2" r="0.8" />
            <circle cx="53.5" cy="53.4" r="0.7" />
            <circle cx="61.5" cy="51.5" r="0.7" />
          </g>
          {/* 10 graduated gleaming steel comb teeth */}
          {[45, 48, 51, 54, 57, 60, 63, 66, 69, 72].map((tx, idx) => (
            <line
              key={tx}
              x1={tx}
              y1="57.4"
              x2={tx}
              y2={59.5 + (idx < 4 ? 0.9 : 0.3)}
              stroke="#dbe0e8"
              strokeWidth="1.05"
              strokeLinecap="round"
            />
          ))}
        </g>

        {/* Crystal Glass transparent inner clockwork */}
        {isGlass && (
          <g opacity="0.88">
            <rect x="24" y="64" width="52" height="24" rx="3" fill="#f3eee6" stroke="#c7b9aa" strokeWidth="0.8" />
            <g transform="translate(39 76)">
              <g className="mb-gear-spin" style={{ transformOrigin: "0px 0px" }}>
                <circle r="7" fill={`url(#${uid}-gold)`} />
                {[0, 45, 90, 135].map((deg) => (
                  <line key={deg} x1="-8" y1="0" x2="8" y2="0" transform={`rotate(${deg})`} stroke="#8d621e" strokeWidth="1" />
                ))}
                <circle r="2.6" fill="#f3eee6" />
              </g>
            </g>
            <rect x="50" y="71" width="22" height="10" rx="3" fill={`url(#${uid}-cyl)`} />
          </g>
        )}

        {/* Front & Right 3D perspective cabinet walls */}
        <path
          d="M17 56 L82 56 L82 95 Q82 99 78 99 L21 99 Q17 99 17 95 Z"
          fill={isPearl ? `url(#${uid}-opal)` : `url(#${uid}-front)`}
        />
        <path d="M82 56 L92 49 L92 87 L82 97 Z" fill={d.side} fillOpacity={isGlass ? 0.56 : 1} />
        <line x1="18" y1="56.6" x2="81" y2="56.6" stroke="#ffffff" strokeOpacity="0.4" strokeWidth="1" />

        {/* Material-specific cabinet craftsmanship */}
        {(isWalnut || isSakura) && (
          <g stroke={isSakura ? "#9c6659" : "#3b1c0e"} strokeOpacity="0.34" strokeWidth="0.9" fill="none">
            <path d="M21 64 Q48 61.5 78 65" />
            <path d="M21 73 Q52 76 78 72" />
            <path d="M21 82 Q44 80 78 83" />
            <path d="M21 91 Q50 89 78 92" />
          </g>
        )}
        {isPorcelain && (
          /* Porcelain gloss highlight band */
          <path d="M22 57 L34 57 L24 98 L18 98 Z" fill="#ffffff" opacity="0.44" />
        )}
        {isCarousel && (
          <g>
            <path d="M17 56 Q23 64 30 56 Q36 64 43 56 Q49.5 64 56 56 Q62.5 64 69 56 Q75.5 64 82 56" fill="#fff5f7" stroke={d.trim} strokeWidth="0.9" />
            {[23.5, 36.5, 49.5, 62.5, 75.5].map((px, i) => (
              <circle key={i} cx={px} cy="60.5" r="1.4" fill={d.trim} />
            ))}
          </g>
        )}
        {isGlass && (
          <path d="M23 58 L38 58 L24 96 L19 96 Z M46 58 L54 58 L40 96 L32 96 Z" fill="#ffffff" opacity="0.52" />
        )}
        {isBrass && (
          <g fill="none" stroke={d.trim} strokeWidth="1.15" opacity="0.88">
            <rect x="24" y="63" width="51" height="28" rx="3" />
            <path d="M27 67 Q32 67 32 72 M72 67 Q67 67 67 72 M27 87 Q32 87 32 82 M72 87 Q67 87 67 82" />
          </g>
        )}
        {isVelvet && (
          /* Tufted Victorian velvet diamond quilting + gilded baroque corner clasps */
          <g>
            <g stroke="#3a0d1d" strokeOpacity="0.42" strokeWidth="0.85" fill="none">
              <path d="M20 68 L36 58 L52 68 L68 58 L80 68" />
              <path d="M20 82 L36 72 L52 82 L68 72 L80 82" />
              <path d="M20 68 L36 78 L52 68 L68 78 L80 68" />
              <path d="M20 82 L36 92 L52 82 L68 92 L80 82" />
            </g>
            {[[36, 72], [68, 72], [36, 86], [68, 86]].map(([tx, ty], i) => (
              <circle key={i} cx={tx} cy={ty} r="1.2" fill={d.trim} opacity="0.85" />
            ))}
            {/* Ornate gilded brass corner brackets */}
            <path d="M18 63 V57 H24 M75 57 H81 V63 M18 92 V98 H24 M75 98 H81 V92" fill="none" stroke={`url(#${uid}-gold)`} strokeWidth="2.2" strokeLinecap="round" />
          </g>
        )}
        {isPearl && (
          /* Opalescent Mother-of-Pearl inlaid tile panels */
          <g>
            <rect x="23" y="63" width="16" height="28" rx="1.5" fill="#fff7fb" fillOpacity="0.68" stroke={d.trim} strokeWidth="0.8" />
            <rect x="41.5" y="63" width="16" height="28" rx="1.5" fill="#ebf6f9" fillOpacity="0.68" stroke={d.trim} strokeWidth="0.8" />
            <rect x="60" y="63" width="16" height="28" rx="1.5" fill="#f9f2fc" fillOpacity="0.68" stroke={d.trim} strokeWidth="0.8" />
            <path d="M25 65 L37 89 M43 65 L55 89 M62 65 L74 89" stroke="#ffffff" strokeOpacity="0.58" strokeWidth="1.2" />
          </g>
        )}
        {isEmerald && (
          /* Gilded Conservatory glasshouse arch latticework */
          <g fill="none" stroke={d.trim} strokeWidth="1.05" opacity="0.88">
            <rect x="23" y="62" width="53" height="30" rx="2.5" />
            <path d="M27 92 V74 C27 67 34 65 38 65 C42 65 49 67 49 74 V92" />
            <path d="M50 92 V74 C50 67 57 65 61 65 C65 65 72 67 72 74 V92" />
            <circle cx="38" cy="72" r="1.4" fill={d.trim} />
            <circle cx="61" cy="72" r="1.4" fill={d.trim} />
          </g>
        )}
        {!isBrass && !isGlass && !isCarousel && !isVelvet && !isPearl && !isEmerald && (
          <rect x="25" y="64" width="49" height="26" rx="2.5" fill="none" stroke={d.trim} strokeWidth="1" opacity="0.82" />
        )}

        {/* Clasp or keyhole */}
        {isPorcelain || isCarousel || isPearl ? (
          <g>
            <circle cx="49.5" cy="77" r="4.3" fill="#fffdf9" stroke={d.trim} strokeWidth="1.1" />
            <circle cx="48.3" cy="75.8" r="1.25" fill="#ffffff" />
          </g>
        ) : (
          <g>
            <circle cx="49.5" cy="75" r="3" fill={`url(#${uid}-gold)`} />
            <path d="M48.4 77.8 L47.6 83 H51.4 L50.6 77.8 Z" fill={`url(#${uid}-gold)`} />
          </g>
        )}

        {/* Sculpted brass side wind-up key (turns in sync with melody playback) */}
        <g transform="translate(92 71)">
          <path d="M0 0 H10" stroke="#966a24" strokeWidth="2.4" strokeLinecap="round" />
          <g transform="translate(13 0)">
            <g className="mb-key-turn" style={{ transformOrigin: "0px 0px" }}>
              <ellipse cx="0" cy="-4.6" rx="4.7" ry="3.5" fill={`url(#${uid}-gold)`} />
              <ellipse cx="0" cy="4.6" rx="4.7" ry="3.5" fill={`url(#${uid}-gold)`} />
              <circle r="1.8" fill="#6b4714" />
            </g>
          </g>
        </g>

        {/* Delicate floating musical notes when playing */}
        {playing && (
          <g className="mb-notes-float">
            <g transform="translate(64 25)">
              <path d="M0 6 V-2 L7 -4 V4" fill="none" stroke={d.trim} strokeWidth="1.35" strokeLinecap="round" />
              <circle cx="-1.5" cy="6.5" r="2.1" fill={d.trim} />
              <circle cx="5.5" cy="4.5" r="2.1" fill={d.trim} />
            </g>
          </g>
        )}
      </g>
    </svg>
  );
}
