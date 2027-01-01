import React, { useEffect, useRef, useState } from "react";
import {
  BookHeart,
  CalendarDays,
  CalendarPlus,
  Check,
  Clock3,
  Copy,
  Download,
  ExternalLink,
} from "lucide-react";
import { Envelope } from "../components/Art";
import { useToast } from "../components/Toast";
import { api } from "../api/client";
import {
  buildCalendarLetterUrl,
  buildGoogleCalendarUrl,
  buildTimeCapsuleUrl,
  downloadIcsReminder,
  formatCountdown,
  formatSealedDateTime,
  hasCalendarAdded,
  isAppleDevice,
  markCalendarAdded,
} from "../utils/calendarReminder";
import "../styles/calendar.css";

export const showDate = (value) =>
  new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });

// Browsers cap a single setTimeout at about 25 days. Recheck at least daily.
export function useClock(dates) {
  const [now, setNow] = useState(Date.now);
  const next = Math.min(...dates.filter((value) => value > now));
  useEffect(() => {
    if (!Number.isFinite(next)) return;
    const timeout = setTimeout(
      () => setNow(Date.now()),
      Math.min(86400000, Math.max(0, next - Date.now())),
    );
    return () => clearTimeout(timeout);
  }, [next, now]);
  return now;
}

export function useLiveCountdown(targetMs, serverNow) {
  const offsetRef = useRef(
    Number.isFinite(serverNow) ? serverNow - Date.now() : 0,
  );
  const [now, setNow] = useState(() => Date.now() + offsetRef.current);

  useEffect(() => {
    if (Number.isFinite(serverNow)) {
      offsetRef.current = serverNow - Date.now();
    }
  }, [serverNow]);

  useEffect(() => {
    if (!Number.isFinite(targetMs)) return;
    let timer = 0;
    const tick = () => {
      const current = Date.now() + offsetRef.current;
      setNow(current);
      const remaining = targetMs - current;
      if (remaining <= 0) return;
      const step = remaining <= 3600_000 ? 1000 : 15000;
      timer = window.setTimeout(tick, Math.min(step, remaining + 80));
    };
    tick();
    return () => window.clearTimeout(timer);
  }, [targetMs]);

  return now;
}

export function CalendarReminderActions({
  openAt,
  token,
  title,
  showCopy = true,
  showFootnote = true,
  compact = false,
  onCalendarAdded,
}) {
  const [copied, setCopied] = useState(false);
  const [apple] = useState(() => isAppleDevice());
  const copyTimer = useRef(0);
  const toast = useToast();

  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  const copyUrl = buildTimeCapsuleUrl(token);
  const calendarUrl = buildCalendarLetterUrl(token);
  const googleUrl = buildGoogleCalendarUrl({
    openAt,
    letterUrl: calendarUrl,
    title,
    token,
  });

  function handleGoogleClick() {
    if (token) markCalendarAdded(token);
    onCalendarAdded?.();
  }

  function handleDownloadIcs() {
    const ok = downloadIcsReminder({
      openAt,
      letterUrl: calendarUrl,
      title,
      token,
    });
    if (ok) {
      if (token) markCalendarAdded(token);
      onCalendarAdded?.();
      toast.success("Calendar reminder ready.");
    } else {
      toast.error("Could not create calendar reminder.");
    }
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(copyUrl);
      setCopied(true);
      window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopied(false), 2400);
      toast.success("Letter link copied.");
    } catch {
      toast.error("Could not copy automatically. Please copy the link manually.");
    }
  }

  return (
    <div className={`tc-reminder-block${compact ? " is-compact" : ""}`}>
      <div className="tc-cal-actions">
        {apple ? (
          <>
            <button
              type="button"
              className="stationery-button primary tc-cal-btn"
              onClick={handleDownloadIcs}
            >
              <CalendarPlus aria-hidden="true" />
              <span>Add to Apple Calendar</span>
            </button>
            <a
              className="stationery-button tc-cal-btn"
              href={googleUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleGoogleClick}
            >
              <CalendarDays aria-hidden="true" />
              <span>Google Calendar</span>
              <ExternalLink className="tc-cal-ext" aria-hidden="true" />
            </a>
          </>
        ) : (
          <>
            <a
              className="stationery-button primary tc-cal-btn"
              href={googleUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleGoogleClick}
            >
              <CalendarPlus aria-hidden="true" />
              <span>Add to Google Calendar</span>
              <ExternalLink className="tc-cal-ext" aria-hidden="true" />
            </a>
            <button
              type="button"
              className="stationery-button tc-cal-btn"
              onClick={handleDownloadIcs}
            >
              <Download aria-hidden="true" />
              <span>Outlook &amp; Apple</span>
            </button>
          </>
        )}
      </div>

      {showFootnote && (
        <p className="step5-privacy-note tc-cal-footnote">
          Includes the direct link—just tap Save in your calendar.
        </p>
      )}

      {showCopy && (
        <div className="tc-link-row">
          <button
            type="button"
            className="tc-copy-link-btn"
            aria-live="polite"
            onClick={handleCopyLink}
          >
            {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
            <span>{copied ? "Copied" : "Copy letter link"}</span>
          </button>
        </div>
      )}
    </div>
  );
}

export function TimeCapsuleWaitingStage({ token, design, onUnlocked }) {
  const openAtMs = design.openAt
    ? Date.parse(design.openAt)
    : Number(design.opensAt || 0);
  const openAtIso =
    design.openAt || (openAtMs > 0 ? new Date(openAtMs).toISOString() : "");
  const now = useLiveCountdown(openAtMs, design.serverNow);
  const [apple] = useState(() => isAppleDevice());
  const [calState, setCalState] = useState(() =>
    token && hasCalendarAdded(token) ? "hidden" : "available",
  );
  const [unlocking, setUnlocking] = useState(false);
  const checkingRef = useRef(false);
  const toast = useToast();

  useEffect(() => {
    setCalState(token && hasCalendarAdded(token) ? "hidden" : "available");
  }, [token]);

  const sealedLabel = formatSealedDateTime(openAtMs);
  const countdownText = formatCountdown(openAtMs, now);
  const due = openAtMs > 0 && now >= openAtMs;
  const calendarUrl = buildCalendarLetterUrl(token);
  const googleUrl = buildGoogleCalendarUrl({
    openAt: openAtIso,
    letterUrl: calendarUrl,
    title: design.recipientName,
    token,
  });

  function handleWaitingAppleCal() {
    const ok = downloadIcsReminder({
      openAt: openAtIso,
      letterUrl: calendarUrl,
      title: design.recipientName,
      token,
    });
    if (ok) {
      if (token) markCalendarAdded(token);
      setCalState("just-saved");
      toast.success("Calendar reminder ready.");
    } else {
      toast.error("Could not create calendar reminder.");
    }
  }

  function handleWaitingGoogleCal() {
    if (token) markCalendarAdded(token);
    setCalState("just-saved");
  }

  useEffect(() => {
    if (!due || !token || checkingRef.current) return;
    let cancelled = false;
    checkingRef.current = true;
    setUnlocking(true);

    async function pollUnlock() {
      for (let attempt = 0; attempt < 8 && !cancelled; attempt++) {
        try {
          const res = await api("seal", { token, withDesk: true });
          const next = res.data !== undefined ? res.data : res;
          if (!next.locked) {
            if (!cancelled) onUnlocked?.(next);
            return;
          }
        } catch {
          /* Retry gently if a transient network glitch occurs right at unlock */
        }
        await new Promise((r) => setTimeout(r, 900));
      }
      if (!cancelled) {
        checkingRef.current = false;
        setUnlocking(false);
      }
    }

    pollUnlock();
    return () => {
      cancelled = true;
    };
  }, [due, token, onUnlocked]);

  return (
    <section
      className="tc-waiting-stage"
      aria-labelledby="tc-waiting-title"
    >
      <div className="tc-waiting-inner">
        <div className="tc-waiting-envelope" aria-hidden="true">
          <Envelope d={design} />
        </div>

        <h1 id="tc-waiting-title" tabIndex={-1} className="tc-waiting-heading">
          Sealed until {sealedLabel}
        </h1>

        <p className="tc-waiting-countdown" role="status" aria-live="off">
          <Clock3 aria-hidden="true" />
          <span>{unlocking ? "Opening your letter…" : countdownText}</span>
        </p>

        {calState === "just-saved" && (
          <p className="tc-waiting-saved" role="status">
            <Check aria-hidden="true" />
            <span>Reminder saved to calendar</span>
          </p>
        )}

        <div className="tc-waiting-actions">
          {token && calState === "available" &&
            (apple ? (
              <button
                type="button"
                className="stationery-button primary tc-waiting-cal-btn"
                onClick={handleWaitingAppleCal}
              >
                <CalendarPlus aria-hidden="true" />
                <span>Add to Apple Calendar</span>
              </button>
            ) : (
              <a
                className="stationery-button primary tc-waiting-cal-btn"
                href={googleUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleWaitingGoogleCal}
              >
                <CalendarPlus aria-hidden="true" />
                <span>Add to Google Calendar</span>
                <ExternalLink className="tc-cal-ext" aria-hidden="true" />
              </a>
            ))}
          <a
            href="#letters"
            className="stationery-button is-quiet tc-waiting-letters"
          >
            <BookHeart aria-hidden="true" />
            <span>My Letters</span>
          </a>
        </div>
      </div>
    </section>
  );
}
