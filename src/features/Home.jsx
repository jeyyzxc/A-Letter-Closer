import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, Heart } from "lucide-react";
import { HangingLetters } from "../components/HangingLetters";
import { Alert, WriteMyselfIcon, WriteSomeoneIcon } from "../components/ui";

function WriteSpotArt() {
  return (
    <svg
      className="guide-art art-write"
      viewBox="0 0 116 82"
      fill="none"
      aria-hidden="true"
    >
      {/* Soft blush sheet peeking underneath */}
      <g className="art-sheet-back">
        <rect
          x="12"
          y="12"
          width="64"
          height="58"
          rx="2"
          transform="rotate(-6 12 12)"
          fill="#f0cfd3"
          stroke="#c4949c"
          strokeWidth="1"
        />
      </g>
      {/* Main cream writing sheet */}
      <g className="art-sheet-front">
        <rect
          x="20"
          y="10"
          width="66"
          height="60"
          rx="2"
          fill="#fffaf2"
          stroke="#cfb2a3"
          strokeWidth="1.1"
        />
        {/* Subtle handwritten lines on the sheet */}
        <path
          className="art-ink-line"
          pathLength="1"
          d="M30 25 C34 22 39 27 44 24 C47 22 50 25 53 24"
          stroke="#8d4656"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <line
          className="art-rule art-rule-1"
          x1="30"
          y1="35"
          x2="75"
          y2="35"
          stroke="#d8bfb3"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <line
          className="art-rule art-rule-2"
          x1="30"
          y1="44"
          x2="71"
          y2="44"
          stroke="#d8bfb3"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <line
          className="art-rule art-rule-3"
          x1="30"
          y1="53"
          x2="58"
          y2="53"
          stroke="#d8bfb3"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </g>
      {/* Fountain pen resting diagonally across the lower right */}
      <g className="art-pen-wrap">
        <g transform="translate(88 42) rotate(34)">
          <rect
            x="-4"
            y="-30"
            width="8"
            height="34"
            rx="3"
            fill="#703d4b"
            stroke="#4e2431"
            strokeWidth="0.9"
          />
          <rect x="-4" y="-1" width="8" height="3.5" fill="#d3a668" />
          <path
            d="M-3.5 2.5 L3.5 2.5 L0 15 Z"
            fill="#e2bc80"
            stroke="#8e6530"
            strokeWidth="0.8"
            strokeLinejoin="round"
          />
          <line
            x1="0"
            y1="5"
            x2="0"
            y2="13.5"
            stroke="#6b4a1f"
            strokeWidth="0.8"
          />
        </g>
      </g>
    </svg>
  );
}

function StyleSpotArt() {
  return (
    <svg
      className="guide-art art-style"
      viewBox="0 0 116 82"
      fill="none"
      aria-hidden="true"
    >
      {/* Fanned cardstock swatches: burgundy, blush, cream */}
      <g className="art-swatch-left">
        <rect
          x="16"
          y="16"
          width="38"
          height="52"
          rx="2"
          transform="rotate(-14 35 42)"
          fill="#9b3647"
          stroke="#6f2230"
          strokeWidth="1"
        />
      </g>
      <g className="art-swatch-mid">
        <rect
          x="38"
          y="12"
          width="38"
          height="52"
          rx="2"
          transform="rotate(-2 57 38)"
          fill="#eebcc3"
          stroke="#c58c96"
          strokeWidth="1"
        />
      </g>
      <g className="art-swatch-right">
        <rect
          x="58"
          y="16"
          width="38"
          height="52"
          rx="2"
          transform="rotate(12 77 42)"
          fill="#faf0e2"
          stroke="#cfb59d"
          strokeWidth="1"
        />
        {/* Small perforated postage stamp on the cream swatch */}
        <g transform="rotate(12 77 42)">
          <rect
            x="74"
            y="22"
            width="15"
            height="17"
            rx="1"
            fill="#fffdf9"
            stroke="#b27880"
            strokeWidth="1"
            strokeDasharray="1.8 1.4"
          />
          <circle cx="81.5" cy="30.5" r="3.4" fill="#d98f98" />
        </g>
      </g>
      {/* Pressed burgundy wax heart seal anchored at the center base */}
      <g className="art-wax-seal">
        <g transform="translate(57 53)">
          <path
            d="M0 -14 C5.4 -14.6 10.8 -11.6 12.8 -7.2 C14.8 -2.8 14.4 2.8 11.8 7.5 C9.2 12.1 4.6 14.7 -0.8 14.3 C-6.4 13.8 -11.4 10.9 -13.4 6.1 C-15.2 1.5 -14.1 -4.6 -11.2 -8.8 C-8.4 -13 -4.2 -13.5 0 -14 Z"
            fill="#8f2136"
            stroke="#591221"
            strokeWidth="0.9"
          />
          <circle
            r="9"
            fill="none"
            stroke="#f5d5c8"
            strokeOpacity="0.45"
            strokeWidth="0.9"
          />
          <path
            d="M0 4.6 C0 4.6 -4.6 1.7 -4.6 -1.3 C-4.6 -2.9 -3.4 -4 -1.9 -4 C-1 -4 -0.3 -3.5 0 -2.7 C0.3 -3.5 1 -4 1.9 -4 C3.4 -4 4.6 -2.9 4.6 -1.3 C4.6 1.7 0 4.6 0 4.6 Z"
            fill="#fff1e8"
            fillOpacity="0.72"
          />
        </g>
      </g>
    </svg>
  );
}

function SendSpotArt() {
  return (
    <svg
      className="guide-art art-send"
      viewBox="0 0 116 82"
      fill="none"
      aria-hidden="true"
    >
      {/* Folded cream envelope sealed with a wax heart */}
      <g className="art-envelope">
        <g transform="translate(12 16) rotate(-3)">
          <rect
            x="0"
            y="0"
            width="78"
            height="52"
            rx="2"
            fill="#f8eee0"
            stroke="#c9ad99"
            strokeWidth="1.1"
          />
          <path d="M1 51 L39 24 L77 51" fill="#6d3a46" fillOpacity="0.05" />
          <path
            d="M1 51 L30 30 M77 51 L48 30"
            stroke="#c9ad99"
            strokeWidth="1"
          />
          <path
            d="M0.8 1 L77.2 1 L77.2 6 C66 17 51 26 44 31 C41 33.2 37 33.2 34 31 C27 26 12 17 0.8 6 Z"
            fill="#fffaf2"
            stroke="#c9ad99"
            strokeWidth="1"
          />
          <g className="art-send-seal">
            <circle
              cx="39"
              cy="30"
              r="8.2"
              fill="#8f2136"
              stroke="#5b1221"
              strokeWidth="0.8"
            />
            <path
              d="M39 33 C39 33 35.8 31 35.8 29 C35.8 27.9 36.6 27.2 37.6 27.2 C38.3 27.2 38.8 27.5 39 28.1 C39.2 27.5 39.7 27.2 40.4 27.2 C41.4 27.2 42.2 27.9 42.2 29 C42.2 31 39 33 39 33 Z"
              fill="#fff1e8"
              fillOpacity="0.78"
            />
          </g>
        </g>
      </g>
      {/* Small calendar / time-capsule date tag tucked beside the envelope */}
      <g className="art-date-tag">
        <g transform="translate(77 32) rotate(7)">
          <rect
            x="0"
            y="4"
            width="26"
            height="28"
            rx="2.5"
            fill="#fffdf9"
            stroke="#bfa093"
            strokeWidth="1.1"
          />
          <path
            d="M0 9.5 C0 6.5 1.2 4 3 4 L23 4 C24.8 4 26 6.5 26 9.5 L26 11 L0 11 Z"
            fill="#d9939d"
          />
          <line
            x1="7"
            y1="1.5"
            x2="7"
            y2="6.5"
            stroke="#703d4b"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <line
            x1="19"
            y1="1.5"
            x2="19"
            y2="6.5"
            stroke="#703d4b"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <circle cx="13" cy="21" r="4.5" stroke="#703d4b" strokeWidth="1.1" />
          <path
            className="art-clock-hand"
            d="M13 18.7 V21.2 L14.8 22.3"
            stroke="#703d4b"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
        </g>
      </g>
    </svg>
  );
}

const guide = [
  {
    num: "01",
    stepKey: "write",
    title: "Write your letter",
    body: "Start writing right away—no account needed—whether it is for someone you love or for yourself. Add quick phrases, a cursive signature, a personal mark, or a hidden P.S. behind a scratch reveal or 4\u2011digit PIN. Everything saves automatically to your desk as you type.",
    ArtVisual: WriteSpotArt,
  },
  {
    num: "02",
    stepKey: "style",
    title: "Personalize & add keepsakes",
    body: "Pick a ready-made occasion theme or customize the paper, stamps, lettering, and envelope yourself. Tuck interactive gifts into a gift box, put together a photobooth strip, add a voice note or 30\u2011second song preview, and choose how the envelope opens.",
    ArtVisual: StyleSpotArt,
  },
  {
    num: "03",
    stepKey: "send",
    title: "Share or seal for later",
    body: "Share a private link or matching QR card so recipients can open, save, or print your letter—while letters you receive stay saved in My Letters. Seal notes for your future self with a Google or Apple Calendar reminder, and restore your desk anytime with your Desk Code.",
    ArtVisual: SendSpotArt,
  },
];

export function Home({ start, busy, error, onDismissError }) {
  const guideRef = useRef(null);
  const [guideShown, setGuideShown] = useState(() => {
    if (typeof window === "undefined") return true;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return true;
    return !("IntersectionObserver" in window);
  });
  const [guideSettled, setGuideSettled] = useState(() => guideShown);

  useEffect(() => {
    if (guideShown) {
      if (guideSettled) return;
      const timer = setTimeout(() => setGuideSettled(true), 1050);
      return () => clearTimeout(timer);
    }
    const node = guideRef.current;
    if (!node) {
      setGuideShown(true);
      setGuideSettled(true);
      return;
    }
    const rect = node.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.94) {
      setGuideShown(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setGuideShown(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -24px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [guideShown, guideSettled]);

  return (
    <>
      <section className="ceiling-hero" aria-label="Write a digital letter">
        <div className="ceiling-hero-inner">
          <div className="intro">
            <h1>
              For the hearts
              <br /> you love,
              <br />
              <em>including your own.</em>
            </h1>
            <p className="hero-lead">
              Some words belong to the people who mean the most to you, and some
              belong to yourself. Give both a place to live
              <span className="hero-detail">
                , on the milestones you celebrate and the ordinary days in between
              </span>
              .
            </p>
            <div className="row hero-actions">
              <button
                className="primary cta-btn cta-someone"
                disabled={busy}
                onClick={() => start("someone")}
              >
                <WriteSomeoneIcon />
                <span>Write to someone</span>
                <ArrowRight className="cta-arrow" aria-hidden="true" />
              </button>
              <button
                className="cta-btn cta-self"
                disabled={busy}
                onClick={() => start("self")}
              >
                <WriteMyselfIcon />
                <span>Write to myself</span>
              </button>
            </div>
            <Alert error={error} onDismiss={onDismissError} />
          </div>
          <HangingLetters
            busy={busy}
            onSelectOccasion={(occasion) => start("someone", occasion)}
          />
        </div>
      </section>

      <section
        id="how"
        ref={guideRef}
        className={
          guideSettled
            ? "how-visible how-settled"
            : guideShown
              ? "how-visible"
              : "how-pending"
        }
        tabIndex={-1}
        aria-labelledby="how-title"
      >
        <div className="divider" aria-hidden="true">
          <Heart fill="currentColor" />
        </div>
        <h2 id="how-title">How it works</h2>
        <ol className="guide-list">
          {guide.map(({ num, stepKey, title, body, ArtVisual }, idx) => (
            <li
              className={`guide-step guide-step-${stepKey}`}
              style={{ "--step-delay": `${idx * 0.13}s` }}
              key={num}
            >
              <div className="guide-top">
                <ArtVisual />
                <span className="guide-num" aria-hidden="true">
                  {num}
                </span>
              </div>
              <h3>{title}</h3>
              <p>{body}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
