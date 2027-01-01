import React, { Suspense, lazy } from "react";
import { defaultGiftConfig } from "../../../shared/gifts.mjs";

const FlowersArtwork = lazy(() =>
  import("./artwork/FlowersArtwork").then((m) => ({
    default: m.FlowersArtwork,
  })),
);
const ChocolatesArtwork = lazy(() =>
  import("./artwork/ChocolatesArtwork").then((m) => ({
    default: m.ChocolatesArtwork,
  })),
);
const BalloonsArtwork = lazy(() =>
  import("./artwork/BalloonsArtwork").then((m) => ({
    default: m.BalloonsArtwork,
  })),
);
const CakeArtwork = lazy(() =>
  import("./artwork/CakeArtwork").then((m) => ({ default: m.CakeArtwork })),
);
const MusicBoxArtwork = lazy(() =>
  import("./artwork/MusicBoxArtwork").then((m) => ({
    default: m.MusicBoxArtwork,
  })),
);
const TeddyBearArtwork = lazy(() =>
  import("./artwork/TeddyBearArtwork").then((m) => ({
    default: m.TeddyBearArtwork,
  })),
);
const BookArtwork = lazy(() =>
  import("./artwork/BookArtwork").then((m) => ({ default: m.BookArtwork })),
);
const NecklaceArtwork = lazy(() =>
  import("./artwork/NecklaceArtwork").then((m) => ({
    default: m.NecklaceArtwork,
  })),
);
const DrawingArtwork = lazy(() =>
  import("./artwork/DrawingArtwork").then((m) => ({
    default: m.DrawingArtwork,
  })),
);

function ArtworkFallback({ className }) {
  return (
    <svg
      className={className}
      viewBox="0 0 120 120"
      aria-hidden="true"
      focusable="false"
    />
  );
}

/**
 * Unified 3D-shaded keepsake artwork router for all 9 Interactive Gift Studios.
 * Each artwork SVG is code-split into its own lazy chunk so recipients only load
 * the 1–3 gifts actually attached to their letter.
 */
export function GiftArtwork3D({
  type,
  config,
  className = "gift-3d-svg",
  interactive = false,
  note = "",
  peeking = false,
  cakePhase = "lit",
  blowCycle = 0,
  playing = false,
  squishing = false,
  bookOpen = false,
  onToggleBook,
  bookCoverButton = false,
  projecting = false,
  onToggleLocket,
  selectedBalloon = null,
  onSelectBalloon,
  selectedStemId = null,
  onSelectStem,
  onUpdateStem,
  onDraggingChange,
  photoUrl = "",
  drawingUrl = "",
}) {
  const c = { ...defaultGiftConfig(type), ...(config || {}) };

  let node = null;
  switch (type) {
    case "flowers":
      node = (
        <FlowersArtwork
          config={c}
          className={className}
          interactive={interactive}
          note={note}
          selectedStemId={selectedStemId}
          onSelectStem={onSelectStem}
          onUpdateStem={onUpdateStem}
          onDraggingChange={onDraggingChange}
        />
      );
      break;
    case "chocolates":
      node = (
        <ChocolatesArtwork
          config={c}
          className={className}
          interactive={interactive}
          peeking={peeking}
        />
      );
      break;
    case "balloons":
      node = (
        <BalloonsArtwork
          config={c}
          className={className}
          interactive={interactive}
          selectedBalloon={selectedBalloon}
          onSelectBalloon={onSelectBalloon}
        />
      );
      break;
    case "cake":
      node = (
        <CakeArtwork
          config={c}
          className={className}
          interactive={interactive}
          cakePhase={cakePhase}
          blowCycle={blowCycle}
        />
      );
      break;
    case "musicBox":
      node = (
        <MusicBoxArtwork
          config={c}
          className={className}
          interactive={interactive}
          playing={playing}
        />
      );
      break;
    case "teddyBear":
      node = (
        <TeddyBearArtwork
          config={c}
          className={className}
          interactive={interactive}
          squishing={squishing}
        />
      );
      break;
    case "book":
      node = (
        <BookArtwork
          config={c}
          className={className}
          interactive={interactive}
          bookOpen={bookOpen}
          onToggleOpen={onToggleBook}
          coverButton={bookCoverButton}
        />
      );
      break;
    case "necklace":
      node = (
        <NecklaceArtwork
          config={c}
          className={className}
          interactive={interactive}
          locketOpen={projecting}
          onToggleLocket={onToggleLocket}
          photoUrl={photoUrl}
        />
      );
      break;
    case "drawing":
      node = (
        <DrawingArtwork
          config={c}
          className={className}
          interactive={interactive}
          drawingUrl={drawingUrl}
        />
      );
      break;
    default:
      return null;
  }

  return (
    <Suspense fallback={<ArtworkFallback className={className} />}>
      {node}
    </Suspense>
  );
}
