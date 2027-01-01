import React, { Suspense, lazy, useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Disc3,
  LoaderCircle,
  Music2,
  Pause,
  Play,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { resolveSongDescriptor } from "../../../shared/music.mjs";
import { useSongPlayer } from "./useSongPlayer";
import "../../styles/music.css";

const LazySongSearchModal = lazy(() => import("./SongSearchModal"));

function preloadSongSearch() {
  import("./SongSearchModal").catch(() => {});
}

const CC_LICENSE = "https://creativecommons.org/licenses/by/3.0/";
const APPLE_MUSIC_HOME = "https://music.apple.com/";
const EXTERNAL_LINK = { target: "_blank", rel: "noopener noreferrer" };

export function ExplicitBadge() {
  return (
    <span className="song-explicit-badge" title="Explicit" aria-label="Explicit">
      E
    </span>
  );
}

/**
 * Quiet, refined inline Apple Music attribution micro-link (`Apple Music ↗`).
 * Strictly compliant (`trackViewUrl` proximate to every player) without clashing underlines or bright glare.
 */
export function AppleMusicLink({ track, className = "" }) {
  if (!track) return null;
  if (track.provider === "apple" || track.trackViewUrl?.includes("apple.com")) {
    const href = track.trackViewUrl || track.url || APPLE_MUSIC_HOME;
    return (
      <a
        href={href}
        {...EXTERNAL_LINK}
        className={`apple-music-micro ${className}`.trim()}
      >
        <span>Apple Music</span>
        <ArrowUpRight aria-hidden="true" />
      </a>
    );
  }
  return null;
}

export function SongCredit({ track, compact = false }) {
  if (!track) return null;
  if (track.provider === "apple" || track.trackViewUrl?.includes("apple.com")) {
    return (
      <div className={`song-credit is-apple${compact ? " is-compact" : ""}`}>
        <AppleMusicLink track={track} />
      </div>
    );
  }
  return (
    <div className={`song-credit${compact ? " is-compact" : ""}`}>
      <a href={track.url} {...EXTERNAL_LINK}>
        {track.title}
      </a>{" "}
      by {track.artist}
      {track.featuring && <> feat. {track.featuring}</>}
      {" · "}
      <a href={CC_LICENSE} {...EXTERNAL_LINK}>
        CC BY 3.0
      </a>
    </div>
  );
}

export function ArtworkPlayButton({ track, player, size = "md", showRing = false }) {
  const [imgFailed, setImgFailed] = useState(false);
  useEffect(() => {
    setImgFailed(false);
  }, [track.artworkUrl]);
  const key = track.id || `itunes-${track.trackId}`;
  const current = player.id === key;
  const playing = current && player.playing;
  const loading = current && player.loading;
  const progress = current ? player.progress || 0 : 0;
  const Icon = loading ? LoaderCircle : playing ? Pause : Play;
  const radius = size === "lg" ? 25 : 21;
  const box = size === "lg" ? 54 : 46;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - progress);
  const title = track.trackName || track.title || "song";
  const artist = track.artistName || track.artist || "";

  return (
    <button
      type="button"
      className={`song-art-btn is-${size}${playing ? " is-playing" : ""}${loading ? " is-loading" : ""}`}
      aria-label={`${playing ? "Pause" : "Preview"} ${title}${artist ? ` by ${artist}` : ""}`}
      aria-pressed={playing}
      aria-busy={loading}
      onClick={(e) => {
        e.stopPropagation();
        player.toggle(track);
      }}
    >
      {track.artworkUrl && !imgFailed ? (
        <img
          src={track.artworkUrl}
          alt=""
          className="song-art-img"
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
        />
      ) : (
        <span className="song-art-fallback" aria-hidden="true">
          <Music2 />
        </span>
      )}
      <span className="song-art-scrim" aria-hidden="true">
        <Icon className={loading ? "is-spin" : undefined} />
      </span>
      {showRing && (playing || (current && progress > 0)) && (
        <svg
          className="song-art-ring"
          viewBox={`0 0 ${box} ${box}`}
          aria-hidden="true"
        >
          <circle
            className="song-ring-track"
            cx={box / 2}
            cy={box / 2}
            r={radius}
          />
          <circle
            className="song-ring-fill"
            cx={box / 2}
            cy={box / 2}
            r={radius}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
        </svg>
      )}
    </button>
  );
}

export function MusicPanel({ soundtrack, musicId, change, busy }) {
  const [open, setOpen] = useState(false);
  const [undoSnapshot, setUndoSnapshot] = useState(null);
  const track = resolveSongDescriptor({ soundtrack, musicId });
  const player = useSongPlayer(true);
  const triggerRef = useRef(null);

  const isActiveTrack =
    track && player.id === (track.id || `itunes-${track.trackId}`);
  const activeProgress = isActiveTrack ? player.progress || 0 : 0;
  const activePlaying = Boolean(isActiveTrack && player.playing);

  function selectTrack(nextTrack) {
    player.stop();
    setUndoSnapshot(null);
    change({
      soundtrack: {
        trackId: nextTrack.trackId,
        trackName: nextTrack.trackName,
        artistName: nextTrack.artistName,
        albumName: nextTrack.albumName || "",
        artworkUrl: nextTrack.artworkUrl || "",
        previewUrl: nextTrack.previewUrl,
        trackViewUrl: nextTrack.trackViewUrl,
        isExplicit: Boolean(nextTrack.isExplicit),
        previewDurationSec: 30,
      },
      musicId: "",
    });
    setOpen(false);
    triggerRef.current?.focus({ preventScroll: true });
  }

  function removeTrack() {
    player.stop();
    setUndoSnapshot({ soundtrack: soundtrack || null, musicId: musicId || "" });
    change({ soundtrack: null, musicId: "" });
  }

  function undoRemove() {
    if (!undoSnapshot) return;
    change(undoSnapshot);
    setUndoSnapshot(null);
  }

  return (
    <section className="extras-panel music-panel" aria-labelledby="music-heading">
      <div className="extras-panel-head">
        <h2 id="music-heading">Soundtrack</h2>
      </div>

      {track ? (
        <div
          className={`soundtrack-selected-card${activePlaying ? " is-playing" : ""}`}
        >
          <ArtworkPlayButton
            track={track}
            player={player}
            size="lg"
            showRing
          />
          <div className="soundtrack-meta">
            <div className="music-title-row">
              <strong className="soundtrack-title">{track.title}</strong>
              {track.isExplicit && <ExplicitBadge />}
            </div>
            <div className="soundtrack-sub-line">
              <span className="soundtrack-artist">{track.artist}</span>
              {(track.provider === "apple" ||
                track.trackViewUrl?.includes("apple.com")) && (
                <>
                  <span className="soundtrack-sub-sep" aria-hidden="true">
                    ·
                  </span>
                  <AppleMusicLink track={track} />
                </>
              )}
            </div>
          </div>
          <div className="soundtrack-inline-actions">
            <button
              type="button"
              className="soundtrack-change-btn"
              aria-haspopup="dialog"
              ref={triggerRef}
              disabled={busy}
              onMouseEnter={preloadSongSearch}
              onFocus={preloadSongSearch}
              onClick={() => {
                player.stop();
                setOpen(true);
              }}
            >
              Change
            </button>
            <button
              type="button"
              className="soundtrack-remove-btn"
              aria-label="Remove soundtrack"
              title="Remove soundtrack"
              disabled={busy}
              onClick={removeTrack}
            >
              <X aria-hidden="true" />
            </button>
          </div>
          {(activePlaying || activeProgress > 0) && (
            <span className="soundtrack-card-progress" aria-hidden="true">
              <span
                className="soundtrack-card-progress-fill"
                style={{ width: `${Math.min(100, Math.round(activeProgress * 100))}%` }}
              />
            </span>
          )}
        </div>
      ) : (
        <button
          type="button"
          className="soundtrack-empty-trigger"
          aria-haspopup="dialog"
          ref={triggerRef}
          disabled={busy}
          onMouseEnter={preloadSongSearch}
          onFocus={preloadSongSearch}
          onClick={() => {
            player.stop();
            setUndoSnapshot(null);
            setOpen(true);
          }}
        >
          <span className="soundtrack-vinyl-badge" aria-hidden="true">
            <Disc3 />
          </span>
          <span className="soundtrack-empty-copy">
            <strong className="soundtrack-empty-title">Add a soundtrack</strong>
            <span className="soundtrack-empty-sub">Search any song</span>
          </span>
          <Search className="soundtrack-empty-cue" aria-hidden="true" />
        </button>
      )}

      {!track && undoSnapshot && (
        <div className="soundtrack-undo-bar" role="status">
          <span>Soundtrack removed.</span>
          <button
            type="button"
            className="soundtrack-undo-btn"
            disabled={busy}
            onClick={undoRemove}
          >
            <RotateCcw aria-hidden="true" />
            Undo
          </button>
        </div>
      )}

      {player.audioError && (
        <p role="alert" className="field-error">
          Couldn’t play this 30-second preview. Try again.
        </p>
      )}

      {open && (
        <Suspense fallback={null}>
          <LazySongSearchModal
            activeTrackId={track?.trackId || null}
            onSelect={selectTrack}
            close={() => setOpen(false)}
          />
        </Suspense>
      )}
    </section>
  );
}
