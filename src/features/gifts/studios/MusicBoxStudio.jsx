import React from "react";
import {
  MUSICBOX_DESIGNS,
  MUSICBOX_MELODIES,
} from "../../../../shared/gifts.mjs";
import { StudioOptionGroup } from "./StudioParts";

export function MusicBoxStudio({ config, onChange }) {
  const activeMelody = MUSICBOX_MELODIES.find((m) => m.value === config.melody);

  return (
    <div className="gs-studio-slot">
      <StudioOptionGroup
        label="Collectible box design"
        value={config.design}
        options={MUSICBOX_DESIGNS.map((d) => ({
          value: d.value,
          label: d.label,
          swatch: d.swatch,
        }))}
        onSelect={(design) => onChange({ design })}
      />

      <StudioOptionGroup
        label="Instrumental melody"
        hint={activeMelody ? activeMelody.mood : "Music-box tines"}
        value={config.melody}
        options={MUSICBOX_MELODIES.map((m) => ({
          value: m.value,
          label: m.label,
        }))}
        onSelect={(melody) => onChange({ melody })}
      />
    </div>
  );
}
