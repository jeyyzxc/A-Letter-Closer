import React, { useEffect, useId, useRef, useState } from "react";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useAssetUrl } from "../gifts/useAssetUrl";
import { claimAudioFocus, subscribeAudioYield } from "./audioCoordinator";

const WAVE_HEIGHTS = [34, 58, 44, 78, 92, 62, 48, 86, 98, 70, 52, 84, 66, 90, 54, 74, 46, 38];

function formatClock(seconds) {
  const safe = Math.max(0, Math.floor(Number(seconds) || 0));
  const m = String(Math.floor(safe / 60)).padStart(2, "0");
  const s = String(safe % 60).padStart(2, "0");
  return `${m}:${s}`;
}

/**
 * Tactile Pocket Tape / Editorial Voice Keepsake Card for Step 5 Preview and Recipient View.
 * - Personalized header ("A voice note from [Sender]") with spinning micro-tape reels
 * - Synchronized 18-bar waveform progress indicator + accessible range scrubber
 * - Automatically pauses background Vinyl Turntable / Music Box audio when played
 * - Strictly plays ONLY on explicit recipient click/tap (never autoplays).
 */
export function VoiceNoteKeepsake({
  asset,
  letterId,
  token,
  assets,
  knownDuration = 0,
  sender = "",
}) {
  const sourceId = useId();
  const audioRef = useRef(null);
  const url = useAssetUrl(asset?.key || "", { id: letterId, token, assets });
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [failed, setFailed] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [duration, setDuration] = useState(knownDuration || 0);

  useEffect(
    () =>
      subscribeAudioYield(sourceId, () => {
        if (audioRef.current && !audioRef.current.paused) {
          audioRef.current.pause();
        }
      }),
    [sourceId],
  );

  const displayDuration =
    Number.isFinite(duration) && duration > 0 ? duration : knownDuration || 0;
  const progressRatio =
    displayDuration > 0 ? Math.min(1, Math.max(0, elapsed / displayDuration)) : 0;

  const cleanSender = typeof sender === "string" ? sender.trim() : "";
  const headingText = cleanSender
    ? `Voice note from ${cleanSender}`
    : "Voice note";

  function handleTogglePlay() {
    const el = audioRef.current;
    if (!el) return;
    if (playing) {
      el.pause();
    } else {
      claimAudioFocus(sourceId);
      el.play().catch(() => setFailed(true));
    }
  }

  return (
    <div
      className={`voice-keepsake-card is-pocket-tape${playing ? " is-playing" : ""}`}
      role="region"
      aria-label="Voice note keepsake"
    >
      <div className="voice-keepsake-head">
        <strong className="voice-keepsake-title" dir="auto">
          {headingText}
        </strong>

        {/* Minimal Tactile Cassette Reel Indicator */}
        <span className="voice-tape-window" aria-hidden="true">
          <svg viewBox="0 0 88 34" className="voice-tape-svg" shapeRendering="geometricPrecision">
            <rect x="1" y="1" width="86" height="32" rx="8" fill="#2c1d22" stroke="#5c3a44" strokeWidth="1.2" />
            <rect x="7" y="6" width="74" height="22" rx="4" fill="#1e1317" />
            {/* Connecting magnetic tape ribbon */}
            <line x1="25" y1="24" x2="63" y2="24" stroke="#6d464f" strokeWidth="1.6" />
            {/* Left spinning tape reel */}
            <g className="voice-reel-spin" style={{ transformOrigin: "25px 17px" }}>
              <circle cx="25" cy="17" r="8.2" fill="#efe2d2" stroke="#c89e64" strokeWidth="1.2" />
              <circle cx="25" cy="17" r="2.8" fill="#2c1d22" />
              <path d="M25,11.5 L25,14 M25,20 L25,22.5 M19.5,17 L22,17 M28,17 L30.5,17" stroke="#5c3340" strokeWidth="1.2" strokeLinecap="round" />
            </g>
            {/* Right spinning tape reel */}
            <g className="voice-reel-spin" style={{ transformOrigin: "63px 17px" }}>
              <circle cx="63" cy="17" r="8.2" fill="#efe2d2" stroke="#c89e64" strokeWidth="1.2" />
              <circle cx="63" cy="17" r="2.8" fill="#2c1d22" />
              <path d="M63,11.5 L63,14 M63,20 L63,22.5 M57.5,17 L60,17 M66,17 L68.5,17" stroke="#5c3340" strokeWidth="1.2" strokeLinecap="round" />
            </g>
            {/* Tiny amber status dot */}
            <circle cx="44" cy="11" r="2" fill={playing ? "#f2be63" : "#6b4d55"} />
          </svg>
        </span>
      </div>

      {!url ? (
        <p className="voice-keepsake-loading" role="status">
          Loading recording…
        </p>
      ) : (
        <div className="voice-player">
          <audio
            ref={audioRef}
            src={url}
            preload="metadata"
            muted={muted}
            onError={() => setFailed(true)}
            onPlaying={() => {
              claimAudioFocus(sourceId);
              setPlaying(true);
            }}
            onPause={() => setPlaying(false)}
            onEnded={() => setPlaying(false)}
            onTimeUpdate={(e) => setElapsed(e.currentTarget.currentTime)}
            onLoadedMetadata={(e) => {
              const d = e.currentTarget.duration;
              if (Number.isFinite(d) && d > 0) setDuration(d);
            }}
          />
          {failed ? (
            <span className="voice-player-error" role="alert">
              Your browser couldn’t play this recording.
            </span>
          ) : (
            <>
              <button
                type="button"
                className="voice-play-circle"
                aria-label={playing ? "Pause audio" : "Play audio"}
                onClick={handleTogglePlay}
              >
                {playing ? (
                  <Pause aria-hidden="true" />
                ) : (
                  <Play aria-hidden="true" />
                )}
              </button>

              <div className="voice-scrubber-col">
                {/* Synchronized Waveform Progress Bars + Accessible Range Input Overlay */}
                <div className="voice-wave-track">
                  <div className="voice-wave-bars" aria-hidden="true">
                    {WAVE_HEIGHTS.map((pct, i) => {
                      const barPos = (i + 0.5) / WAVE_HEIGHTS.length;
                      const filled = barPos <= progressRatio;
                      return (
                        <span
                          key={i}
                          className={`voice-wave-bar${filled ? " is-filled" : ""}`}
                          style={{
                            "--h": `${pct}%`,
                            "--d": `${(i % 5) * 90}ms`,
                          }}
                        />
                      );
                    })}
                  </div>
                  <input
                    type="range"
                    className="voice-wave-range"
                    aria-label="Audio position"
                    value={elapsed}
                    step="0.1"
                    min="0"
                    max={displayDuration || 1}
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      setElapsed(next);
                      if (audioRef.current) {
                        audioRef.current.currentTime = next;
                      }
                    }}
                  />
                </div>
                <div className="voice-time-row">
                  <span>{formatClock(elapsed)}</span>
                  <span>{formatClock(displayDuration)}</span>
                </div>
              </div>

              <button
                type="button"
                className="voice-mute-btn"
                aria-label={muted ? "Unmute audio" : "Mute audio"}
                onClick={() => setMuted((m) => !m)}
              >
                {muted ? (
                  <VolumeX aria-hidden="true" />
                ) : (
                  <Volume2 aria-hidden="true" />
                )}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
