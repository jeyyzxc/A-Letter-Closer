import React, { useEffect, useRef, useState } from "react";
import {
  ArrowUpToLine,
  Book,
  BookOpen,
  Flame,
  PanelLeftClose,
  PanelLeftOpen,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Trash2,
  Wind,
  X,
} from "lucide-react";
import { FLOWER_STEM_MAP, GIFT_STUDIO_MAP } from "../../../shared/gifts.mjs";
import { TactileCard3D } from "./TactileCard3D";
import { GiftArtwork3D } from "./GiftArtwork3D";
import { createMusicBoxPlayer } from "./musicBoxAudio";
import { useAssetUrl } from "./useAssetUrl";

function useReducedMotionPref() {
  const [reduced, setReduced] = useState(() =>
    typeof window !== "undefined"
      ? Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches)
      : false,
  );
  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mq) return;
    const onChange = (e) => setReduced(Boolean(e.matches));
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);
  return reduced;
}

/**
 * Shared interactive 3D gift renderer for BOTH GiftStudioModal stage AND
 * Preview / Recipient Keepsakes view across all 9 Gift Studios:
 * - Cake: 3-second blow-out sequence + curling smoke + "Relight candles"
 * - Chocolates: hover/tap peeking lid/wrapper + metallic foil shimmer
 * - Music Box: Web Audio API music-box melodies + synced spinning cylinder & wind-up key
 * - Teddy Bear / Plush: tactile squish/bounce spring on hover or tap
 * - Book: 3D cover-open / page-turn spread reveal
 * - Photo Projection Necklace: "Shine light to project" optical beam memory reveal
 * - Drawing: tactile framed artist card displaying exported high-DPI sketch
 */
export function InteractiveGiftPreview({
  type,
  config,
  note = "",
  variant = "stage",
  className = "",
  svgClassName = "gift-stage-svg",
  letterId,
  token,
  assets,
  localPreviewUrl = "",
  controlledState = null,
}) {
  const studio = GIFT_STUDIO_MAP[type] || GIFT_STUDIO_MAP.flowers;
  const reducedMotion = useReducedMotionPref();

  // Cake blow-out state machine
  const [cakePhase, setCakePhase] = useState("lit");
  const [blowCycle, setBlowCycle] = useState(0);

  // Chocolates hover peek
  const [chocPeeking, setChocPeeking] = useState(false);

  // Teddy Bear tactile squish-bounce
  const [squishing, setSquishing] = useState(false);
  const squishTimerRef = useRef(null);

  // Local uncontrolled state for Music Box, Book, Necklace (used in Preview / Recipient view)
  const [localPlaying, setLocalPlaying] = useState(false);
  const [localBookOpen, setLocalBookOpen] = useState(false);
  const [localProjecting, setLocalProjecting] = useState(false);

  const musicPlaying = controlledState
    ? Boolean(controlledState.musicPlaying)
    : localPlaying;
  const bookOpen = controlledState
    ? Boolean(controlledState.bookOpen)
    : localBookOpen;
  const projecting = controlledState
    ? Boolean(controlledState.projecting)
    : localProjecting;

  const setMusicPlaying = controlledState
    ? controlledState.setMusicPlaying
    : setLocalPlaying;
  const setBookOpen = controlledState
    ? controlledState.setBookOpen
    : setLocalBookOpen;
  const setProjecting = controlledState
    ? controlledState.setProjecting
    : setLocalProjecting;

  // Web Audio Music Box player (strictly plays ONLY on explicit user click)
  const playerRef = useRef(null);
  useEffect(() => {
    if (type !== "musicBox") return;
    if (!playerRef.current) {
      playerRef.current = createMusicBoxPlayer();
    }
    return () => {
      playerRef.current?.dispose();
      playerRef.current = null;
    };
  }, [type]);

  useEffect(() => {
    if (type !== "musicBox") return;
    const player = playerRef.current;
    if (!player) return;
    if (musicPlaying) {
      player.play(config?.melody || "canon-in-d");
    } else {
      player.stop();
    }
  }, [type, musicPlaying]);

  useEffect(() => {
    if (type !== "musicBox") return;
    playerRef.current?.setMelody(config?.melody || "canon-in-d");
  }, [type, config?.melody]);

  // Clean up plush squish timer
  useEffect(() => {
    return () => {
      if (squishTimerRef.current) window.clearTimeout(squishTimerRef.current);
    };
  }, []);

  // Load persisted server attachment for Necklace photoKey or Drawing imageKey
  const assetKey =
    type === "necklace"
      ? config?.photoKey || ""
      : type === "drawing"
        ? config?.imageKey || ""
        : "";
  const fetchedAssetUrl = useAssetUrl(assetKey, { id: letterId, token, assets });
  const resolvedMediaUrl = localPreviewUrl || fetchedAssetUrl;

  const candleTriggerKey =
    type === "cake"
      ? `${config?.candles ?? 3}:${config?.candleStyle ?? "striped"}`
      : "";

  useEffect(() => {
    if (type !== "cake") return;
    setCakePhase("lit");
    setBlowCycle((n) => n + 1);
  }, [type, candleTriggerKey]);

  useEffect(() => {
    if (type !== "cake" || reducedMotion) return;
    if (cakePhase === "lit") {
      const litTimer = window.setTimeout(() => {
        setCakePhase("blowing");
      }, 3000);
      return () => window.clearTimeout(litTimer);
    }
    if (cakePhase === "blowing") {
      const blowTimer = window.setTimeout(() => {
        setCakePhase("out");
      }, 520);
      return () => window.clearTimeout(blowTimer);
    }
  }, [type, cakePhase, blowCycle, reducedMotion]);

  function handleRelight() {
    setCakePhase("lit");
    setBlowCycle((n) => n + 1);
  }

  function handleReducedCakeToggle() {
    setCakePhase((prev) => (prev === "out" ? "lit" : "out"));
    setBlowCycle((n) => n + 1);
  }

  function triggerSquish() {
    if (reducedMotion) return;
    setSquishing(false);
    if (squishTimerRef.current) window.clearTimeout(squishTimerRef.current);
    requestAnimationFrame(() => {
      setSquishing(true);
      squishTimerRef.current = window.setTimeout(() => setSquishing(false), 520);
    });
  }

  const isFlowers = type === "flowers";
  const isCake = type === "cake";
  const isChoc = type === "chocolates";
  const isMusic = type === "musicBox";
  const isPlush = type === "teddyBear";
  const isBook = type === "book";
  const isNecklace = type === "necklace";

  const selectedStemObj =
    isFlowers &&
    variant === "stage" &&
    config?.mode !== "premade" &&
    controlledState?.selectedStemId &&
    Array.isArray(config?.stems)
      ? config.stems.find((s) => s.id === controlledState.selectedStemId) || null
      : null;
  const selectedStemLabel = selectedStemObj
    ? FLOWER_STEM_MAP[selectedStemObj.stemId]?.label || "Stem"
    : "";

  return (
    <div
      className={`interactive-gift-wrap is-${variant} is-type-${type} ${className}`.trim()}
      onPointerEnter={
        isChoc
          ? () => setChocPeeking(true)
          : isPlush
            ? triggerSquish
            : undefined
      }
      onPointerLeave={isChoc ? () => setChocPeeking(false) : undefined}
      onClick={isPlush ? triggerSquish : undefined}
    >
      <TactileCard3D
        variant={variant === "stage" ? "stage" : "card"}
        idleMotion={
          isBook && bookOpen
            ? ""
            : isNecklace && projecting
              ? ""
              : studio.idleMotion
        }
        disabled={(isBook && bookOpen) || (isNecklace && projecting)}
        className={[
          variant === "stage" ? "gift-stage-3d" : "keepsake-3d",
          isBook && bookOpen ? "is-book-open" : "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <GiftArtwork3D
          type={type}
          config={config}
          className={svgClassName}
          interactive={true}
          note={note}
          peeking={chocPeeking}
          cakePhase={cakePhase}
          blowCycle={blowCycle}
          playing={musicPlaying}
          squishing={squishing}
          bookOpen={bookOpen}
          onToggleBook={isBook ? () => setBookOpen((v) => !v) : undefined}
          projecting={projecting}
          onToggleLocket={isNecklace ? () => setProjecting((v) => !v) : undefined}
          selectedBalloon={controlledState?.selectedBalloon ?? null}
          onSelectBalloon={controlledState?.setSelectedBalloon}
          selectedStemId={controlledState?.selectedStemId ?? null}
          onSelectStem={controlledState?.setSelectedStemId}
          photoUrl={isNecklace ? resolvedMediaUrl : ""}
          drawingUrl={type === "drawing" ? resolvedMediaUrl : ""}
        />
      </TactileCard3D>

      {/* Flowers Direct-Click Stem Micro-Controls (Custom Stems in Studio Stage) */}
      {selectedStemObj && controlledState?.onFlowerAction && (
        <div
          className="flower-stem-bar"
          role="toolbar"
          aria-label={`Adjust ${selectedStemLabel}`}
        >
          <span className="flower-stem-bar-name">{selectedStemLabel}</span>
          <div className="flower-stem-bar-btns">
            <button
              type="button"
              className="flower-micro-btn"
              title="Tilt left"
              aria-label="Tilt stem left"
              onClick={() => controlledState.onFlowerAction("tilt-left")}
            >
              <RotateCcw aria-hidden="true" />
            </button>
            <button
              type="button"
              className="flower-micro-btn"
              title="Tilt right"
              aria-label="Tilt stem right"
              onClick={() => controlledState.onFlowerAction("tilt-right")}
            >
              <RotateCw aria-hidden="true" />
            </button>
            <button
              type="button"
              className="flower-micro-btn"
              title="Bring forward"
              aria-label="Bring stem forward"
              onClick={() => controlledState.onFlowerAction("front")}
            >
              <ArrowUpToLine aria-hidden="true" />
            </button>
            <button
              type="button"
              className="flower-micro-btn is-remove"
              title="Remove stem"
              aria-label="Remove stem"
              onClick={() => controlledState.onFlowerAction("remove")}
            >
              <Trash2 aria-hidden="true" />
            </button>
            <button
              type="button"
              className="flower-micro-btn is-done"
              title="Done adjusting"
              aria-label="Deselect stem"
              onClick={() => controlledState.setSelectedStemId(null)}
            >
              <X aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Cake 3-second blow-out & Relight control */}
      {isCake && (
        <div className="gift-interact-bar cake-candle-controls" data-cake-phase={cakePhase}>
          {reducedMotion ? (
            <button
              type="button"
              className="gift-interact-btn cake-relight-btn"
              onClick={handleReducedCakeToggle}
            >
              {cakePhase === "out" ? (
                <>
                  <Flame aria-hidden="true" />
                  <span>Relight candles</span>
                </>
              ) : (
                <>
                  <Wind aria-hidden="true" />
                  <span>Blow out candles</span>
                </>
              )}
            </button>
          ) : cakePhase === "out" ? (
            <button
              type="button"
              className="gift-interact-btn cake-relight-btn"
              onClick={handleRelight}
            >
              <Flame aria-hidden="true" />
              <span>Relight candles</span>
            </button>
          ) : (
            <span className="cake-wish-status" aria-live="polite">
              {cakePhase === "blowing"
                ? "Blowing out the candles…"
                : "Make a wish…"}
            </span>
          )}
        </div>
      )}

      {/* Music Box Play / Pause control */}
      {isMusic && (
        <div className="gift-interact-bar" data-music-playing={musicPlaying ? "true" : "false"}>
          <button
            type="button"
            className="gift-interact-btn"
            aria-pressed={musicPlaying}
            onClick={() => setMusicPlaying((p) => !p)}
          >
            {musicPlaying ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
            <span>{musicPlaying ? "Pause melody" : "Play melody"}</span>
          </button>
        </div>
      )}

      {/* Book 3D Cover-Open / Close spread control */}
      {isBook && (
        <div className="gift-interact-bar" data-book-open={bookOpen ? "true" : "false"}>
          <button
            type="button"
            className="gift-interact-btn"
            aria-pressed={bookOpen}
            onClick={() => setBookOpen((o) => !o)}
          >
            {bookOpen ? <Book aria-hidden="true" /> : <BookOpen aria-hidden="true" />}
            <span>{bookOpen ? "Close book" : "Open book"}</span>
          </button>
        </div>
      )}

      {/* Hinged Photo Locket "Open locket" / "Close locket" toggle */}
      {isNecklace && (
        <div className="gift-interact-bar" data-locket-open={projecting ? "true" : "false"}>
          <button
            type="button"
            className="gift-interact-btn"
            aria-pressed={projecting}
            onClick={() => setProjecting((p) => !p)}
          >
            {projecting ? (
              <PanelLeftClose aria-hidden="true" />
            ) : (
              <PanelLeftOpen aria-hidden="true" />
            )}
            <span>{projecting ? "Close locket" : "Open locket"}</span>
          </button>
        </div>
      )}
    </div>
  );
}
