import React, { useRef, useState } from "react";
import { Mic, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useAssetUrl } from "../gifts/useAssetUrl";

function formatClock(seconds) {
  const safe = Math.max(0, Math.floor(Number(seconds) || 0));
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, "0")}`;
}

/**
 * Refined warm editorial Voice Note Keepsake card for Step 5 Preview and Recipient View.
 * Strictly plays ONLY on explicit recipient click/tap — never auto-plays.
 */
export function VoiceNoteKeepsake({
  asset,
  letterId,
  token,
  assets,
  knownDuration = 0,
}) {
  const audioRef = useRef(null);
  const url = useAssetUrl(asset?.key || "", { id: letterId, token, assets });
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [failed, setFailed] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [duration, setDuration] = useState(knownDuration || 0);

  const displayDuration =
    Number.isFinite(duration) && duration > 0 ? duration : knownDuration || 0;

  return (
    <div
      className={`voice-keepsake-card${playing ? " is-playing" : ""}`}
      role="region"
      aria-label="Voice note keepsake"
    >
      <div className="voice-keepsake-head">
        <span className="voice-keepsake-emblem" aria-hidden="true">
          <Mic />
        </span>
        <div className="voice-keepsake-title-wrap">
          <strong className="voice-keepsake-title">A voice note for you</strong>
          <span className="voice-keepsake-sub">
            {playing ? "Playing…" : "Press play to listen"}
          </span>
        </div>
        <span className="voice-keepsake-bars" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
          <i />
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
            onPlaying={() => setPlaying(true)}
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
                onClick={() =>
                  playing
                    ? audioRef.current?.pause()
                    : audioRef.current?.play().catch(() => setFailed(true))
                }
              >
                {playing ? (
                  <Pause aria-hidden="true" />
                ) : (
                  <Play aria-hidden="true" />
                )}
              </button>
              <div className="voice-scrubber-col">
                <input
                  type="range"
                  aria-label="Audio position"
                  value={elapsed}
                  step="0.1"
                  min="0"
                  max={displayDuration || 1}
                  onChange={(e) => {
                    if (audioRef.current) {
                      audioRef.current.currentTime = Number(e.target.value);
                    }
                  }}
                />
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
