import React from "react";
import {
  PLUSH_ACCENTS,
  PLUSH_ACCENT_COLORS,
  PLUSH_CHARACTER_COMPANIONS,
  PLUSH_CLASSIC_COMPANIONS,
  PLUSH_TRIO_COMPANIONS,
} from "../../../../shared/gifts.mjs";
import { StudioOptionGroup } from "./StudioParts";

export function TeddyBearStudio({ config, onChange }) {
  const hasAccent = config.accent !== "none";
  return (
    <div className="gs-studio-slot">
      <StudioOptionGroup
        label="Classic teddy bears"
        value={config.companion}
        options={PLUSH_CLASSIC_COMPANIONS}
        onSelect={(companion) => onChange({ companion })}
      />

      <StudioOptionGroup
        label="Bear trio & stack"
        hint="Cozy stackable bears"
        value={config.companion}
        options={PLUSH_TRIO_COMPANIONS}
        onSelect={(companion) => onChange({ companion })}
      />

      <StudioOptionGroup
        label="Plush companions"
        hint="Cozy silhouettes"
        value={config.companion}
        options={PLUSH_CHARACTER_COMPANIONS}
        onSelect={(companion) => onChange({ companion })}
      />

      <StudioOptionGroup
        label="Optional accent"
        value={config.accent}
        options={PLUSH_ACCENTS}
        onSelect={(accent) => onChange({ accent })}
      />

      {hasAccent && (
        <StudioOptionGroup
          label="Accent color"
          value={config.accentColor}
          options={PLUSH_ACCENT_COLORS}
          onSelect={(accentColor) => onChange({ accentColor })}
        />
      )}
    </div>
  );
}
