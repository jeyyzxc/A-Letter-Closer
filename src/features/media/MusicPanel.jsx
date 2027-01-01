import React, { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Check,
  LoaderCircle,
  Music2,
  Pause,
  Play,
  RotateCcw,
  Search,
  Trash2,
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

export function SongCredit({ track, compact = false }) {
  if (!track) return null;
  if (track.provider === "apple" || track.trackViewUrl?.includes("apple.com")) {
    const href = track.trackViewUrl || track.url || APPLE_MUSIC_HOME;
    return (
      <div className={`song-credit is-apple${compact ? " is-compact" : ""}`}>
        <a href={href} {...EXTERNAL_LINK} className="apple-music-link">
          <span>Listen on Apple Music</span>
          <ArrowUpRight aria-hidden="true" />
        </a>
      </div>
    );
  }
  return (
    <div className="song-credit">
      <a href={track.url} {...EXTERNAL_LINK}>
        {track.title}
      </a>{" "}
      by {track.artist}
      {track.featuring && <> feat. {track.featuring}</>}
      {" · "}ccMixter ·{" "}
      <a href={CC_LICENSE} {...EXTERNAL_LINK}>
        CC BY 3.0
      </a>{" "}
      · 30s edit
    </div>
  );
}

function ArtworkPlayButton({ track, player, size = "md" }) {
  const key = track.id || `itunes-${track.trackId}`;
  const current = player.id === key;
  const playing = current && player.playing;
  const loading = current && player.loading;
  const progress = current ? player.progress || 0 : 0;
  const Icon = loading ? LoaderCircle : playing ? Pause : Play;
  const radius = size === "lg" ? 27 : 23;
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
      onClick={() => player.toggle(track)}
    >
      {track.artworkUrl ? (
        <img
          src={track.artworkUrl}
          alt=""
          className="song-art-img"
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
        />
      ) : (
        <span className="song-art-fallback" aria-hidden="true">
          <Music2 />
        </span>
      )}
      <span className="song-art-scrim" aria-hidden="true">
        <Icon className={loading ? "is-spin" : undefined} />
      </span>
      {(playing || (current && progress > 0)) && (
        <svg
          className="song-art-ring"
          viewBox={size === "lg" ? "0 0 58 58" : "0 0 50 50"}
          aria-hidden="true"
        >
          <circle
            className="song-ring-track"
            cx={size === "lg" ? 29 : 25}
            cy={size === "lg" ? 29 : 25}
            r={radius}
          />
          <circle
            className="song-ring-fill"
            cx={size === "lg" ? 29 : 25}
            cy={size === "lg" ? 29 : 25}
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
  const [activeChip, setActiveChip] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [hasSearched, setHasSearched] = useState(false);
  const player = useSongPlayer(true);
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const abortRef = useRef(null);
  const debounceRef = useRef(null);

  // Autofocus search input smoothly on open & stop audition audio on close/unmount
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
    setActiveChip("");
    clearTimeout(debounceRef.current);
    if (!nextVal.trim()) {
      runSearch("");
      return;
    }
    debounceRef.current = setTimeout(() => {
      runSearch(nextVal);
    }, 400);
  }

  function handleChipClick(chip) {
    player.stop();
    setActiveChip(chip.id);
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

  return (
    <StationeryDialog
      title="Search songs"
      className="music-library"
      descriptionId="music-description"
      cancel={handleClose}
    >
      <button
        type="button"
        className="stationery-button is-quiet music-close"
        onClick={handleClose}
        aria-label="Close song search"
      >
        <X aria-hidden="true" />
      </button>
      <p id="music-description">
        Choose a 30-second song preview for your letter’s vinyl turntable.
      </p>

      <form
        className="music-search"
        onSubmit={(e) => {
          e.preventDefault();
          runSearch(query);
        }}
      >
        <Search aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          aria-label="Search song or artist"
          placeholder="Search song or artist — e.g. Ben&Ben, Hev Abi..."
          value={query}
          onChange={(e) => handleQueryChange(e.target.value)}
          maxLength={100}
          autoComplete="off"
        />
        {query && (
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
        )}
      </form>

      <div className="music-genres" role="group" aria-label="Quick moods and genres">
        {MOOD_CHIPS.map((chip) => (
          <button
            type="button"
            key={chip.id}
            className="stationery-button is-compact"
            aria-pressed={activeChip === chip.id}
            onClick={() => handleChipClick(chip)}
          >
            {chip.label}
          </button>
        ))}
      </div>

      <div
        className="music-results"
        ref={listRef}
        role="region"
        aria-label="Song results"
        tabIndex={0}
      >
        {loading && (
          <div className="music-skeleton-list" aria-busy="true" aria-label="Searching songs">
            {[0, 1, 2, 3].map((i) => (
              <div className="music-skeleton-row" key={i}>
                <span className="music-skel-art" />
                <div className="music-skel-lines">
                  <span className="music-skel-line is-title" />
                  <span className="music-skel-line is-sub" />
                </div>
                <span className="music-skel-btn" />
              </div>
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="music-empty" role="alert">
            <strong>Search unavailable</strong>
            <p className="music-empty-sub">{error}</p>
            <button
              type="button"
              className="stationery-button is-compact"
              onClick={() => runSearch(query)}
            >
              Try again
            </button>
          </div>
        )}

        {!loading && !error && !hasSearched && (
          <div className="music-empty is-prompt">
            <strong>Find a song for your letter</strong>
            <p className="music-empty-sub">
              Type any OPM or global song, or pick a mood above to audition 30-second previews.
            </p>
          </div>
        )}

        {!loading && !error && hasSearched && results.length === 0 && (
          <div className="music-empty">
            <strong>No matching songs</strong>
            <p className="music-empty-sub">
              Try searching by artist name or a shorter song title.
            </p>
            <button
              type="button"
              className="stationery-button is-compact"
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
            return (
              <div
                className={`music-result${selected ? " is-selected" : ""}${playing ? " is-playing" : ""}`}
                key={track.trackId}
              >
                <ArtworkPlayButton
                  track={{ ...track, id: key }}
                  player={player}
                  size="md"
                />
                <div className="music-info">
                  <div className="music-title-row">
                    <strong>{track.trackName}</strong>
                    {track.isExplicit && <ExplicitBadge />}
                  </div>
                  <span className="music-artist-line">
                    {track.artistName}
                    {track.albumName ? ` · ${track.albumName}` : ""}
                  </span>
                  <div className="song-source">
                    <span>
                      {playing
                        ? `0:${String(player.elapsed).padStart(2, "0")} / 0:30`
                        : "0:30 preview"}
                    </span>
                    {(playing || selected) && track.trackViewUrl && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <a
                          href={track.trackViewUrl}
                          {...EXTERNAL_LINK}
                          className="apple-music-inline"
                        >
                          Listen on Apple Music
                          <ArrowUpRight aria-hidden="true" />
                        </a>
                      </>
                    )}
                  </div>
                  {current && player.audioError && (
                    <span role="alert" className="music-row-err">
                      Couldn’t play this preview. Try another track.
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  className="stationery-button is-compact music-use"
                  aria-label={`${selected ? "Selected" : "Select"} ${track.trackName} by ${track.artistName}`}
                  aria-pressed={selected}
                  onClick={() => handleChoose(track)}
                >
                  {selected ? (
                    <>
                      <Check aria-hidden="true" />
                      <span>Selected</span>
                    </>
                  ) : (
                    "Select"
                  )}
                </button>
              </div>
            );
          })}
      </div>

      <div className="music-footer">
        <span role="status">
          {loading
            ? "Searching…"
            : hasSearched
              ? `${results.length} ${results.length === 1 ? "song" : "songs"}`
              : "OPM & global catalog"}
        </span>
        <a href={APPLE_MUSIC_HOME} {...EXTERNAL_LINK} className="music-footer-apple">
          30s previews via Apple Music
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
        <span className="extras-cap-badge">30s preview · 0 MB</span>
      </div>

      {track ? (
        <div className="media-studio-card soundtrack-selected-card">
          <ArtworkPlayButton track={track} player={player} size="lg" />
          <div className="media-studio-meta soundtrack-meta">
            <div className="music-title-row">
              <strong className="media-studio-title">{track.title}</strong>
              {track.isExplicit && <ExplicitBadge />}
            </div>
            <span className="media-studio-summary">{track.artist}</span>
            <SongCredit track={track} compact />
            <div className="soundtrack-card-actions">
              <button
                type="button"
                className="media-studio-trigger is-compact-change"
                aria-haspopup="dialog"
                ref={triggerRef}
                disabled={busy}
                onClick={() => {
                  player.stop();
                  setOpen(true);
                }}
              >
                <Search aria-hidden="true" />
                Change
              </button>
              <button
                type="button"
                className="extras-icon-btn is-danger"
                aria-label="Remove soundtrack"
                title="Remove soundtrack"
                disabled={busy}
                onClick={removeTrack}
              >
                <Trash2 aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="media-studio-card soundtrack-empty-card">
          <span className="music-record" aria-hidden="true">
            <Music2 />
          </span>
          <div className="media-studio-meta">
            <strong className="media-studio-title">Add a song</strong>
            <span className="media-studio-summary">
              Search any song · 30s preview
            </span>
            <button
              type="button"
              className="media-studio-trigger"
              aria-haspopup="dialog"
              ref={triggerRef}
              disabled={busy}
              onClick={() => {
                player.stop();
                setUndoSnapshot(null);
                setOpen(true);
              }}
            >
              <Search aria-hidden="true" />
              Search songs
            </button>
          </div>
        </div>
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
