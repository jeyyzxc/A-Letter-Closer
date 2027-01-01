import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { paperColors, wax } from "../../../shared/catalog.mjs";
import { MUSICBOX_MELODIES } from "../../../shared/gifts.mjs";
import { createMusicBoxPlayer } from "../gifts/musicBoxAudio";
import { claimAudioFocus, subscribeAudioYield } from "../media/audioCoordinator";
import { useSongPlayer } from "../media/useSongPlayer";
import { AppleMusicLink, ExplicitBadge } from "../media/MusicPanel";
import { resolveSongDescriptor } from "../../../shared/music.mjs";

async function fetchAudioBlob({ key, id, token, size = 0, mime = "audio/webm" }) {
  const blocks = [];
  let resolvedMime = mime || "audio/webm";
  if (size > 0) {
    for (let offset = 0; offset < size; ) {
      const r = await fetch("/api/media", {
        method: "POST",
        headers: { "X-Letter": "1", "Content-Type": "application/json" },
        body: JSON.stringify(token ? { key, token, offset } : { key, id, offset }),
      });
      if (!r.ok) throw new Error("Audio unavailable");
      resolvedMime = r.headers.get("content-type") || resolvedMime;
      const chunk = await r.blob();
      if (!chunk.size) break;
      blocks.push(chunk);
      offset += chunk.size;
    }
  } else {
    const r = await fetch("/api/media", {
      method: "POST",
      headers: { "X-Letter": "1", "Content-Type": "application/json" },
      body: JSON.stringify(token ? { key, token, offset: 0 } : { key, id, offset: 0 }),
    });
    if (!r.ok) throw new Error("Audio unavailable");
    resolvedMime = r.headers.get("content-type") || resolvedMime;
    blocks.push(await r.blob());
  }
  return new Blob(blocks, { type: resolvedMime });
}

/**
 * Resolves the attached soundtrack (Voice Note / audio file or Music Box melody)
 * from either a sealed envelope cover payload OR a full hydrated letter object.
 * Returns null if the letter has no audio/music attached.
 */
export function resolveLetterSoundtrack(design, letter) {
  const source = letter || design;
  if (!source) return null;
  const track = resolveSongDescriptor(source);
  if (track) return { ...track, kind: "song" };

  // 1. Sealed share cover metadata from `/api/seal`
  if (design?.turntable && !letter) {
    const tt = design.turntable;
    if (tt.kind === "audio" && tt.key) {
      return {
        kind: "audio",
        key: tt.key,
        size: tt.size || 0,
        mime: tt.mime || "audio/webm",
        title: "Voice Note",
        subtitle: tt.duration ? formatSec(tt.duration) : "Attached audio",
      };
    }
    if (tt.kind === "musicBox" && tt.melody) {
      const mel = MUSICBOX_MELODIES.find((m) => m.value === tt.melody);
      return {
        kind: "musicBox",
        melody: tt.melody,
        title: mel?.label || "Music Box Melody",
        subtitle: "Instrumental",
      };
    }
  }

  // 2. Full letter or draft preview: prefer Music Box as background turntable soundtrack,
  //    falling back cleanly to an attached Voice Note / audio recording.
  const musicBoxGift = (source.gifts || []).find((g) => g?.type === "musicBox");
  if (musicBoxGift) {
    const melodyId = musicBoxGift.config?.melody || "canon-in-d";
    const mel = MUSICBOX_MELODIES.find((m) => m.value === melodyId);
    return {
      kind: "musicBox",
      melody: melodyId,
      title: mel?.label || "Canon in D",
      subtitle: "Music Box",
    };
  }

  const audioAsset = (source.assets || []).find((m) =>
    m?.mime?.startsWith("audio/"),
  );
  if (audioAsset) {
    const dur = source.voiceNote?.durationSeconds || 0;
    return {
      kind: "audio",
      key: audioAsset.key,
      size: audioAsset.size || 0,
      mime: audioAsset.mime || "audio/webm",
      title: "Voice Note",
      subtitle: dur ? formatSec(dur) : "Attached audio",
    };
  }

  return null;
}

function formatSec(sec) {
  const n = Math.max(0, Math.round(sec || 0));
  const m = Math.floor(n / 60);
  const s = String(n % 60).padStart(2, "0");
  return `${m}:${s}`;
}

/**
 * Persistent soundtrack playback controller shared seamlessly across the sealed-envelope
 * turntable and the post-opening mini-record widget.
 * Strictly plays ONLY on explicit user click/tap (never autoplays, never fetches on mount).
 */
export function useLetterSoundtrack({ soundtrack, letterId, token }) {
  const songPlayer = useSongPlayer(true);
  const isSong = soundtrack?.kind === "song";
  const songKey = isSong ? soundtrack.id : "";
  const prevSongKeyRef = useRef(songKey);
  useEffect(() => {
    if (prevSongKeyRef.current && prevSongKeyRef.current !== songKey) {
      songPlayer.stop();
    }
    prevSongKeyRef.current = songKey;
  }, [songKey, songPlayer.stop]);
  useEffect(() => songPlayer.stop, [songPlayer.stop]);
  const sourceId = useId();
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [audioError, setAudioError] = useState(false);

  const musicPlayerRef = useRef(null);
  const htmlAudioRef = useRef(null);
  const blobUrlRef = useRef("");
  const loadedKeyRef = useRef("");

  const stop = useCallback(() => {
    setPlaying(false);
    musicPlayerRef.current?.stop();
    if (htmlAudioRef.current) {
      htmlAudioRef.current.pause();
    }
  }, []);

  // Yield cleanly whenever another audio player (Voice Note / Music Box gift / Video) starts
  useEffect(() => subscribeAudioYield(sourceId, stop), [sourceId, stop]);

  // Cleanup all audio resources cleanly on unmount or when soundtrack disappears
  useEffect(() => {
    return () => {
      musicPlayerRef.current?.dispose();
      musicPlayerRef.current = null;
      if (htmlAudioRef.current) {
        htmlAudioRef.current.pause();
        htmlAudioRef.current.src = "";
        htmlAudioRef.current = null;
      }
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = "";
      }
    };
  }, []);

  // Stop if soundtrack becomes unavailable
  useEffect(() => {
    if (!soundtrack) stop();
  }, [soundtrack, stop]);

  const play = useCallback(
    async (override) => {
      const target = override || soundtrack;
      if (!target) return;
      if (target.kind === "song") {
        songPlayer.play(target);
        return;
      }
      if (playing || loading) return;
      setAudioError(false);

      if (target.kind === "musicBox") {
        claimAudioFocus(sourceId);
        if (!musicPlayerRef.current) {
          musicPlayerRef.current = createMusicBoxPlayer();
        }
        musicPlayerRef.current.play(target.melody || "canon-in-d");
        setPlaying(true);
        return;
      }

      if (target.kind === "audio" && target.key) {
        try {
          setLoading(true);
          claimAudioFocus(sourceId);
          if (loadedKeyRef.current !== target.key || !blobUrlRef.current) {
            const blob = await fetchAudioBlob({
              id: token ? undefined : letterId,
              token,
              key: target.key,
              size: target.size,
              mime: target.mime,
            });
            if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
            blobUrlRef.current = URL.createObjectURL(blob);
            loadedKeyRef.current = target.key;
          }
          if (!htmlAudioRef.current) {
            const el = new Audio();
            el.preload = "none";
            el.addEventListener("ended", () => setPlaying(false));
            el.addEventListener("pause", () => setPlaying(false));
            el.addEventListener("play", () => setPlaying(true));
            htmlAudioRef.current = el;
          }
          if (htmlAudioRef.current.src !== blobUrlRef.current) {
            htmlAudioRef.current.src = blobUrlRef.current;
          }
          await htmlAudioRef.current.play();
          setPlaying(true);
        } catch {
          setAudioError(true);
          setPlaying(false);
        } finally {
          setLoading(false);
        }
      }
    },
    [soundtrack, songPlayer, playing, loading, letterId, token, sourceId],
  );

  const toggle = useCallback(async () => {
    if (!soundtrack) return;
    if (playing) {
      stop();
      return;
    }
    await play(soundtrack);
  }, [soundtrack, playing, stop, play]);

  if (isSong) {
    return {
      ...songPlayer,
      play: (override) => songPlayer.play(override || soundtrack),
      toggle: () => songPlayer.toggle(soundtrack),
    };
  }
  return { playing, loading, audioError, progress: 0, play, toggle, stop };
}

function RisingMusicNoteSvg({ kind }) {
  if (kind === "beamed") {
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M9.5 17.5V6.6l9-2.1v10.6"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M9.5 9.4l9-2.1"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <ellipse
          cx="7.3"
          cy="17.8"
          rx="2.6"
          ry="1.9"
          transform="rotate(-18 7.3 17.8)"
          fill="currentColor"
        />
        <ellipse
          cx="16.3"
          cy="15.5"
          rx="2.6"
          ry="1.9"
          transform="rotate(-18 16.3 15.5)"
          fill="currentColor"
        />
      </svg>
    );
  }
  if (kind === "double") {
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M11 18.2V5.4c2.4.7 4.7 2.2 5.4 4.3.5 1.4.1 2.9-.8 3.9"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M11 8.5c1.9.6 3.5 1.7 4.1 3.1"
          stroke="currentColor"
          strokeWidth="1.45"
          strokeLinecap="round"
        />
        <ellipse
          cx="8.5"
          cy="18.3"
          rx="2.8"
          ry="2"
          transform="rotate(-20 8.5 18.3)"
          fill="currentColor"
        />
      </svg>
    );
  }
  if (kind === "grace") {
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M11.6 17.8V6.2c2.1.4 3.9 1.6 4.4 3.4"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <ellipse
          cx="9.3"
          cy="18"
          rx="2.5"
          ry="1.85"
          transform="rotate(-20 9.3 18)"
          fill="currentColor"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M11.2 18.2V5.6c2.6.8 4.8 2.4 5.2 4.7.2 1.2-.2 2.4-.9 3.2"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <ellipse
        cx="8.7"
        cy="18.3"
        rx="2.75"
        ry="1.95"
        transform="rotate(-20 8.7 18.3)"
        fill="currentColor"
      />
    </svg>
  );
}

const RISING_NOTES = [
  { id: "n1", kind: "eighth", cls: "is-n1" },
  { id: "n2", kind: "beamed", cls: "is-n2" },
  { id: "n3", kind: "grace", cls: "is-n3" },
  { id: "n4", kind: "double", cls: "is-n4" },
  { id: "n5", kind: "eighth", cls: "is-n5" },
  { id: "n6", kind: "beamed", cls: "is-n6" },
];

function MiniVinylDiscSvg({ uid, artworkUrl, labelTint, accentTint, framed = false }) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={framed ? "vinyl-inline-disc-svg" : "vinyl-pill-disc-svg"}
      aria-hidden="true"
      shapeRendering="geometricPrecision"
    >
      <defs>
        <radialGradient id={`${uid}-dlp`} cx="45%" cy="42%" r="58%">
          <stop offset="0%" stopColor="#2d2a33" />
          <stop offset="45%" stopColor="#141218" />
          <stop offset="100%" stopColor="#0a090d" />
        </radialGradient>
        <linearGradient id={`${uid}-dsheen`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="46%" stopColor="#ffffff" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <clipPath id={`${uid}-dart-clip`}>
          <circle cx="24" cy="24" r="9.8" />
        </clipPath>
      </defs>
      {framed && (
        <>
          <rect x="1" y="1" width="46" height="46" rx="9" fill="#5e361e" stroke="#361c0d" strokeWidth="1" />
          <rect x="4" y="4" width="40" height="40" rx="6" fill="#18151b" />
        </>
      )}
      <g className="vinyl-platter-spin" style={{ transformOrigin: "24px 24px" }}>
        <circle cx="24" cy="24" r={framed ? 17.5 : 21.5} fill={`url(#${uid}-dlp)`} stroke="#36323c" strokeWidth="0.7" />
        <circle cx="24" cy="24" r={framed ? 15 : 18.4} fill="none" stroke="#ffffff" strokeOpacity="0.09" strokeWidth="0.6" />
        <circle cx="24" cy="24" r={framed ? 12.6 : 15.2} fill="none" stroke="#ffffff" strokeOpacity="0.07" strokeWidth="0.6" />
        <circle cx="24" cy="24" r="10.2" fill={labelTint} stroke={accentTint} strokeWidth="1" />
        {artworkUrl ? (
          <image
            href={artworkUrl}
            x="14.2"
            y="14.2"
            width="19.6"
            height="19.6"
            preserveAspectRatio="xMidYMid slice"
            clipPath={`url(#${uid}-dart-clip)`}
          />
        ) : (
          <>
            <circle cx="24" cy="24" r="7.2" fill="none" stroke={accentTint} strokeOpacity="0.34" strokeWidth="0.6" />
            <circle cx="24" cy="18.2" r="1" fill={accentTint} />
          </>
        )}
        <circle cx="24" cy="24" r="2.2" fill="#e6e2dc" stroke="#3e3936" strokeWidth="0.6" />
        <circle cx="23.5" cy="23.5" r="0.7" fill="#ffffff" />
      </g>
      <path
        d={framed ? "M24,24 L11,11 A17.5,17.5 0 0,1 22,6.5 Z" : "M24,24 L8.5,8.5 A21.5,21.5 0 0,1 21,2.5 Z"}
        fill={`url(#${uid}-dsheen)`}
        pointerEvents="none"
      />
      {framed && (
        <g className="vinyl-inline-arm" style={{ transformOrigin: "39px 10px" }}>
          <circle cx="39" cy="10" r="2.7" fill="#b7b2aa" stroke="#221f25" strokeWidth="0.7" />
          <path d="M39,10 L38.5,24 Q38,31 33.5,35.5" fill="none" stroke="#dbd7d0" strokeWidth="1.4" strokeLinecap="round" />
          <rect x="31.5" y="34.5" width="3.2" height="4.4" rx="0.8" transform="rotate(24 33 36.5)" fill={accentTint} />
        </g>
      )}
    </svg>
  );
}

/**
 * Realistic Vintage Wooden Vinyl Turntable & Editorial Audio Players:
 * - `variant="stage"`: Elevated top-down hi-fi walnut turntable for Step 4 / Receiver sealed stage.
 * - `variant="inline"`: Sleek, single-row editorial audio strip for Step 5 Preview (inline `Artist · Apple Music ↗`).
 * - `variant="mini"`: Sculptural front-3/4 walnut turntable with hinged smoked-acrylic dust cover,
 *   brushed aluminum platter, spinning foreshortened vinyl LP, articulated tonearm, and integrated track bar.
 */
export function VinylTurntable({
  soundtrack,
  playing,
  loading = false,
  audioError = false,
  progress = 0,
  onToggle,
  paper = "Cream",
  seal = "Bordeaux",
  variant = "stage", // "stage" | "inline" | "mini"
}) {
  const uid = useId().replace(/:/g, "");
  const labelTint = useMemo(
    () => paperColors[paper] || "#f9f1e4",
    [paper],
  );
  const accentTint = useMemo(
    () => (seal && seal !== "None" && wax[seal]) || "#703d4b",
    [seal],
  );

  if (!soundtrack) return null;

  const isAppleSong =
    soundtrack.kind === "song" &&
    (soundtrack.provider === "apple" || soundtrack.trackViewUrl?.includes("apple.com"));
  const ctaLabel = loading ? "Loading…" : playing ? "Pause" : "Play";
  const artistText =
    soundtrack.kind === "song"
      ? soundtrack.artist || ""
      : soundtrack.kind === "musicBox"
        ? "Music box soundtrack"
        : soundtrack.subtitle || "Voice soundtrack";
  const hasRealProgress = soundtrack.kind === "song" && (playing || progress > 0);
  const progressWidth = hasRealProgress
    ? `${Math.max(4, Math.min(100, Math.round(progress * 100)))}%`
    : undefined;

  // Sculptural Front-3/4 Open-Lid Walnut Mini Turntable Dock (Opened Letter View)
  if (variant === "mini") {
    return (
      <aside
        className={`vinyl-mini-dock is-sculpted${playing ? " is-playing" : ""}`}
        aria-label="Letter soundtrack player"
      >
        <button
          type="button"
          className="vinyl-mini-btn is-sculpted"
          aria-pressed={playing}
          aria-label={playing ? `Pause ${soundtrack.title}` : `Play ${soundtrack.title}`}
          disabled={loading}
          onClick={onToggle}
        >
          {/* Sculptural Front-3/4 Walnut Turntable with Hinged Smoked-Acrylic Dust Cover */}
          <span className="vinyl-mini-stage" aria-hidden="true">
            {/* Rising Musical Notes (drifting upward & vanishing while playing) */}
            <span
              className="vinyl-smoke-notes"
              aria-hidden="true"
              style={{ "--note-accent": accentTint }}
            >
              {RISING_NOTES.map((note) => (
                <span key={note.id} className={`vinyl-smoke-note ${note.cls}`}>
                  <RisingMusicNoteSvg kind={note.kind} />
                </span>
              ))}
            </span>

            <span className="vinyl-mini-lid-pivot">
              {/* Hinged Translucent Smoked-Acrylic Dust Cover */}
              <svg
                viewBox="0 0 180 78"
                className="vinyl-mini-lid-svg"
                shapeRendering="geometricPrecision"
              >
                <defs>
                  <linearGradient id={`${uid}-lid-tint`} x1="0" y1="0" x2="0.15" y2="1">
                    <stop offset="0%" stopColor="#9c8a7c" stopOpacity="0.34" />
                    <stop offset="16%" stopColor="#d8cbc0" stopOpacity="0.22" />
                    <stop offset="68%" stopColor="#c7b8aa" stopOpacity="0.26" />
                    <stop offset="100%" stopColor="#7a685b" stopOpacity="0.36" />
                  </linearGradient>
                  <linearGradient id={`${uid}-lid-top`} x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#b09e8e" stopOpacity="0.46" />
                    <stop offset="50%" stopColor="#ede4da" stopOpacity="0.36" />
                    <stop offset="100%" stopColor="#9f8c7c" stopOpacity="0.46" />
                  </linearGradient>
                  <linearGradient id={`${uid}-lid-sheen`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                    <stop offset="42%" stopColor="#ffffff" stopOpacity="0.32" />
                    <stop offset="54%" stopColor="#ffffff" stopOpacity="0.06" />
                    <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                  </linearGradient>
                </defs>

                {/* Top angled acrylic roof lip */}
                <polygon
                  points="18,4 162,4 168,14 12,14"
                  fill={`url(#${uid}-lid-top)`}
                  stroke="#3a2f2e"
                  strokeOpacity="0.58"
                  strokeWidth="1"
                  strokeLinejoin="round"
                />
                {/* Main smoked-acrylic back/front shield */}
                <polygon
                  points="12,14 168,14 162,76 18,76"
                  fill={`url(#${uid}-lid-tint)`}
                  stroke="#382d2d"
                  strokeOpacity="0.62"
                  strokeWidth="1.1"
                  strokeLinejoin="round"
                />
                {/* Diagonal soft window reflection across smoked acrylic */}
                <polygon
                  points="32,15 74,15 44,75 20,75"
                  fill={`url(#${uid}-lid-sheen)`}
                />
                <polygon
                  points="118,15 138,15 120,75 104,75"
                  fill="#ffffff"
                  fillOpacity="0.11"
                />
                {/* Inner beveled acrylic side edges */}
                <line x1="18" y1="5" x2="21" y2="75" stroke="#ffffff" strokeOpacity="0.34" strokeWidth="0.9" />
                <line x1="162" y1="5" x2="159" y2="75" stroke="#362826" strokeOpacity="0.22" strokeWidth="0.9" />
                {/* Classic minimalist center smoked badge tab */}
                <rect
                  x="81"
                  y="36"
                  width="18"
                  height="6"
                  rx="1.2"
                  fill="#292224"
                  fillOpacity="0.82"
                  stroke="#8b7b72"
                  strokeOpacity="0.45"
                  strokeWidth="0.6"
                />
                <line x1="85" y1="39" x2="95" y2="39" stroke="#d5c2a8" strokeOpacity="0.65" strokeWidth="0.8" />
                {/* Dual metallic back lid hinges */}
                <rect x="33" y="70" width="13" height="7" rx="1.2" fill="#4f4844" stroke="#251f1d" strokeWidth="0.7" />
                <rect x="134" y="70" width="13" height="7" rx="1.2" fill="#4f4844" stroke="#251f1d" strokeWidth="0.7" />
              </svg>
            </span>

            {/* Front-3/4 Walnut Cabinet, Brushed Aluminum Platter, Spinning LP & Tonearm */}
            <svg
              viewBox="0 0 180 68"
              className="vinyl-mini-body-svg"
              shapeRendering="geometricPrecision"
            >
              <defs>
                {/* Warm American walnut top deck */}
                <linearGradient id={`${uid}-wtop`} x1="0" y1="0" x2="1" y2="0.4">
                  <stop offset="0%" stopColor="#94603e" />
                  <stop offset="45%" stopColor="#7c4b2d" />
                  <stop offset="100%" stopColor="#653920" />
                </linearGradient>
                {/* Rich horizontal-grain walnut front fascia */}
                <linearGradient id={`${uid}-wfront`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#7a492b" />
                  <stop offset="32%" stopColor="#65391f" />
                  <stop offset="78%" stopColor="#4f2a15" />
                  <stop offset="100%" stopColor="#3c1f0e" />
                </linearGradient>
                {/* Machined brushed-silver aluminum platter edge */}
                <linearGradient id={`${uid}-alu`} x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#767370" />
                  <stop offset="18%" stopColor="#ece9e4" />
                  <stop offset="38%" stopColor="#a7a4a0" />
                  <stop offset="62%" stopColor="#e6e3dd" />
                  <stop offset="84%" stopColor="#85817e" />
                  <stop offset="100%" stopColor="#5c5957" />
                </linearGradient>
                {/* Foreshortened glossy black vinyl LP */}
                <linearGradient id={`${uid}-vlp`} x1="0" y1="0" x2="1" y2="0.3">
                  <stop offset="0%" stopColor="#121115" />
                  <stop offset="28%" stopColor="#2c2a32" />
                  <stop offset="50%" stopColor="#100f13" />
                  <stop offset="76%" stopColor="#29272f" />
                  <stop offset="100%" stopColor="#0c0b0e" />
                </linearGradient>
                {/* Brushed brass hardware */}
                <linearGradient id={`${uid}-mbrass`} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#f0d79d" />
                  <stop offset="55%" stopColor="#bd914d" />
                  <stop offset="100%" stopColor="#7f5b25" />
                </linearGradient>
                {/* Soft contact shadow beneath isolation feet */}
                <radialGradient id={`${uid}-mshad`} cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#2b141c" stopOpacity="0.32" />
                  <stop offset="72%" stopColor="#2b141c" stopOpacity="0.1" />
                  <stop offset="100%" stopColor="#2b141c" stopOpacity="0" />
                </radialGradient>
                <clipPath id={`${uid}-rim-clip`}>
                  <path d="M26,24 L26,29.6 A50,11.5 0 0 0 126,29.6 L126,24 Z" />
                </clipPath>
                <clipPath id={`${uid}-platter-clip`}>
                  <ellipse cx="76" cy="23.2" rx="49.5" ry="11" />
                </clipPath>
                <clipPath id={`${uid}-mini-disc-art`}>
                  <circle cx="0" cy="0" r="16.8" />
                </clipPath>
              </defs>

              {/* Soft Grounded Desk Contact Shadow */}
              <ellipse cx="90" cy="63" rx="80" ry="4.5" fill={`url(#${uid}-mshad)`} />

              {/* Matte-Black Low-Profile Isolation Feet */}
              <path d="M23,55 L39,55 L37.5,61 Q31,62.5 24.5,61 Z" fill="#1b191d" stroke="#0d0c0f" strokeWidth="0.7" />
              <line x1="25" y1="57.5" x2="37" y2="57.5" stroke="#454149" strokeWidth="0.7" />
              <path d="M141,55 L157,55 L155.5,61 Q149,62.5 142.5,61 Z" fill="#1b191d" stroke="#0d0c0f" strokeWidth="0.7" />
              <line x1="143" y1="57.5" x2="155" y2="57.5" stroke="#454149" strokeWidth="0.7" />

              {/* Walnut Plinth Top Perspective Plane */}
              <polygon
                points="18,16 162,16 173,36 7,36"
                fill={`url(#${uid}-wtop)`}
                stroke="#3d2111"
                strokeWidth="0.9"
                strokeLinejoin="round"
              />
              {/* Dark recessed brushed deck inlay plate on top surface */}
              <polygon
                points="23,18.5 157,18.5 165.5,33.5 14.5,33.5"
                fill="#1d1b20"
                stroke="#111013"
                strokeWidth="0.8"
              />
              {/* Subtle brushed metallic deck trim line */}
              <line x1="16" y1="33" x2="164" y2="33" stroke="#ffffff" strokeOpacity="0.1" strokeWidth="0.7" />

              {/* Walnut Front Fascia */}
              <rect
                x="7"
                y="36"
                width="166"
                height="20"
                rx="2.4"
                fill={`url(#${uid}-wfront)`}
                stroke="#341a0c"
                strokeWidth="1"
              />
              {/* Top front bevel highlight */}
              <line x1="8" y1="36.8" x2="172" y2="36.8" stroke="#c8926a" strokeOpacity="0.48" strokeWidth="0.9" />
              {/* Organic horizontal walnut grain lines */}
              <g stroke="#2a1308" strokeOpacity="0.28" strokeWidth="0.75" fill="none">
                <path d="M9,41 Q52,39.5 96,41.5 T171,40.5" />
                <path d="M9,46 Q62,48 114,45.5 T171,47" />
                <path d="M9,51.5 Q46,50.5 88,52.5 T171,51" />
              </g>
              {/* Recessed minimalist brass center emblem plate */}
              <rect
                x="80"
                y="43.5"
                width="20"
                height="5"
                rx="1"
                fill="#221918"
                stroke={`url(#${uid}-mbrass)`}
                strokeWidth="0.75"
              />
              <circle cx="90" cy="46" r="1.2" fill={`url(#${uid}-mbrass)`} />
              <line x1="83.5" y1="46" x2="87.2" y2="46" stroke="#d8b371" strokeOpacity="0.7" strokeWidth="0.6" />
              <line x1="92.8" y1="46" x2="96.5" y2="46" stroke="#d8b371" strokeOpacity="0.7" strokeWidth="0.6" />

              {/* Subtle Front Warm-Amber Power LED Indicator */}
              <circle
                cx="162"
                cy="46"
                r="1.9"
                fill={playing ? "#f6c667" : "#402b24"}
                stroke="#1d110c"
                strokeWidth="0.6"
              />
              {playing && (
                <circle cx="162" cy="46" r="4.5" fill="#f7c86b" opacity="0.34" />
              )}

              {/* Machined Silver Aluminum Platter Cylinder */}
              <path
                d="M25,24 L25,29.8 A51,11.8 0 0 0 127,29.8 L127,24 Z"
                fill={`url(#${uid}-alu)`}
                stroke="#3a3736"
                strokeWidth="0.7"
              />
              {/* Animated strobe-rim dots scrolling clockwise along aluminum platter edge */}
              <g clipPath={`url(#${uid}-rim-clip)`}>
                <g className="vinyl-mini-strobe-dots" opacity="0.52">
                  {[26, 36, 46, 56, 66, 76, 86, 96, 106, 116, 126, 136].map((dx) => (
                    <rect key={dx} x={dx} y="27.2" width="2.4" height="1.25" rx="0.5" fill="#2b282c" />
                  ))}
                </g>
              </g>

              {/* Black Rubber Platter Rim */}
              <ellipse cx="76" cy="24" rx="51" ry="11.8" fill="#17161a" stroke="#5a585c" strokeWidth="0.65" />

              {/* True Foreshortened 3/4 Spinning 33⅓ RPM Vinyl LP + Center Record Label */}
              <g transform="translate(76, 23.2) scale(1, 0.222)">
                <g className="vinyl-mini-disc-spin">
                  <circle cx="0" cy="0" r="49.5" fill={`url(#${uid}-vlp)`} />
                  {/* Concentric LP micro-grooves */}
                  <circle cx="0" cy="0" r="45.5" fill="none" stroke="#ffffff" strokeOpacity="0.13" strokeWidth="1.2" />
                  <circle cx="0" cy="0" r="39.5" fill="none" stroke="#ffffff" strokeOpacity="0.1" strokeWidth="1.1" />
                  <circle cx="0" cy="0" r="33.5" fill="none" stroke="#ffffff" strokeOpacity="0.12" strokeWidth="1.1" />
                  <circle cx="0" cy="0" r="27.5" fill="none" stroke="#ffffff" strokeOpacity="0.09" strokeWidth="1" />
                  {/* Rotating organic groove shimmer arcs so the black LP visibly spins */}
                  <path
                    d="M 28 -32 A 42.5 42.5 0 0 1 40 -14"
                    fill="none"
                    stroke="#ffffff"
                    strokeOpacity="0.24"
                    strokeWidth="4.4"
                    strokeLinecap="round"
                  />
                  <path
                    d="M -28 32 A 42.5 42.5 0 0 1 -40 14"
                    fill="none"
                    stroke="#ffffff"
                    strokeOpacity="0.2"
                    strokeWidth="3.8"
                    strokeLinecap="round"
                  />
                  <path
                    d="M -18 -29 A 34 34 0 0 1 6 -33.5"
                    fill="none"
                    stroke="#ffffff"
                    strokeOpacity="0.16"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 18 29 A 34 34 0 0 1 -6 33.5"
                    fill="none"
                    stroke="#ffffff"
                    strokeOpacity="0.14"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />

                  {/* Spinning Center Record Label (Album Artwork or Stationery Label) */}
                  <circle cx="0" cy="0" r="18" fill={labelTint} stroke={accentTint} strokeWidth="2.4" />
                  {soundtrack.artworkUrl ? (
                    <image
                      href={soundtrack.artworkUrl}
                      x="-17"
                      y="-17"
                      width="34"
                      height="34"
                      preserveAspectRatio="xMidYMid slice"
                      clipPath={`url(#${uid}-mini-disc-art)`}
                    />
                  ) : (
                    <>
                      <circle cx="0" cy="0" r="13.5" fill="none" stroke={accentTint} strokeOpacity="0.45" strokeWidth="1.2" />
                      <path
                        d="M -9 -5.5 A 10.5 10.5 0 0 1 9 -5.5"
                        fill="none"
                        stroke={accentTint}
                        strokeOpacity="0.8"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                      />
                      <path
                        d="M -7 6.5 A 9.5 9.5 0 0 0 7 6.5"
                        fill="none"
                        stroke={accentTint}
                        strokeOpacity="0.48"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                      />
                      <circle cx="11.2" cy="0" r="2.4" fill={accentTint} />
                      <circle cx="-11.2" cy="0" r="1.6" fill={accentTint} fillOpacity="0.58" />
                    </>
                  )}
                  <circle cx="0" cy="0" r="3.4" fill="#18161a" />
                </g>
              </g>

              {/* Fixed Overhead Ambient Specular Light Reflection Across Spinning Vinyl */}
              <g clipPath={`url(#${uid}-platter-clip)`} className="vinyl-mini-glint" pointerEvents="none">
                <polygon points="34,11 52,11 72,36 54,36" fill="#ffffff" fillOpacity="0.14" />
                <polygon points="94,11 106,11 122,36 110,36" fill="#ffffff" fillOpacity="0.1" />
              </g>

              {/* Gleaming vertical chrome center spindle pin */}
              <rect x="74.9" y="18.6" width="2.2" height="5" rx="1" fill="#e6e3de" stroke="#45413e" strokeWidth="0.5" />
              <circle cx="76" cy="18.8" r="0.9" fill="#ffffff" />

              {/* Right-Side Deck Controls */}
              <ellipse cx="151" cy="29.5" rx="5.2" ry="2.2" fill={`url(#${uid}-alu)`} stroke="#1d1b20" strokeWidth="0.7" />
              <rect x="145.8" y="27.2" width="10.4" height="2.4" rx="1" fill="#c9c5be" stroke="#2c2a2e" strokeWidth="0.55" />

              {/* Front-3/4 Articulated Tonearm Assembly */}
              <ellipse cx="143" cy="20.5" rx="7.5" ry="3.4" fill="#2c2930" stroke="#111014" strokeWidth="0.7" />
              <rect x="139" y="14.5" width="8" height="6" rx="2" fill="#3a373f" stroke="#16151a" strokeWidth="0.65" />
              <ellipse cx="149.5" cy="15.2" rx="4.2" ry="3.2" fill={`url(#${uid}-alu)`} stroke="#2a282c" strokeWidth="0.65" />
              <g className={`vinyl-mini-arm${playing ? " is-engaged" : ""}`} style={{ transformOrigin: "142px 17px" }}>
                <path
                  d="M142,18.5 Q134,24.5 117,27.5"
                  fill="none"
                  stroke="#09080b"
                  strokeOpacity="0.45"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <path
                  d="M142,16.5 Q134,22.5 117,25.2"
                  fill="none"
                  stroke="#ddd9d2"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
                <path
                  d="M142,16 Q134,22 117,24.7"
                  fill="none"
                  stroke="#ffffff"
                  strokeOpacity="0.6"
                  strokeWidth="0.7"
                  strokeLinecap="round"
                />
                <g transform="translate(115, 25.4) rotate(-8)">
                  <rect x="-5.5" y="-2.2" width="8" height="4.2" rx="1.1" fill="#232127" stroke="#85817e" strokeWidth="0.6" />
                  <rect x="-4.5" y="1.4" width="3" height="2" rx="0.6" fill={accentTint} />
                </g>
              </g>
              <circle cx="142.5" cy="16" r="2.6" fill="#524f57" stroke="#c8c4be" strokeWidth="0.65" />
            </svg>
          </span>

          {/* Integrated Frosted Editorial Track Bar */}
          <span className="vinyl-mini-bar">
            {playing && (
              <span className="vinyl-mini-eq" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
            )}
            <span className="vinyl-mini-title" dir="auto">
              {loading ? "Loading…" : soundtrack.title}
            </span>
            {soundtrack.isExplicit && <ExplicitBadge />}
            <span className="vinyl-mini-icon" aria-hidden="true">
              {playing ? <Pause /> : <Play />}
            </span>
          </span>
        </button>

        {isAppleSong && (
          <div className="vinyl-mini-credit">
            <AppleMusicLink track={soundtrack} />
          </div>
        )}
        {audioError && (
          <p role="status" className="vinyl-audio-err">
            Playback unavailable. Try again.
          </p>
        )}
      </aside>
    );
  }

  // Sleek Single-Row Editorial Audio Strip (Step 5 Preview)
  if (variant === "inline") {
    return (
      <div
        className={`vinyl-mini-dock is-inline${playing ? " is-playing" : ""}${hasRealProgress ? " has-progress" : ""}`}
      >
        <div className="vinyl-inline-row">
          <button
            type="button"
            className="vinyl-inline-thumb-btn"
            aria-pressed={playing}
            aria-label={playing ? `Pause ${soundtrack.title}` : `Play ${soundtrack.title}`}
            disabled={loading}
            onClick={onToggle}
          >
            <MiniVinylDiscSvg
              uid={uid}
              artworkUrl={soundtrack.artworkUrl}
              labelTint={labelTint}
              accentTint={accentTint}
              framed
            />
          </button>

          <div className="vinyl-inline-meta">
            <div className="vinyl-inline-copy">
              <span className="music-title-row">
                <strong className="vinyl-mini-title" dir="auto">
                  {loading ? "Loading…" : soundtrack.title}
                </strong>
                {soundtrack.isExplicit && <ExplicitBadge />}
              </span>
              <span className="vinyl-inline-sub" dir="auto">
                {artistText && <span className="vinyl-inline-artist">{artistText}</span>}
                {artistText && isAppleSong && (
                  <span className="vinyl-inline-dot" aria-hidden="true">
                    ·
                  </span>
                )}
                {isAppleSong && <AppleMusicLink track={soundtrack} />}
              </span>
            </div>
            <span className="vinyl-inline-trackbar" aria-hidden="true">
              <span
                className="vinyl-inline-trackbar-fill"
                style={progressWidth ? { width: progressWidth } : undefined}
              />
            </span>
          </div>

          <button
            type="button"
            className="vinyl-inline-play-btn"
            aria-pressed={playing}
            aria-label={playing ? `Pause ${soundtrack.title}` : `Play ${soundtrack.title}`}
            disabled={loading}
            onClick={onToggle}
          >
            {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
          </button>
        </div>
        {audioError && (
          <p role="status" className="vinyl-audio-err is-inline">
            Playback unavailable. Try again.
          </p>
        )}
      </div>
    );
  }

  return (
    <div
      className={`vinyl-stage-unit${playing ? " is-playing" : ""}`}
      aria-label="Vintage vinyl turntable"
    >
      <button
        type="button"
        className="vinyl-deck-hit"
        aria-pressed={playing}
        aria-label={`${ctaLabel} — ${soundtrack.title}`}
        disabled={loading}
        onClick={onToggle}
      >
        <svg
          viewBox="0 0 232 194"
          className="vinyl-deck-svg"
          aria-hidden="true"
          shapeRendering="geometricPrecision"
        >
          <defs>
            {/* Rich bookmatched American walnut wood plinth */}
            <linearGradient id={`${uid}-wood`} x1="0" y1="0" x2="1" y2="0.85">
              <stop offset="0%" stopColor="#9c6540" />
              <stop offset="28%" stopColor="#7f4c2c" />
              <stop offset="66%" stopColor="#5e341c" />
              <stop offset="100%" stopColor="#422210" />
            </linearGradient>
            <linearGradient id={`${uid}-wood-bevel`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#d19a72" stopOpacity="0.58" />
              <stop offset="48%" stopColor="#8a5634" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#261106" stopOpacity="0.58" />
            </linearGradient>
            {/* Brushed dark gunmetal anodized deck plate */}
            <linearGradient id={`${uid}-chassis`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#2b2930" />
              <stop offset="45%" stopColor="#1c1a20" />
              <stop offset="100%" stopColor="#111014" />
            </linearGradient>
            {/* Machined silver aluminum platter rim */}
            <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ece8e2" />
              <stop offset="30%" stopColor="#9a9692" />
              <stop offset="56%" stopColor="#ddd9d2" />
              <stop offset="82%" stopColor="#6a6765" />
              <stop offset="100%" stopColor="#b5b1aa" />
            </linearGradient>
            {/* Deep jet-black vinyl LP with subtle satin sheen */}
            <radialGradient id={`${uid}-lp`} cx="45%" cy="42%" r="58%">
              <stop offset="0%" stopColor="#28262e" />
              <stop offset="38%" stopColor="#141318" />
              <stop offset="78%" stopColor="#0b0a0e" />
              <stop offset="100%" stopColor="#1d1b22" />
            </radialGradient>
            {/* Feathered anisotropic LP light sheen cones (no harsh edges!) */}
            <linearGradient id={`${uid}-sheen-a`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="46%" stopColor="#ffffff" stopOpacity="0.22" />
              <stop offset="58%" stopColor="#fff8ee" stopOpacity="0.09" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>
            {/* Brushed brass hardware */}
            <linearGradient id={`${uid}-brass`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f3dba4" />
              <stop offset="50%" stopColor="#be924d" />
              <stop offset="100%" stopColor="#7a5621" />
            </linearGradient>
            {/* Brushed chrome tonearm metal */}
            <linearGradient id={`${uid}-steel`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#f5f3ef" />
              <stop offset="45%" stopColor="#bab6b0" />
              <stop offset="100%" stopColor="#666361" />
            </linearGradient>
            {/* Warm amber strobe glow */}
            <radialGradient id={`${uid}-amber`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffd98a" stopOpacity="0.95" />
              <stop offset="45%" stopColor="#f4b54a" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#f4b54a" stopOpacity="0" />
            </radialGradient>
            {/* Grounded soft desk shadow */}
            <radialGradient id={`${uid}-shadow`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#2e131c" stopOpacity="0.32" />
              <stop offset="72%" stopColor="#2e131c" stopOpacity="0.1" />
              <stop offset="100%" stopColor="#2e131c" stopOpacity="0" />
            </radialGradient>
            <clipPath id={`${uid}-stage-art-clip`}>
              <circle cx="96" cy="92" r="21.5" />
            </clipPath>
          </defs>

          {/* Grounded tabletop contact shadow */}
          <ellipse cx="116" cy="183" rx="102" ry="9.5" fill={`url(#${uid}-shadow)`} />

          {/* Dual Recessed Chrome Rear Dust-Cover Hinges along top edge */}
          <rect x="40" y="5" width="18" height="5" rx="1.6" fill={`url(#${uid}-rim)`} stroke="#2a272b" strokeWidth="0.7" />
          <rect x="174" y="5" width="18" height="5" rx="1.6" fill={`url(#${uid}-rim)`} stroke="#2a272b" strokeWidth="0.7" />

          {/* Bookmatched Walnut Wooden Plinth */}
          <rect
            x="9"
            y="8"
            width="214"
            height="168"
            rx="12"
            fill={`url(#${uid}-wood)`}
            stroke="#361c0d"
            strokeWidth="1.5"
          />
          {/* Fine organic walnut wood-grain figure */}
          <g stroke="#2c1408" strokeOpacity="0.24" strokeWidth="0.85" fill="none">
            <path d="M12,18 Q68,15.5 128,19 T220,17" />
            <path d="M12,34 Q78,37 148,33 T220,35.5" />
            <path d="M12,68 Q60,71 122,67 T220,69" />
            <path d="M12,118 Q84,114 146,119 T220,116" />
            <path d="M12,146 Q74,143 136,147 T220,144" />
            <path d="M12,165 Q92,168 158,163 T220,166" />
          </g>
          {/* Satin chamfer bevel highlight around plinth */}
          <rect
            x="11.2"
            y="10.2"
            width="209.6"
            height="163.6"
            rx="10"
            fill="none"
            stroke={`url(#${uid}-wood-bevel)`}
            strokeWidth="1.6"
          />

          {/* Subtle Flush Brushed-Brass Corner Pins */}
          {[
            [16.5, 15.5],
            [215.5, 15.5],
            [16.5, 168.5],
            [215.5, 168.5],
          ].map(([sx, sy], i) => (
            <circle
              key={i}
              cx={sx}
              cy={sy}
              r="2.1"
              fill={`url(#${uid}-brass)`}
              stroke="#452b0e"
              strokeWidth="0.55"
            />
          ))}

          {/* Recessed Brushed Gunmetal Anodized Deck Plate */}
          <rect
            x="21"
            y="19"
            width="190"
            height="146"
            rx="6.5"
            fill={`url(#${uid}-chassis)`}
            stroke="#0e0d11"
            strokeWidth="1.4"
          />
          {/* Subtle top/left inner metallic lip */}
          <rect
            x="22.2"
            y="20.2"
            width="187.6"
            height="143.6"
            rx="5.5"
            fill="none"
            stroke="#ffffff"
            strokeOpacity="0.08"
            strokeWidth="0.9"
          />

          {/* Platter Well Shadow & Machined Aluminum Bevel Rim */}
          <circle cx="96" cy="92" r="67.5" fill="#0b0a0e" opacity="0.7" />
          <circle
            cx="96"
            cy="92"
            r="65.5"
            fill={`url(#${uid}-rim)`}
            stroke="#141318"
            strokeWidth="1.2"
          />
          <circle
            cx="96"
            cy="92"
            r="62.8"
            fill="none"
            stroke="#343238"
            strokeWidth="1.4"
            strokeDasharray="1.6 2.5"
            opacity="0.72"
          />

          {/* Spinning 33⅓ RPM Vinyl LP */}
          <g className="vinyl-platter-spin" style={{ transformOrigin: "96px 92px" }}>
            <circle cx="96" cy="92" r="60.8" fill={`url(#${uid}-lp)`} />
            {/* Layered LP Track Bands & Fine Concentric Micro-Grooves */}
            {[57, 54, 50.5, 47.5, 44, 40.5, 37, 33.5, 30].map((gr, idx) => (
              <circle
                key={gr}
                cx="96"
                cy="92"
                r={gr}
                fill="none"
                stroke="#ffffff"
                strokeOpacity={idx === 2 || idx === 6 ? "0.12" : idx % 2 === 0 ? "0.07" : "0.04"}
                strokeWidth={idx === 2 || idx === 6 ? "0.85" : "0.6"}
              />
            ))}
            {/* Glossy dead-wax lead-out ring */}
            <circle cx="96" cy="92" r="26.2" fill="none" stroke="#ffffff" strokeOpacity="0.11" strokeWidth="0.75" />

            {/* Center Record Label: Album Artwork (when soundtrack has cover) or Vintage Stationery Label */}
            <circle cx="96" cy="92" r="23" fill={labelTint} stroke={accentTint} strokeWidth="1.8" />
            {soundtrack.artworkUrl ? (
              <>
                <image
                  href={soundtrack.artworkUrl}
                  x="74.5"
                  y="70.5"
                  width="43"
                  height="43"
                  preserveAspectRatio="xMidYMid slice"
                  clipPath={`url(#${uid}-stage-art-clip)`}
                />
                <circle
                  cx="96"
                  cy="92"
                  r="21.5"
                  fill="none"
                  stroke="#000000"
                  strokeOpacity="0.22"
                  strokeWidth="0.9"
                />
                <circle
                  cx="96"
                  cy="92"
                  r="7.2"
                  fill={labelTint}
                  fillOpacity="0.22"
                  stroke="#ffffff"
                  strokeOpacity="0.38"
                  strokeWidth="0.6"
                />
              </>
            ) : (
              <>
                <circle cx="96" cy="92" r="19.8" fill="none" stroke={accentTint} strokeOpacity="0.34" strokeWidth="0.65" />
                <circle cx="96" cy="92" r="12.5" fill="none" stroke={accentTint} strokeOpacity="0.18" strokeWidth="0.5" />
                {/* Crisp uncramped label typography */}
                <text
                  x="96"
                  y="81.8"
                  textAnchor="middle"
                  fill={accentTint}
                  fontSize="3.6"
                  fontWeight="700"
                  letterSpacing="0.55"
                  fontFamily="system-ui, sans-serif"
                >
                  SIDE A · 33⅓
                </text>
                <text
                  x="96"
                  y="104.2"
                  textAnchor="middle"
                  fill="#4d2633"
                  fontSize="3.9"
                  fontWeight="600"
                  letterSpacing="0.45"
                  fontFamily="Georgia, serif"
                >
                  {soundtrack.kind === "audio" ? "VOICE NOTE" : "KEEPSAKE"}
                </text>
                {/* Tiny accent index dot so LP spin reads immediately */}
                <circle cx="96" cy="75.2" r="1.25" fill={accentTint} />
              </>
            )}
            {/* Pressed inner spindle ring & gleaming chrome pin */}
            <circle cx="96" cy="92" r="5" fill="none" stroke="#000000" strokeOpacity="0.1" strokeWidth="0.8" />
            <circle cx="96" cy="92" r="3.2" fill="#e2dfd9" stroke="#45413e" strokeWidth="0.85" />
            <circle cx="95.1" cy="91.1" r="1.05" fill="#ffffff" />
          </g>

          {/* Soft Feathered Overhead Anisotropic Vinyl Light Reflections */}
          <g pointerEvents="none">
            <path d="M96,92 L50,48 A60,60 0 0,1 86,32 Z" fill={`url(#${uid}-sheen-a)`} />
            <path d="M96,92 L142,136 A60,60 0 0,1 106,152 Z" fill={`url(#${uid}-sheen-a)`} />
          </g>

          {/* Left Deck Controls: Machined Rotary Power/Speed Dial & Strobe Pilot Lamp */}
          {/* Brushed Rotary Speed Knob (top-left) */}
          <circle cx="35" cy="34" r="7.5" fill="#141317" stroke="#39363f" strokeWidth="0.7" />
          <circle cx="35" cy="34" r="5.8" fill={`url(#${uid}-rim)`} stroke="#111014" strokeWidth="0.8" />
          <circle cx="35" cy="34" r="3.6" fill="none" stroke="#5c5957" strokeWidth="0.55" />
          <line x1="35" y1="34" x2="38.2" y2="30.8" stroke="#222026" strokeWidth="1.2" strokeLinecap="round" />

          {/* Tactile Machined Start / Stop Button (bottom-left) */}
          <rect x="28" y="144" width="14" height="11" rx="2.4" fill="#232128" stroke="#4c4952" strokeWidth="0.8" />
          <rect
            x="29.6"
            y="145.6"
            width="10.8"
            height="7.8"
            rx="1.6"
            fill={playing ? "#36333d" : "#2b2931"}
            stroke={playing ? "#c8b39a" : "#5a5660"}
            strokeWidth="0.6"
          />
          {/* Warm Glowing Amber Strobe Pilot Lamp */}
          <circle
            cx="48"
            cy="149.5"
            r="2.6"
            fill={playing ? "#f7c768" : "#493736"}
            stroke="#100f13"
            strokeWidth="0.8"
          />
          {playing && (
            <circle cx="48" cy="149.5" r="8" fill={`url(#${uid}-amber)`} />
          )}

          {/* Right-Side Precision Pitch Fader Track & Machined Cap */}
          <rect x="193" y="109" width="4.6" height="42" rx="2.3" fill="#0b0a0e" stroke="#393640" strokeWidth="0.7" />
          <g stroke="#85818a" strokeWidth="0.65" opacity="0.72">
            <line x1="188.5" y1="114" x2="191.5" y2="114" />
            <line x1="189.5" y1="122" x2="191.5" y2="122" />
            <line x1="187.5" y1="130" x2="191.5" y2="130" />
            <line x1="189.5" y1="138" x2="191.5" y2="138" />
            <line x1="188.5" y1="146" x2="191.5" y2="146" />
          </g>
          <rect
            x="190"
            y={playing ? "125" : "128"}
            width="10.6"
            height="7.4"
            rx="1.6"
            fill={`url(#${uid}-steel)`}
            stroke="#1d1b21"
            strokeWidth="0.75"
          />
          <line
            x1="191.8"
            y1={playing ? "128.7" : "131.7"}
            x2="198.8"
            y2={playing ? "128.7" : "131.7"}
            stroke="#222026"
            strokeWidth="0.9"
          />

          {/* Tonearm Rest Clip & Cue Lever Post */}
          <rect x="174" y="92" width="9.5" height="4.4" rx="2" fill="#4f4c54" stroke="#18161c" strokeWidth="0.7" />
          <circle cx="195" cy="64" r="3.4" fill="#2d2b33" stroke="#5a5761" strokeWidth="0.7" />

          {/* Articulated Chrome S-Shaped Tonearm Assembly with Soft 3D Cast Shadow */}
          <g className={`vinyl-tonearm${playing ? " is-engaged" : ""}`} style={{ transformOrigin: "182px 48px" }}>
            {/* Soft cast shadow onto deck & platter */}
            <path
              d="M184,42 L184,86 Q184,110 172,128"
              fill="none"
              stroke="#07060a"
              strokeOpacity="0.48"
              strokeWidth="5.2"
              strokeLinecap="round"
            />
            {/* Machined Gimbal Pivot Base */}
            <circle cx="182" cy="48" r="15.2" fill="#242229" stroke="#0d0c10" strokeWidth="1.2" />
            <circle cx="182" cy="48" r="11.2" fill={`url(#${uid}-rim)`} stroke="#1d1b22" strokeWidth="0.9" />
            <circle cx="182" cy="48" r="7.4" fill="#2d2b32" stroke="#7d7a78" strokeWidth="0.6" />
            {/* Knurled Brass Counterweight Cylinder */}
            <rect x="177.2" y="25.5" width="9.6" height="11" rx="2.2" fill={`url(#${uid}-brass)`} stroke="#3e270d" strokeWidth="0.8" />
            <line x1="178" y1="33.5" x2="186" y2="33.5" stroke="#2c1c0a" strokeWidth="0.9" />
            {/* Brushed Chrome S-Curved Arm Tube */}
            <path
              d="M182,36.5 L182,84 Q182,108 169.5,126"
              fill="none"
              stroke={`url(#${uid}-steel)`}
              strokeWidth="3.6"
              strokeLinecap="round"
            />
            <path
              d="M181.2,40 L181.2,84 Q181.2,107 169,125"
              fill="none"
              stroke="#ffffff"
              strokeOpacity="0.56"
              strokeWidth="1"
              strokeLinecap="round"
            />
            {/* Precision Matte Headshell, Finger Lift & Burgundy Cartridge Tip */}
            <g transform="translate(167.5, 128) rotate(28)">
              <rect x="-5" y="-3" width="10" height="16.5" rx="2.2" fill="#222026" stroke="#78747c" strokeWidth="0.85" />
              <line x1="-2.2" y1="0.5" x2="-2.2" y2="8.5" stroke="#535059" strokeWidth="0.8" />
              <line x1="2.2" y1="0.5" x2="2.2" y2="8.5" stroke="#535059" strokeWidth="0.8" />
              <line x1="5" y1="2.5" x2="11" y2="5.4" stroke="#d8d4ce" strokeWidth="1.25" strokeLinecap="round" />
              <rect x="-2.4" y="10.2" width="4.8" height="4.2" rx="1" fill={accentTint} />
            </g>
            {/* Gimbal Center Spindle Cap */}
            <circle cx="182" cy="48" r="3.8" fill="#46434b" stroke="#d5d1cb" strokeWidth="0.8" />
          </g>
        </svg>

        <span className="vinyl-micro-hint">
          {playing && (
            <span className="vinyl-mini-eq" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
          )}
          <span className="vinyl-micro-action" dir="auto">
            {loading ? "Loading…" : soundtrack.title}
          </span>
          {soundtrack.isExplicit && <ExplicitBadge />}
          {soundtrack.artist && (
            <>
              <span className="vinyl-micro-sep" aria-hidden="true">
                —
              </span>
              <span className="vinyl-micro-track" dir="auto">
                {soundtrack.artist}
              </span>
            </>
          )}
        </span>
      </button>
      {audioError && (
        <p className="vinyl-audio-err" role="status">
          Could not start audio. Tap again to retry.
        </p>
      )}
    </div>
  );
}
