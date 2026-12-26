import React, { useEffect, useState } from "react";
import { CalendarDays, BookHeart } from "lucide-react";
import { Envelope } from "../components/Art";
import { Reveal } from "./Opening";
import { api, go } from "../api/client";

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

export function Schedule({ value, change, error, inputRef }) {
  return (
    <div className={`schedule${error ? " is-invalid" : ""}`}>
      <label>
        <input
          type="checkbox"
          checked={value !== null}
          onChange={(e) => change(e.target.checked ? "" : null)}
        />
        Open on a future date
      </label>
      {value !== null && (
        <>
          <label htmlFor="open-date">Open after (local time)</label>
          <input
            ref={inputRef}
            id="open-date"
            type="datetime-local"
            required
            value={value}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={error ? "open-date-error" : "open-date-hint"}
            onChange={(e) => change(e.target.value)}
          />
          {error ? (
            <p id="open-date-error" className="field-error">
              {error}
            </p>
          ) : (
            <small id="open-date-hint">
              Your letter stays sealed until then. A reminder will appear in My
              Letters when it’s ready.
            </small>
          )}
        </>
      )}
    </div>
  );
}

export function TimeCapsule({ letter }) {
  const now = useClock([letter.opensAt]);
  const ready = letter.opensAt <= now;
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
    <section className="receiver">
      <h1 tabIndex={-1} id="result-title">
        Sealed for your future self
      </h1>
      <Envelope d={letter} />
      <p>
        <CalendarDays /> Sealed until {showDate(letter.opensAt)}
      </p>
      <a href="#letters" className="button">
        <BookHeart />
        My Letters
      </a>
    </section>
  );
}
