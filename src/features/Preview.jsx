import React, { Suspense, lazy, useEffect, useRef, useState } from "react";
import {
  BookHeart,
  CalendarDays,
  Check,
  Clock3,
  Copy,
  Download,
  Eye,
  Link2,
  Lock,
  QrCode,
  Share2,
  SlidersHorizontal,
} from "lucide-react";
import {
  CalendarReminderActions,
  showDate,
  useLiveCountdown,
} from "./CalendarUi";
import {
  formatCountdown,
  formatSealedDateTime,
  parseLocalDateTime,
} from "../utils/calendarReminder";
import { api, go } from "../api/client";
import { Alert, Confirm, Loading, useAction } from "../components/ui";
import { useToast } from "../components/Toast";
import { Paper } from "./Paper";
import { Progress } from "./ProgressBar";
import { DEFAULT_QR_CARD, normalizeQrCard } from "../../shared/gifts.mjs";
import { Envelope } from "../components/Art";

const LazyKeepsakes = lazy(() =>
  import("./Extras").then((m) => ({ default: m.Keepsakes })),
);
const LazyTestOpening = lazy(() =>
  import("./Opening").then((m) => ({ default: m.TestOpening })),
);
const LazySchedule = lazy(() =>
  import("./Schedule").then((m) => ({ default: m.Schedule })),
);
const LazyTimeCapsule = lazy(() =>
  import("./Schedule").then((m) => ({ default: m.TimeCapsule })),
);
const LazyQrKeepsakeCard = lazy(() =>
  import("./media/QrKeepsakeCard").then((m) => ({
    default: m.QrKeepsakeCard,
  })),
);
const LazyQrPersonalizationModal = lazy(() =>
  import("./media/QrKeepsakeCard").then((m) => ({
    default: m.QrPersonalizationModal,
  })),
);

function preloadQrStudio() {
  import("./media/QrKeepsakeCard").catch(() => {});
}

function preloadOpening() {
  import("./Opening").catch(() => {});
}

function letterHasKeepsakes(letter) {
  if (!letter) return false;
  return Boolean(
    (Array.isArray(letter.gifts) && letter.gifts.length > 0) ||
      (Array.isArray(letter.assets) && letter.assets.length > 0) ||
      (Array.isArray(letter.photobooth?.photos) &&
        letter.photobooth.photos.some(Boolean)) ||
      letter.soundtrack ||
      letter.musicId,
  );
}

export function Preview({ initial }) {
  const [letter, setLetter] = useState(initial);
  const letterRef = useRef(initial);
  letterRef.current = letter;

  useEffect(() => {
    if (
      initial &&
      (initial.id !== letterRef.current?.id ||
        Number(initial.updated || 0) > Number(letterRef.current?.updated || 0))
    ) {
      letterRef.current = initial;
      setLetter(initial);
    }
  }, [initial]);
  const [confirming, setConfirming] = useState(false);
  const [date, setDate] = useState(null);
  const [dateError, setDateError] = useState(null);
  const dateRef = useRef(null);
  const parsedOpenDate = date ? parseLocalDateTime(date) : null;
  const openAtIso = parsedOpenDate ? parsedOpenDate.toISOString() : undefined;
  const opensAt = parsedOpenDate ? parsedOpenDate.getTime() : undefined;
  const [copied, setCopied] = useState(false);
  const [qrFeedback, setQrFeedback] = useState("");
  const [deliveryTab, setDeliveryTab] = useState("link"); // "link" | "qr"
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrBusy, setQrBusy] = useState(false);
  const [testOpeningReady, setTestOpeningReady] = useState(false);
  const openPreviewRef = useRef(null);
  const pendingOpenPreviewRef = useRef(false);
  const qrTimerRef = useRef(null);
  const qrDirtyRef = useRef(false);
  const qrSaveChainRef = useRef(Promise.resolve());
  const toast = useToast();
  const { busy, run, error, clearError } = useAction({
    onSystemError: (msg) => toast.error(msg),
  });
  const self = letter.kind === "self",
    draft = letter.status === "draft";
  const qrConfig = normalizeQrCard(letter.qrCard || DEFAULT_QR_CARD);
  const link = letter.token
    ? location.origin + location.pathname + "#read/" + letter.token
    : null;
  const qrPreviewValue =
    link || `${location.origin}${location.pathname}#read/preview-${letter.id}`;
  const canNativeShare =
    typeof navigator !== "undefined" && typeof navigator.share === "function";
  const input = useRef();

  function triggerOpenPreview() {
    if (openPreviewRef.current) {
      openPreviewRef.current();
    } else {
      pendingOpenPreviewRef.current = true;
      setTestOpeningReady(true);
    }
  }

  function handleOpeningRef(fn) {
    openPreviewRef.current = fn;
    if (fn && pendingOpenPreviewRef.current) {
      pendingOpenPreviewRef.current = false;
      fn();
    }
  }

  function persistQrNow(nextQr) {
    qrDirtyRef.current = false;
    qrSaveChainRef.current = qrSaveChainRef.current
      .catch(() => {})
      .then(async () => {
        const cur = letterRef.current;
        if (!cur || cur.sealed) return;
        const payloadQr = normalizeQrCard(nextQr);
        if (cur.status === "draft") {
          const res = await api("save", { ...cur, qrCard: payloadQr });
          const nextLetter = {
            ...letterRef.current,
            qrCard: payloadQr,
            updated: res.updated,
          };
          letterRef.current = nextLetter;
          setLetter(nextLetter);
        } else if (cur.status === "shared") {
          const res = await api("save-qr", {
            id: cur.id,
            updated: cur.updated,
            qrCard: payloadQr,
          });
          const nextLetter = {
            ...letterRef.current,
            qrCard: normalizeQrCard(res.qrCard || payloadQr),
            updated: res.updated,
          };
          letterRef.current = nextLetter;
          setLetter(nextLetter);
        }
      });
    return qrSaveChainRef.current;
  }

  async function flushQrSave() {
    clearTimeout(qrTimerRef.current);
    if (qrDirtyRef.current) {
      await persistQrNow(letterRef.current.qrCard);
    } else {
      await qrSaveChainRef.current.catch(() => {});
    }
  }

  function handleQrChange(nextQr) {
    const clean = normalizeQrCard(nextQr);
    const nextLetter = { ...letterRef.current, qrCard: clean };
    letterRef.current = nextLetter;
    setLetter(nextLetter);
    qrDirtyRef.current = true;
    clearTimeout(qrTimerRef.current);
    qrTimerRef.current = setTimeout(() => {
      persistQrNow(letterRef.current.qrCard).catch(() => {});
    }, 260);
  }

  useEffect(
    () => () => {
      clearTimeout(qrTimerRef.current);
    },
    [],
  );

  function finish() {
    setConfirming(false);
    run(async () => {
      await flushQrSave();
      const cur = letterRef.current;
      const saved = await api("finish", {
        id: cur.id,
        updated: cur.updated,
        confirmShare: !self,
        openAt: openAtIso,
        opensAt,
      });
      letterRef.current = saved;
      setLetter(saved);
      toast.success(
        opensAt
          ? "Letter sealed for later."
          : self
            ? "Private letter saved."
            : "Shareable link created.",
      );
      document.getElementById("result-title")?.focus();
    });
  }

  async function ensureShareLink() {
    await flushQrSave();
    const cur = letterRef.current;
    if (cur.token) {
      return location.origin + location.pathname + "#read/" + cur.token;
    }
    const saved = await api("finish", {
      id: cur.id,
      updated: cur.updated,
      confirmShare: true,
    });
    letterRef.current = saved;
    setLetter(saved);
    return location.origin + location.pathname + "#read/" + saved.token;
  }

  async function copy(targetLink = link) {
    setCopied(false);
    try {
      await navigator.clipboard.writeText(targetLink);
      setCopied(true);
      toast.success("Link copied to clipboard.");
    } catch {
      input.current?.select();
      throw new Error(
        "Clipboard unavailable. Copy the selected link manually.",
      );
    }
  }

  async function handleShareLink() {
    if (!link) return;
    if (canNativeShare) {
      try {
        await navigator.share({
          title: letter.to ? `A letter for ${letter.to}` : "A Letter Closer",
          url: link,
        });
        return;
      } catch (err) {
        if (err?.name === "AbortError") return;
      }
    }
    await copy(link);
  }

  async function handleDownloadQr() {
    if (qrBusy || busy) return;
    setQrBusy(true);
    clearError();
    try {
      const wasDraft = !letterRef.current.token;
      const [liveUrl, qrMod] = await Promise.all([
        ensureShareLink(),
        import("./media/QrKeepsakeCard"),
      ]);
      const cur = letterRef.current;
      await qrMod.downloadQrKeepsakePng({
        url: liveUrl,
        recipient: cur.to,
        config: cur.qrCard,
        letter: cur,
      });
      toast.success(
        wasDraft ? "Shareable link created & QR saved." : "QR card downloaded.",
      );
    } catch (err) {
      toast.error(err?.message || "Could not create QR code. Please try again.");
    } finally {
      setQrBusy(false);
    }
  }

  async function handleShareQr() {
    if (qrBusy || busy) return;
    setQrBusy(true);
    clearError();
    setQrFeedback("");
    try {
      const [liveUrl, qrMod] = await Promise.all([
        ensureShareLink(),
        import("./media/QrKeepsakeCard"),
      ]);
      const cur = letterRef.current;
      const blob = await qrMod.renderQrKeepsakeBlob({
        url: liveUrl,
        recipient: cur.to,
        config: cur.qrCard,
        letter: cur,
      });
      const filename = qrMod.buildQrFilename(cur.to);
      const isMobileShare =
        typeof navigator !== "undefined" &&
        (Boolean(navigator.userAgentData?.mobile) ||
          /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || "") ||
          Boolean(window.matchMedia?.("(pointer: coarse)")?.matches));

      if (isMobileShare && canNativeShare) {
        try {
          const file = new File([blob], filename, { type: "image/png" });
          if (navigator.canShare?.({ files: [file] })) {
            await navigator.share({
              title: cur.to ? `A letter for ${cur.to}` : "A Letter Closer",
              files: [file],
              url: liveUrl,
            });
            setQrFeedback("Shared");
            return;
          }
        } catch (err) {
          if (err?.name === "AbortError") return;
        }
      }

      if (
        typeof navigator !== "undefined" &&
        typeof navigator.clipboard?.write === "function" &&
        typeof window.ClipboardItem === "function"
      ) {
        try {
          await navigator.clipboard.write([
            new window.ClipboardItem({ "image/png": blob }),
          ]);
          setQrFeedback("QR card copied");
          toast.success("QR card copied to clipboard.");
          return;
        } catch {
          // Fall through gracefully to native share or clipboard link copy
        }
      }

      if (canNativeShare) {
        try {
          await navigator.share({
            title: cur.to ? `A letter for ${cur.to}` : "A Letter Closer",
            url: liveUrl,
          });
          setQrFeedback("Shared");
          return;
        } catch (err) {
          if (err?.name === "AbortError") return;
        }
      }

      await navigator.clipboard.writeText(liveUrl);
      setQrFeedback("Link copied");
      toast.success("Link copied to clipboard.");
    } catch (err) {
      toast.error(err?.message || "Could not share QR. Please try again.");
    } finally {
      setQrBusy(false);
    }
  }

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 3000);
    return () => clearTimeout(timer);
  }, [copied]);
  useEffect(() => {
    if (!qrFeedback) return;
    const timer = setTimeout(() => setQrFeedback(""), 3000);
    return () => clearTimeout(timer);
  }, [qrFeedback]);

  const sealedOpenMs = letter.sealed
    ? letter.openAt
      ? Date.parse(letter.openAt)
      : Number(letter.opensAt || 0)
    : 0;
  const sealedNow = useLiveCountdown(sealedOpenMs || undefined);
  const sealedReady = Boolean(
    letter.sealed && sealedOpenMs > 0 && sealedNow >= sealedOpenMs,
  );

  if (sealedReady) {
    return (
      <Suspense fallback={<Loading />}>
        <LazyTimeCapsule letter={letter} />
      </Suspense>
    );
  }

  if (letter.sealed) {
    const sealedLabel = formatSealedDateTime(sealedOpenMs);
    const countdownText = formatCountdown(sealedOpenMs, sealedNow);
    return (
      <>
        <h1 id="result-title" tabIndex={-1}>
          Sealed for your future self
        </h1>
        <div className="display preview step5-layout">
          <div className="finished step5-preview-col">
            <div className="step5-sealed-stage">
              <div className="step5-sealed-envelope" aria-hidden="true">
                <Envelope d={letter} />
              </div>
              <p className="step5-sealed-countdown" role="status" aria-live="off">
                <Clock3 aria-hidden="true" />
                <span>{countdownText}</span>
              </p>
            </div>
          </div>

          <div
            className="delivery step5-delivery-card is-sealed-capsule"
            role="region"
            aria-label="Time capsule reminder"
          >
            <div className="step5-env-head is-compact">
              <h2 className="step5-recipient-title tc-sealed-heading">
                Sealed until {sealedLabel}
              </h2>
            </div>

            <div className="step5-self-panel">
              <CalendarReminderActions
                openAt={letter.openAt || new Date(sealedOpenMs).toISOString()}
                token={letter.token}
                title="For myself"
              />
              <a
                className="stationery-button is-quiet full tc-letters-link"
                href="#letters"
              >
                <BookHeart aria-hidden="true" />
                <span>My Letters</span>
              </a>
            </div>
          </div>
        </div>
      </>
    );
  }

  function submit(e) {
    e.preventDefault();
    clearError();
    if (self && date !== null) {
      const parsed = parsedOpenDate ? parsedOpenDate.getTime() : NaN;
      if (!date || Number.isNaN(parsed) || parsed <= Date.now()) {
        setDateError("Choose a future date and time.");
        dateRef.current?.focus();
        return;
      }
      setDateError(null);
    }
    if (self && date === null) finish();
    else setConfirming(true);
  }

  const showKeepsakes = letterHasKeepsakes(letter);

  return (
    <>
      {draft && (
        <Progress
          step={4}
          draftId={letter.id}
          saved="Saved"
          navigate={(p) => go(p + "/" + letter.id)}
        />
      )}
      <h1 id="result-title" tabIndex={-1}>
        {draft
          ? "Preview your letter"
          : self
            ? "Saved privately"
            : "Your shared letter"}
      </h1>
      <div className="display preview step5-layout">
        <div className="finished step5-preview-col">
          <div className="step5-paper-wrap">
            <Paper letter={letter} preview />
          </div>
          {showKeepsakes && (
            <Suspense fallback={null}>
              <LazyKeepsakes d={letter} compact />
            </Suspense>
          )}
        </div>

        <div
          className="delivery step5-delivery-card"
          role="region"
          aria-label="Letter delivery"
        >
          <div className="step5-env-head">
            <button
              type="button"
              className="step5-env-trigger"
              aria-label="Preview letter opening"
              onMouseEnter={preloadOpening}
              onFocus={preloadOpening}
              onClick={triggerOpenPreview}
            >
              <Envelope d={letter} />
            </button>
            <h2 className="step5-recipient-title" dir="auto">
              {self ? "For myself" : `For ${letter.to}`}
            </h2>
            {testOpeningReady ? (
              <Suspense
                fallback={
                  <button type="button" className="test-button" disabled>
                    <Eye aria-hidden="true" />
                    <span>Test opening</span>
                  </button>
                }
              >
                <LazyTestOpening
                  d={letter}
                  label="Test opening"
                  openRef={{
                    set current(fn) {
                      handleOpeningRef(fn);
                    },
                    get current() {
                      return openPreviewRef.current;
                    },
                  }}
                />
              </Suspense>
            ) : (
              <button
                type="button"
                className="test-button"
                onMouseEnter={preloadOpening}
                onFocus={preloadOpening}
                onClick={triggerOpenPreview}
              >
                <Eye aria-hidden="true" />
                <span>Test opening</span>
              </button>
            )}
          </div>

          <Alert error={error} onDismiss={clearError} />

          {self ? (
            <div className="step5-self-panel">
              {draft ? (
                <form onSubmit={submit} noValidate>
                  <fieldset disabled={busy}>
                    <Suspense fallback={<Loading />}>
                      <LazySchedule
                        value={date}
                        error={dateError}
                        inputRef={dateRef}
                        change={(val) => {
                          setDate(val);
                          if (dateError) setDateError(null);
                        }}
                      />
                    </Suspense>
                    <button
                      className="primary full step5-primary-btn"
                      disabled={
                        busy ||
                        (date !== null &&
                          (!opensAt ||
                            Number.isNaN(opensAt) ||
                            opensAt <= Date.now()))
                      }
                    >
                      {date !== null ? <CalendarDays /> : <Lock />}
                      {date !== null ? "Seal for later" : "Save to My Letters"}
                    </button>
                  </fieldset>
                </form>
              ) : (
                <a className="button primary full step5-primary-btn" href="#letters">
                  <BookHeart />
                  My Letters
                </a>
              )}
              <p className="step5-privacy-note">
                {date !== null
                  ? "Stays sealed in My Letters until this date."
                  : "Private in My Letters."}
              </p>
            </div>
          ) : (
            <div className="step5-delivery-body">
              <div
                className="step5-delivery-tabs"
                role="tablist"
                aria-label="Delivery method"
              >
                <span
                  className={`step5-delivery-thumb${deliveryTab === "qr" ? " is-right" : ""}`}
                  aria-hidden="true"
                />
                <button
                  type="button"
                  role="tab"
                  aria-selected={deliveryTab === "link"}
                  className="step5-delivery-tab"
                  onClick={() => setDeliveryTab("link")}
                >
                  <Link2 aria-hidden="true" />
                  <span>Link</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={deliveryTab === "qr"}
                  className="step5-delivery-tab"
                  onMouseEnter={preloadQrStudio}
                  onFocus={preloadQrStudio}
                  onClick={() => setDeliveryTab("qr")}
                >
                  <QrCode aria-hidden="true" />
                  <span>QR Code</span>
                </button>
              </div>

              {deliveryTab === "link" ? (
                <div className="step5-tab-panel" role="tabpanel">
                  {draft ? (
                    <form onSubmit={submit} noValidate>
                      <fieldset disabled={busy}>
                        <button className="primary full step5-primary-btn">
                          <Link2 aria-hidden="true" />
                          Create shareable link
                        </button>
                      </fieldset>
                    </form>
                  ) : (
                    link && (
                      <div className="step5-link-ready">
                        <div className="step5-link-row">
                          <input
                            className="step5-link-field"
                            ref={input}
                            aria-label="Share link"
                            value={link}
                            readOnly
                            onFocus={(e) => e.target.select()}
                          />
                          <button
                            type="button"
                            className="primary step5-copy-btn"
                            aria-live="polite"
                            onClick={() => run(() => copy(link))}
                            disabled={busy}
                          >
                            {copied ? (
                              <Check aria-hidden="true" />
                            ) : (
                              <Copy aria-hidden="true" />
                            )}
                            <span>{copied ? "Copied!" : "Copy link"}</span>
                          </button>
                          {canNativeShare && (
                            <button
                              type="button"
                              className="step5-share-icon-btn"
                              aria-label="Share via device"
                              title="Share"
                              onClick={() => run(handleShareLink)}
                              disabled={busy}
                            >
                              <Share2 aria-hidden="true" />
                            </button>
                          )}
                        </div>
                        {["localhost", "127.0.0.1"].includes(
                          location.hostname,
                        ) && (
                          <small className="step5-local-note">
                            Local preview links open on this computer only.
                          </small>
                        )}
                      </div>
                    )
                  )}
                </div>
              ) : (
                <div className="step5-tab-panel is-qr" role="tabpanel">
                  <Suspense fallback={<Loading />}>
                    <button
                      type="button"
                      className="step5-qr-card-hit"
                      aria-label="Customize QR keepsake card"
                      onClick={() => setQrModalOpen(true)}
                    >
                      <LazyQrKeepsakeCard
                        value={qrPreviewValue}
                        recipient={letter.to}
                        config={qrConfig}
                        letter={letter}
                        compact
                      />
                    </button>
                  </Suspense>
                  <button
                    type="button"
                    className="step5-customize-qr-btn"
                    onClick={() => setQrModalOpen(true)}
                  >
                    <SlidersHorizontal aria-hidden="true" />
                    <span>Customize QR</span>
                  </button>
                  <div className="step5-qr-actions">
                    <button
                      type="button"
                      className="primary step5-qr-primary"
                      disabled={qrBusy || busy}
                      onClick={handleDownloadQr}
                    >
                      <Download aria-hidden="true" />
                      <span>{qrBusy ? "Preparing…" : "Download QR"}</span>
                    </button>
                    <button
                      type="button"
                      className="step5-qr-secondary"
                      aria-live="polite"
                      disabled={qrBusy || busy}
                      onClick={handleShareQr}
                    >
                      {qrFeedback ? (
                        <Check aria-hidden="true" />
                      ) : (
                        <Share2 aria-hidden="true" />
                      )}
                      <span>{qrFeedback || "Share"}</span>
                    </button>
                  </div>
                </div>
              )}

              <p className="step5-privacy-note">
                Anyone with this link or QR can open your letter. Manage access
                anytime in{" "}
                <a className="step5-inline-link" href="#letters">
                  My Letters
                </a>
                .
              </p>
            </div>
          )}
        </div>
      </div>
      {qrModalOpen && (
        <Suspense fallback={null}>
          <LazyQrPersonalizationModal
            open={qrModalOpen}
            value={qrPreviewValue}
            recipient={letter.to}
            letter={letter}
            config={qrConfig}
            onChange={handleQrChange}
            onClose={() => {
              setQrModalOpen(false);
              flushQrSave().catch(() => {});
            }}
          />
        </Suspense>
      )}
      {confirming && self && (
        <Confirm
          title="Seal your letter?"
          confirm="Seal letter"
          cancel={() => setConfirming(false)}
          accept={finish}
        >
          You won’t be able to read this letter until {showDate(opensAt)}. After
          sealing, you can add a calendar reminder with the direct link to open
          it.
        </Confirm>
      )}
      {confirming && !self && (
        <Confirm
          title="Create a shareable link?"
          confirm="Create link"
          cancel={() => setConfirming(false)}
          accept={finish}
        >
          Anyone with this link can read your letter and access its gifts and
          media.{" "}
          {letter.psMode === "pin" &&
            letter.ps?.trim() &&
            "Only the P.S. requires a PIN. "}
          You can revoke access anytime in My Letters. Nothing will be sent
          automatically.
        </Confirm>
      )}
    </>
  );
}

export default Preview;
