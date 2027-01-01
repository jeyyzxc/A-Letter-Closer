import React, { useEffect, useId, useRef, useState } from "react";
import { Film, Play } from "lucide-react";
import { useAssetUrl } from "../gifts/useAssetUrl";
import { claimAudioFocus, subscribeAudioYield } from "./audioCoordinator";

/**
 * Vintage Film Keepsake Frame for optional/future video recordings.
 * Never autoplays; claims mutual audio focus when opened so background music pauses cleanly.
 */
export function VideoNoteKeepsake({
  asset,
  letterId,
  token,
  assets,
  sender = "",
}) {
  const sourceId = useId();
  const videoRef = useRef(null);
  const url = useAssetUrl(asset?.key || "", { id: letterId, token, assets });
  const [revealed, setRevealed] = useState(false);

  useEffect(
    () =>
      subscribeAudioYield(sourceId, () => {
        if (videoRef.current && !videoRef.current.paused) {
          videoRef.current.pause();
        }
      }),
    [sourceId],
  );

  if (!asset) return null;

  const cleanSender = typeof sender === "string" ? sender.trim() : "";
  const title = cleanSender
    ? `A video message from ${cleanSender}`
    : "Watch a personal message";

  return (
    <div className="video-keepsake-card" role="region" aria-label="Video keepsake">
      <div className="video-keepsake-head">
        <span className="video-keepsake-eyebrow">
          <Film aria-hidden="true" />
          <span>KEEPSAKE REEL</span>
        </span>
        <strong className="video-keepsake-title" dir="auto">
          {title}
        </strong>
      </div>

      <div className="video-keepsake-frame">
        {!url ? (
          <p className="voice-keepsake-loading" role="status">
            Loading video…
          </p>
        ) : !revealed ? (
          <button
            type="button"
            className="video-keepsake-cover"
            aria-label={`Play ${title}`}
            onClick={() => {
              setRevealed(true);
              claimAudioFocus(sourceId);
              requestAnimationFrame(() => {
                videoRef.current?.play?.().catch(() => {});
              });
            }}
          >
            <span className="video-play-orb" aria-hidden="true">
              <Play />
            </span>
            <span className="video-cover-label">Watch a personal message</span>
          </button>
        ) : (
          <video
            ref={videoRef}
            src={url}
            controls
            playsInline
            preload="metadata"
            className="video-keepsake-player"
            onPlay={() => claimAudioFocus(sourceId)}
          />
        )}
      </div>
    </div>
  );
}
