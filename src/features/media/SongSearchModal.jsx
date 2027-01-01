import React, { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Check,
  LoaderCircle,
  Search,
  X,
} from "lucide-react";
import { StationeryDialog } from "../../components/ui";
import { useSongPlayer } from "./useSongPlayer";
import { ArtworkPlayButton, ExplicitBadge } from "./MusicPanel";

const APPLE_MUSIC_HOME = "https://music.apple.com/";
const EXTERNAL_LINK = { target: "_blank", rel: "noopener noreferrer" };

const MOOD_CHIPS = [
  { id: "opm", label: "OPM", query: "OPM" },
  { id: "love", label: "Love songs", query: "love songs" },
  { id: "acoustic", label: "Acoustic", query: "acoustic" },
  { id: "birthday", label: "Birthday", query: "happy birthday song" },
  { id: "chill", label: "Chill", query: "chill" },
];

export function SongSearchModal({ activeTrackId, close, onSelect }) {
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
      setError(
        "Could not reach the song catalog. Check your connection and try again.",
      );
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
                      style={{
                        width: `${Math.min(100, Math.round(progress * 100))}%`,
                      }}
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

export default SongSearchModal;
