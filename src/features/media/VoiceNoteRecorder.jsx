import React, { useEffect, useRef, useState } from "react";
import {
  Mic,
  Pause,
  Play,
  RotateCcw,
  Square,
  Trash2,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { MAX_VOICE_NOTE_SECONDS } from "../../../shared/gifts.mjs";
import { limitsMB } from "../../../shared/catalog.mjs";
import { useAssetUrl } from "../gifts/useAssetUrl";

const WAVE_BARS = 20;
const PLAYBACK_BARS = [
  0.32, 0.54, 0.78, 0.44, 0.92, 0.64, 0.38, 0.84, 0.96, 0.58,
  0.46, 0.88, 0.72, 0.36, 0.82, 0.62, 0.94, 0.5, 0.68, 0.34,
];
const PREFERRED_MIMES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4;codecs=mp4a.40.2",
  "audio/mp4",
  "audio/ogg;codecs=opus",
];

function formatTimer(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

function pickSupportedMime() {
  if (typeof MediaRecorder === "undefined" || !MediaRecorder.isTypeSupported) {
    return "";
  }
  for (const mime of PREFERRED_MIMES) {
    try {
      if (MediaRecorder.isTypeSupported(mime)) return mime;
    } catch {
      // Ignore probe errors
    }
  }
  return "";
}

function friendlyMicError(err) {
  const name = err?.name || "";
  if (
    name === "NotAllowedError" ||
    name === "PermissionDeniedError" ||
    name === "SecurityError"
  ) {
    return "Microphone access was denied. Allow microphone permission in your browser settings and try again.";
  }
  if (name === "NotFoundError" || name === "DevicesNotFoundError") {
    return "No microphone was found on this device. Connect a microphone and try again.";
  }
  if (
    name === "NotReadableError" ||
    name === "AbortError" ||
    name === "TrackStartError"
  ) {
    return "Your microphone is busy in another app. Close the other app and try again.";
  }
  return err?.message || "Could not access your microphone. Please try again.";
}

function StudioVoicePlayer({
  url,
  knownDuration = 0,
  onRequestRerecord,
  onRemove,
}) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [failed, setFailed] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [duration, setDuration] = useState(knownDuration || 0);

  useEffect(() => {
    setFailed(false);
    setPlaying(false);
    setElapsed(0);
    if (knownDuration > 0) setDuration(knownDuration);
  }, [url, knownDuration]);

  const displayDuration =
    Number.isFinite(duration) && duration > 0 ? duration : knownDuration || 0;
  const pct =
    displayDuration > 0 ? Math.min(1, Math.max(0, elapsed / displayDuration)) : 0;

  if (!url) {
    return (
      <div className="voice-player-loading" role="status">
        Loading voice note…
      </div>
    );
  }

  return (
    <div className={`voice-studio-player${playing ? " is-playing" : ""}`}>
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

          <div className="voice-wave-scrubber">
            <div className="voice-wave-track" aria-hidden="true">
              {PLAYBACK_BARS.map((h, i) => {
                const barFrac = (i + 0.5) / PLAYBACK_BARS.length;
                const filled = barFrac <= pct;
                return (
                  <span
                    key={i}
                    className={`voice-wave-tick${filled ? " is-filled" : ""}`}
                    style={{ height: `${Math.round(h * 100)}%` }}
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
                if (audioRef.current) {
                  audioRef.current.currentTime = Number(e.target.value);
                }
              }}
            />
            <div className="voice-time-row">
              <span>{formatTimer(elapsed)}</span>
              <span>{formatTimer(displayDuration)}</span>
            </div>
          </div>

          <div className="voice-bar-icons">
            <button
              type="button"
              className="voice-icon-pill"
              aria-label={muted ? "Unmute audio" : "Mute audio"}
              title={muted ? "Unmute" : "Mute"}
              onClick={() => setMuted((m) => !m)}
            >
              {muted ? (
                <VolumeX aria-hidden="true" />
              ) : (
                <Volume2 aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              className="voice-icon-pill"
              aria-label="Re-record"
              title="Re-record"
              onClick={onRequestRerecord}
            >
              <RotateCcw aria-hidden="true" />
            </button>
            <button
              type="button"
              className="voice-icon-pill is-danger"
              aria-label="Remove voice note"
              title="Remove voice note"
              onClick={onRemove}
            >
              <Trash2 aria-hidden="true" />
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/**
 * Modern, Minimalist One-Tap In-Browser Voice Note Recorder (strict 02:00 cap).
 * - Idle: Refined circular mic button centerpiece — tap once to immediately start recording
 * - Active: Smoothly morphs into live 20-bar audio waveform, elapsed timer, Pause/Resume & circular Stop
 * - Saved: Sleek studio playback bar with progress waveform scrubber & clean Re-record / Delete icons
 */
export function VoiceNoteRecorder({
  letterId,
  voiceNote,
  audioAsset,
  assets,
  usedBytes = 0,
  onUploadVoice,
  onDetachVoice,
  onChangeVoiceNote,
  maxSeconds = MAX_VOICE_NOTE_SECONDS,
}) {
  const [phase, setPhase] = useState("idle"); // "idle" | "recording" | "paused" | "saving"
  const [elapsedSec, setElapsedSec] = useState(0);
  const [levels, setLevels] = useState(() => Array(WAVE_BARS).fill(0.16));
  const [error, setError] = useState("");
  const [limitNotice, setLimitNotice] = useState("");
  const [confirmReplace, setConfirmReplace] = useState(false);
  const [undoEntry, setUndoEntry] = useState(null);

  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const mimeRef = useRef("audio/webm");
  const cancelledRef = useRef(false);
  const hitMaxRef = useRef(false);
  const elapsedRef = useRef(0);
  const segStartRef = useRef(0);
  const tickRef = useRef(null);
  const rafRef = useRef(null);
  const analyserCtxRef = useRef(null);
  const lastBlobRef = useRef(null);

  const savedKey = voiceNote?.blobId || audioAsset?.key || "";
  const savedAudioUrl = useAssetUrl(savedKey, { id: letterId, assets });
  const hasSaved = Boolean(savedKey && audioAsset);

  function stopTimersAndAnalyser() {
    if (tickRef.current) {
      window.clearInterval(tickRef.current);
      tickRef.current = null;
    }
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (analyserCtxRef.current && analyserCtxRef.current.state !== "closed") {
      analyserCtxRef.current.close().catch(() => {});
    }
    analyserCtxRef.current = null;
  }

  function releaseMicStream() {
    stopTimersAndAnalyser();
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors
        }
      });
      streamRef.current = null;
    }
  }

  // Always release microphone tracks on unmount or step navigation
  useEffect(() => {
    return () => {
      cancelledRef.current = true;
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        try {
          recorderRef.current.stop();
        } catch {
          // Ignore
        }
      }
      releaseMicStream();
    };
  }, []);

  function startWaveformVisualizer(stream) {
    const reduced = Boolean(
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches,
    );
    if (reduced) {
      setLevels(
        Array.from(
          { length: WAVE_BARS },
          (_, i) => 0.25 + ((i * 7) % 5) * 0.1,
        ),
      );
      return;
    }
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    try {
      const ctx = new Ctor();
      analyserCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.72;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const sample = () => {
        if (!analyserCtxRef.current) return;
        analyser.getByteFrequencyData(data);
        const next = Array.from({ length: WAVE_BARS }, (_, idx) => {
          const bin = Math.min(
            data.length - 1,
            Math.floor((idx * data.length) / WAVE_BARS),
          );
          const norm = data[bin] / 255;
          return Math.max(0.14, Math.min(1, norm * 1.18));
        });
        setLevels(next);
        rafRef.current = requestAnimationFrame(sample);
      };
      rafRef.current = requestAnimationFrame(sample);
    } catch {
      // Fall back quietly to static bars if Web Audio cannot connect
    }
  }

  async function persistRecordedBlob(blob, durationSec) {
    setPhase("saving");
    setError("");
    try {
      const cleanMime = (blob.type || mimeRef.current || "audio/webm")
        .split(";")[0]
        .trim()
        .toLowerCase();
      const remaining =
        limitsMB.letter * 1024 * 1024 - usedBytes + (audioAsset?.size || 0);
      if (blob.size > remaining) {
        throw new Error(
          "This letter has reached its storage limit. Remove a photo to save this voice note.",
        );
      }
      if (audioAsset) {
        await onDetachVoice(audioAsset);
      }
      const typedBlob =
        blob.type === cleanMime ? blob : new Blob([blob], { type: cleanMime });
      const res = await onUploadVoice(typedBlob);
      if (!res?.key) throw new Error("Could not save your voice note.");
      lastBlobRef.current = typedBlob;
      setUndoEntry(null);
      onChangeVoiceNote({
        blobId: res.key,
        audioUrl: null,
        durationSeconds: Math.min(
          maxSeconds,
          Math.max(1, Math.round(durationSec)),
        ),
        mimeType: cleanMime,
      });
      if (hitMaxRef.current) {
        setLimitNotice("Maximum 2-minute length reached.");
      }
    } catch (e) {
      setError(
        e?.message || "Could not save your voice note. Please try again.",
      );
    } finally {
      setPhase("idle");
      setElapsedSec(0);
      setLevels(Array(WAVE_BARS).fill(0.16));
    }
  }

  async function startRecording() {
    setError("");
    setLimitNotice("");
    setConfirmReplace(false);

    if (typeof window !== "undefined" && !window.isSecureContext) {
      setError(
        "Voice recording requires a secure (HTTPS or localhost) connection.",
      );
      return;
    }
    if (
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setError(
        "Your browser doesn’t support in-browser voice recording. Try updating or using a modern browser.",
      );
      return;
    }

    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      setError(friendlyMicError(err));
      return;
    }

    streamRef.current = stream;
    chunksRef.current = [];
    cancelledRef.current = false;
    hitMaxRef.current = false;
    elapsedRef.current = 0;
    setElapsedSec(0);

    const chosenMime = pickSupportedMime();
    mimeRef.current = chosenMime || "audio/webm";
    let recorder;
    try {
      const options = { audioBitsPerSecond: 48000 };
      if (chosenMime) options.mimeType = chosenMime;
      recorder = new MediaRecorder(stream, options);
    } catch {
      try {
        recorder = new MediaRecorder(stream);
      } catch (err) {
        releaseMicStream();
        setError(friendlyMicError(err));
        return;
      }
    }

    recorderRef.current = recorder;
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
    };
    recorder.onerror = () => {
      releaseMicStream();
      setPhase("idle");
      setError("Recording was interrupted. Please try again.");
    };
    recorder.onstop = () => {
      const finalDuration = Math.min(maxSeconds, elapsedRef.current);
      const chunks = chunksRef.current;
      const mimeType = recorder.mimeType || mimeRef.current || "audio/webm";
      releaseMicStream();
      recorderRef.current = null;
      if (cancelledRef.current) {
        setPhase("idle");
        setElapsedSec(0);
        setLevels(Array(WAVE_BARS).fill(0.16));
        return;
      }
      if (!chunks.length) {
        setPhase("idle");
        setError(
          "No audio was captured. Speak closer to your microphone and try again.",
        );
        return;
      }
      const blob = new Blob(chunks, { type: mimeType });
      persistRecordedBlob(blob, finalDuration);
    };

    try {
      recorder.start(250);
    } catch (err) {
      releaseMicStream();
      setError(friendlyMicError(err));
      return;
    }

    segStartRef.current = performance.now();
    setPhase("recording");
    startWaveformVisualizer(stream);

    tickRef.current = window.setInterval(() => {
      const rec = recorderRef.current;
      if (!rec || rec.state !== "recording") return;
      const total =
        elapsedRef.current + (performance.now() - segStartRef.current) / 1000;
      if (total >= maxSeconds) {
        elapsedRef.current = maxSeconds;
        setElapsedSec(maxSeconds);
        hitMaxRef.current = true;
        stopAndSave();
      } else {
        setElapsedSec(total);
      }
    }, 100);
  }

  function pauseRecording() {
    const rec = recorderRef.current;
    if (!rec || rec.state !== "recording") return;
    elapsedRef.current += (performance.now() - segStartRef.current) / 1000;
    setElapsedSec(elapsedRef.current);
    try {
      rec.pause();
    } catch {
      return;
    }
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setLevels(Array(WAVE_BARS).fill(0.16));
    setPhase("paused");
  }

  function resumeRecording() {
    const rec = recorderRef.current;
    if (!rec || rec.state !== "paused") return;
    try {
      rec.resume();
    } catch {
      return;
    }
    segStartRef.current = performance.now();
    setPhase("recording");
    if (streamRef.current) startWaveformVisualizer(streamRef.current);
  }

  function stopAndSave() {
    const rec = recorderRef.current;
    if (!rec || rec.state === "inactive") return;
    if (rec.state === "recording") {
      elapsedRef.current = Math.min(
        maxSeconds,
        elapsedRef.current + (performance.now() - segStartRef.current) / 1000,
      );
    }
    stopTimersAndAnalyser();
    try {
      rec.stop();
    } catch {
      releaseMicStream();
      setPhase("idle");
    }
  }

  function cancelRecording() {
    cancelledRef.current = true;
    const rec = recorderRef.current;
    if (rec && rec.state !== "inactive") {
      try {
        rec.stop();
      } catch {
        releaseMicStream();
        setPhase("idle");
      }
    } else {
      releaseMicStream();
      setPhase("idle");
    }
  }

  async function handleRemoveVoice() {
    if (!audioAsset) return;
    setError("");
    setLimitNotice("");
    setConfirmReplace(false);
    let savedBlob = lastBlobRef.current;
    if (!savedBlob && savedAudioUrl) {
      try {
        const resp = await fetch(savedAudioUrl);
        if (resp.ok) savedBlob = await resp.blob();
      } catch {
        savedBlob = null;
      }
    }
    const prevMeta = {
      durationSeconds: voiceNote?.durationSeconds || 0,
      mimeType: voiceNote?.mimeType || audioAsset.mime,
    };
    try {
      await onDetachVoice(audioAsset);
      onChangeVoiceNote({
        blobId: null,
        audioUrl: null,
        durationSeconds: 0,
        mimeType: null,
      });
      if (savedBlob) {
        setUndoEntry({ blob: savedBlob, meta: prevMeta });
      }
    } catch (e) {
      setError(e?.message || "Could not remove this voice note.");
    }
  }

  async function handleUndoRemove() {
    if (!undoEntry?.blob) return;
    const { blob, meta } = undoEntry;
    setUndoEntry(null);
    hitMaxRef.current = false;
    await persistRecordedBlob(blob, meta.durationSeconds || 1);
  }

  const progressPct = Math.min(100, (elapsedSec / maxSeconds) * 100);
  const isRecordingOrPaused = phase === "recording" || phase === "paused";

  return (
    <div className="voice-recorder-box">
      {/* Active Recording / Paused Studio State */}
      {isRecordingOrPaused && (
        <div
          className="voice-active-stage"
          role="region"
          aria-label="Active voice recording"
        >
          <div className="voice-active-head">
            <span
              className={`voice-live-pill${phase === "paused" ? " is-paused" : ""}`}
            >
              <i className="voice-live-dot" aria-hidden="true" />
              <span>{phase === "paused" ? "Paused" : "Recording"}</span>
            </span>
            <span className="voice-timer-readout" aria-live="off">
              <strong>{formatTimer(elapsedSec)}</strong> /{" "}
              {formatTimer(maxSeconds)}
            </span>
          </div>

          <div className="voice-waveform" aria-hidden="true">
            {levels.map((lvl, idx) => (
              <span
                key={idx}
                className="voice-wave-bar"
                style={{ transform: `scaleY(${lvl.toFixed(2)})` }}
              />
            ))}
          </div>

          <div className="voice-progress-track" aria-hidden="true">
            <span
              className="voice-progress-fill"
              style={{ width: `${progressPct.toFixed(1)}%` }}
            />
          </div>

          <div className="voice-rec-controls">
            {typeof MediaRecorder !== "undefined" &&
              typeof recorderRef.current?.pause === "function" && (
                <button
                  type="button"
                  className="voice-pill-btn"
                  onClick={phase === "paused" ? resumeRecording : pauseRecording}
                >
                  {phase === "paused" ? (
                    <>
                      <Play aria-hidden="true" />
                      <span>Resume</span>
                    </>
                  ) : (
                    <>
                      <Pause aria-hidden="true" />
                      <span>Pause</span>
                    </>
                  )}
                </button>
              )}

            <button
              type="button"
              className="voice-stop-orb"
              aria-label="Stop & save"
              title="Stop & save"
              onClick={stopAndSave}
            >
              <Square aria-hidden="true" />
            </button>

            <button
              type="button"
              className="voice-cancel-orb"
              aria-label="Cancel recording"
              title="Cancel recording"
              onClick={cancelRecording}
            >
              <X aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Saving State */}
      {phase === "saving" && (
        <div className="voice-saving-stage" role="status">
          <Mic aria-hidden="true" />
          <span>Saving your voice note…</span>
        </div>
      )}

      {/* Saved / Review Playback Bar */}
      {phase === "idle" && hasSaved && (
        <div className="voice-saved-stage">
          <StudioVoicePlayer
            url={savedAudioUrl}
            knownDuration={voiceNote?.durationSeconds || 0}
            onRequestRerecord={() => setConfirmReplace(true)}
            onRemove={handleRemoveVoice}
          />

          {confirmReplace && (
            <div className="voice-confirm-bar" role="alert">
              <span>Replace your current voice note?</span>
              <div className="voice-confirm-actions">
                <button
                  type="button"
                  className="tray-action"
                  onClick={() => setConfirmReplace(false)}
                >
                  Keep current
                </button>
                <button
                  type="button"
                  className="tray-action is-remove"
                  onClick={startRecording}
                >
                  Start new recording
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Idle State: High-End Minimalist One-Tap Circular Mic Centerpiece */}
      {phase === "idle" && !hasSaved && (
        <div className="voice-onetap-stage">
          <button
            type="button"
            className="voice-mic-orb"
            aria-label="Record voice note"
            onClick={startRecording}
          >
            <span className="voice-mic-ring" aria-hidden="true" />
            <Mic aria-hidden="true" />
          </button>
          <p className="voice-onetap-label">
            Tap to record a voice note · max 2 min
          </p>
          {undoEntry && (
            <button
              type="button"
              className="tray-action"
              onClick={handleUndoRemove}
            >
              <Undo2 aria-hidden="true" />
              <span>Undo remove</span>
            </button>
          )}
        </div>
      )}

      {limitNotice && (
        <p className="voice-limit-notice" role="status">
          {limitNotice}
        </p>
      )}

      {error && (
        <p className="field-error voice-inline-err" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
