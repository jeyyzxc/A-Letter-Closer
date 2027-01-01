import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  CalendarDays,
  CalendarClock,
  CalendarPlus,
  BookHeart,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Clock3,
  Copy,
  Download,
  ExternalLink,
} from "lucide-react";
import { Envelope } from "../components/Art";
import { Reveal } from "./Opening";
import { useToast } from "../components/Toast";
import { api, go } from "../api/client";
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
  parseLocalDateTime,
} from "../utils/calendarReminder";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const HORIZON_PRESETS = [
  { id: "1w", label: "1 week", add: { days: 7 } },
  { id: "1m", label: "1 month", add: { months: 1 } },
  { id: "6m", label: "6 months", add: { months: 6 } },
  { id: "1y", label: "1 year", add: { years: 1 } },
];

const HOURS_12 = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const MINUTES_STEP = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

const pad2 = (n) => String(n).padStart(2, "0");

export const showDate = (value) =>
  new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });

function toLocalIso(date) {
  return (
    `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}` +
    `T${pad2(date.getHours())}:${pad2(date.getMinutes())}`
  );
}

function parseFlexibleInput(raw) {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return "";
  const exact = parseLocalDateTime(trimmed);
  if (exact) return toLocalIso(exact);
  // Avoid Date("YYYY-MM-DD") parsing as UTC midnight and shifting local hours
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (dateOnly) {
    const y = Number(dateOnly[1]);
    const m = Number(dateOnly[2]) - 1;
    const d = Number(dateOnly[3]);
    const local = new Date(y, m, d, 9, 0, 0, 0);
    if (
      !Number.isNaN(local.getTime()) &&
      local.getFullYear() === y &&
      local.getMonth() === m &&
      local.getDate() === d
    ) {
      return toLocalIso(local);
    }
    return null;
  }
  const cleaned = trimmed.replace(/\s*·\s*/g, " ");
  const parsed = new Date(cleaned);
  if (
    !Number.isNaN(parsed.getTime()) &&
    parsed.getFullYear() >= 2000 &&
    parsed.getFullYear() <= 2999
  ) {
    return toLocalIso(parsed);
  }
  return null;
}

function formatPickerReadout(str) {
  const d = parseLocalDateTime(str);
  if (!d) return "";
  const h24 = d.getHours();
  const h12 = h24 % 12 || 12;
  const meridiem = h24 >= 12 ? "PM" : "AM";
  return `${MONTHS_SHORT[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()} · ${h12}:${pad2(d.getMinutes())} ${meridiem}`;
}

function localTimezoneShort() {
  try {
    const parts = new Intl.DateTimeFormat(undefined, {
      timeZoneName: "short",
    }).formatToParts(new Date());
    return parts.find((p) => p.type === "timeZoneName")?.value || "";
  } catch {
    return "";
  }
}

function buildMonthCells(year, month) {
  const firstDow = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrev = new Date(year, month, 0).getDate();
  const cells = [];
  for (let i = firstDow - 1; i >= 0; i--) {
    const d = new Date(year, month - 1, daysInPrev - i);
    cells.push({
      year: d.getFullYear(),
      month: d.getMonth(),
      day: d.getDate(),
      outside: true,
    });
  }
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({ year, month, day, outside: false });
  }
  while (cells.length < 42) {
    const nextIdx = cells.length - firstDow - daysInMonth + 1;
    const d = new Date(year, month + 1, nextIdx);
    cells.push({
      year: d.getFullYear(),
      month: d.getMonth(),
      day: d.getDate(),
      outside: true,
    });
  }
  return cells;
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function computePresetDate(add, currentSelected) {
  const now = new Date();
  return new Date(
    now.getFullYear() + (add.years || 0),
    now.getMonth() + (add.months || 0),
    now.getDate() + (add.days || 0),
    currentSelected ? currentSelected.getHours() : 9,
    currentSelected ? currentSelected.getMinutes() : 0,
    0,
    0,
  );
}

function nextFutureTimeForToday() {
  const now = new Date();
  const bumped = new Date(now.getTime() + 15 * 60 * 1000);
  const roundedMin = Math.ceil(bumped.getMinutes() / 5) * 5;
  bumped.setMinutes(roundedMin, 0, 0);
  return { hour24: bumped.getHours(), minute: bumped.getMinutes() };
}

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

export function Schedule({ value, change, error, inputRef }) {
  const openLater = value !== null;
  const selected = useMemo(() => parseLocalDateTime(value), [value]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [calMode, setCalMode] = useState("days"); // "days" | "months" | "years"
  const [draftText, setDraftText] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const displayText = isTyping ? draftText : formatPickerReadout(value);
  const [viewYear, setViewYear] = useState(() =>
    selected ? selected.getFullYear() : new Date().getFullYear(),
  );
  const [viewMonth, setViewMonth] = useState(() =>
    selected ? selected.getMonth() : new Date().getMonth(),
  );
  const [yearPageStart, setYearPageStart] = useState(
    () =>
      Math.floor(
        (selected ? selected.getFullYear() : new Date().getFullYear()) / 12,
      ) * 12,
  );
  const [popPos, setPopPos] = useState({ mobile: false, top: 0, left: 0, ready: false });

  const fieldBoxRef = useRef(null);
  const popoverRef = useRef(null);
  const tzLabel = useMemo(() => localTimezoneShort(), []);

  useEffect(() => {
    if (selected) {
      setViewYear(selected.getFullYear());
      setViewMonth(selected.getMonth());
    }
  }, [selected]);

  // Close popover if user switches back to "Save now"
  useEffect(() => {
    if (!openLater && pickerOpen) {
      setPickerOpen(false);
      setCalMode("days");
    }
  }, [openLater, pickerOpen]);

  const computePosition = useCallback(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (vw <= 640) {
      setPopPos({ mobile: true, top: 0, left: 0, ready: true });
      return;
    }
    const anchor = fieldBoxRef.current;
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect();
    const popEl = popoverRef.current;
    const popW = popEl ? popEl.offsetWidth : 316;
    const popH = popEl ? popEl.offsetHeight : 445;
    const pad = 16;
    const sx = window.scrollX;
    const sy = window.scrollY;

    // 1. Prefer cleanly anchored below the date field (locked in document flow)
    if (rect.bottom + 8 + popH <= vh - pad) {
      const vpLeft = Math.max(pad, Math.min(rect.right - popW, vw - popW - pad));
      setPopPos({
        mobile: false,
        top: Math.round(rect.bottom + 8 + sy),
        left: Math.round(vpLeft + sx),
        ready: true,
      });
      return;
    }

    // 2. Flip cleanly to the left of the right-hand delivery card if space permits
    const card = anchor.closest(".step5-delivery-card");
    const leftEdge = card ? card.getBoundingClientRect().left : rect.left;
    if (leftEdge - 14 - popW >= pad) {
      const idealTop = rect.top - 48;
      const vpTop = Math.max(pad, Math.min(idealTop, vh - popH - pad));
      setPopPos({
        mobile: false,
        top: Math.round(vpTop + sy),
        left: Math.round(leftEdge - popW - 14 + sx),
        ready: true,
      });
      return;
    }

    // 3. Otherwise open cleanly above the trigger (clamped safely inside viewport)
    const vpTop = Math.max(pad, rect.top - popH - 8);
    const vpLeft = Math.max(pad, Math.min(rect.right - popW, vw - popW - pad));
    setPopPos({
      mobile: false,
      top: Math.round(vpTop + sy),
      left: Math.round(vpLeft + sx),
      ready: true,
    });
  }, []);

  useLayoutEffect(() => {
    if (!pickerOpen) return;
    computePosition();
    const frame = requestAnimationFrame(computePosition);
    window.addEventListener("resize", computePosition);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", computePosition);
    };
  }, [pickerOpen, computePosition]);

  // Close popover on Escape or outside pointerdown
  useEffect(() => {
    if (!pickerOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setPickerOpen(false);
        setCalMode("days");
      }
    };
    const onPointerDown = (e) => {
      const target = e.target;
      if (
        popoverRef.current?.contains(target) ||
        fieldBoxRef.current?.contains(target)
      ) {
        return;
      }
      setPickerOpen(false);
      setCalMode("days");
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [pickerOpen]);

  const today = new Date();
  const todayStart = startOfDay(today);
  const cells = useMemo(
    () => buildMonthCells(viewYear, viewMonth),
    [viewYear, viewMonth],
  );

  const activeHour24 = selected ? selected.getHours() : 9;
  const activeHour12 = activeHour24 % 12 || 12;
  const activeMinute = selected ? selected.getMinutes() : 0;
  const activeMeridiem = activeHour24 >= 12 ? "PM" : "AM";

  const minuteOptions = useMemo(() => {
    if (MINUTES_STEP.includes(activeMinute)) return MINUTES_STEP;
    return [...MINUTES_STEP, activeMinute].sort((a, b) => a - b);
  }, [activeMinute]);

  function commitDateParts(y, m, d, h24, min) {
    const next = new Date(y, m, d, h24, min, 0, 0);
    setIsTyping(false);
    change(toLocalIso(next));
  }

  function ensureBaseDay() {
    if (selected) {
      return {
        y: selected.getFullYear(),
        m: selected.getMonth(),
        d: selected.getDate(),
      };
    }
    const tomorrow = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() + 1,
    );
    return {
      y: tomorrow.getFullYear(),
      m: tomorrow.getMonth(),
      d: tomorrow.getDate(),
    };
  }

  function handleSelectDay(cell) {
    const cellDate = new Date(cell.year, cell.month, cell.day);
    if (cellDate < todayStart) return;
    let h24 = activeHour24;
    let min = activeMinute;
    if (cellDate.getTime() === todayStart.getTime()) {
      const candidate = new Date(cell.year, cell.month, cell.day, h24, min);
      if (candidate.getTime() <= Date.now() + 60_000) {
        const bumped = nextFutureTimeForToday();
        h24 = bumped.hour24;
        min = bumped.minute;
      }
    }
    setViewYear(cell.year);
    setViewMonth(cell.month);
    commitDateParts(cell.year, cell.month, cell.day, h24, min);
  }

  function handleHourChange(nextH12) {
    const base = ensureBaseDay();
    const nextH24 =
      activeMeridiem === "PM" ? (nextH12 % 12) + 12 : nextH12 % 12;
    commitDateParts(base.y, base.m, base.d, nextH24, activeMinute);
  }

  function handleMinuteChange(nextMin) {
    const base = ensureBaseDay();
    commitDateParts(base.y, base.m, base.d, activeHour24, nextMin);
  }

  function handleMeridiem(nextMer) {
    if (nextMer === activeMeridiem && selected) return;
    const base = ensureBaseDay();
    const nextH24 =
      nextMer === "PM" ? (activeHour12 % 12) + 12 : activeHour12 % 12;
    commitDateParts(base.y, base.m, base.d, nextH24, activeMinute);
  }

  function handlePreset(preset) {
    const target = computePresetDate(preset.add, selected);
    setViewYear(target.getFullYear());
    setViewMonth(target.getMonth());
    setCalMode("days");
    setIsTyping(false);
    change(toLocalIso(target));
  }

  function handleInputChange(e) {
    const raw = e.target.value;
    setDraftText(raw);
    if (!raw.trim()) {
      setIsTyping(false);
      change("");
      return;
    }
    const iso = parseFlexibleInput(raw);
    if (iso) {
      if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(raw.trim())) {
        setIsTyping(false);
      } else {
        setIsTyping(true);
      }
      change(iso);
    } else {
      setIsTyping(true);
    }
  }

  function handleInputBlur() {
    if (!isTyping) return;
    setIsTyping(false);
    if (!draftText.trim()) {
      change("");
      return;
    }
    const iso = parseFlexibleInput(draftText);
    if (iso) {
      change(iso);
    }
  }

  function stepNav(dir) {
    if (calMode === "days") {
      const next = new Date(viewYear, viewMonth + dir, 1);
      if (next.getFullYear() < today.getFullYear() && dir < 0) return;
      setViewYear(next.getFullYear());
      setViewMonth(next.getMonth());
    } else if (calMode === "months") {
      const nextY = viewYear + dir;
      if (nextY < today.getFullYear() || nextY > 2150) return;
      setViewYear(nextY);
    } else {
      const nextStart = yearPageStart + dir * 12;
      if (nextStart + 11 < today.getFullYear() || nextStart > 2150) return;
      setYearPageStart(nextStart);
    }
  }

  function cycleCalMode() {
    if (calMode === "days") {
      setCalMode("months");
    } else if (calMode === "months") {
      setYearPageStart(
        Math.max(today.getFullYear(), Math.floor(viewYear / 12) * 12),
      );
      setCalMode("years");
    } else {
      setCalMode("days");
    }
  }

  const activePresetId = useMemo(() => {
    if (!selected) return null;
    for (const p of HORIZON_PRESETS) {
      const candidate = computePresetDate(p.add, selected);
      if (
        candidate.getFullYear() === selected.getFullYear() &&
        candidate.getMonth() === selected.getMonth() &&
        candidate.getDate() === selected.getDate()
      ) {
        return p.id;
      }
    }
    return null;
  }, [selected]);

  const popoverNode = pickerOpen ? (
    <div
      className={`sched-pop-layer${popPos.mobile ? " is-mobile" : ""}`}
      onClick={(e) => {
        if (popPos.mobile && e.target === e.currentTarget) {
          setPickerOpen(false);
          setCalMode("days");
        }
      }}
    >
      <div
        ref={popoverRef}
        className={`sched-popover${popPos.mobile ? " is-mobile" : ""}${popPos.ready ? " is-ready" : ""}`}
        role="dialog"
        aria-modal={popPos.mobile || undefined}
        aria-label="Choose opening date and time"
        style={
          popPos.mobile
            ? undefined
            : { top: `${popPos.top}px`, left: `${popPos.left}px` }
        }
      >
        <div className="sched-cal-head">
          <button
            type="button"
            className="sched-nav-btn"
            aria-label={
              calMode === "days"
                ? "Previous month"
                : calMode === "months"
                  ? "Previous year"
                  : "Previous years"
            }
            onClick={() => stepNav(-1)}
          >
            <ChevronLeft aria-hidden="true" />
          </button>
          <button
            type="button"
            className="sched-period-btn"
            onClick={cycleCalMode}
          >
            <span>
              {calMode === "days"
                ? `${MONTHS_LONG[viewMonth]} ${viewYear}`
                : calMode === "months"
                  ? String(viewYear)
                  : `${yearPageStart} – ${yearPageStart + 11}`}
            </span>
            <ChevronDown
              aria-hidden="true"
              className={calMode !== "days" ? "is-rotated" : undefined}
            />
          </button>
          <button
            type="button"
            className="sched-nav-btn"
            aria-label={
              calMode === "days"
                ? "Next month"
                : calMode === "months"
                  ? "Next year"
                  : "Next years"
            }
            onClick={() => stepNav(1)}
          >
            <ChevronRight aria-hidden="true" />
          </button>
        </div>

        {calMode === "days" && (
          <>
            <div className="sched-weekdays" aria-hidden="true">
              {WEEKDAYS.map((w) => (
                <span key={w}>{w}</span>
              ))}
            </div>
            <div className="sched-days-grid">
              {cells.map((cell) => {
                const d = new Date(cell.year, cell.month, cell.day);
                const isPast = d < todayStart;
                const isToday = d.getTime() === todayStart.getTime();
                const isSel =
                  selected &&
                  selected.getFullYear() === cell.year &&
                  selected.getMonth() === cell.month &&
                  selected.getDate() === cell.day;
                return (
                  <button
                    key={`${cell.year}-${cell.month}-${cell.day}`}
                    type="button"
                    disabled={isPast}
                    aria-pressed={Boolean(isSel)}
                    aria-label={`${MONTHS_LONG[cell.month]} ${cell.day}, ${cell.year}`}
                    className={`sched-day${cell.outside ? " is-outside" : ""}${isToday ? " is-today" : ""}${isSel ? " is-selected" : ""}`}
                    onClick={() => handleSelectDay(cell)}
                  >
                    {cell.day}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {calMode === "months" && (
          <div className="sched-pick-grid">
            {MONTHS_SHORT.map((name, idx) => {
              const isPastMonth =
                viewYear < today.getFullYear() ||
                (viewYear === today.getFullYear() && idx < today.getMonth());
              const isSel =
                selected &&
                selected.getFullYear() === viewYear &&
                selected.getMonth() === idx;
              return (
                <button
                  key={name}
                  type="button"
                  disabled={isPastMonth}
                  className={`sched-pick-cell${isSel ? " is-selected" : ""}`}
                  onClick={() => {
                    setViewMonth(idx);
                    setCalMode("days");
                  }}
                >
                  {name}
                </button>
              );
            })}
          </div>
        )}

        {calMode === "years" && (
          <div className="sched-pick-grid">
            {Array.from({ length: 12 }, (_, i) => yearPageStart + i).map(
              (yr) => {
                const isPastYear = yr < today.getFullYear();
                const isSel = selected && selected.getFullYear() === yr;
                return (
                  <button
                    key={yr}
                    type="button"
                    disabled={isPastYear}
                    className={`sched-pick-cell${isSel ? " is-selected" : ""}`}
                    onClick={() => {
                      setViewYear(yr);
                      if (
                        yr === today.getFullYear() &&
                        viewMonth < today.getMonth()
                      ) {
                        setViewMonth(today.getMonth());
                      }
                      setCalMode("months");
                    }}
                  >
                    {yr}
                  </button>
                );
              },
            )}
          </div>
        )}

        {/* Modern Clean Time Controls (Styled Dropdowns + AM/PM Pill) */}
        <div className="sched-time-section">
          <div className="sched-time-head">
            <span className="sched-time-title">Time</span>
            {tzLabel && (
              <span className="sched-time-tz">Local time · {tzLabel}</span>
            )}
          </div>
          <div className="sched-time-row">
            <div className="sched-select-pair">
              <div className="sched-select-wrap">
                <select
                  aria-label="Hour"
                  className="sched-select"
                  value={activeHour12}
                  onChange={(e) => handleHourChange(Number(e.target.value))}
                >
                  {HOURS_12.map((h) => (
                    <option key={h} value={h}>
                      {pad2(h)}
                    </option>
                  ))}
                </select>
                <ChevronDown className="sched-select-caret" aria-hidden="true" />
              </div>
              <span className="sched-time-colon" aria-hidden="true">
                :
              </span>
              <div className="sched-select-wrap">
                <select
                  aria-label="Minute"
                  className="sched-select"
                  value={activeMinute}
                  onChange={(e) => handleMinuteChange(Number(e.target.value))}
                >
                  {minuteOptions.map((m) => (
                    <option key={m} value={m}>
                      {pad2(m)}
                    </option>
                  ))}
                </select>
                <ChevronDown className="sched-select-caret" aria-hidden="true" />
              </div>
            </div>

            <div className="sched-ampm-pill" role="group" aria-label="AM or PM">
              {["AM", "PM"].map((mer) => (
                <button
                  key={mer}
                  type="button"
                  aria-pressed={activeMeridiem === mer}
                  className={`sched-ampm-opt${activeMeridiem === mer ? " is-active" : ""}`}
                  onClick={() => handleMeridiem(mer)}
                >
                  {mer}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="sched-picker-foot">
          {value ? (
            <button
              type="button"
              className="sched-reset-btn"
              onClick={() => {
                setIsTyping(false);
                setDraftText("");
                change("");
              }}
            >
              Reset
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            className="sched-done-btn"
            onClick={() => {
              setPickerOpen(false);
              setCalMode("days");
            }}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  ) : null;

  return (
    <div className={`schedule sched-compact${error ? " is-invalid" : ""}`}>
      {/* Sleek 2-Option Segmented Timing Switcher: Save now | Open later */}
      <div
        className="step5-delivery-tabs"
        role="tablist"
        aria-label="When to open"
      >
        <span
          className={`step5-delivery-thumb${openLater ? " is-right" : ""}`}
          aria-hidden="true"
        />
        <button
          type="button"
          role="tab"
          aria-selected={!openLater}
          className="step5-delivery-tab"
          onClick={() => {
            setPickerOpen(false);
            setCalMode("days");
            change(null);
          }}
        >
          Save now
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={openLater}
          className="step5-delivery-tab"
          onClick={() => {
            if (!openLater) change("");
          }}
        >
          Open later
        </button>
      </div>

      {openLater && (
        <div className="sched-compact-body">
          <div
            ref={fieldBoxRef}
            className={`sched-field-box${pickerOpen ? " is-open" : ""}${error ? " is-error" : ""}`}
          >
            <input
              ref={inputRef}
              id="open-date"
              type="text"
              className="sched-input"
              aria-label="Opening date and time"
              placeholder="Select date & time"
              autoComplete="off"
              value={displayText}
              aria-invalid={Boolean(error) || undefined}
              aria-describedby={error ? "open-date-error" : undefined}
              onClick={() => setPickerOpen(true)}
              onChange={handleInputChange}
              onBlur={handleInputBlur}
            />
            <button
              type="button"
              className="sched-cal-btn"
              aria-label={
                pickerOpen
                  ? "Close date and time picker"
                  : "Open date and time picker"
              }
              aria-expanded={pickerOpen}
              aria-haspopup="dialog"
              onClick={() => {
                setPickerOpen((o) => !o);
                setCalMode("days");
              }}
            >
              <CalendarClock aria-hidden="true" />
            </button>
          </div>

          <div
            className="sched-presets"
            role="group"
            aria-label="Quick future dates"
          >
            {HORIZON_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={`sched-preset-pill${activePresetId === preset.id ? " is-active" : ""}`}
                aria-pressed={activePresetId === preset.id}
                onClick={() => handlePreset(preset)}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {error && (
            <p id="open-date-error" className="field-error">
              {error}
            </p>
          )}
        </div>
      )}

      {popoverNode && typeof document !== "undefined"
        ? createPortal(popoverNode, document.body)
        : null}
    </div>
  );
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

export function TimeCapsuleWaitingStage({ token, design, onUnlocked }) {
  const openAtMs = design.openAt
    ? Date.parse(design.openAt)
    : Number(design.opensAt || 0);
  const openAtIso = design.openAt || (openAtMs > 0 ? new Date(openAtMs).toISOString() : "");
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

export function TimeCapsule({ letter }) {
  const openAtMs = letter.openAt
    ? Date.parse(letter.openAt)
    : Number(letter.opensAt || 0);
  const now = useLiveCountdown(openAtMs);
  const ready = openAtMs <= now;
  if (ready)
    return (
      <Reveal
        design={letter}
        openPrivate={() =>
          api("open", { id: letter.id, updated: letter.updated })
        }
        closePrivate={() => go("letters")}
      />
    );
  return (
    <TimeCapsuleWaitingStage
      token={letter.token}
      design={letter}
      onUnlocked={() => {
        /* useLiveCountdown naturally flips ready -> true and mounts Reveal */
      }}
    />
  );
}
