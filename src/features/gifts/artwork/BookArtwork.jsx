import React, { useCallback, useEffect, useId, useRef, useState } from "react";

const PAPER_BG_HEX = {
  blank: "#fffcf5",
  ruled: "#fffcf5",
  "dot-grid": "#fffcf5",
  "deckle-cream": "#fbf1df",
  "floral-watermark": "#fffbf6",
  "graph-linen": "#fcf9f2",
  "antique-letterpress": "#f6ead6",
  "blush-margin": "#fffaf7",
};

const COVER_TONES = {
  parchment: { hi: "#f3e6d3", lo: "#cdb99e", spine: "#a69074", foil: "#734230", endpaper: "#faf3e8", ribbon: "#8c2c42" },
  claret: { hi: "#91344a", lo: "#541827", spine: "#380d18", foil: "#ebd086", endpaper: "#f5e6e0", ribbon: "#a82d46" },
  forest: { hi: "#4a7060", lo: "#2a473c", spine: "#1b3028", foil: "#e8c87d", endpaper: "#e6efe8", ribbon: "#cfa350" },
  rose: { hi: "#dca3ac", lo: "#ab6d78", spine: "#854c57", foil: "#fff6e8", endpaper: "#faedf0", ribbon: "#782438" },
  midnight: { hi: "#3e5378", lo: "#23324f", spine: "#152036", foil: "#ebd086", endpaper: "#e6ebf4", ribbon: "#cfa454" },
  sage: { hi: "#b2c6b4", lo: "#7f9982", spine: "#5c7560", foil: "#fff8ec", endpaper: "#edf3ed", ribbon: "#683042" },
  terracotta: { hi: "#d17e64", lo: "#9c4b34", spine: "#733221", foil: "#f7dfb2", endpaper: "#f7ebe5", ribbon: "#6e2534" },
  caramel: { hi: "#c48a5c", lo: "#8c5630", spine: "#63381c", foil: "#f8e2b0", endpaper: "#f6ece1", ribbon: "#872a3e" },
  lavender: { hi: "#c8b6da", lo: "#957fae", spine: "#6f5b87", foil: "#fff7ec", endpaper: "#f2edf7", ribbon: "#78314b" },
  champagne: { hi: "#e6d4b7", lo: "#bfa784", spine: "#99805e", foil: "#69452e", endpaper: "#faf4ea", ribbon: "#8f2f45" },
  espresso: { hi: "#6e4738", lo: "#45291e", spine: "#2d1810", foil: "#e6bf72", endpaper: "#f1e7de", ribbon: "#9a3347" },
  slate: { hi: "#748ca6", lo: "#485e78", spine: "#314359", foil: "#f2dfa6", endpaper: "#ebf0f5", ribbon: "#b84b61" },
};

function CoverOrnamentG({ binding, foil, ribbon = "#a82d46" }) {
  if (binding === "pressed-flower") {
    return (
      <g fill="none" stroke={foil} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="6" y="6" width="48" height="64" rx="2" strokeOpacity="0.64" />
        <rect x="9" y="9" width="42" height="58" rx="1" strokeOpacity="0.3" strokeWidth="0.7" />
        <path d="M29 57 C29 41 31 28 36 17" />
        <path d="M30 43 C22 41 19 35 24 32 C29 31 31 37 30 43 Z" fill={foil} fillOpacity="0.2" />
        <path d="M32 33 C40 33 43 27 38 24 C34 24 31 28 32 33 Z" fill={foil} fillOpacity="0.2" />
        <path d="M29 51 C24 50 22 46 25 44 C28 44 29 47 29 51 Z" fill={foil} fillOpacity="0.16" />
        <circle cx="36" cy="17" r="4.8" fill={foil} fillOpacity="0.26" />
        <circle cx="36" cy="17" r="1.6" fill={foil} />
      </g>
    );
  }
  if (binding === "monogram") {
    return (
      <g fill="none" stroke={foil} strokeWidth="1.15">
        <rect x="8" y="8" width="44" height="60" rx="2" strokeOpacity="0.74" />
        <ellipse cx="30" cy="36" rx="13" ry="16" strokeOpacity="0.84" />
        <ellipse cx="30" cy="36" rx="10" ry="13" strokeOpacity="0.42" />
        <text
          x="30"
          y="41.5"
          textAnchor="middle"
          fontFamily="'Cormorant Garamond', Georgia, serif"
          fontStyle="italic"
          fontWeight="600"
          fontSize="16"
          fill={foil}
          stroke="none"
        >
          A
        </text>
      </g>
    );
  }
  if (binding === "leather") {
    return (
      <g fill="none" stroke={foil} strokeLinecap="round">
        <rect x="5" y="5" width="50" height="66" rx="3" strokeDasharray="3.2 2.4" strokeWidth="1.15" strokeOpacity="0.8" />
        <circle cx="30" cy="36" r="11" strokeWidth="1.15" strokeOpacity="0.82" />
        <circle cx="30" cy="36" r="7.5" strokeWidth="0.7" strokeOpacity="0.48" />
        <path d="M25 36 H35 M30 31 V41" strokeWidth="1.15" strokeOpacity="0.8" />
      </g>
    );
  }
  if (binding === "gilt-pocket") {
    return (
      <g fill="none" stroke={foil} strokeWidth="1.15">
        <rect x="6" y="6" width="48" height="64" rx="2" strokeOpacity="0.9" />
        <rect x="9.5" y="9.5" width="41" height="57" rx="1" strokeOpacity="0.52" />
        <path d="M10 17 Q17 17 17 10 M50 17 Q43 17 43 10 M10 59 Q17 59 17 66 M50 59 Q43 59 43 66" />
        <polygon points="30,24 39,38 30,52 21,38" strokeOpacity="0.88" />
        <circle cx="30" cy="38" r="3.2" fill={foil} fillOpacity="0.35" />
      </g>
    );
  }
  if (binding === "velvet-ribbon") {
    return (
      <g fill="none" stroke={foil} strokeWidth="1.1" strokeLinecap="round">
        <rect x="7" y="7" width="46" height="62" rx="2" strokeOpacity="0.55" />
        {/* Delicate embossed center medallion */}
        <ellipse cx="26" cy="38" rx="9" ry="12" strokeOpacity="0.65" />
        <path d="M26 32 L28 38 L26 44 L24 38 Z" fill={foil} fillOpacity="0.3" stroke="none" />
        {/* Vertical satin tie ribbon wrapping the fore-edge + bow */}
        <rect x="42" y="2" width="5.5" height="72" fill={ribbon} fillOpacity="0.88" stroke="none" />
        <line x1="43.5" y1="2" x2="43.5" y2="74" stroke="#ffffff" strokeOpacity="0.28" strokeWidth="0.8" />
        <g transform="translate(44.8 38)">
          <path d="M0 0 C-7 -6 -11 2 -3 3.5 C-1 3.5 0 2 0 0 Z" fill={ribbon} stroke={foil} strokeOpacity="0.45" strokeWidth="0.55" />
          <path d="M0 0 C7 -6 11 2 3 3.5 C1 3.5 0 2 0 0 Z" fill={ribbon} stroke={foil} strokeOpacity="0.45" strokeWidth="0.55" />
          <path d="M-1 2 L-5.5 11 L-2 9.5 L0 3 Z M1 2 L5.5 11 L2 9.5 L0 3 Z" fill={ribbon} stroke="none" />
          <circle r="2.2" fill={foil} fillOpacity="0.9" stroke="none" />
        </g>
      </g>
    );
  }
  if (binding === "botanical-tome") {
    return (
      <g fill="none" stroke={foil} strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round">
        <rect x="6" y="6" width="48" height="64" rx="2" strokeOpacity="0.72" />
        {/* Arch frame */}
        <path d="M14 62 V30 A16 16 0 0 1 46 30 V62 Z" strokeOpacity="0.75" />
        {/* Symmetrical embossed olive/fern botanical wreath */}
        <path d="M30 53 C22 47 21 36 27 26 M30 53 C38 47 39 36 33 26" />
        <ellipse cx="23" cy="43" rx="3" ry="1.5" transform="rotate(-35 23 43)" fill={foil} fillOpacity="0.28" />
        <ellipse cx="37" cy="43" rx="3" ry="1.5" transform="rotate(35 37 43)" fill={foil} fillOpacity="0.28" />
        <ellipse cx="22.5" cy="35" rx="3" ry="1.5" transform="rotate(-22 22.5 35)" fill={foil} fillOpacity="0.28" />
        <ellipse cx="37.5" cy="35" rx="3" ry="1.5" transform="rotate(22 37.5 35)" fill={foil} fillOpacity="0.28" />
        <circle cx="30" cy="24" r="3" fill={foil} fillOpacity="0.4" />
        <circle cx="11" cy="11" r="1.1" fill={foil} stroke="none" />
        <circle cx="49" cy="11" r="1.1" fill={foil} stroke="none" />
        <circle cx="11" cy="65" r="1.1" fill={foil} stroke="none" />
        <circle cx="49" cy="65" r="1.1" fill={foil} stroke="none" />
      </g>
    );
  }
  if (binding === "brass-clasp") {
    return (
      <g fill="none" stroke={foil} strokeWidth="1.15" strokeLinecap="round">
        {/* Antique brass corner protectors */}
        <path d="M44 4 H56 V16 L51 11 H44 Z" fill={foil} fillOpacity="0.48" />
        <path d="M44 72 H56 V60 L51 65 H44 Z" fill={foil} fillOpacity="0.48" />
        <rect x="8" y="8" width="43" height="60" rx="2" strokeOpacity="0.72" />
        <rect x="12" y="12" width="35" height="52" rx="1" strokeOpacity="0.42" strokeWidth="0.75" />
        {/* Vintage crest medallion */}
        <path d="M30 26 L38 34 L34 48 H26 L22 34 Z" fill={foil} fillOpacity="0.2" strokeOpacity="0.85" />
        <circle cx="30" cy="36" r="2.2" fill={foil} />
      </g>
    );
  }
  if (binding === "gilded-spine" || binding === "starry-linen") {
    return (
      <g fill="none" stroke={foil} strokeWidth="1.15" strokeLinecap="round">
        {/* Raised gilded spine rib hints + fine bookbinder panel */}
        <path d="M0 16 H7 M0 28 H7 M0 40 H7 M0 52 H7 M0 64 H7" strokeWidth="2.1" strokeOpacity="0.88" />
        <rect x="10" y="9" width="42" height="58" rx="1.5" strokeOpacity="0.8" />
        <rect x="13" y="12" width="36" height="52" rx="1" strokeOpacity="0.4" strokeWidth="0.7" />
        {/* Classic bookbinder's centered title cartouche */}
        <rect x="19" y="25" width="22" height="11" rx="1" fill={foil} fillOpacity="0.18" strokeOpacity="0.85" />
        <line x1="23" y1="29.5" x2="37" y2="29.5" strokeWidth="1" strokeOpacity="0.85" />
        <line x1="26" y1="32.8" x2="34" y2="32.8" strokeWidth="0.8" strokeOpacity="0.65" />
        <path d="M25 50 H35 M30 46 V54" strokeOpacity="0.6" strokeWidth="0.9" />
      </g>
    );
  }
  // Default: Linen Hardcover
  return (
    <g fill="none" stroke={foil} strokeWidth="1.2" strokeLinecap="round">
      <rect x="7" y="7" width="46" height="62" rx="2" strokeOpacity="0.7" />
      <circle cx="30" cy="36" r="11" strokeOpacity="0.58" />
      <path d="M26 41 C22 36 23 30 28 28 M34 41 C38 36 37 30 32 28 M30 27 V42" />
    </g>
  );
}

function CoverOrnamentSvg({ binding, foil, ribbon }) {
  return (
    <svg viewBox="0 0 60 76" className="book-cover-ornament" aria-hidden="true">
      <CoverOrnamentG binding={binding} foil={foil} ribbon={ribbon} />
    </svg>
  );
}

/**
 * Tactile Hardbound Keepsake Book / Notebook supporting 9 bindings, 12 cover colors,
 * 8 inside paper styles, embossed foil cover motifs, and smooth 3D cover-open spread.
 */
export function BookArtwork({
  config,
  className = "gift-3d-svg",
  interactive = false,
  bookOpen = false,
  onToggleOpen,
  coverButton = false,
}) {
  const uid = useId();
  const pageScrollRef = useRef(null);
  const [fadeTop, setFadeTop] = useState(false);
  const [fadeBottom, setFadeBottom] = useState(false);

  const binding = config.binding || "linen";
  const colorKey = config.coverColor || "claret";
  const paperStyle = config.paperStyle || "ruled";
  const quote = (config.hiddenQuote || "").trim();
  const author = (config.author || "").trim();
  const bk = COVER_TONES[colorKey] || COVER_TONES.claret;
  const pageBg = PAPER_BG_HEX[paperStyle] || PAPER_BG_HEX.ruled;
  const hasRaisedRibs = binding === "gilded-spine" || binding === "brass-clasp";
  const isLongQuote = quote.length > 110;

  const updateScrollFades = useCallback(() => {
    const el = pageScrollRef.current;
    if (!el || !bookOpen) {
      setFadeTop(false);
      setFadeBottom(false);
      return;
    }
    const maxScroll = el.scrollHeight - el.clientHeight;
    setFadeTop(el.scrollTop > 3);
    setFadeBottom(maxScroll > 4 && el.scrollTop < maxScroll - 3);
  }, [bookOpen]);

  useEffect(() => {
    if (!interactive) return;
    const el = pageScrollRef.current;
    if (!el) return;
    if (!bookOpen) {
      el.scrollTop = 0;
      setFadeTop(false);
      setFadeBottom(false);
      return;
    }
    const raf = requestAnimationFrame(updateScrollFades);
    const timer = window.setTimeout(updateScrollFades, 580);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [interactive, bookOpen, quote, author, paperStyle, updateScrollFades]);

  if (!interactive) {
    return (
      <svg viewBox="0 0 120 120" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
        <defs>
          <linearGradient id={`${uid}-bk`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={bk.hi} />
            <stop offset="100%" stopColor={bk.lo} />
          </linearGradient>
        </defs>
        <g>
          {/* Crisp pure-vector drop shadow beneath book (zero filter blur) */}
          <ellipse cx="59" cy="103" rx="34" ry="5.2" fill="rgba(54,24,32,0.18)" />
          <rect x="28" y="21" width="67" height="78" rx="6" fill="rgba(54,24,32,0.12)" />
          {/* Silk bookmark ribbon tail */}
          <path d="M66 94 L66 111 L71 106 L76 111 L76 94 Z" fill={bk.ribbon} />
          {/* Layered cream page block */}
          <path d="M32 23 L88 23 Q94 23 94 29 L94 93 Q94 98 88 98 L32 98 Z" fill="#fbf3e6" stroke="#cbb6a1" strokeWidth="0.8" />
          <path d="M89.5 27 V94 M92 28 V93" stroke="#d5c0ab" strokeWidth="0.95" />
          {/* Hardcover board */}
          <path d="M25 22 Q25 18 30 18 L84 18 Q89 18 89 23 L89 91 Q89 96 84 96 L30 96 Q25 96 25 91 Z" fill={`url(#${uid}-bk)`} stroke={bk.spine} strokeOpacity="0.4" strokeWidth="0.8" />
          {/* Spine shadow & highlight groove */}
          <path d="M34 18 V96" stroke={bk.spine} strokeWidth="4" opacity="0.58" />
          <path d="M36 18 V96" stroke="#ffffff" strokeOpacity="0.18" strokeWidth="1" />
          {hasRaisedRibs && (
            <g stroke={bk.foil} strokeWidth="1.8" strokeOpacity="0.8">
              <line x1="25.5" y1="30" x2="34.5" y2="30" />
              <line x1="25.5" y1="43" x2="34.5" y2="43" />
              <line x1="25.5" y1="57" x2="34.5" y2="57" />
              <line x1="25.5" y1="71" x2="34.5" y2="71" />
              <line x1="25.5" y1="84" x2="34.5" y2="84" />
            </g>
          )}
          {binding === "brass-clasp" && (
            <rect x="85" y="51" width="10" height="12" rx="2.2" fill={bk.foil} stroke={bk.spine} strokeOpacity="0.4" strokeWidth="0.8" />
          )}
          <g transform="translate(36 24) scale(0.84)">
            <CoverOrnamentG binding={binding} foil={bk.foil} ribbon={bk.ribbon} />
          </g>
        </g>
      </svg>
    );
  }

  return (
    <div
      className={`book-3d-scene${bookOpen ? " is-open" : ""}`}
      style={{
        "--bk-hi": bk.hi,
        "--bk-lo": bk.lo,
        "--bk-spine": bk.spine,
        "--bk-foil": bk.foil,
        "--bk-endpaper": bk.endpaper,
        "--bk-ribbon": bk.ribbon,
        "--bk-page-bg": pageBg,
      }}
      onClick={onToggleOpen}
    >
      <div className="book-3d-rig">
        <div
          className={`book-3d-page-right is-paper-${paperStyle}`}
          onClick={(e) => {
            if (bookOpen) e.stopPropagation();
          }}
        >
          <span className="book-3d-gutter-shadow" aria-hidden="true" />
          <span className="book-3d-gutter-ribbon" aria-hidden="true" />
          {paperStyle === "floral-watermark" && (
            <svg viewBox="0 0 90 120" className="book-3d-watermark" aria-hidden="true">
              <g fill="none" stroke="#9e6d7a" strokeOpacity="0.22" strokeWidth="1.2" strokeLinecap="round">
                <path d="M74 108 C68 92 67 74 77 56" />
                <path d="M70 86 C60 83 56 76 62 72 C67 71 70 78 70 86 Z" fill="#9e6d7a" fillOpacity="0.09" />
                <path d="M72 72 C80 71 84 64 78 60 C74 60 71 65 72 72 Z" fill="#9e6d7a" fillOpacity="0.09" />
                <circle cx="77" cy="54" r="5" fill="#9e6d7a" fillOpacity="0.1" />
                <path d="M16 14 C22 18 27 20 35 19" strokeOpacity="0.18" />
                <circle cx="15" cy="14" r="2.2" fill="#9e6d7a" fillOpacity="0.12" />
              </g>
            </svg>
          )}
          <span
            className={`book-3d-fade is-top${fadeTop ? " is-visible" : ""}`}
            aria-hidden="true"
          />
          <div
            ref={pageScrollRef}
            className={`book-3d-page-inner${isLongQuote ? " is-long" : ""}`}
            tabIndex={bookOpen ? 0 : undefined}
            role={bookOpen ? "region" : undefined}
            aria-label={bookOpen ? "Book dedication page" : undefined}
            onScroll={updateScrollFades}
          >
            <div className="book-3d-page-flow">
              <p className={`book-3d-quote${isLongQuote ? " is-long" : ""}`} dir="auto">
                {quote ? `“${quote}”` : "A quiet dedication tucked inside…"}
              </p>
              {author && (
                <span className="book-3d-author" dir="auto">
                  {author.startsWith("—") || author.startsWith("-") ? author : `— ${author}`}
                </span>
              )}
            </div>
          </div>
          <span
            className={`book-3d-fade is-bottom${fadeBottom ? " is-visible" : ""}`}
            aria-hidden="true"
          />
          <span className="book-3d-page-edges" aria-hidden="true" />
        </div>

        <div
          className={`book-3d-cover is-binding-${binding}`}
          role={coverButton && onToggleOpen ? "button" : undefined}
          tabIndex={coverButton && onToggleOpen ? 0 : undefined}
          aria-pressed={coverButton && onToggleOpen ? bookOpen : undefined}
          aria-label={
            coverButton && onToggleOpen
              ? bookOpen
                ? "Close book"
                : "Open book"
              : undefined
          }
          onKeyDown={
            coverButton && onToggleOpen
              ? (e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    e.stopPropagation();
                    onToggleOpen();
                  }
                }
              : undefined
          }
        >
          <div className="book-3d-cover-front">
            <span className="book-3d-spine-crease" aria-hidden="true" />
            {hasRaisedRibs && (
              <span className="book-3d-spine-ribs" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
                <i />
              </span>
            )}
            <CoverOrnamentSvg binding={binding} foil={bk.foil} ribbon={bk.ribbon} />
            {binding === "leather" && (
              <span className="book-3d-leather-clasp" aria-hidden="true" />
            )}
            {binding === "brass-clasp" && (
              <span className="book-3d-brass-clasp" aria-hidden="true" />
            )}
            <span className="book-3d-ribbon-tail" aria-hidden="true" />
          </div>
          <div className="book-3d-cover-inside">
            <div className="book-3d-exlibris">
              <span className="book-3d-exlibris-eyebrow">EX LIBRIS</span>
              <span className="book-3d-exlibris-line" />
              <span className="book-3d-exlibris-label">KEEPSAKE</span>
              <span className="book-3d-exlibris-line" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
