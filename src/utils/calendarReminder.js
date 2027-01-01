/**
 * Standards-compliant Calendar Reminder builders (Google Calendar + RFC 5545 .ics)
 * for Time-Capsule letters in A Letter Closer.
 */

const EVENT_DURATION_MS = 15 * 60 * 1000; // 15 minutes
const ICS_FILENAME = "a-letter-closer-reminder.ics";

function pad2(n) {
  return String(n).padStart(2, "0");
}

/**
 * Format a UTC timestamp as YYYYMMDDTHHMMSSZ (RFC 5545 / Google Calendar format).
 */
export function formatUtcTimestamp(input) {
  const d = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(d.getTime())) return "";
  return (
    d.getUTCFullYear() +
    pad2(d.getUTCMonth() + 1) +
    pad2(d.getUTCDate()) +
    "T" +
    pad2(d.getUTCHours()) +
    pad2(d.getUTCMinutes()) +
    pad2(d.getUTCSeconds()) +
    "Z"
  );
}

/**
 * Build the permanent direct clickable Time-Capsule URL: <origin>/l/<token>
 */
export function buildTimeCapsuleUrl(token, origin) {
  const base =
    origin ||
    (typeof window !== "undefined" ? window.location.origin : "");
  const cleanBase = String(base || "").replace(/\/+$/, "");
  if (!token) return cleanBase ? `${cleanBase}/#letters` : "#letters";
  return `${cleanBase}/l/${token}`;
}

export function buildCalendarEventTitle(title) {
  const clean = typeof title === "string" ? title.trim() : "";
  if (clean && !/^for myself$/i.test(clean) && !/^myself$/i.test(clean)) {
    return `Open "${clean}" — A Letter Closer`;
  }
  return "Open your letter — A Letter Closer";
}

export function buildCalendarDescription(letterUrl) {
  return `Your sealed letter is ready to open:\n${letterUrl}\n\nKeep this link handy—tap it anytime once the seal lifts.`;
}

/**
 * Build a pre-filled Google Calendar event creation URL.
 */
export function buildGoogleCalendarUrl({
  openAt,
  letterUrl,
  title,
}) {
  const startMs =
    typeof openAt === "number" ? openAt : Date.parse(openAt);
  if (!Number.isFinite(startMs)) return "";
  const endMs = startMs + EVENT_DURATION_MS;
  const startUtc = formatUtcTimestamp(startMs);
  const endUtc = formatUtcTimestamp(endMs);
  const eventTitle = buildCalendarEventTitle(title);
  const details = buildCalendarDescription(letterUrl);

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: eventTitle,
    dates: `${startUtc}/${endUtc}`,
    location: letterUrl,
    details,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function escapeIcsText(value) {
  return String(value ?? "")
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r\n|\r|\n/g, "\\n");
}

/**
 * RFC 5545 content line folding (max 75 octets per line, CRLF + single space).
 */
function foldIcsLine(line) {
  const encoder = new TextEncoder();
  if (encoder.encode(line).length <= 75) return line;
  const chunks = [];
  let current = "";
  let currentBytes = 0;
  const maxFirst = 75;
  const maxNext = 74; // account for leading single space on continuation lines
  for (const ch of line) {
    const chBytes = encoder.encode(ch).length;
    const limit = chunks.length === 0 ? maxFirst : maxNext;
    if (currentBytes + chBytes > limit && current) {
      chunks.push(current);
      current = ch;
      currentBytes = chBytes;
    } else {
      current += ch;
      currentBytes += chBytes;
    }
  }
  if (current) chunks.push(current);
  return chunks.join("\r\n ");
}

/**
 * Build a universal RFC 5545 .ics calendar file string with CRLF endings,
 * native URL property, escaped description with direct link, and exact-minute VALARM.
 */
export function buildIcsContent({
  openAt,
  letterUrl,
  title,
  token = "",
  now = Date.now(),
}) {
  const startMs =
    typeof openAt === "number" ? openAt : Date.parse(openAt);
  if (!Number.isFinite(startMs)) return "";
  const endMs = startMs + EVENT_DURATION_MS;
  const startUtc = formatUtcTimestamp(startMs);
  const endUtc = formatUtcTimestamp(endMs);
  const stampUtc = formatUtcTimestamp(now);
  const eventTitle = buildCalendarEventTitle(title);
  const description = buildCalendarDescription(letterUrl);
  const uidSlug =
    (token && String(token).slice(0, 20)) ||
    `${startMs}-${Math.random().toString(36).slice(2, 10)}`;

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//A Letter Closer//Time Capsule Reminder//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:alc-capsule-${uidSlug}@alettercloser.app`,
    `DTSTAMP:${stampUtc}`,
    `DTSTART:${startUtc}`,
    `DTEND:${endUtc}`,
    `SUMMARY:${escapeIcsText(eventTitle)}`,
    `LOCATION:${escapeIcsText(letterUrl)}`,
    `URL;VALUE=URI:${letterUrl}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "TRIGGER:-PT0M",
    "DESCRIPTION:Your sealed letter is ready to open",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return lines.map(foldIcsLine).join("\r\n") + "\r\n";
}

/**
 * Trigger an immediate browser download of a-letter-closer-reminder.ics.
 */
export function downloadIcsReminder(options) {
  const content = buildIcsContent(options);
  if (!content) return false;
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = ICS_FILENAME;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  return true;
}

/**
 * Format a compact, readable local date + time (e.g., "Jan 4, 2028 · 9:00 AM").
 */
export function formatSealedDateTime(input) {
  const d = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(d.getTime())) return "";
  const datePart = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(d);
  const timePart = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(d);
  return `${datePart} · ${timePart}`;
}

/**
 * Format a quiet live countdown string (e.g. "12 days · 4 hrs · 18 mins" or "1 min · 42 secs").
 */
export function formatCountdown(targetMs, nowMs = Date.now()) {
  const remaining = Math.max(0, Math.ceil((targetMs - nowMs) / 1000));
  if (remaining <= 0) return "Ready to open";
  const days = Math.floor(remaining / 86400);
  const hours = Math.floor((remaining % 86400) / 3600);
  const mins = Math.floor((remaining % 3600) / 60);
  const secs = remaining % 60;

  const parts = [];
  if (days > 0) parts.push(`${days} ${days === 1 ? "day" : "days"}`);
  if (hours > 0 || days > 0) parts.push(`${hours} ${hours === 1 ? "hr" : "hrs"}`);
  if (mins > 0 || hours > 0 || days > 0)
    parts.push(`${mins} ${mins === 1 ? "min" : "mins"}`);
  if (days === 0 && hours === 0)
    parts.push(`${secs} ${secs === 1 ? "sec" : "secs"}`);
  return parts.join(" · ");
}
