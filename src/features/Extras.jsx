import React, { useState, useEffect, useLayoutEffect, useRef } from "react";
import {
  Camera,
  Check,
  Maximize2,
  Mic,
  Pencil,
  Trash2,
  Undo2,
} from "lucide-react";
import {
  GIFT_STUDIOS,
  GIFT_STUDIO_MAP,
  MAX_GIFTS,
  PHOTOBOOTH_FRAME_COLORS,
  collectGiftAssetKeys,
  createGiftEntry,
  formatDefaultPhotoboothDate,
  normalizeGift,
  normalizePhotobooth,
  normalizeVoiceNote,
  summarizeGiftConfig,
} from "../../shared/gifts.mjs";
import { Art } from "../components/Art";
import { StepBar } from "./Stationery";
import { Alert } from "../components/ui";
import { useToast } from "../components/Toast";
import { isSystemError } from "../api/client";
import { TactileCard3D } from "./gifts/TactileCard3D";
import { GiftArtwork3D } from "./gifts/GiftArtwork3D";
import { useAssetUrl } from "./gifts/useAssetUrl";
import { GiftStudioModal } from "./gifts/GiftStudioModal";
import { KeepsakeGiftBox } from "./gifts/KeepsakeGiftBox";
import {
  PhotoboothLightbox,
  PhotoboothStrip,
  resolvePhotoboothSlots,
} from "./media/PhotoboothStrip";
import { PhotoSleeveReveal } from "./media/PhotoSleeveReveal";
import { PhotoboothStudioModal } from "./media/PhotoboothStudioModal";
import { VoiceNoteRecorder } from "./media/VoiceNoteRecorder";
import { VoiceNoteKeepsake } from "./media/VoiceNoteKeepsake";
import { VideoNoteKeepsake } from "./media/VideoNoteKeepsake";
import { MusicPanel, SongCredit } from "./media/MusicPanel";
import {
  VinylTurntable,
  resolveLetterSoundtrack,
  useLetterSoundtrack,
} from "./openings/VinylTurntable";

function formatClock(seconds) {
  const safe = Math.max(0, Math.floor(Number(seconds) || 0));
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, "0")}`;
}

/**
 * Authenticated binary asset loader used by Memory Scrapbook opening miniature
 * and backward-compatible attachment views.
 */
export function Asset({ asset, id, token, index = 0, miniature = false }) {
  const [url, setURL] = useState(""),
    [failed, fail] = useState(false),
    [attempt, retry] = useState(0);
  const picture = asset.mime.startsWith("image/");
  useEffect(() => {
    const controller = new AbortController();
    let objectURL;
    fail(false);
    setURL("");
    async function load() {
      const blocks = [];
      for (let offset = 0; offset < asset.size; ) {
        const r = await fetch("/api/media", {
          method: "POST",
          headers: { "X-Letter": "1", "Content-Type": "application/json" },
          body: JSON.stringify(
            token
              ? { key: asset.key, token, offset }
              : { key: asset.key, id, offset },
          ),
          signal: controller.signal,
        });
        if (!r.ok || r.headers.get("content-type") !== asset.mime)
          throw Error();
        const block = await r.blob();
        if (!block.size || offset + block.size > asset.size) throw Error();
        blocks.push(block);
        offset += block.size;
      }
      const blob = new Blob(blocks, { type: asset.mime });
      if (!controller.signal.aborted) {
        objectURL = URL.createObjectURL(blob);
        setURL(objectURL);
      }
    }
    const timeout = setTimeout(() => {
      controller.abort();
      fail(true);
    }, 90000);
    load()
      .catch(() => {
        if (!controller.signal.aborted) fail(true);
      })
      .finally(() => clearTimeout(timeout));
    return () => {
      clearTimeout(timeout);
      controller.abort();
      if (objectURL) URL.revokeObjectURL(objectURL);
    };
  }, [asset.key, asset.mime, asset.size, token, id, attempt]);
  if (failed && miniature) return <Art type="Flower" />;
  if (failed)
    return (
      <div role="alert">
        Attachment unavailable.{" "}
        <button
          type="button"
          className="text-link"
          onClick={() => retry((n) => n + 1)}
        >
          Retry
        </button>
      </div>
    );
  if (!url) return <span role="status">Loading…</span>;
  return picture ? (
    <img
      src={url}
      draggable="false"
      alt={"Letter photo " + (index + 1)}
      onError={() => fail(true)}
    />
  ) : (
    <VoiceNoteKeepsake asset={asset} letterId={id} token={token} assets={[asset]} />
  );
}

function TrayGiftThumb({ gift, letterId, assets }) {
  const assetKey =
    gift.type === "necklace"
      ? gift.config?.photoKey || ""
      : gift.type === "drawing"
        ? gift.config?.imageKey || ""
        : "";
  const url = useAssetUrl(assetKey, { id: letterId, assets });
  return (
    <GiftArtwork3D
      type={gift.type}
      config={gift.config}
      note={gift.note}
      className="gift-tray-thumb"
      photoUrl={gift.type === "necklace" ? url : ""}
      drawingUrl={gift.type === "drawing" ? url : ""}
    />
  );
}

function photoboothStripTitle(pb) {
  if (pb.layout === 1) return "Polaroid Keepsake Print";
  if (pb.layout === 2) return "2-Shot Photobooth Strip";
  if (pb.layout === 3) return "3-Shot Photobooth Strip";
  if (pb.layout === 4) {
    return pb.gridMode === "grid"
      ? "4-Shot Photobooth Grid"
      : "4-Shot Photobooth Strip";
  }
  if (pb.layout === 8) return "8-Shot Double Strip";
  return "Photobooth Strip";
}

/**
 * Balanced Horizontal Editorial Photobooth Feature Card for Step 5 Preview:
 * Fits ANY strip layout (1, 2, 3, 4-strip, 4-grid, or 8-shot) cleanly inside a
 * proportioned studio stage without stretching vertically or cropping a single pixel.
 * Clicking anywhere on the card smoothly opens the uncropped full-fit Lightbox.
 */
function PhotoboothFeatureCard({
  photobooth,
  fallbackPhotoAssets,
  letterId,
  token,
  assets,
  photoCount,
  onInspect,
}) {
  const innerRef = useRef(null);
  const [fit, setFit] = useState({ scale: 0.56, w: 112, h: 204 });

  useLayoutEffect(() => {
    const el = innerRef.current;
    if (!el) return;
    const measure = () => {
      const natW = el.offsetWidth || 186;
      const natH = el.offsetHeight || 340;
      const maxW = 164;
      const maxH = 220;
      const scale = Math.min(maxW / natW, maxH / natH, 0.86);
      setFit({
        scale,
        w: Math.max(76, Math.round(natW * scale)),
        h: Math.max(96, Math.round(natH * scale)),
      });
    };
    measure();
    if (typeof ResizeObserver === "function") {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }
    return undefined;
  }, [
    photobooth.layout,
    photobooth.gridMode,
    photobooth.caption,
    photobooth.dateStamp,
    photobooth.dateText,
    photobooth.decorations?.length,
  ]);

  const title = photoboothStripTitle(photobooth);
  const caption = (photobooth.caption || "").trim();
  const stampDate =
    photobooth.dateStamp !== false
      ? (photobooth.dateText || "").trim() || formatDefaultPhotoboothDate()
      : "";
  const frameInfo =
    PHOTOBOOTH_FRAME_COLORS[photobooth.frameColor] ||
    PHOTOBOOTH_FRAME_COLORS.ivory;

  return (
    <button
      type="button"
      className="step5-pb-card"
      aria-label={`${title}. Click strip to view full size`}
      onClick={onInspect}
    >
      <span className="step5-pb-stage" aria-hidden="true">
        <span
          className="step5-pb-fit-box"
          style={{ width: `${fit.w}px`, height: `${fit.h}px` }}
        >
          <span
            ref={innerRef}
            className="step5-pb-fit-inner"
            style={{ transform: `scale(${fit.scale})` }}
          >
            <PhotoboothStrip
              photobooth={photobooth}
              fallbackPhotoAssets={fallbackPhotoAssets}
              letterId={letterId}
              token={token}
              assets={assets}
              variant="print"
            />
          </span>
        </span>
      </span>

      <span className="step5-pb-details">
        <span className="step5-pb-eyebrow">Photobooth keepsake</span>
        <strong className="step5-pb-title">{title}</strong>
        {caption && (
          <span className="step5-pb-caption" dir="auto">
            “{caption}”
          </span>
        )}
        <span className="step5-pb-meta">
          {stampDate && (
            <>
              <span className="step5-pb-date">{stampDate}</span>
              <span className="step5-pb-dot" aria-hidden="true">
                ·
              </span>
            </>
          )}
          <span>
            {photoCount} {photoCount === 1 ? "photo" : "photos"}
          </span>
          <span className="step5-pb-dot" aria-hidden="true">
            ·
          </span>
          <span>{frameInfo.label}</span>
        </span>
        <span className="step5-pb-cue">
          <Maximize2 aria-hidden="true" />
          <span>Click strip to view full size</span>
        </span>
      </span>
    </button>
  );
}

/**
 * Step 5 Preview & Recipient Keepsakes Section:
 * Presents attached surprises in a balanced, zero-empty-space editorial stack:
 * - Step 5 (`compact = true`):
 *   1. Full-width Soundtrack & Voice Note strip (auto pause handoff)
 *   2. Balanced interactive 1/2/3-column Keepsake Gifts showcase
 *   3. Balanced horizontal Photobooth Feature Card (opens uncropped full-fit Lightbox)
 *   4. Optional full-width Video Keepsake frame
 * - Recipient View (`compact = false`):
 *   Preserves the shaking-to-burst 3D Keepsake Gift Box & slide-out Glassine Photo Sleeve.
 */
export function Keepsakes({ d, token, compact = false }) {
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const items = (d.gifts || []).map((g, i) => normalizeGift(g, i)).filter(Boolean);
  const giftAssetKeys = collectGiftAssetKeys(items);
  const visibleAssets = (d.assets || []).filter((m) => !giftAssetKeys.has(m.key));
  const photoAssets = visibleAssets.filter((m) => m.mime.startsWith("image/"));
  const audioAsset = visibleAssets.find((m) => m.mime.startsWith("audio/"));
  const videoAsset = visibleAssets.find((m) => m.mime.startsWith("video/"));

  const photobooth = normalizePhotobooth(d.photobooth);
  const voiceNote = normalizeVoiceNote(d.voiceNote);
  const { slots } = resolvePhotoboothSlots(photobooth, photoAssets);
  const photoCount = slots.filter(Boolean).length;
  const hasPhotoboothPrint = photoCount > 0;

  // In Step 5 (`compact`), surface a sleek inline Mini Vinyl Turntable preview bar
  // for an opening track or music box, separate from the voice note.
  const rawSoundtrack = compact ? resolveLetterSoundtrack(d) : null;
  const inlineSoundtrack =
    rawSoundtrack?.kind === "audio" ? null : rawSoundtrack;
  const turntableAudio = useLetterSoundtrack({
    soundtrack: inlineSoundtrack,
    letterId: d.id,
    token,
  });

  const hasGifts = items.length > 0;
  const hasTurntablePreview = Boolean(inlineSoundtrack);
  const hasAudioStrip = Boolean(hasTurntablePreview || audioAsset);
  const hasVideo = Boolean(videoAsset);
  const hasAnything = hasGifts || hasAudioStrip || hasPhotoboothPrint || hasVideo;

  if (!hasAnything) return null;

  return (
    <section
      className={`keepsakes keepsakes-flow${compact ? " is-step5" : ""}`}
      aria-label="Gifts and media"
    >
      <div className="keepsakes-divider" aria-hidden="true">
        <span />
        <em className="keepsakes-eyebrow">Tucked inside</em>
        <span />
      </div>

      {/* Step 5 (`compact`): Balanced vertical editorial showcase (Audio -> Gifts -> Photobooth -> Video) */}
      {compact ? (
        <div className="step5-keepsakes-stack">
          {/* B. Full-Width Soundtrack & Voice Note Strip */}
          {hasAudioStrip && (
            <div className="step5-audio-strip">
              {hasTurntablePreview && (
                <div className="step5-turntable-card">
                  <VinylTurntable
                    soundtrack={inlineSoundtrack}
                    playing={turntableAudio.playing}
                    loading={turntableAudio.loading}
                    audioError={turntableAudio.audioError}
                    onToggle={turntableAudio.toggle}
                    paper={d.paper}
                    seal={d.seal}
                    variant="inline"
                  />
                  {inlineSoundtrack?.kind === "song" && (
                    <div className="step5-song-credit-row">
                      <SongCredit track={inlineSoundtrack} />
                    </div>
                  )}
                </div>
              )}

              {audioAsset && (
                <div className="sound step5-voice-wrap">
                  <VoiceNoteKeepsake
                    asset={audioAsset}
                    letterId={d.id}
                    token={token}
                    assets={d.assets}
                    knownDuration={voiceNote.durationSeconds}
                    sender={d.sender}
                  />
                </div>
              )}
            </div>
          )}

          {/* C. Balanced Interactive Keepsake Gifts Row (1 centered, 2 or 3 even columns) */}
          {hasGifts && (
            <div className="keepsakes-gifts-band is-step5-showcase">
              <div className="step5-section-head">
                <strong className="step5-section-title">Keepsake gifts</strong>
                <span className="step5-section-meta">
                  {items.length} {items.length === 1 ? "keepsake" : "keepsakes"} · Tap to interact
                </span>
              </div>
              <KeepsakeGiftBox
                items={items}
                letterId={d.id}
                token={token}
                assets={d.assets}
                giftBox={d.giftBox}
                recipient={d.to}
                seal={d.seal}
                defaultOpen
              />
            </div>
          )}

          {/* D. Balanced Horizontal Photobooth Feature Card */}
          {hasPhotoboothPrint && (
            <div className="step5-pb-band">
              <PhotoboothFeatureCard
                photobooth={photobooth}
                fallbackPhotoAssets={photoAssets}
                letterId={d.id}
                token={token}
                assets={d.assets}
                photoCount={photoCount}
                onInspect={() => setLightboxOpen(true)}
              />
            </div>
          )}

          {/* Optional Full-Width Video Keepsake */}
          {hasVideo && (
            <div className="sound step5-video-band">
              <VideoNoteKeepsake
                asset={videoAsset}
                letterId={d.id}
                token={token}
                assets={d.assets}
                sender={d.sender}
              />
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Recipient View: 1. Shaking-to-burst 3D Keepsake Gift Box */}
          {hasGifts && (
            <div className="keepsakes-gifts-band">
              <KeepsakeGiftBox
                items={items}
                letterId={d.id}
                token={token}
                assets={d.assets}
                giftBox={d.giftBox}
                recipient={d.to}
                seal={d.seal}
              />
            </div>
          )}

          {/* Recipient View: 2. Tactile Glassine Photo Sleeve + Voice / Video (clean centered stack) */}
          {(hasPhotoboothPrint || audioAsset || hasVideo) && (
            <div className="keepsakes-media-band is-recipient-stack">
              {hasPhotoboothPrint && (
                <div className="keepsakes-media-tile is-photo">
                  <PhotoSleeveReveal
                    photobooth={photobooth}
                    fallbackPhotoAssets={photoAssets}
                    letterId={d.id}
                    token={token}
                    assets={d.assets}
                    onInspect={() => setLightboxOpen(true)}
                  />
                </div>
              )}

              {(audioAsset || hasVideo) && (
                <div className="keepsakes-media-tile is-audio">
                  <div className="keepsakes-media-stack">
                    {audioAsset && (
                      <div className="sound">
                        <VoiceNoteKeepsake
                          asset={audioAsset}
                          letterId={d.id}
                          token={token}
                          assets={d.assets}
                          knownDuration={voiceNote.durationSeconds}
                          sender={d.sender}
                        />
                      </div>
                    )}

                    {hasVideo && (
                      <div className="sound">
                        <VideoNoteKeepsake
                          asset={videoAsset}
                          letterId={d.id}
                          token={token}
                          assets={d.assets}
                          sender={d.sender}
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}

      <PhotoboothLightbox
        open={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        photobooth={photobooth}
        fallbackPhotoAssets={photoAssets}
        letterId={d.id}
        token={token}
        assets={d.assets}
      />
    </section>
  );
}

function MediaStudioPanel({ d, change, transfer, busy }) {
  const [error, err] = useState(null);
  const [pbOpen, setPbOpen] = useState(false);
  const toast = useToast();

  const photobooth = normalizePhotobooth(d.photobooth);
  const voiceNote = normalizeVoiceNote(d.voiceNote);
  const allAssets = d.assets || [];
  const giftAssetKeys = collectGiftAssetKeys(d.gifts);
  const visibleAssets = allAssets.filter((m) => !giftAssetKeys.has(m.key));
  const photoAssets = visibleAssets.filter((m) => m.mime.startsWith("image/"));
  const audioAsset = visibleAssets.find((m) => m.mime.startsWith("audio/"));

  const { slots } = resolvePhotoboothSlots(photobooth, photoAssets);
  const photoCount = slots.filter(Boolean).length;

  const usedBytes = allAssets.reduce((n, m) => n + (m.size || 0), 0);
  const frameInfo =
    PHOTOBOOTH_FRAME_COLORS[photobooth.frameColor] ||
    PHOTOBOOTH_FRAME_COLORS.ivory;

  const layoutTitle =
    photobooth.layout === 1
      ? "Single Polaroid"
      : photobooth.layout === 4 && photobooth.gridMode === "grid"
        ? "2×2 booth grid"
        : photobooth.layout === 8
          ? "8-frame double strip"
          : `${photobooth.layout}-frame strip`;

  async function uploadPhotoboothBlob(blob) {
    err(null);
    try {
      return await transfer(blob, null, false, "photobooth");
    } catch (e) {
      if (isSystemError(e)) toast.error(e.message);
      throw e;
    }
  }

  async function detachAsset(asset) {
    err(null);
    try {
      return await transfer(null, asset);
    } catch (e) {
      if (isSystemError(e)) toast.error(e.message);
      throw e;
    }
  }

  async function uploadVoiceBlob(blob) {
    err(null);
    try {
      return await transfer(blob, null, true, "voice");
    } catch (e) {
      if (isSystemError(e)) toast.error(e.message);
      throw e;
    }
  }

  return (
    <section className="uploads extras-panel">
      <div className="extras-panel-head">
        <h2>Photos & voice</h2>
      </div>

      {/* Part 1: Photobooth Strip / Frame Studio */}
      <div className="upload-block is-first">
        <div className="upload-block-head">
          <h3>
            <Camera aria-hidden="true" />
            <span>Photobooth strip</span>
          </h3>
          {photoCount > 0 && (
            <span
              className={`extras-cap-badge is-subtle${photoCount >= photobooth.layout ? " is-full" : ""}`}
            >
              {photoCount} / {photobooth.layout}
            </span>
          )}
        </div>

        <div className="media-studio-row">
          <PhotoboothStrip
            photobooth={photobooth}
            fallbackPhotoAssets={photoAssets}
            letterId={d.id}
            assets={allAssets}
            variant="mini"
          />
          <div className="media-studio-meta">
            <strong className="media-studio-title">{layoutTitle}</strong>
            <p className="media-studio-summary">
              {frameInfo.label}
              {photobooth.decorations.length > 0
                ? ` · ${photobooth.decorations.length} ${photobooth.decorations.length === 1 ? "accent" : "accents"}`
                : ""}
              {photobooth.caption ? ` · “${photobooth.caption}”` : ""}
            </p>
            <button
              type="button"
              className="media-studio-trigger"
              onClick={() => setPbOpen(true)}
            >
              <Camera aria-hidden="true" />
              <span>
                {photoCount > 0 ? "Customize Photobooth" : "Open Photobooth Studio"}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Part 2: Minimalist One-Tap In-Browser Voice Note Recorder */}
      <div className="upload-block">
        <div className="upload-block-head">
          <h3>
            <Mic aria-hidden="true" />
            <span>Voice note</span>
          </h3>
          {audioAsset && (
            <span className="extras-cap-badge is-subtle is-full">
              {voiceNote.durationSeconds > 0
                ? formatClock(voiceNote.durationSeconds)
                : "Saved"}
            </span>
          )}
        </div>

        <VoiceNoteRecorder
          letterId={d.id}
          voiceNote={voiceNote}
          audioAsset={audioAsset}
          assets={allAssets}
          usedBytes={usedBytes}
          onUploadVoice={uploadVoiceBlob}
          onDetachVoice={detachAsset}
          onChangeVoiceNote={(nextVn) => change({ voiceNote: nextVn })}
        />
      </div>

      {busy && (
        <p className="upload-status" role="status">
          Updating attachments…
        </p>
      )}
      <Alert error={error} onDismiss={() => err(null)} />

      <PhotoboothStudioModal
        open={pbOpen}
        photobooth={photobooth}
        letterId={d.id}
        assets={allAssets}
        fallbackPhotoAssets={photoAssets}
        usedBytes={usedBytes}
        onUploadPhoto={uploadPhotoboothBlob}
        onDetachPhoto={detachAsset}
        onChangePhotobooth={(nextPb) => change({ photobooth: nextPb })}
        onClose={() => setPbOpen(false)}
      />
    </section>
  );
}

export function Extras({ d, change, next, back, transfer, busy }) {
  const giftsList = (d.gifts || [])
    .map((g, idx) => normalizeGift(g, idx))
    .filter(Boolean);
  const atCap = giftsList.length >= MAX_GIFTS;

  const [studioModal, setStudioModal] = useState(null);
  const [removedUndo, setRemovedUndo] = useState(null);

  function openAddStudio(type) {
    if (atCap) return;
    setRemovedUndo(null);
    setStudioModal({
      mode: "add",
      index: -1,
      gift: createGiftEntry(type),
    });
  }

  function openEditStudio(gift, index) {
    setRemovedUndo(null);
    setStudioModal({
      mode: "edit",
      index,
      gift,
    });
  }

  function handleSaveGift(entry) {
    setRemovedUndo(null);
    if (studioModal?.mode === "edit" && studioModal.index >= 0) {
      const updated = giftsList.map((item, i) =>
        i === studioModal.index ? entry : item,
      );
      change({ gifts: updated });
    } else if (giftsList.length < MAX_GIFTS) {
      change({ gifts: [...giftsList, entry] });
    }
    setStudioModal(null);
  }

  function handleRemoveGift(index) {
    const target = giftsList[index];
    if (!target) return;
    const prevList = [...giftsList];
    const nextList = giftsList.filter((_, i) => i !== index);
    setRemovedUndo({
      label: (GIFT_STUDIO_MAP[target.type] || GIFT_STUDIO_MAP.flowers).label,
      prevList,
    });
    change({ gifts: nextList });
  }

  function handleUndoRemove() {
    if (!removedUndo) return;
    change({ gifts: removedUndo.prevList });
    setRemovedUndo(null);
  }

  const countByType = giftsList.reduce((acc, g) => {
    acc[g.type] = (acc[g.type] || 0) + 1;
    return acc;
  }, {});

  return (
    <>
      <h1>Gifts & media</h1>
      <div className="extras">
        {/* Left Panel: 3×3 Interactive Keepsake Gift Studios + Included Gifts Tray */}
        <section className="gift-picker extras-panel">
          <div className="extras-panel-head">
            <h2>Virtual gifts</h2>
            <span
              className={`extras-cap-badge${atCap ? " is-full" : ""}`}
            >
              {giftsList.length} / {MAX_GIFTS} included
            </span>
          </div>
          <p className={`extras-panel-desc${atCap ? " is-cap-note" : ""}`}>
            {atCap
              ? "Maximum of 3 keepsakes included — edit or remove one below to add another."
              : "Choose up to three interactive keepsakes to customize and tuck inside your letter."}
          </p>

          <div
            className="gift-studio-grid"
            role="group"
            aria-label="Interactive keepsake gift studios"
          >
            {GIFT_STUDIOS.map((studio) => {
              const count = countByType[studio.type] || 0;
              return (
                <button
                  key={studio.type}
                  type="button"
                  className={`gift-studio-card${count > 0 ? " has-added" : ""}`}
                  disabled={atCap}
                  title={
                    atCap
                      ? "3 of 3 gifts included — edit or remove one below to add another"
                      : `Customize ${studio.label}`
                  }
                  onClick={() => openAddStudio(studio.type)}
                >
                  {count > 0 && (
                    <span
                      className="gift-card-badge"
                      aria-label={`${count} included`}
                    >
                      {count > 1 ? `×${count}` : <Check aria-hidden="true" />}
                    </span>
                  )}
                  <TactileCard3D
                    variant="card"
                    idleMotion={studio.idleMotion}
                    disabled={atCap}
                    className="gift-card-3d"
                  >
                    <GiftArtwork3D
                      type={studio.type}
                      className="gift-card-svg"
                    />
                  </TactileCard3D>
                  <span className="gift-card-copy">
                    <span className="gift-card-title">{studio.label}</span>
                    <span className="gift-card-tagline">{studio.tagline}</span>
                  </span>
                </button>
              );
            })}
          </div>

          {/* Upgraded Included Gifts (X/3) Tray with Edit, Remove & Inline Undo */}
          <div className="gift-bag" aria-live="polite">
            <div className="gift-bag-head">
              <strong>
                Included gifts ({giftsList.length}/{MAX_GIFTS})
              </strong>
              {removedUndo && (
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

            {giftsList.length === 0 ? (
              <p className="gift-bag-empty">
                No keepsakes added yet — select any studio above to customize
                your first gift.
              </p>
            ) : (
              <div className="gift-tray-list">
                {giftsList.map((g, i) => {
                  const studio =
                    GIFT_STUDIO_MAP[g.type] || GIFT_STUDIO_MAP.flowers;
                  const summary = summarizeGiftConfig(g);
                  return (
                    <div className="gift-tray-card" key={g.id || i}>
                      <div className="gift-tray-preview" aria-hidden="true">
                        <TrayGiftThumb
                          gift={g}
                          letterId={d.id}
                          assets={d.assets}
                        />
                      </div>
                      <div className="gift-tray-info">
                        <span className="gift-tray-name">{studio.label}</span>
                        {summary && (
                          <span className="gift-tray-meta">{summary}</span>
                        )}
                        {g.note && (
                          <span className="gift-tray-note" dir="auto">
                            “{g.note}”
                          </span>
                        )}
                      </div>
                      <div className="gift-tray-actions">
                        <button
                          type="button"
                          className="extras-icon-btn"
                          aria-label={`Edit ${studio.label}`}
                          title={`Edit ${studio.label}`}
                          onClick={() => openEditStudio(g, i)}
                        >
                          <Pencil aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="extras-icon-btn is-danger"
                          aria-label={`Remove ${studio.label}`}
                          title={`Remove ${studio.label}`}
                          onClick={() => handleRemoveGift(i)}
                        >
                          <Trash2 aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <div className="extras-media-column">
          <MediaStudioPanel
            d={d}
            change={change}
            transfer={transfer}
            busy={busy}
          />
          <MusicPanel
            soundtrack={d.soundtrack}
            musicId={d.musicId}
            change={change}
            busy={busy}
          />
        </div>
      </div>

      <GiftStudioModal
        open={Boolean(studioModal)}
        mode={studioModal?.mode || "add"}
        initialGift={studioModal?.gift || null}
        atCap={atCap}
        letterId={d.id}
        assets={d.assets}
        onUploadGiftAsset={(blob) => transfer(blob, null, false, "gift")}
        onSave={handleSaveGift}
        onClose={() => setStudioModal(null)}
      />

      <StepBar
        back={back}
        backLabel="Stationery"
        next={next}
        nextLabel="Opening style"
      />
    </>
  );
}
