import React from "react";
import {
  CAKE_CANDLE_STYLES,
  CAKE_FLAVOR_OPTIONS,
  CAKE_STYLES,
  CAKE_TOPPINGS,
  MAX_CAKE_INSCRIPTION,
} from "../../../../shared/gifts.mjs";
import { sanitizeSingleLine } from "../../../../shared/model.mjs";
import { StudioMultiOptionGroup, StudioOptionGroup } from "./StudioParts";

export function CakeStudio({ config, onChange }) {
  const toppings = Array.isArray(config.toppings) ? config.toppings : [];
  const inscription = config.inscription || "";

  function toggleTopping(item) {
    const exists = toppings.includes(item);
    onChange({
      toppings: exists
        ? toppings.filter((t) => t !== item)
        : [...toppings, item],
    });
  }

  return (
    <div className="gs-studio-slot">
      <StudioOptionGroup
        label="Cake style & tiers"
        value={config.style}
        options={CAKE_STYLES}
        onSelect={(style) => onChange({ style })}
      />

      <StudioOptionGroup
        label="Flavor & frosting"
        value={config.flavor}
        options={CAKE_FLAVOR_OPTIONS}
        onSelect={(flavor) => onChange({ flavor })}
      />

      <label className="gs-inline-field">
        <span className="gs-legend">
          <span>Piped cake inscription (optional)</span>
          <span className="gs-legend-hint">
            {inscription.length} / {MAX_CAKE_INSCRIPTION}
          </span>
        </span>
        <input
          type="text"
          dir="auto"
          maxLength={MAX_CAKE_INSCRIPTION}
          placeholder="e.g., Happy Birthday, Clara!"
          value={inscription}
          onChange={(e) =>
            onChange({
              inscription: sanitizeSingleLine(
                e.target.value,
                MAX_CAKE_INSCRIPTION,
              ),
            })
          }
        />
      </label>

      <StudioMultiOptionGroup
        label="Toppings & decorations"
        hint="Pick any"
        options={CAKE_TOPPINGS}
        selected={toppings}
        min={0}
        max={CAKE_TOPPINGS.length}
        onToggle={toggleTopping}
      />

      <StudioOptionGroup
        label="Lit candles"
        value={config.candles}
        options={[
          { value: 1, label: "1 candle" },
          { value: 3, label: "3 candles" },
          { value: 5, label: "5 candles" },
        ]}
        onSelect={(candles) => onChange({ candles })}
      />

      <StudioOptionGroup
        label="Candle style"
        value={config.candleStyle}
        options={CAKE_CANDLE_STYLES}
        onSelect={(candleStyle) => onChange({ candleStyle })}
      />
    </div>
  );
}
