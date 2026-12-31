import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { formatDefaultPhotoboothDate } from "../../../shared/gifts.mjs";
import { sanitizeSingleLine } from "../../../shared/model.mjs";

const MONTHS_FULL = [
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
const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

/**
 * Parses common photobooth date formats ("DEC 31, 2026", "2026-12-31", "12/31/2026",
 * "December 31, 2026", "12.31.2026") into a local Date, or null if free-form text.
 */
export function parsePhotoboothDate(raw) {
  const s = (raw || "").trim();
  if (!s) return null;

  // ISO: YYYY-MM-DD
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (m) {
    const y = Number(m[1]);
    const mo = Number(m[2]) - 1;
    const d = Number(m[3]);
    const dt = new Date(y, mo, d);
    if (dt.getFullYear() === y && dt.getMonth() === mo && dt.getDate() === d) return dt;
  }

  // US numeric: MM/DD/YYYY or MM.DD.YYYY
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (m) {
    const mo = Number(m[1]) - 1;
    const d = Number(m[2]);
    const y = Number(m[3]);
    const dt = new Date(y, mo, d);
    if (dt.getFullYear() === y && dt.getMonth() === mo && dt.getDate() === d) return dt;
  }

  // Editorial: "DEC 31, 2026" or "December 31 2026"
  m = s.match(/^([A-Za-z]{3,9})\.?\s+(\d{1,2}),?\s+(\d{4})$/);
  if (m) {
    const prefix = m[1].slice(0, 3).toLowerCase();
    const mo = MONTHS_SHORT.findIndex((x) => x.toLowerCase() === prefix);
    const d = Number(m[2]);
    const y = Number(m[3]);
    if (mo >= 0) {
      const dt = new Date(y, mo, d);
      if (dt.getFullYear() === y && dt.getMonth() === mo && dt.getDate() === d) return dt;
    }
  }

  return null;
}

function sameDay(a, b) {
  return (
    a &&
    b &&
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function buildMonthCells(year, month) {
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();
  const cells = [];

  for (let i = firstWeekday - 1; i >= 0; i--) {
    const day = prevMonthDays - i;
    cells.push({ date: new Date(year, month - 1, day), outside: true });
  }
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({ date: new Date(year, month, day), outside: false });
  }
  while (cells.length < 42) {
    const nextDay = cells.length - firstWeekday - daysInMonth + 1;
    cells.push({ date: new Date(year, month + 1, nextDay), outside: true });
  }
  return cells;
}

/**
 * Bespoke warm-editorial Calendar Picker paired with a free-type date input.
 * Supports free typing, visual Day / Month / Year switching, Today shortcut,
 * full keyboard navigation, and Escape-first dismissal inside modal dialogs.
 */
export function PhotoboothDateField({ value, onChange }) {
  const inputId = useId();
  const wrapRef = useRef(null);
  const triggerRef = useRef(null);
  const gridRef = useRef(null);

  const today = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  const selectedDate = useMemo(() => parsePhotoboothDate(value), [value]);

  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState("days"); // "days" | "months" | "years"
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [yearPageStart, setYearPageStart] = useState(today.getFullYear() - 7);
  const [focusedDate, setFocusedDate] = useState(today);

  function openCalendar() {
    const anchor = selectedDate || today;
    setViewYear(anchor.getFullYear());
    setViewMonth(anchor.getMonth());
    setYearPageStart(anchor.getFullYear() - 7);
    setFocusedDate(anchor);
    setMode("days");
    setOpen(true);
  }

  function closeCalendar(restoreFocus = false) {
    setOpen(false);
    setMode("days");
    if (restoreFocus) {
      requestAnimationFrame(() => triggerRef.current?.focus({ preventScroll: true }));
    }
  }

  // Close popover on click-outside or Escape (before parent <dialog> closes)
  useEffect(() => {
    if (!open) return;
    function onDocPointerDown(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        closeCalendar(false);
      }
    }
    function onWinKeyDown(e) {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        closeCalendar(true);
      }
    }
    document.addEventListener("pointerdown", onDocPointerDown);
    window.addEventListener("keydown", onWinKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", onDocPointerDown);
      window.removeEventListener("keydown", onWinKeyDown, true);
    };
  }, [open]);

  // Focus the active day cell cleanly when opening or arrow-navigating
  useEffect(() => {
    if (!open || mode !== "days") return;
    const key = `${focusedDate.getFullYear()}-${focusedDate.getMonth()}-${focusedDate.getDate()}`;
    const btn = gridRef.current?.querySelector(`button[data-day="${key}"]`);
    if (btn && document.activeElement !== btn && wrapRef.current?.contains(document.activeElement)) {
      btn.focus({ preventScroll: true });
    }
  }, [open, mode, focusedDate, viewYear, viewMonth]);

  function commitDate(dt) {
    onChange(formatDefaultPhotoboothDate(dt));
    closeCalendar(true);
  }

  function stepMonth(delta) {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
    setFocusedDate(new Date(next.getFullYear(), next.getMonth(), Math.min(focusedDate.getDate(), 28)));
  }

  function handleDayKeyDown(e, cellDate) {
    let deltaDays = 0;
    if (e.key === "ArrowLeft") deltaDays = -1;
    else if (e.key === "ArrowRight") deltaDays = 1;
    else if (e.key === "ArrowUp") deltaDays = -7;
    else if (e.key === "ArrowDown") deltaDays = 7;
    else if (e.key === "Home") deltaDays = -cellDate.getDay();
    else if (e.key === "End") deltaDays = 6 - cellDate.getDay();
    else if (e.key === "PageUp") {
      e.preventDefault();
      stepMonth(-1);
      return;
    } else if (e.key === "PageDown") {
      e.preventDefault();
      stepMonth(1);
      return;
    } else {
      return;
    }

    e.preventDefault();
    const next = new Date(
      cellDate.getFullYear(),
      cellDate.getMonth(),
      cellDate.getDate() + deltaDays,
    );
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
    setFocusedDate(next);
  }

  const cells = useMemo(() => buildMonthCells(viewYear, viewMonth), [viewYear, viewMonth]);
  const years = useMemo(
    () => Array.from({ length: 12 }, (_, i) => yearPageStart + i),
    [yearPageStart],
  );

  return (
    <div className="pb-date-field" ref={wrapRef}>
      <label className="gs-legend" htmlFor={inputId}>
        <span>Date stamp</span>
        <span className="gs-legend-hint">Type or pick a date</span>
      </label>

      <div className="pb-date-input-wrap">
        <input
          id={inputId}
          type="text"
          maxLength={24}
          placeholder={formatDefaultPhotoboothDate(today)}
          value={value}
          onChange={(e) => onChange(sanitizeSingleLine(e.target.value, 24))}
        />
        <button
          ref={triggerRef}
          type="button"
          className={`pb-date-cal-btn${open ? " is-open" : ""}`}
          aria-label="Choose date from calendar"
          aria-expanded={open}
          aria-haspopup="dialog"
          title="Open calendar picker"
          onClick={() => (open ? closeCalendar(false) : openCalendar())}
        >
          <CalendarDays aria-hidden="true" />
        </button>
      </div>

      {open && (
        <div
          className="pb-cal-popover"
          role="dialog"
          aria-label="Choose photobooth date"
        >
          {/* Editorial Serif Calendar Header */}
          <div className="pb-cal-head">
            <button
              type="button"
              className="pb-cal-nav"
              aria-label={mode === "years" ? "Previous 12 years" : "Previous month"}
              onClick={() => {
                if (mode === "years") setYearPageStart((y) => Math.max(1900, y - 12));
                else stepMonth(-1);
              }}
            >
              <ChevronLeft aria-hidden="true" />
            </button>

            <div className="pb-cal-selectors">
              <button
                type="button"
                className={`pb-cal-period-btn${mode === "months" ? " is-active" : ""}`}
                aria-label={`Select month (${MONTHS_FULL[viewMonth]})`}
                aria-pressed={mode === "months"}
                onClick={() => setMode((m) => (m === "months" ? "days" : "months"))}
              >
                <span>{MONTHS_FULL[viewMonth]}</span>
                <ChevronDown aria-hidden="true" />
              </button>

              <button
                type="button"
                className={`pb-cal-period-btn${mode === "years" ? " is-active" : ""}`}
                aria-label={`Select year (${viewYear})`}
                aria-pressed={mode === "years"}
                onClick={() => {
                  setYearPageStart(viewYear - 7);
                  setMode((m) => (m === "years" ? "days" : "years"));
                }}
              >
                <span>{viewYear}</span>
                <ChevronDown aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              className="pb-cal-nav"
              aria-label={mode === "years" ? "Next 12 years" : "Next month"}
              onClick={() => {
                if (mode === "years") setYearPageStart((y) => Math.min(2090, y + 12));
                else stepMonth(1);
              }}
            >
              <ChevronRight aria-hidden="true" />
            </button>
          </div>

          {/* Days Grid */}
          {mode === "days" && (
            <>
              <div className="pb-cal-weekdays" aria-hidden="true">
                {WEEKDAYS.map((w) => (
                  <span key={w}>{w}</span>
                ))}
              </div>
              <div className="pb-cal-days" ref={gridRef} role="group" aria-label={`${MONTHS_FULL[viewMonth]} ${viewYear}`}>
                {cells.map(({ date, outside }) => {
                  const isSelected = sameDay(date, selectedDate);
                  const isToday = sameDay(date, today);
                  const isFocused = sameDay(date, focusedDate);
                  const dayKey = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
                  return (
                    <button
                      key={dayKey}
                      type="button"
                      data-day={dayKey}
                      tabIndex={isFocused ? 0 : -1}
                      className={[
                        "pb-cal-day",
                        outside ? "is-outside" : "",
                        isToday ? "is-today" : "",
                        isSelected ? "is-selected" : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      aria-label={`${MONTHS_FULL[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`}
                      aria-pressed={isSelected}
                      onKeyDown={(e) => handleDayKeyDown(e, date)}
                      onClick={() => commitDate(date)}
                    >
                      {date.getDate()}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {/* Quick Month Switcher Grid */}
          {mode === "months" && (
            <div className="pb-cal-pick-grid" role="group" aria-label="Choose month">
              {MONTHS_SHORT.map((label, idx) => (
                <button
                  key={label}
                  type="button"
                  className={`pb-cal-pick-btn${idx === viewMonth ? " is-selected" : ""}`}
                  aria-pressed={idx === viewMonth}
                  onClick={() => {
                    setViewMonth(idx);
                    setFocusedDate(new Date(viewYear, idx, Math.min(focusedDate.getDate(), 28)));
                    setMode("days");
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          {/* Quick Year Switcher Grid */}
          {mode === "years" && (
            <div className="pb-cal-pick-grid" role="group" aria-label="Choose year">
              {years.map((yr) => (
                <button
                  key={yr}
                  type="button"
                  className={`pb-cal-pick-btn${yr === viewYear ? " is-selected" : ""}`}
                  aria-pressed={yr === viewYear}
                  onClick={() => {
                    setViewYear(yr);
                    setFocusedDate(new Date(yr, viewMonth, Math.min(focusedDate.getDate(), 28)));
                    setMode("days");
                  }}
                >
                  {yr}
                </button>
              ))}
            </div>
          )}

          {/* Footer: Today shortcut & Close */}
          <div className="pb-cal-foot">
            <button
              type="button"
              className="pb-cal-today-btn"
              onClick={() => commitDate(today)}
            >
              Today
            </button>
            <button
              type="button"
              className="pb-cal-close-btn"
              onClick={() => closeCalendar(true)}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
