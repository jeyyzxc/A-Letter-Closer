/**
 * Lightweight page-wide audio focus coordinator ensuring only one soundtrack
 * (Vintage Vinyl Turntable, Pocket Tape Voice Note, Music Box Keepsake, or Video Note)
 * plays at a time so audio tracks never overlap.
 */
const AUDIO_CLAIM_EVENT = "alc:audio-claim";

export function claimAudioFocus(sourceId) {
  if (typeof window === "undefined" || !sourceId) return;
  window.dispatchEvent(
    new CustomEvent(AUDIO_CLAIM_EVENT, { detail: { sourceId } }),
  );
}

export function subscribeAudioYield(sourceId, onYield) {
  if (typeof window === "undefined" || !sourceId) return () => {};
  const handle = (event) => {
    const winner = event?.detail?.sourceId;
    if (winner && winner !== sourceId) {
      onYield();
    }
  };
  window.addEventListener(AUDIO_CLAIM_EVENT, handle);
  return () => window.removeEventListener(AUDIO_CLAIM_EVENT, handle);
}
