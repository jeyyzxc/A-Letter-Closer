import React, { useId } from "react";
import {
  BOOK_BINDINGS,
  BOOK_COVER_COLORS,
  BOOK_PAPER_STYLES,
  MAX_BOOK_AUTHOR,
  MAX_BOOK_QUOTE,
} from "../../../../shared/gifts.mjs";
import {
  sanitizeMultiLine,
  sanitizeSingleLine,
} from "../../../../shared/model.mjs";
import { StudioOptionGroup } from "./StudioParts";

export function BookStudio({ config, onChange, stageState }) {
  const quoteId = useId();
  const authorId = useId();
  const quote = config.hiddenQuote || "";
  const author = config.author || "";
  const nearLimit = quote.length >= MAX_BOOK_QUOTE - 20;
  const atLimit = quote.length >= MAX_BOOK_QUOTE;

  return (
    <div className="gs-studio-slot">
      <StudioOptionGroup
        label="Cover style & binding"
        value={config.binding}
        options={BOOK_BINDINGS}
        onSelect={(binding) => onChange({ binding })}
      />

      <StudioOptionGroup
        label="Cover color"
        value={config.coverColor}
        options={BOOK_COVER_COLORS}
        onSelect={(coverColor) => onChange({ coverColor })}
      />

      <StudioOptionGroup
        label="Inside paper style"
        value={config.paperStyle}
        options={BOOK_PAPER_STYLES}
        onSelect={(paperStyle) => {
          onChange({ paperStyle });
          stageState?.toggleBook?.(true);
        }}
      />

      {/* Refined Auto-Growing Editorial Book Dedication Container */}
      <div className="book-quote-field">
        <div className="gs-legend">
          <label htmlFor={quoteId}>Inside dedication or quote</label>
          <span
            className={`gs-legend-hint${atLimit ? " is-at-limit" : nearLimit ? " is-near-limit" : ""}`}
          >
            {quote.length} / {MAX_BOOK_QUOTE}
          </span>
        </div>

        <div className="book-quote-card">
          <div
            className="book-quote-grow"
            data-replicated-value={quote}
          >
            <textarea
              id={quoteId}
              rows={3}
              dir="auto"
              maxLength={MAX_BOOK_QUOTE}
              placeholder="Write a personal quote, dedication, or short passage tucked inside…"
              value={quote}
              onFocus={() => stageState?.toggleBook?.(true)}
              onChange={(e) =>
                onChange({
                  hiddenQuote: sanitizeMultiLine(e.target.value, MAX_BOOK_QUOTE),
                })
              }
            />
          </div>
          <div className="book-quote-foot">
            <span className="book-quote-note">
              Printed on the inside dedication page
            </span>
            {quote.length > 0 && (
              <button
                type="button"
                className="book-quote-clear"
                onClick={() => onChange({ hiddenQuote: "" })}
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      <label className="gs-inline-field" htmlFor={authorId}>
        <span className="gs-legend">
          <span>Author or attribution (optional)</span>
          <span className="gs-legend-hint">
            {author.length} / {MAX_BOOK_AUTHOR}
          </span>
        </span>
        <input
          id={authorId}
          type="text"
          dir="auto"
          maxLength={MAX_BOOK_AUTHOR}
          placeholder="e.g., — Rainer Maria Rilke"
          value={author}
          onFocus={() => stageState?.toggleBook?.(true)}
          onChange={(e) =>
            onChange({
              author: sanitizeSingleLine(e.target.value, MAX_BOOK_AUTHOR),
            })
          }
        />
      </label>
    </div>
  );
}
