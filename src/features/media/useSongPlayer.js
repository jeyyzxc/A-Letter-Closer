import { useCallback, useEffect, useId, useRef, useState } from "react";
import { musicTrack } from "../../../shared/music.mjs";
import { claimAudioFocus, subscribeAudioYield } from "./audioCoordinator";

const MAX_PREVIEW_SEC = 30;
const idle = {
  id: "",
  loading: false,
  playing: false,
  audioError: false,
  elapsed: 0,
  progress: 0,
};

function resolvePlayable(input) {
  if (!input) return null;
  if (typeof input === "string") {
    const legacy = musicTrack(input);
    if (!legacy) return null;
    return {
      key: legacy.id,
      trackId: null,
      previewUrl: "/music/" + legacy.id + ".mp3",
    };
  }
  if (typeof input === "object") {
    if (input.trackId && input.previewUrl) {
      return {
        key: input.id || `itunes-${input.trackId}`,
        trackId: input.trackId,
        previewUrl: input.previewUrl,
      };
    }
    if (input.id && musicTrack(input.id)) {
      return {
        key: input.id,
        trackId: null,
        previewUrl: "/music/" + input.id + ".mp3",
      };
    }
  }
  return null;
}

// Streams official 30-second preview audio strictly on explicit user gesture.
// Never autoplays, never loops, and transparently refreshes expired Apple preview URLs once.
export function useSongPlayer(trackProgress = false) {
  const source = useId();
  const audio = useRef(null);
  const refreshedUrls = useRef(new Map());
  const [state, setState] = useState(idle);

  const release = useCallback(() => {
    const el = audio.current;
    audio.current = null;
    if (!el) return;
    el.onplaying = null;
    el.onpause = null;
    el.onended = null;
    el.onerror = null;
    el.ontimeupdate = null;
    el.pause();
    el.removeAttribute("src");
    el.load();
  }, []);

  const stop = useCallback(() => {
    release();
    setState(idle);
  }, [release]);

  useEffect(() => {
    const unsubscribe = subscribeAudioYield(source, () => {
      if (audio.current && !audio.current.paused) {
        audio.current.pause();
      }
    });
    window.addEventListener("pagehide", stop);
    return () => {
      unsubscribe();
      window.removeEventListener("pagehide", stop);
      release();
    };
  }, [source, stop, release]);

  const startPlayback = useCallback(
    (playable, { allowRefresh = true } = {}) => {
      release();
      const el = new Audio();
      el.preload = "none";
      el.loop = false;
      audio.current = el;
      el.dataset.song = playable.key;

      const resolvedUrl =
        (playable.trackId && refreshedUrls.current.get(playable.trackId)) ||
        playable.previewUrl;
      el.src = resolvedUrl;

      const update = (patch) => {
        if (audio.current === el) {
          setState((prev) => ({ ...prev, ...patch }));
        }
      };

      const attemptRefreshOrFail = async () => {
        if (audio.current !== el) return;
        if (allowRefresh && playable.trackId) {
          try {
            const res = await fetch(
              `/api/music/lookup?id=${encodeURIComponent(String(playable.trackId))}`,
              { headers: { Accept: "application/json" } },
            );
            if (res.ok) {
              const data = await res.json();
              const freshUrl = data?.track?.previewUrl;
              if (freshUrl && audio.current === el) {
                refreshedUrls.current.set(playable.trackId, freshUrl);
                startPlayback(
                  { ...playable, previewUrl: freshUrl },
                  { allowRefresh: false },
                );
                return;
              }
            }
          } catch {
            /* Fall through to calm error state. */
          }
        }
        update({ ...idle, id: playable.key, audioError: true });
      };

      el.onplaying = () => update({ playing: true, loading: false, audioError: false });
      el.onpause = () => update({ playing: false, loading: false });
      el.onended = () => update(idle);
      el.onerror = () => {
        attemptRefreshOrFail();
      };
      el.ontimeupdate = () => {
        if (audio.current !== el) return;
        const ct = el.currentTime || 0;
        if (ct >= MAX_PREVIEW_SEC) {
          el.pause();
          el.currentTime = 0;
          update(idle);
          return;
        }
        if (trackProgress) {
          const cap =
            Number.isFinite(el.duration) && el.duration > 0
              ? Math.min(MAX_PREVIEW_SEC, el.duration)
              : MAX_PREVIEW_SEC;
          update({
            elapsed: Math.min(MAX_PREVIEW_SEC, Math.floor(ct)),
            progress: Math.min(1, Math.max(0, ct / cap)),
          });
        }
      };

      setState({
        ...idle,
        id: playable.key,
        loading: true,
        elapsed: 0,
        progress: 0,
      });

      el.play().catch((error) => {
        if (audio.current !== el || error?.name === "AbortError") return;
        attemptRefreshOrFail();
      });
    },
    [release, trackProgress],
  );

  const play = useCallback(
    (input) => {
      const playable = resolvePlayable(input);
      if (!playable) return;
      const el = audio.current;
      if (el?.dataset.song === playable.key && !el.paused) {
        return;
      }
      claimAudioFocus(source);
      if (el?.dataset.song === playable.key && !el.error) {
        if (el.ended || el.currentTime >= MAX_PREVIEW_SEC) {
          el.currentTime = 0;
        }
        setState((prev) => ({
          ...prev,
          id: playable.key,
          loading: true,
          audioError: false,
        }));
        el.play().catch((error) => {
          if (audio.current === el && error?.name !== "AbortError") {
            startPlayback(playable, { allowRefresh: true });
          }
        });
        return;
      }
      startPlayback(playable, { allowRefresh: true });
    },
    [source, startPlayback],
  );

  const toggle = useCallback(
    (input) => {
      const playable = resolvePlayable(input);
      if (!playable) return;
      const el = audio.current;
      if (el?.dataset.song === playable.key && !el.paused) {
        el.pause();
        return;
      }
      play(input);
    },
    [play],
  );

  return { ...state, play, toggle, stop };
}
