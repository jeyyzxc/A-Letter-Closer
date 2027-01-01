/**
 * Standards-compliant Calendar Reminder builders (Google Calendar + RFC 5545 .ics),
 * UTC timezone sync helpers, and per-letter anti-duplicate persistence for Time Capsules.
 */

const EVENT_DURATION_MS = 15 * 60 * 1000; // 15 minutes
const ICS_FILENAME = "a-letter-closer-reminder.ics";
const CAL_ADDED_PREFIX = "alc_cal_added_";
const calAddedMemory = new Set();

/**
 * Lightweight client-side check for Apple devices (iOS, iPadOS incl. touch MacIntel, macOS).
 */
export function isAppleDevice(
  nav = typeof navigator !== "undefined" ? navigator : null,
) {
  if (!nav) return false;
  const ua = String(nav.userAgent || "");
  const platform = String(nav.platform || "");
  const uaDataPlatform = String(nav.userAgentData?.platform || "");

  // Explicit UA tokens first so both real devices and DevTools emulation work accurately
  if (/iPhone|iPad|iPod/i.test(ua)) return true;
  if (/Android|Windows|CrOS/i.test(ua)) return false;
  if (/Macintosh|Mac OS X/i.test(ua)) return true;

  if (/^(macOS|iOS|iPadOS)$/i.test(uaDataPlatform)) return true;
  if (/^(Android|Windows|Linux|Chrome OS|CrOS)$/i.test(uaDataPlatform))
    return false;

  if (/iPhone|iPad|iPod|MacIntel|MacPPC|Mac68K/i.test(platform)) return true;
  return platform === "MacIntel" && Number(nav.maxTouchPoints || 0) > 1;
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

/**
 * Parse a local wall-clock date/time string ("YYYY-MM-DDTHH:MM" or "YYYY-MM-DD HH:MM")
 * strictly from local components via new Date(year, monthIndex, day, hours24, minutes, 0, 0)
 * so naive strings can never suffer UTC-vs-local parser drift.
 */
export function parseLocalDateTime(str) {
  if (!str || typeof str !== "string") return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/.exec(
    str.trim(),
  );
  if (!m) return null;
  const year = Number(m[1]);
  const monthIndex = Number(m[2]) - 1;
  const day = Number(m[3]);
  const hours24 = Number(m[4]);
  const minutes = Number(m[5]);
  const seconds = m[6] ? Number(m[6]) : 0;
  if (
    monthIndex < 0 ||
    monthIndex > 11 ||
    day < 1 ||
    day > 31 ||
    hours24 < 0 ||
    hours24 > 23 ||
    minutes < 0 ||
    minutes > 59 ||
    seconds < 0 ||
    seconds > 59
  ) {
    return null;
  }
  const d = new Date(year, monthIndex, day, hours24, minutes, seconds, 0);
  if (
    Number.isNaN(d.getTime()) ||
    d.getFullYear() !== year ||
    d.getMonth() !== monthIndex ||
    d.getDate() !== day ||
    d.getHours() !== hours24 ||
    d.getMinutes() !== minutes
  ) {
    return null;
  }
  return d;
}

/**
 * Convert a local "YYYY-MM-DDTHH:MM" picker string into a true UTC ISO 8601 string ending in "Z".
 */
export function localDateTimeToUtcIso(str) {
  const local = parseLocalDateTime(str);
  return local ? local.toISOString() : "";
}

/**
 * Format any valid Date, ISO 8601 UTC string, or epoch ms strictly using UTC getters
 * into YYYYMMDDTHHMMSSZ (RFC 5545 & Google Calendar UTC format).
 */
export function toCalendarUtcString(input) {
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

export const formatUtcTimestamp = toCalendarUtcString;

/**
 * Detect the visitor's IANA timezone (e.g., "Asia/Manila"), failing cleanly to "".
 */
export function detectLocalTimeZone() {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return typeof tz === "string" && tz.trim() ? tz.trim() : "";
  } catch {
    return "";
  }
}

/**
 * Build the clean shareable / copyable Time-Capsule URL: <base>/#read/<token>
 */
export function buildTimeCapsuleUrl(token, origin) {
  const base =
    origin ||
    (typeof window !== "undefined" ? window.location.origin : "");
  const cleanBase = String(base || "").replace(/\/+$/, "");
  if (!token) return cleanBase ? `${cleanBase}/#letters` : "#letters";
  return `${cleanBase}/#read/${token}`;
}

/**
 * Append ?src=cal safely to a hash-routed or direct letter URL without duplicating it.
 */
export function withCalendarSource(url) {
  const raw = String(url || "").trim();
  if (!raw) return "";
  if (/(?:[?&])src=cal(?:&|$)/.test(raw)) return raw;
  const hashIdx = raw.indexOf("#");
  if (hashIdx !== -1) {
    const hashPart = raw.slice(hashIdx + 1);
    const sep = hashPart.includes("?") ? "&" : "?";
    return `${raw}${sep}src=cal`;
  }
  const sep = raw.includes("?") ? "&" : "?";
  return `${raw}${sep}src=cal`;
}

/**
 * Build the calendar-embedded Time-Capsule URL: <base>/#read/<token>?src=cal
 */
export function buildCalendarLetterUrl(token, origin) {
  const cleanUrl = buildTimeCapsuleUrl(token, origin);
  if (!token) return cleanUrl;
  return withCalendarSource(cleanUrl);
}

export function calendarAddedKey(token) {
  return token ? `${CAL_ADDED_PREFIX}${token}` : "";
}

export function markCalendarAdded(token) {
  if (!token) return;
  calAddedMemory.add(token);
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(calendarAddedKey(token), "1");
  } catch {
    /* Storage may be unavailable in restricted contexts. */
  }
}

export function hasCalendarAdded(token) {
  if (!token) return false;
  if (calAddedMemory.has(token)) return true;
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(calendarAddedKey(token)) === "1";
  } catch {
    return false;
  }
}

/**
 * Inspect both hash query (#read/<token>?src=cal) and search (/?src=cal#read/<token>).
 * When src=cal is detected, record alc_cal_added_<token> = "1" and strip src=cal from
 * the address bar cleanly via window.history.replaceState.
 */
export function consumeCalendarSource() {
  if (typeof window === "undefined") return false;
  const rawHash = String(window.location.hash || "").replace(/^#/, "");
  const qIdx = rawHash.indexOf("?");
  const cleanPath = qIdx === -1 ? rawHash : rawHash.slice(0, qIdx);
  const hashQuery = qIdx === -1 ? "" : rawHash.slice(qIdx + 1);
  const [page = "", token = ""] = cleanPath.split("/");
  if (page !== "read" || !token) return false;

  const hashParams = new URLSearchParams(hashQuery);
  const searchParams = new URLSearchParams(window.location.search);
  const fromHash = hashParams.get("src") === "cal";
  const fromSearch = searchParams.get("src") === "cal";
  if (!fromHash && !fromSearch) return false;

  markCalendarAdded(token);

  if (fromHash) hashParams.delete("src");
  if (fromSearch) searchParams.delete("src");
  const nextSearch = searchParams.toString();
  const nextHashQuery = hashParams.toString();
  const nextUrl =
    window.location.pathname +
    (nextSearch ? `?${nextSearch}` : "") +
    `#${cleanPath}` +
    (nextHashQuery ? `?${nextHashQuery}` : "");
  try {
    window.history.replaceState(null, "", nextUrl);
  } catch {
    /* ignore restricted history contexts */
  }
  return true;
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

function resolveStartDate(openAt) {
  const start = openAt instanceof Date ? new Date(openAt.getTime()) : new Date(openAt);
  return Number.isNaN(start.getTime()) ? null : start;
}

/**
 * Build a pre-filled Google Calendar event creation URL with strict UTC dates,
 * local IANA ctz parameter, and calendar-tagged ?src=cal letter link.
 */
export function buildGoogleCalendarUrl({
  openAt,
  letterUrl,
  title,
  token = "",
  timeZone,
}) {
  const start = resolveStartDate(openAt);
  if (!start) return "";
  const end = new Date(start.getTime() + EVENT_DURATION_MS);
  const startUtc = toCalendarUtcString(start);
  const endUtc = toCalendarUtcString(end);
  const eventTitle = buildCalendarEventTitle(title);
  const calUrl = letterUrl
    ? withCalendarSource(letterUrl)
    : buildCalendarLetterUrl(token);
  const details = buildCalendarDescription(calUrl);
  const tz = timeZone !== undefined ? timeZone : detectLocalTimeZone();

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: eventTitle,
    dates: `${startUtc}/${endUtc}`,
  });
  if (tz) params.set("ctz", tz);
  params.set("location", calUrl);
  params.set("details", details);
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
 * true UTC DTSTART/DTEND, deterministic per-letter UID + SEQUENCE:0 (anti-duplicate),
 * calendar-tagged ?src=cal link in LOCATION/URL/DESCRIPTION, and exact-minute VALARM.
 */
export function buildIcsContent({
  openAt,
  letterUrl,
  title,
  token = "",
  now = Date.now(),
}) {
  const start = resolveStartDate(openAt);
  if (!start) return "";
  const end = new Date(start.getTime() + EVENT_DURATION_MS);
  const startUtc = toCalendarUtcString(start);
  const endUtc = toCalendarUtcString(end);
  const stampUtc = toCalendarUtcString(now);
  const eventTitle = buildCalendarEventTitle(title);
  const calUrl = letterUrl
    ? withCalendarSource(letterUrl)
    : buildCalendarLetterUrl(token);
  const description = buildCalendarDescription(calUrl);
  const cleanToken = String(token || "")
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, "");
  const uid = cleanToken
    ? `alc-letter-${cleanToken}@alettercloser`
    : `alc-letter-${start.getTime()}@alettercloser`;

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//A Letter Closer//Time Capsule Reminder//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    "SEQUENCE:0",
    `DTSTAMP:${stampUtc}`,
    `DTSTART:${startUtc}`,
    `DTEND:${endUtc}`,
    `SUMMARY:${escapeIcsText(eventTitle)}`,
    `LOCATION:${escapeIcsText(calUrl)}`,
    `URL;VALUE=URI:${calUrl}`,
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
