import React from "react";
import { Check } from "lucide-react";

export function StudioOptionGroup({ label, hint, options, value, onSelect }) {
  return (
    <fieldset className="gs-group">
      <legend className="gs-legend">
        <span>{label}</span>
        {hint && <span className="gs-legend-hint">{hint}</span>}
      </legend>
      <div className="gs-pills" role="group" aria-label={label}>
        {options.map((opt) => {
          const val = typeof opt === "object" ? opt.value : opt;
          const text = typeof opt === "object" ? opt.label : opt;
          const swatch = typeof opt === "object" ? opt.swatch : null;
          const active = value === val;
          return (
            <button
              key={String(val)}
              type="button"
              className="gs-pill"
              aria-pressed={active}
              onClick={() => onSelect(val)}
            >
              {swatch && (
                <span
                  className="gs-pill-dot"
                  style={{ backgroundColor: swatch }}
                  aria-hidden="true"
                />
              )}
              <span>{text}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function StudioMultiOptionGroup({
  label,
  hint,
  hideLegend = false,
  options,
  selected = [],
  onToggle,
  max = Infinity,
  min = 0,
}) {
  return (
    <fieldset className="gs-group">
      {hideLegend ? (
        <legend className="sr-only">{label}</legend>
      ) : (
        <legend className="gs-legend">
          <span>{label}</span>
          {hint && <span className="gs-legend-hint">{hint}</span>}
        </legend>
      )}
      <div className="gs-pills" role="group" aria-label={label}>
        {options.map((opt) => {
          const val = opt.value;
          const active = selected.includes(val);
          const blocked =
            (!active && selected.length >= max) ||
            (active && selected.length <= min);
          return (
            <button
              key={String(val)}
              type="button"
              className={`gs-pill is-multi${active ? " is-checked" : ""}`}
              aria-pressed={active}
              disabled={blocked}
              onClick={() => onToggle(val)}
            >
              {opt.swatch && (
                <span
                  className="gs-pill-dot"
                  style={{ backgroundColor: opt.swatch }}
                  aria-hidden="true"
                />
              )}
              <span>{opt.label}</span>
              {active && <Check className="gs-pill-check" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
