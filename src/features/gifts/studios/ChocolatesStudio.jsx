import React from "react";
import {
  CHOCOLATE_RIBBONS,
  CHOCOLATE_STYLES,
} from "../../../../shared/gifts.mjs";
import { StudioOptionGroup } from "./StudioParts";

export function ChocolatesStudio({ config, onChange }) {
  const hasRibbon = config.hasRibbon !== false;
  return (
    <div className="gs-studio-slot">
      <StudioOptionGroup
        label="Confection style"
        value={config.style}
        options={CHOCOLATE_STYLES.map((s) => ({
          value: s.value,
          label: s.label,
          swatch: s.swatch,
        }))}
        onSelect={(style) => onChange({ style })}
      />

      <label className="permission gs-toggle-row">
        <input
          type="checkbox"
          checked={hasRibbon}
          onChange={(e) => onChange({ hasRibbon: e.target.checked })}
        />
        <span>Add satin gift ribbon & bow</span>
      </label>

      {hasRibbon && (
        <StudioOptionGroup
          label="Ribbon color"
          value={config.ribbonColor}
          options={CHOCOLATE_RIBBONS}
          onSelect={(ribbonColor) => onChange({ ribbonColor })}
        />
      )}
    </div>
  );
}
