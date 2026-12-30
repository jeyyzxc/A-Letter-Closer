import React, { useState, useEffect, useRef } from "react";
import {
  Check,
  Music2,
  Images,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Trash2,
  Plus,
} from "lucide-react";
import { gifts, tones, limitsMB } from "../../shared/catalog.mjs";
import {
  counterTone,
  limits,
  sanitizeSingleLine,
  truncateCodeUnits,
} from "../../shared/model.mjs";
import { Art } from "../components/Art";
import { StepBar } from "./Stationery";
import { Alert } from "../components/ui";
import { useToast } from "../components/Toast";
import { isSystemError } from "../api/client";

function Recording({ url }) {
  const audio = useRef();
  const [playing, setPlaying] = useState(false),
    [muted, setMuted] = useState(false),
    [failed, fail] = useState(false);
  const [elapsed, time] = useState(0),
    [duration, total] = useState(0);
  const clock = (t) =>
    Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
  return (
    <div className="recording">
      <audio
        ref={audio}
        src={url}
        preload="metadata"
        onError={() => fail(true)}
        muted={muted}
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onTimeUpdate={(e) => time(e.target.currentTime)}
        onLoadedMetadata={(e) => total(e.target.duration)}
      />
      {failed ? (
        <span role="alert">Your browser couldn’t play this recording.</span>
      ) : (
        <>
          <button
            aria-label={playing ? "Pause song" : "Play song"}
            onClick={() =>
              playing
                ? audio.current.pause()
                : audio.current.play().catch(() => fail(true))
            }
          >
            {playing ? <Pause /> : <Play />}
          </button>
          <div>
            <input
              type="range"
              aria-label="Song position"
              value={elapsed}
              step=".1"
              min="0"
              max={duration || 1}
              onChange={(e) => (audio.current.currentTime = +e.target.value)}
            />
            <small>
              {clock(elapsed)} / {clock(duration || 0)}
            </small>
          </div>
          <button
            aria-label={muted ? "Unmute song" : "Mute song"}
            onClick={() => setMuted(!muted)}
          >
            {muted ? <VolumeX /> : <Volume2 />}
          </button>
        </>
      )}
    </div>
  );
}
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
      for (let offset = 0; offset < asset.size;) {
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
        <button className="text-link" onClick={() => retry((n) => n + 1)}>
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
    <Recording url={url} />
  );
}
function Gift({ gift }) {
  return (
    <figure className="keepsake">
      <Art type={gift.type} tone={gift.tone} />
      <figcaption>
        {gift.type}
        {gift.note && <q dir="auto">{gift.note}</q>}
      </figcaption>
    </figure>
  );
}
export function Keepsakes({ d, token }) {
  if (!d.gifts.length && !d.assets.length) return null;
  return (
    <section className="keepsakes" aria-label="Gifts and media">
      {d.gifts.length > 0 && (
        <div className="gift-line">
          {d.gifts.map((g, i) => (
            <Gift key={i} gift={g} />
          ))}
        </div>
      )}
      <div className="memories">
        {d.assets.map((m, i) => (
          <div
            key={m.key}
            className={m.mime.startsWith("image/") ? "polaroid" : "sound"}
          >
            <Asset asset={m} id={d.id} token={token} index={i} />
          </div>
        ))}
      </div>
    </section>
  );
}
function Uploads({ d, transfer, busy }) {
  const [rights, setRights] = useState(false),
    [error, err] = useState(null);
  const toast = useToast();
  const audio = d.assets.some((m) => m.mime.startsWith("audio/"));
  const photos = d.assets.length - Number(audio);
  const used = d.assets.reduce((n, m) => n + m.size, 0) / (1024 * 1024);
  async function send(file, remove) {
    if (!file && !remove) return;
    err(null);
    try {
      if (file) {
        const maximum = file.type.startsWith("image/")
          ? limitsMB.photo
          : limitsMB.audio;
        if (!file.size || file.size > maximum * 1024 * 1024)
          throw Error("Choose a nonempty file up to " + maximum + " MB.");
      }
      await transfer(file, remove, rights);
      if (file?.type.startsWith("audio/") || remove?.mime.startsWith("audio/"))
        setRights(false);
    } catch (e) {
      if (isSystemError(e)) toast.error(e.message);
      else err(e);
    }
  }
  return (
    <section className="uploads extras-panel">
      <div className="extras-panel-head">
        <h2>Photos & music</h2>
        <span className="extras-cap-badge">{used.toFixed(1)} / 20 MB</span>
      </div>
      <p className="extras-panel-desc">
        {used.toFixed(1)} of 20 MB used · 80 MB per account
      </p>

      <div className="upload-block">
        <div className="upload-block-head">
          <h3>
            <Images aria-hidden="true" />
            <span>Photos</span>
          </h3>
          <span
            className={`extras-cap-badge is-subtle${photos >= 4 ? " is-full" : ""}`}
          >
            {photos} / 4
          </span>
        </div>
        <p className="upload-block-hint">
          JPEG, PNG or WebP, up to 6 MB and 24 megapixels each.
        </p>
        {photos < 4 && (
          <label className="attach">
            <Plus aria-hidden="true" />
            <span>Add a photo</span>
            <input
              aria-label="Add a photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                send(e.target.files[0]);
                e.target.value = "";
              }}
            />
          </label>
        )}
      </div>

      <div className="upload-block">
        <div className="upload-block-head">
          <h3>
            <Music2 aria-hidden="true" />
            <span>A song</span>
          </h3>
          <span
            className={`extras-cap-badge is-subtle${audio ? " is-full" : ""}`}
          >
            {audio ? "1 / 1" : "0 / 1"}
          </span>
        </div>
        <p className="upload-block-hint">
          One MP3 or PCM WAV up to 16 MB. Playback starts only on request.
        </p>
        {!audio && (
          <>
            <label className="permission">
              <input
                type="checkbox"
                checked={rights}
                onChange={(e) => setRights(e.target.checked)}
              />
              <span>I own this audio or have permission to share it.</span>
            </label>
            <label className={"attach" + (!rights ? " inactive" : "")}>
              <Plus aria-hidden="true" />
              <span>Add a song</span>
              <input
                aria-label="Add a song"
                type="file"
                disabled={!rights}
                accept="audio/mpeg,audio/wav,audio/x-wav,.wav,.mp3"
                onChange={(e) => {
                  send(e.target.files[0]);
                  e.target.value = "";
                }}
              />
            </label>
          </>
        )}
      </div>

      {busy && (
        <p className="upload-status" role="status">
          Updating attachments…
        </p>
      )}
      <Alert error={error} onDismiss={() => err(null)} />

      {d.assets.length > 0 && (
        <div className="attachment-list">
          {d.assets.map((item, i) => (
            <div className="attachment" key={item.key}>
              <div>
                <Asset asset={item} id={d.id} index={i} />
              </div>
              <button
                type="button"
                className="extras-icon-btn is-danger"
                aria-label={
                  item.mime.startsWith("audio/")
                    ? "Remove song"
                    : "Remove photo " + (i + 1)
                }
                title={
                  item.mime.startsWith("audio/")
                    ? "Remove song"
                    : "Remove photo " + (i + 1)
                }
                onClick={() => send(null, item)}
              >
                <Trash2 aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}

      <p className="fine">
        {d.kind === "self"
          ? "Attachments stay with your private letter."
          : "Anyone with the shared link can also access your gifts and attachments."}
      </p>
    </section>
  );
}
export function Extras({ d, change, next, back, transfer, busy }) {
  const [type, choose] = useState(gifts[0]),
    [tone, tint] = useState("Berry"),
    [note, setNote] = useState("");
  const [noteFocused, setNoteFocused] = useState(false);
  const [editing, setEditing] = useState(-1);
  function clear() {
    setEditing(-1);
    setNote("");
    choose(gifts[0]);
    tint("Berry");
  }
  const cleanNote = sanitizeSingleLine(note, limits.giftNote).trim();
  const candidate = { type, tone, note: cleanNote };
  const noteTone = noteFocused
    ? counterTone(note.length, limits.giftNote)
    : null;
  return (
    <>
      <h1>Gifts & media</h1>
      <div className="extras">
        <section className="gift-picker extras-panel">
          <div className="extras-panel-head">
            <h2>Virtual gifts</h2>
            <span
              className={`extras-cap-badge${d.gifts.length >= 3 ? " is-full" : ""}`}
            >
              {d.gifts.length} / 3 included
            </span>
          </div>
          <p className="extras-panel-desc">
            Tuck up to three little surprises into your letter.
          </p>
          <div className="gift-choices">
            {gifts.map((g) => {
              const selected = g === type;
              return (
                <button
                  key={g}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => choose(g)}
                >
                  {selected && (
                    <span className="pick-check" aria-hidden="true">
                      <Check />
                    </span>
                  )}
                  <Art type={g} tone={tone} />
                  <span className="pick-label">{g}</span>
                </button>
              );
            })}
          </div>
          <div className="gift-editor">
            <div className="gift-preview-stage">
              <Gift gift={candidate} />
            </div>
            <div className="gift-editor-controls">
              <fieldset>
                <legend>Accent</legend>
                <div className="gift-tones">
                  {Object.entries(tones).map(([k, v]) => (
                    <button
                      key={k}
                      type="button"
                      aria-label={k + " accent"}
                      aria-pressed={k === tone}
                      onClick={() => tint(k)}
                    >
                      <span style={{ backgroundColor: v }} />
                    </button>
                  ))}
                </div>
              </fieldset>
              <label className="gift-note-field">
                <span className="gift-note-head">
                  <span>Gift note (optional)</span>
                  {noteTone && (
                    <span className={`field-meter is-${noteTone}`}>
                      {note.length} / {limits.giftNote}
                    </span>
                  )}
                </span>
                <input
                  maxLength={limits.giftNote}
                  placeholder="A little note…"
                  value={note}
                  onFocus={() => setNoteFocused(true)}
                  onBlur={() => setNoteFocused(false)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") e.preventDefault();
                  }}
                  onPaste={(e) => {
                    const raw = e.clipboardData?.getData("text/plain");
                    if (typeof raw !== "string") return;
                    e.preventDefault();
                    const el = e.currentTarget;
                    const start = el.selectionStart ?? note.length;
                    const end = el.selectionEnd ?? note.length;
                    const before = note.slice(0, start);
                    const after = note.slice(end);
                    const cleaned = sanitizeSingleLine(raw, limits.giftNote);
                    const inserted = truncateCodeUnits(
                      cleaned,
                      Math.max(
                        0,
                        limits.giftNote - before.length - after.length,
                      ),
                    );
                    const nextVal = before + inserted + after;
                    setNote(nextVal);
                    requestAnimationFrame(() => {
                      if (document.activeElement === el) {
                        const pos = before.length + inserted.length;
                        el.setSelectionRange?.(pos, pos);
                      }
                    });
                  }}
                  onChange={(e) =>
                    setNote(sanitizeSingleLine(e.target.value, limits.giftNote))
                  }
                />
              </label>
              <div className="gift-editor-actions">
                <button
                  type="button"
                  className="gift-add-btn"
                  disabled={d.gifts.length === 3 && editing === -1}
                  onClick={() => {
                    change({
                      gifts:
                        editing === -1
                          ? [...d.gifts, candidate]
                          : d.gifts.map((g, i) =>
                              i === editing ? candidate : g,
                            ),
                    });
                    clear();
                  }}
                >
                  {editing === -1 ? "Add gift" : "Update gift"}
                </button>
                {editing >= 0 && (
                  <button
                    type="button"
                    className="tray-action"
                    onClick={clear}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          </div>
          <div className="gift-bag" aria-live="polite">
            <div className="gift-bag-head">
              <strong>Included gifts ({d.gifts.length}/3)</strong>
            </div>
            {d.gifts.length === 0 ? (
              <p className="gift-bag-empty">
                No gifts included yet — choose one above to slip it into your
                letter.
              </p>
            ) : (
              d.gifts.map((g, i) => (
                <div className="gift-row" key={i}>
                  <Art type={g.type} tone={g.tone} />
                  <span>
                    {g.type}
                    {g.note && <small>{g.note}</small>}
                  </span>
                  <button
                    type="button"
                    className="tray-action gift-edit-btn"
                    onClick={() => {
                      choose(g.type);
                      setNote(g.note);
                      tint(g.tone);
                      setEditing(i);
                    }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="extras-icon-btn is-danger"
                    aria-label={"Remove " + g.type}
                    title={"Remove " + g.type}
                    onClick={() => {
                      change({ gifts: d.gifts.filter((_, j) => i !== j) });
                      clear();
                    }}
                  >
                    <Trash2 aria-hidden="true" />
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
        <Uploads d={d} transfer={transfer} busy={busy} />
      </div>
      <StepBar
        back={back}
        backLabel="Stationery"
        next={next}
        nextLabel="Opening style"
      />
    </>
  );
}
