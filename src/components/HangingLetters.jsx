import React, { useEffect, useId, useRef, useState } from "react";
import { Art } from "./Illustration";

/**
 * Interactive 3D ceiling-hung stationery installation with gravity-driven
 * pendulum physics:
 * - 9 crisp interactive foreground envelopes + 7 mid/far depth-of-field
 *   blurred envelopes (16 total) hanging straight from the ceiling edge on
 *   fine threads.
 * - True double-sided `preserve-3d` matte cotton cardstock (front addressed
 *   face, curved wax-sealed back face, and cardstock edge thickness).
 * - Real damped simple-pendulum physics (`a = -(g / L) * theta - c * v`) plus
 *   vertical string torsion: longer threads swing slower than shorter ones,
 *   and brushing your cursor across any letter gives it a gentle physical
 *   gust that swings and twists it naturally in 3D before gravity settles it.
 */

const foregroundLetters = [
  {
    id: "h-birthday",
    occasion: "Birthday",
    label: "Birthday",
    script: "Happy Birthday",
    face: "front",
    stamp: "Cake",
    paper: "#faf2e6",
    flap: "#fdf7ee",
    border: "#d5bea8",
    edge: "#dfc9b2",
    wax: "#8d2438",
    waxBorder: "#641626",
    waxMark: "#f6dfd6",
    ink: "#512834",
    x: 2,
    cord: 48,
    w: 172,
    tz: 26,
    ratio: "220 / 146",
    tilt: -5.5,
    yaw: 15,
    pitch: 4,
    delay: 0.04,
    phase: 0.2,
    z: 8,
    tier: "near",
  },
  {
    id: "h-valentine",
    occasion: "Valentine’s Day",
    label: "Valentine’s Day",
    script: "Mon Amour",
    face: "seal",
    stamp: "Heart",
    paper: "#efbec6",
    flap: "#f4c9d0",
    border: "#cf9aa4",
    edge: "#d7a3ad",
    wax: "#8d2438",
    waxBorder: "#641626",
    waxMark: "#f6dfd6",
    ink: "#512230",
    x: 34,
    cord: 92,
    w: 180,
    tz: 42,
    ratio: "220 / 148",
    tilt: 3.4,
    yaw: -17,
    pitch: -3,
    delay: 0.14,
    phase: 1.4,
    z: 9,
    tier: "near",
  },
  {
    id: "h-debut",
    occasion: "Debut",
    label: "Debut",
    script: "Happy 18th",
    face: "front",
    stamp: "Crown",
    paper: "#f5e9ee",
    flap: "#f9f0f4",
    border: "#d3bcc5",
    edge: "#dcc7d0",
    wax: "#ad7738",
    waxBorder: "#7f5422",
    waxMark: "#fbf2e4",
    ink: "#502839",
    x: 68,
    cord: 36,
    w: 168,
    tz: 20,
    ratio: "220 / 152",
    tilt: 5.0,
    yaw: -21,
    pitch: 5,
    delay: 0.24,
    phase: 2.5,
    z: 8,
    tier: "near",
  },
  {
    id: "h-anniversary",
    occasion: "Anniversary",
    label: "Anniversary",
    script: "Happy Anniversary",
    face: "seal",
    stamp: "Rose",
    paper: "#963344",
    flap: "#a03b4c",
    border: "#722230",
    edge: "#7c2635",
    wax: "#e9d4c7",
    waxBorder: "#bfa393",
    waxMark: "#7d2c3b",
    ink: "#fff8f1",
    dark: true,
    x: 7,
    cord: 232,
    w: 170,
    tz: 34,
    ratio: "220 / 148",
    tilt: 4.5,
    yaw: 19,
    pitch: -4,
    delay: 0.34,
    phase: 3.7,
    z: 6,
    tier: "near",
  },
  {
    id: "h-wedding",
    occasion: "Wedding",
    label: "Wedding",
    script: "My Love",
    face: "front",
    stamp: "Rings",
    paper: "#f3cad0",
    flap: "#f7d3d8",
    border: "#d4a4ac",
    edge: "#dcadb5",
    wax: "#8d2438",
    waxBorder: "#641626",
    waxMark: "#f6dfd6",
    ink: "#542331",
    x: 38,
    cord: 282,
    w: 178,
    tz: 48,
    ratio: "220 / 146",
    tilt: -3.2,
    yaw: 11,
    pitch: 3,
    delay: 0.44,
    phase: 4.8,
    z: 6,
    tier: "near",
  },
  {
    id: "h-everyday",
    occasion: "No occasion",
    label: "Everyday letter",
    script: "Dear You,",
    face: "seal",
    stamp: "Heart",
    paper: "#f7ecdc",
    flap: "#fcf4e8",
    border: "#d3bea6",
    edge: "#dcc8b1",
    wax: "#8d2438",
    waxBorder: "#641626",
    waxMark: "#f6dfd6",
    ink: "#512834",
    x: 70,
    cord: 214,
    w: 168,
    tz: 24,
    ratio: "220 / 148",
    tilt: -4.8,
    yaw: -16,
    pitch: 4,
    delay: 0.54,
    phase: 0.9,
    z: 6,
    tier: "near",
  },
  {
    id: "h-christmas",
    occasion: "Christmas",
    label: "Christmas",
    script: "Merry Christmas",
    face: "front",
    stamp: "Holly",
    paper: "#f8f1e6",
    flap: "#fcf7ef",
    border: "#d6c3ad",
    edge: "#dfd0bc",
    wax: "#8b2235",
    waxBorder: "#631524",
    waxMark: "#f6dfd6",
    ink: "#4a272d",
    x: 10,
    cord: 410,
    w: 158,
    tz: 6,
    ratio: "220 / 148",
    tilt: -4.2,
    yaw: 22,
    pitch: -3,
    delay: 0.64,
    phase: 2.1,
    z: 4,
    tier: "mid",
  },
  {
    id: "h-thankyou",
    occasion: "Thank you",
    label: "Thank you",
    script: "Thank You",
    face: "seal",
    stamp: "Tulip",
    paper: "#dfa0a9",
    flap: "#e5acb5",
    border: "#c1828c",
    edge: "#c98b95",
    wax: "#8b2235",
    waxBorder: "#631524",
    waxMark: "#f6dfd6",
    ink: "#502330",
    x: 42,
    cord: 446,
    w: 158,
    tz: 12,
    ratio: "220 / 148",
    tilt: 3.8,
    yaw: -19,
    pitch: 3,
    delay: 0.72,
    phase: 3.3,
    z: 4,
    tier: "mid",
  },
  {
    id: "h-graduation",
    occasion: "Graduation",
    label: "Graduation",
    script: "So Proud of You",
    face: "front",
    stamp: "Cap",
    paper: "#f6f2eb",
    flap: "#faf7f2",
    border: "#d4c8bc",
    edge: "#ddd2c7",
    wax: "#ad7738",
    waxBorder: "#7f5422",
    waxMark: "#fbf2e4",
    ink: "#3a354b",
    x: 72,
    cord: 392,
    w: 154,
    tz: 4,
    ratio: "220 / 150",
    tilt: 4.4,
    yaw: -23,
    pitch: -3,
    delay: 0.8,
    phase: 5.4,
    z: 4,
    tier: "mid",
  },
];

// Seven softly blurred mid-plane & far-plane ceiling envelopes for authentic room depth
const backgroundLetters = [
  // Mid-blurred layer
  {
    id: "bg-m1",
    face: "seal",
    paper: "#f4e7d6",
    flap: "#f8eee0",
    border: "#d6c2ab",
    edge: "#decbb4",
    wax: "#932a3e",
    waxBorder: "#6e1c2c",
    waxMark: "#f6dfd6",
    x: 21,
    cord: 146,
    w: 118,
    tilt: -7,
    yaw: 24,
    pitch: 4,
    delay: 0.18,
    sway: 10.2,
    amp: 1.1,
    blur: 1.3,
    opacity: 0.7,
    plane: "mid",
  },
  {
    id: "bg-m2",
    face: "front",
    script: "For You",
    paper: "#b14453",
    flap: "#ba4d5c",
    border: "#8b2e3c",
    edge: "#943442",
    wax: "#ebd6ca",
    waxBorder: "#c4a898",
    waxMark: "#7d2c3b",
    ink: "#fdf4ee",
    dark: true,
    x: 56,
    cord: 138,
    w: 114,
    tilt: 6,
    yaw: -24,
    pitch: -3,
    delay: 0.3,
    sway: 10.8,
    amp: -1.1,
    blur: 1.5,
    opacity: 0.66,
    plane: "mid",
  },
  {
    id: "bg-m3",
    face: "seal",
    paper: "#efc2c8",
    flap: "#f4cdd2",
    border: "#d3a4ac",
    edge: "#dbadb5",
    wax: "#8e2438",
    waxBorder: "#651727",
    waxMark: "#f6dfd6",
    x: 83,
    cord: 122,
    w: 108,
    tilt: 8,
    yaw: 26,
    pitch: 3,
    delay: 0.42,
    sway: 10.0,
    amp: 1.0,
    blur: 1.7,
    opacity: 0.62,
    plane: "mid",
  },
  {
    id: "bg-m4",
    face: "seal",
    paper: "#c45866",
    flap: "#cd6270",
    border: "#9c3b48",
    edge: "#a5424f",
    wax: "#f0ddd2",
    waxBorder: "#c7afa1",
    waxMark: "#7e2d3c",
    dark: true,
    x: 25,
    cord: 348,
    w: 112,
    tilt: -6,
    yaw: -22,
    pitch: -3,
    delay: 0.56,
    sway: 10.6,
    amp: -1.1,
    blur: 1.6,
    opacity: 0.6,
    plane: "mid",
  },

  // Far-blurred layer (deeper perspective plane)
  {
    id: "bg-f1",
    face: "seal",
    paper: "#f0dcc6",
    flap: "#f5e4d1",
    border: "#d5be9f",
    edge: "#dcc6a9",
    wax: "#8d2438",
    waxBorder: "#651727",
    waxMark: "#f6dfd6",
    x: 13,
    cord: 82,
    w: 90,
    tilt: 8,
    yaw: 24,
    pitch: 4,
    delay: 0.12,
    sway: 11.4,
    amp: 0.9,
    blur: 2.9,
    opacity: 0.48,
    plane: "far",
  },
  {
    id: "bg-f2",
    face: "seal",
    paper: "#e6b2bb",
    flap: "#ecbfc7",
    border: "#cc96a0",
    edge: "#d39fa9",
    wax: "#8e2438",
    waxBorder: "#651727",
    waxMark: "#f6dfd6",
    x: 49,
    cord: 28,
    w: 86,
    tilt: -7,
    yaw: -26,
    pitch: -4,
    delay: 0.28,
    sway: 12.0,
    amp: -0.9,
    blur: 3.2,
    opacity: 0.44,
    plane: "far",
  },
  {
    id: "bg-f3",
    face: "seal",
    paper: "#f4e5d2",
    flap: "#f8ecdc",
    border: "#d5c0a8",
    edge: "#ddc9b2",
    wax: "#8d2438",
    waxBorder: "#651727",
    waxMark: "#f6dfd6",
    x: 61,
    cord: 344,
    w: 90,
    tilt: 7,
    yaw: 24,
    pitch: 3,
    delay: 0.5,
    sway: 11.6,
    amp: 0.9,
    blur: 3.0,
    opacity: 0.45,
    plane: "far",
  },
];

const compactLetters = [
  foregroundLetters[0],
  foregroundLetters[1],
  foregroundLetters[3],
];

function SealedBackSvg({ item, uid }) {
  const seamColor = item.dark ? "#ffffff2e" : "#6c39452c";
  const foldTint = item.dark ? "#26080f24" : "#6c39450d";

  return (
    <svg
      className="paper-env-svg"
      viewBox="0 0 220 148"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <filter id={`${uid}-flap`} x="-8%" y="-8%" width="116%" height="130%">
          <feDropShadow
            dx="0"
            dy="2.5"
            stdDeviation="1.9"
            floodColor="#3d1720"
            floodOpacity="0.16"
          />
        </filter>
        <filter id={`${uid}-wax`} x="-24%" y="-20%" width="148%" height="152%">
          <feDropShadow
            dx="0.6"
            dy="2.2"
            stdDeviation="1.6"
            floodColor="#310d16"
            floodOpacity="0.28"
          />
        </filter>
      </defs>

      <rect
        x="1"
        y="1"
        width="218"
        height="146"
        rx="1.5"
        fill={item.paper}
        stroke={item.border}
        strokeWidth="1.1"
      />
      <path d="M2 146 L110 68 L218 146" fill={foldTint} />
      <path
        d="M2 146 L88 84 M218 146 L132 84"
        stroke={seamColor}
        strokeWidth="1"
      />
      <g filter={`url(#${uid}-flap)`}>
        <path
          d="M1.5 1.5 L218.5 1.5 L218.5 13 C188 41 146 65 126 81 C117 88 103 88 94 81 C74 65 32 41 1.5 13 Z"
          fill={item.flap || item.paper}
          stroke={item.border}
          strokeWidth="1"
        />
      </g>
      <g filter={`url(#${uid}-wax)`} transform="translate(110 82)">
        <path
          d="M0 -16.5 C6.2 -17.2 12.6 -13.8 15.2 -8.6 C17.6 -3.6 17.2 3.2 14.2 8.8 C11.4 14.3 5.6 17.3 -0.9 16.9 C-7.5 16.4 -13.5 13 -15.8 7.3 C-18 1.9 -16.8 -5.3 -13.5 -10.3 C-10.2 -15.2 -5 -15.9 0 -16.5 Z"
          fill={item.wax}
          stroke={item.waxBorder}
          strokeWidth="0.9"
        />
        <circle
          r="10.4"
          fill="none"
          stroke={item.waxBorder}
          strokeOpacity="0.46"
          strokeWidth="1.2"
        />
        <circle
          r="9.3"
          fill="none"
          stroke={item.waxMark}
          strokeOpacity="0.34"
          strokeWidth="0.8"
        />
        <path
          d="M0 5.6 C0 5.6 -5.5 2 -5.5 -1.6 C-5.5 -3.5 -4.1 -4.8 -2.3 -4.8 C-1.2 -4.8 -0.3 -4.2 0 -3.2 C0.3 -4.2 1.2 -4.8 2.3 -4.8 C4.1 -4.8 5.5 -3.5 5.5 -1.6 C5.5 2 0 5.6 0 5.6 Z"
          fill={item.waxMark}
          fillOpacity="0.6"
        />
      </g>
    </svg>
  );
}

/**
 * True double-sided matte 3D cardstock envelope (`preserve-3d`) with front,
 * curved wax-sealed back, physical cardstock edge layer, and subtle paper grain.
 */
function PaperEnvelope3D({ item, interactive = false, singleFace = false }) {
  const uid = useId();
  const showFront = item.face === "front";

  return (
    <span
      className={`paper-env${showFront ? " is-front" : " is-seal"}${item.dark ? " is-dark" : ""}`}
      style={{
        "--env-paper": item.paper,
        "--env-border": item.border,
        "--env-edge": item.edge || item.border,
        "--env-ink": item.ink || "#512834",
        "--env-ratio": item.ratio || "220 / 148",
      }}
    >
      <span className="paper-pin" aria-hidden="true" />
      <span className="paper-3d-body">
        <span className="paper-thickness" aria-hidden="true" />

        {/* Wax-sealed back face */}
        {(!singleFace || !showFront) && (
          <span className="paper-face face-seal">
            <SealedBackSvg item={item} uid={uid} />
            <span className="paper-grain" aria-hidden="true" />
            <span className="paper-shade" aria-hidden="true" />
          </span>
        )}

        {/* Hand-addressed front face */}
        {(!singleFace || showFront) && (
          <span className="paper-face face-front">
            {item.stamp && (
              <span className="paper-stamp-area" aria-hidden="true">
                <svg className="post-waves" viewBox="0 0 36 18" fill="none">
                  <path
                    d="M1 4 Q6 1 11 4 T21 4 T31 4 M1 9 Q6 6 11 9 T21 9 T31 9 M1 14 Q6 11 11 14 T21 14 T31 14"
                    stroke="currentColor"
                    strokeWidth="0.9"
                  />
                </svg>
                <span className="paper-stamp">
                  <Art type={item.stamp} />
                </span>
              </span>
            )}
            <span className="paper-address" aria-hidden="true">
              <span className="paper-script">{item.script || "With Love"}</span>
            </span>
            <span className="paper-grain" aria-hidden="true" />
            <span className="paper-shade" aria-hidden="true" />
          </span>
        )}
      </span>

      {interactive && (
        <span className="paper-caption" aria-hidden="true">
          {item.label}
        </span>
      )}
    </span>
  );
}

export function HangingLetters({
  onSelectOccasion,
  busy = false,
  compact = false,
}) {
  const fieldRef = useRef(null);
  const slotRefs = useRef([]);
  const physicsRef = useRef(null);
  const lastPointer = useRef({ x: 0, y: 0, t: 0 });
  const hoveredIndex = useRef(-1);
  const [mobile, setMobile] = useState(
    () => matchMedia("(max-width: 940px)").matches,
  );

  useEffect(() => {
    const screen = matchMedia("(max-width: 940px)");
    const update = () => setMobile(screen.matches);
    screen.addEventListener("change", update);
    return () => screen.removeEventListener("change", update);
  }, []);

  // Real damped gravity-pendulum & vertical string-torsion physics loop
  useEffect(() => {
    if (compact || mobile) return;
    const motion = matchMedia("(prefers-reduced-motion: no-preference)");

    // Initialize physical pendulum state per foreground envelope
    // Stiffness k scales inversely with thread length L (longer cords swing slower under gravity)
    const states = foregroundLetters.map((item, idx) => {
      const lengthFactor = Math.max(
        0.42,
        Math.min(1.35, 110 / (item.cord + 55)),
      );
      return {
        theta: 0, // swing angle offset (deg)
        vTheta: 0,
        phi: 0, // 3D Y-axis twist around vertical thread (deg)
        vPhi: 0,
        pitch: 0, // 3D X-axis lean (deg)
        vPitch: 0,
        targetPitch: 0,
        targetPhi: 0,
        kSwing: 4.8 * lengthFactor,
        kTwist: 3.1 * lengthFactor,
        dropEnd: item.delay + 1.15,
        dir: idx % 2 === 0 ? 1 : -1,
        breezeFreq: 0.52 + lengthFactor * 0.24,
        breezeAmp: 0.85 + (1 / lengthFactor) * 0.35,
        twistAmp: 4.2 + (item.cord > 180 ? 2.0 : 0.8),
      };
    });
    let rafId = 0;
    let visible = true;
    const mountTime = performance.now();
    let lastTime = mountTime;

    function step(now) {
      rafId = requestAnimationFrame(step);
      // Keep the pendulum smooth without rewriting 36 CSS properties at 120Hz.
      if (now - lastTime < 1000 / 30 - 2) return;
      const dt = Math.min(0.036, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;
      const sinceMount = (now - mountTime) / 1000;

      for (let i = 0; i < states.length; i++) {
        const s = states[i];
        const el = slotRefs.current[i];
        if (!el) continue;

        const isHovered = hoveredIndex.current === i;
        // Stay completely steady at 0 offset while falling, then blend breeze in smoothly from 0
        const postDrop = Math.max(0, sinceMount - s.dropEnd);
        const breezeBlend = Math.min(1, postDrop / 1.6);

        const breezeTheta = isHovered
          ? 0
          : Math.sin(postDrop * s.breezeFreq) *
            s.dir *
            s.breezeAmp *
            breezeBlend;
        const breezePhi = isHovered
          ? s.targetPhi
          : Math.sin(postDrop * (s.breezeFreq * 0.65)) *
            s.dir *
            s.twistAmp *
            breezeBlend;
        const targetPitch = isHovered ? s.targetPitch : 0;

        // Damped gravity pendulum acceleration
        const dampingSwing = isHovered ? 4.4 : 1.55;
        const aTheta =
          -s.kSwing * (s.theta - breezeTheta) - dampingSwing * s.vTheta;
        s.vTheta += aTheta * dt;
        s.theta += s.vTheta * dt;

        // Vertical string torsion + 3D tilt spring
        const dampingTwist = isHovered ? 5.2 : 1.75;
        const aPhi = -s.kTwist * (s.phi - breezePhi) - dampingTwist * s.vPhi;
        s.vPhi += aPhi * dt;
        s.phi += s.vPhi * dt;

        const aPitch = -9.5 * (s.pitch - targetPitch) - 4.8 * s.vPitch;
        s.vPitch += aPitch * dt;
        s.pitch += s.vPitch * dt;

        // Subtle gravity arc drop (as pendulum swings out, vertical height shifts naturally)
        const rad = (s.theta * Math.PI) / 180;
        const arcLift = -(1 - Math.cos(rad)) * 18;

        el.style.setProperty("--dyn-swing", `${s.theta.toFixed(2)}deg`);
        el.style.setProperty("--dyn-twist", `${s.phi.toFixed(2)}deg`);
        el.style.setProperty("--dyn-pitch", `${s.pitch.toFixed(2)}deg`);
        el.style.setProperty("--dyn-arc", `${arcLift.toFixed(2)}px`);
      }
    }

    function updateMotion() {
      cancelAnimationFrame(rafId);
      physicsRef.current = null;
      if (!visible || !motion.matches || document.hidden) return;
      physicsRef.current = states;
      lastTime = performance.now();
      rafId = requestAnimationFrame(step);
    }
    const observer =
      typeof IntersectionObserver === "function" &&
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        updateMotion();
      });
    if (observer) observer.observe(fieldRef.current);
    else updateMotion();
    motion.addEventListener("change", updateMotion);
    document.addEventListener("visibilitychange", updateMotion);
    return () => {
      cancelAnimationFrame(rafId);
      physicsRef.current = null;
      if (observer) observer.disconnect();
      motion.removeEventListener("change", updateMotion);
      document.removeEventListener("visibilitychange", updateMotion);
    };
  }, [compact, mobile]);

  function handleEnvelopeEnter(index, e) {
    hoveredIndex.current = index;
    const states = physicsRef.current;
    if (!states) return;
    const now = performance.now();
    const dt = Math.max(8, now - lastPointer.current.t);
    const vx =
      lastPointer.current.t > 0
        ? Math.max(
            -1.8,
            Math.min(1.8, (e.clientX - lastPointer.current.x) / dt),
          )
        : 0.4;
    const s = states[index];
    // Brush impulse: nudges the hanging letter sideways & twists it on its thread
    s.vTheta += -vx * 16;
    s.vPhi += vx * 24;
    lastPointer.current = { x: e.clientX, y: e.clientY, t: now };
  }

  function handleEnvelopeMove(index, e) {
    const states = physicsRef.current;
    if (!states) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    const s = states[index];
    // Subtle physical 3D lean under pointer (feels like resting a finger near cardstock)
    s.targetPhi = nx * 14;
    s.targetPitch = -ny * 10;

    const now = performance.now();
    const dt = Math.max(8, now - lastPointer.current.t);
    if (lastPointer.current.t > 0) {
      const vx = Math.max(
        -1.4,
        Math.min(1.4, (e.clientX - lastPointer.current.x) / dt),
      );
      s.vTheta += -vx * 3.2;
    }
    lastPointer.current = { x: e.clientX, y: e.clientY, t: now };
  }

  function handleEnvelopeLeave(index) {
    if (hoveredIndex.current === index) hoveredIndex.current = -1;
    const states = physicsRef.current;
    if (!states) return;
    states[index].targetPhi = 0;
    states[index].targetPitch = 0;
  }

  function handleFieldMove(e) {
    const now = performance.now();
    const prev = lastPointer.current;
    if (prev.t > 0 && fieldRef.current && physicsRef.current) {
      const dt = Math.max(12, now - prev.t);
      const vx = Math.max(-1.6, Math.min(1.6, (e.clientX - prev.x) / dt));
      const rect = fieldRef.current.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / rect.width;
      // Gentle passing air wake nudges nearby hanging letters based on proximity
      const states = physicsRef.current;
      for (let i = 0; i < foregroundLetters.length; i++) {
        if (hoveredIndex.current === i) continue;
        const centerFrac = (foregroundLetters[i].x + 12) / 100;
        const dist = Math.abs(relX - centerFrac);
        if (dist < 0.24) {
          const influence = (1 - dist / 0.24) * 1.4;
          states[i].vTheta += -vx * influence;
          states[i].vPhi += vx * influence * 1.6;
        }
      }
      // Subtle 3D depth parallax offset for far/mid layers
      const nx = (relX - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      fieldRef.current.style.setProperty("--px", nx.toFixed(3));
      fieldRef.current.style.setProperty("--py", ny.toFixed(3));
    }
    lastPointer.current = { x: e.clientX, y: e.clientY, t: now };
  }

  function handleFieldLeave() {
    hoveredIndex.current = -1;
    if (fieldRef.current) {
      fieldRef.current.style.setProperty("--px", "0");
      fieldRef.current.style.setProperty("--py", "0");
    }
  }

  if (compact) {
    return (
      <div className="ceiling-compact" aria-hidden="true">
        <div className="compact-letters">
          {compactLetters.map((item, idx) => (
            <div
              key={item.id}
              className="compact-hang"
              style={{
                "--cord": `${idx === 1 ? 56 : idx === 0 ? 24 : 38}px`,
                "--tilt": `${idx === 0 ? -5.5 : idx === 1 ? 2.8 : 5}deg`,
                "--yaw": `${idx === 0 ? 12 : idx === 1 ? -10 : -15}deg`,
                "--pitch": `${idx === 1 ? -3 : 4}deg`,
                "--drop-delay": `${0.08 + idx * 0.14}s`,
                "--sway-duration": `${8.2 + idx * 0.7}s`,
                "--sway-amp": `${idx === 1 ? -1.6 : 1.6}deg`,
              }}
            >
              <span className="letter-drop">
                <span className="letter-sway">
                  <span className="linen-thread" />
                  <PaperEnvelope3D item={item} />
                </span>
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={fieldRef}
      className="hanging-field"
      aria-label="Letters hanging from the ceiling for different occasions"
      onPointerMove={handleFieldMove}
      onPointerLeave={handleFieldLeave}
    >
      {/* Far depth-of-field blurred ceiling envelopes */}
      {!mobile && (
        <div className="hanging-plane plane-far" aria-hidden="true">
          {backgroundLetters
            .filter((item) => item.plane === "far")
            .map((item) => (
              <span
                key={item.id}
                className="bg-hang"
                style={{
                  "--sx": `${item.x}%`,
                  "--cord": `${item.cord}px`,
                  "--w": `${item.w}px`,
                  "--tilt": `${item.tilt}deg`,
                  "--yaw": `${item.yaw}deg`,
                  "--pitch": `${item.pitch}deg`,
                  "--drop-delay": `${item.delay}s`,
                  "--sway-duration": `${item.sway}s`,
                  "--sway-amp": `${item.amp}deg`,
                  "--blur": `${item.blur}px`,
                  "--op": item.opacity,
                }}
              >
                <span className="letter-drop">
                  <span className="letter-sway">
                    <span className="linen-thread" />
                    <PaperEnvelope3D item={item} />
                  </span>
                </span>
              </span>
            ))}
        </div>
      )}

      {/* Mid-depth blurred ceiling envelopes */}
      {!mobile && (
        <div className="hanging-plane plane-mid" aria-hidden="true">
          {backgroundLetters
            .filter((item) => item.plane === "mid")
            .map((item) => (
              <span
                key={item.id}
                className="bg-hang"
                style={{
                  "--sx": `${item.x}%`,
                  "--cord": `${item.cord}px`,
                  "--w": `${item.w}px`,
                  "--tilt": `${item.tilt}deg`,
                  "--yaw": `${item.yaw}deg`,
                  "--pitch": `${item.pitch}deg`,
                  "--drop-delay": `${item.delay}s`,
                  "--sway-duration": `${item.sway}s`,
                  "--sway-amp": `${item.amp}deg`,
                  "--blur": `${item.blur}px`,
                  "--op": item.opacity,
                }}
              >
                <span className="letter-drop">
                  <span className="letter-sway">
                    <span className="linen-thread" />
                    <PaperEnvelope3D item={item} />
                  </span>
                </span>
              </span>
            ))}
        </div>
      )}

      {/* Nine interactive 3D foreground envelopes driven by gravity-pendulum physics */}
      <div
        className="hanging-front-layer"
        role="group"
        aria-label="Choose an occasion letter hanging from the ceiling"
      >
        {foregroundLetters.map((item, idx) => (
          <div
            key={item.id}
            ref={(node) => {
              slotRefs.current[idx] = node;
            }}
            className={`fg-hang tier-${item.tier}`}
            style={{
              "--sx": `${item.x}%`,
              "--cord": `${item.cord}px`,
              "--mobile-cord": `${[18, 46, 26, 52, 22, 44][idx] ?? 24}px`,
              "--w": `${item.w}px`,
              "--tz": `${item.tz}px`,
              "--tilt": `${item.tilt}deg`,
              "--yaw": `${item.yaw}deg`,
              "--pitch": `${item.pitch}deg`,
              "--drop-delay": `${item.delay}s`,
              "--slot-z": item.z,
            }}
          >
            <button
              type="button"
              className="fg-hit"
              disabled={busy}
              aria-label={`Write a ${item.label} letter`}
              onPointerEnter={(e) => handleEnvelopeEnter(idx, e)}
              onPointerMove={(e) => handleEnvelopeMove(idx, e)}
              onPointerLeave={() => handleEnvelopeLeave(idx)}
              onClick={() => onSelectOccasion?.(item.occasion)}
            />
            <span className="letter-drop" aria-hidden="true">
              <span className="gravity-pendulum">
                <span className="linen-thread" />
                <PaperEnvelope3D item={item} interactive singleFace={mobile} />
              </span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
