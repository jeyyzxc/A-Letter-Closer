import React, { useState, useEffect } from "react";
import {
  Camera,
  Check,
  Mic,
  Music2,
  Pencil,
  Trash2,
  Undo2,
} from "lucide-react";
import {
  FLOWER_PREMADE_MAP,
  GIFT_STUDIOS,
  GIFT_STUDIO_MAP,
  MAX_GIFTS,
  PHOTOBOOTH_FRAME_COLORS,
  collectGiftAssetKeys,
  createGiftEntry,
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
import { InteractiveGiftPreview } from "./gifts/InteractiveGiftPreview";
import { useAssetUrl } from "./gifts/useAssetUrl";
import { GiftStudioModal } from "./gifts/GiftStudioModal";
import {
  PhotoboothLightbox,
  PhotoboothStrip,
  resolvePhotoboothSlots,
} from "./media/PhotoboothStrip";
import { PhotoboothStudioModal } from "./media/PhotoboothStudioModal";
import { VoiceNoteRecorder } from "./media/VoiceNoteRecorder";
import { VoiceNoteKeepsake } from "./media/VoiceNoteKeepsake";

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

function Gift({ gift, letterId, token, assets }) {
  const item = normalizeGift(gift);
  if (!item) return null;
  const studio = GIFT_STUDIO_MAP[item.type] || GIFT_STUDIO_MAP.flowers;
  const premadeLabel =
    item.type === "flowers" && item.config?.mode === "premade"
      ? FLOWER_PREMADE_MAP[item.config?.premadeId]?.label
      : null;
  return (
    <figure className="keepsake">
      <InteractiveGiftPreview
        type={item.type}
        config={item.config}
        note={item.note}
        variant="keepsake"
        svgClassName="keepsake-3d-svg"
        letterId={letterId}
        token={token}
        assets={assets}
      />
      <figcaption>
        {premadeLabel || studio.label}
        {item.note && <q dir="auto">{item.note}</q>}
      </figcaption>
    </figure>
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

/**
 * Step 5 Preview & Recipient Keepsakes Section:
 * Renders all interactive 3D gifts, tactile Photobooth Strip print (with tap-to-enlarge
 * lightbox), and refined Voice Note keepsake audio card (strictly manual playback).
 */
export function Keepsakes({ d, token }) {
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const items = (d.gifts || []).map((g, i) => normalizeGift(g, i)).filter(Boolean);
  const giftAssetKeys = collectGiftAssetKeys(items);
  const visibleAssets = (d.assets || []).filter((m) => !giftAssetKeys.has(m.key));
  const photoAssets = visibleAssets.filter((m) => m.mime.startsWith("image/"));
  const audioAsset = visibleAssets.find((m) => m.mime.startsWith("audio/"));

  const photobooth = normalizePhotobooth(d.photobooth);
  const voiceNote = normalizeVoiceNote(d.voiceNote);
  const { slots } = resolvePhotoboothSlots(photobooth, photoAssets);
  const hasPhotoboothPrint = slots.some(Boolean);

  if (!items.length && !hasPhotoboothPrint && !audioAsset) return null;

  return (
    <section className="keepsakes" aria-label="Gifts and media">
      {items.length > 0 && (
        <div className="gift-line">
          {items.map((g, i) => (
            <Gift
              key={g.id || i}
              gift={g}
              letterId={d.id}
              token={token}
              assets={d.assets}
            />
          ))}
        </div>
      )}

      {(hasPhotoboothPrint || audioAsset) && (
        <div className="memories">
          {hasPhotoboothPrint && (
            <div className="pb-keepsake-wrap">
              <PhotoboothStrip
                photobooth={photobooth}
                fallbackPhotoAssets={photoAssets}
                letterId={d.id}
                token={token}
                assets={d.assets}
                variant="print"
                onInspect={() => setLightboxOpen(true)}
              />
            </div>
          )}

          {audioAsset && (
            <div className="sound">
              <VoiceNoteKeepsake
                asset={audioAsset}
                letterId={d.id}
                token={token}
                assets={d.assets}
                knownDuration={voiceNote.durationSeconds}
              />
            </div>
          )}
        </div>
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

function MusicPanel() {
  return (
    <section className="extras-panel" aria-labelledby="music-heading">
      <div className="extras-panel-head">
        <h2 id="music-heading">Music</h2>
        <span className="extras-cap-badge">30 seconds</span>
      </div>
      <p className="extras-panel-desc">
        A song to play as your letter opens.
      </p>
      <div className="media-studio-card">
        <span className="music-record" aria-hidden="true">
          <Music2 size={16} />
        </span>
        <span className="media-studio-title">No song selected</span>
      </div>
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
          <MusicPanel />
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
