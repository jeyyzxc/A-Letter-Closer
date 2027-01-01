import React, { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Check,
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
import { StationeryDialog } from "../../components/ui";
import { useSongPlayer } from "./useSongPlayer";
import "../../styles/music.css";

const CC_LICENSE = "https://creativecommons.org/licenses/by/3.0/";
const APPLE_MUSIC_HOME = "https://music.apple.com/";
const EXTERNAL_LINK = { target: "_blank", rel: "noopener noreferrer" };

const MOOD_CHIPS = [
  { id: "opm", label: "OPM", query: "OPM" },
  { id: "love", label: "Love songs", query: "love songs" },
  { id: "acoustic", label: "Acoustic", query: "acoustic" },
  { id: "birthday", label: "Birthday", query: "happy birthday song" },
  { id: "chill", label: "Chill", query: "chill" },
];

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

function ArtworkPlayButton({ track, player, size = "md", showRing = false }) {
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

function SongSearchModal({ activeTrackId, close, onSelect }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [hasSearched, setHasSearched] = useState(false);
  const player = useSongPlayer(true);
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const abortRef = useRef(null);
  const debounceRef = useRef(null);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      inputRef.current?.focus({ preventScroll: true });
    });
    return () => {
      cancelAnimationFrame(id);
      clearTimeout(debounceRef.current);
      abortRef.current?.abort();
      player.stop();
    };
  }, [player.stop]);

  async function runSearch(term) {
    const clean = term.trim();
    clearTimeout(debounceRef.current);
    abortRef.current?.abort();
    if (!clean) {
      setResults([]);
      setError("");
      setLoading(false);
      setHasSearched(false);
      player.stop();
      return;
    }
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    setError("");
    setHasSearched(true);
    try {
      const res = await fetch(
        `/api/music/search?q=${encodeURIComponent(clean)}`,
        {
          headers: { Accept: "application/json" },
          signal: ctrl.signal,
        },
      );
      const data = await res.json().catch(() => ({}));
      if (ctrl.signal.aborted) return;
      if (!res.ok) {
        setResults([]);
        setError(data?.error || "Song search is temporarily unavailable.");
        return;
      }
      setResults(Array.isArray(data.results) ? data.results : []);
      if (listRef.current) listRef.current.scrollTop = 0;
    } catch (err) {
      if (err?.name === "AbortError") return;
      setResults([]);
      setError("Could not reach the song catalog. Check your connection and try again.");
    } finally {
      if (!ctrl.signal.aborted) setLoading(false);
    }
  }

  function handleQueryChange(nextVal) {
    setQuery(nextVal);
    clearTimeout(debounceRef.current);
    if (!nextVal.trim()) {
      runSearch("");
      return;
    }
    debounceRef.current = setTimeout(() => {
      runSearch(nextVal);
    }, 380);
  }

  function handleChipClick(chip) {
    player.stop();
    setQuery(chip.query);
    runSearch(chip.query);
  }

  function handleClose() {
    player.stop();
    close();
  }

  function handleChoose(track) {
    player.stop();
    onSelect(track);
  }

  // Hide mood suggestions once a search is active or results are shown
  const showMoods = !hasSearched && !query.trim();

  return (
    <StationeryDialog
      title="Add a song"
      className="music-library"
      cancel={handleClose}
    >
      <form
        className="music-search"
        onSubmit={(e) => {
          e.preventDefault();
          runSearch(query);
        }}
      >
        <Search className="music-search-icon" aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          aria-label="Search song or artist"
          placeholder="Search song or artist…"
          value={query}
          onChange={(e) => handleQueryChange(e.target.value)}
          maxLength={100}
          autoComplete="off"
        />
        {loading ? (
          <span className="music-search-spinner" aria-hidden="true">
            <LoaderCircle className="is-spin" />
          </span>
        ) : (
          query && (
            <button
              type="button"
              className="music-search-clear"
              aria-label="Clear search"
              onClick={() => {
                handleQueryChange("");
                inputRef.current?.focus({ preventScroll: true });
              }}
            >
              <X aria-hidden="true" />
            </button>
          )
        )}
      </form>

      {showMoods && (
        <div className="music-moods" role="group" aria-label="Suggested moods">
          {MOOD_CHIPS.map((chip) => (
            <button
              type="button"
              key={chip.id}
              className="music-mood-chip"
              onClick={() => handleChipClick(chip)}
            >
              {chip.label}
            </button>
          ))}
        </div>
      )}

      <div
        className="music-results"
        ref={listRef}
        role="region"
        aria-label="Song results"
        tabIndex={0}
      >
        {loading && (
          <div
            className="music-skeleton-list"
            aria-busy="true"
            aria-label="Searching songs"
          >
            {[0, 1, 2, 3].map((i) => (
              <div className="music-skeleton-row" key={i}>
                <span className="music-skel-art" />
                <div className="music-skel-lines">
                  <span className="music-skel-line is-title" />
                  <span className="music-skel-line is-sub" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="music-empty" role="alert">
            <p className="music-empty-line">{error}</p>
            <button
              type="button"
              className="music-empty-action"
              onClick={() => runSearch(query)}
            >
              Try again
            </button>
          </div>
        )}

        {!loading && !error && !hasSearched && (
          <div className="music-empty is-prompt">
            <p className="music-empty-line">Search any OPM or global song.</p>
          </div>
        )}

        {!loading && !error && hasSearched && results.length === 0 && (
          <div className="music-empty">
            <p className="music-empty-line">No matching songs found.</p>
            <button
              type="button"
              className="music-empty-action"
              onClick={() => {
                handleQueryChange("");
                inputRef.current?.focus({ preventScroll: true });
              }}
            >
              Clear search
            </button>
          </div>
        )}

        {!loading &&
          !error &&
          results.map((track) => {
            const key = `itunes-${track.trackId}`;
            const selected = activeTrackId === track.trackId;
            const current = player.id === key;
            const playing = current && player.playing;
            const progress = current ? player.progress || 0 : 0;
            const showBar = current && (playing || progress > 0);
            return (
              <div
                className={`music-row${selected ? " is-selected" : ""}${playing ? " is-playing" : ""}`}
                key={track.trackId}
              >
                <ArtworkPlayButton
                  track={{ ...track, id: key }}
                  player={player}
                  size="md"
                />
                <button
                  type="button"
                  className="music-row-pick"
                  aria-label={`${selected ? "Selected" : "Add"} ${track.trackName} by ${track.artistName}`}
                  aria-pressed={selected}
                  onClick={() => handleChoose(track)}
                >
                  <span className="music-info">
                    <span className="music-title-row">
                      <strong className="music-row-title">{track.trackName}</strong>
                      {track.isExplicit && <ExplicitBadge />}
                    </span>
                    <span className="music-artist-line">{track.artistName}</span>
                    {current && player.audioError && (
                      <span role="alert" className="music-row-err">
                        Preview unavailable.
                      </span>
                    )}
                  </span>
                  <span className="music-row-end" aria-hidden="true">
                    {selected ? (
                      <span className="music-row-check">
                        <Check />
                      </span>
                    ) : (
                      <span className="music-row-cue">Add</span>
                    )}
                  </span>
                </button>
                {showBar && (
                  <span className="music-row-progress-track" aria-hidden="true">
                    <span
                      className="music-row-progress-fill"
                      style={{ width: `${Math.min(100, Math.round(progress * 100))}%` }}
                    />
                  </span>
                )}
              </div>
            );
          })}
      </div>

      <div className="music-footer">
        <a
          href={APPLE_MUSIC_HOME}
          {...EXTERNAL_LINK}
          className="music-footer-apple"
        >
          <span>30s previews · Apple Music</span>
          <ArrowUpRight aria-hidden="true" />
        </a>
      </div>
    </StationeryDialog>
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
        <SongSearchModal
          activeTrackId={track?.trackId || null}
          onSelect={selectTrack}
          close={() => setOpen(false)}
        />
      )}
    </section>
  );
}
