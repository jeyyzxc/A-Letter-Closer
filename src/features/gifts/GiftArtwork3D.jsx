import React from "react";
import { defaultGiftConfig } from "../../../shared/gifts.mjs";
import { FlowersArtwork } from "./artwork/FlowersArtwork";
import { ChocolatesArtwork } from "./artwork/ChocolatesArtwork";
import { BalloonsArtwork } from "./artwork/BalloonsArtwork";
import { CakeArtwork } from "./artwork/CakeArtwork";
import { MusicBoxArtwork } from "./artwork/MusicBoxArtwork";
import { TeddyBearArtwork } from "./artwork/TeddyBearArtwork";
import { BookArtwork } from "./artwork/BookArtwork";
import { NecklaceArtwork } from "./artwork/NecklaceArtwork";
import { DrawingArtwork } from "./artwork/DrawingArtwork";

/**
 * Unified 3D-shaded keepsake artwork router for all 9 Interactive Gift Studios.
 * Strictly free of trademarked text or logos across every gift type.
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

  switch (type) {
    case "flowers":
      return (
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

    case "chocolates":
      return (
        <ChocolatesArtwork
          config={c}
          className={className}
          interactive={interactive}
          peeking={peeking}
        />
      );

    case "balloons":
      return (
        <BalloonsArtwork
          config={c}
          className={className}
          interactive={interactive}
          selectedBalloon={selectedBalloon}
          onSelectBalloon={onSelectBalloon}
        />
      );

    case "cake":
      return (
        <CakeArtwork
          config={c}
          className={className}
          interactive={interactive}
          cakePhase={cakePhase}
          blowCycle={blowCycle}
        />
      );

    case "musicBox":
      return (
        <MusicBoxArtwork
          config={c}
          className={className}
          interactive={interactive}
          playing={playing}
        />
      );

    case "teddyBear":
      return (
        <TeddyBearArtwork
          config={c}
          className={className}
          interactive={interactive}
          squishing={squishing}
        />
      );

    case "book":
      return (
        <BookArtwork
          config={c}
          className={className}
          interactive={interactive}
          bookOpen={bookOpen}
          onToggleOpen={onToggleBook}
          coverButton={bookCoverButton}
        />
      );

    case "necklace":
      return (
        <NecklaceArtwork
          config={c}
          className={className}
          interactive={interactive}
          locketOpen={projecting}
          onToggleLocket={onToggleLocket}
          photoUrl={photoUrl}
        />
      );

    case "drawing":
      return (
        <DrawingArtwork
          config={c}
          className={className}
          interactive={interactive}
          drawingUrl={drawingUrl}
        />
      );

    default:
      return null;
  }
}
