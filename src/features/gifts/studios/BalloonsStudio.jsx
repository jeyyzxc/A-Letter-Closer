import React, { useEffect } from "react";
import {
  BALLOON_CHARACTER_STYLES,
  BALLOON_CHARACTER_VALUES,
  BALLOON_CLASSIC_STYLES,
  BALLOON_PALETTE_OPTIONS,
  BALLOON_SINGLE_COLORS,
  MAX_BALLOON_TEXT,
  getBalloonSlotDescriptors,
  resolveBalloonItems,
} from "../../../../shared/gifts.mjs";
import { sanitizeSingleLine } from "../../../../shared/model.mjs";
import { StudioOptionGroup } from "./StudioParts";

const CHARACTER_SET = new Set(BALLOON_CHARACTER_VALUES);
const CHARACTER_SWATCH_MAP = Object.fromEntries(
  BALLOON_CHARACTER_STYLES.map((s) => [s.value, s.swatch]),
);
const SINGLE_COLOR_SWATCH_MAP = Object.fromEntries(
  BALLOON_SINGLE_COLORS.filter((c) => c.swatch).map((c) => [c.value, c.swatch]),
);
const PALETTE_SWATCHES = {
  "blush-gold": ["#e89ca8", "#e7ba5c", "#f7e6dc", "#d16f82", "#edd6aa"],
  "pastel-macaron": ["#f2aebf", "#b8d9ac", "#f4dc89", "#c7b2e6", "#a6cde6"],
  "ivory-wine": ["#912c44", "#f6ecdf", "#d08794", "#dbb46a", "#732035"],
  "sky-cream": ["#82add0", "#f6ede0", "#b8cfe4", "#e2be76", "#6f96b8"],
  "sage-peach": ["#8bae96", "#e7ae8a", "#f5e8d8", "#afc7b2", "#da946e"],
  "sunset-coral": ["#ea8879", "#f0b284", "#f6d6c3", "#ebbd63", "#dc8290"],
  "lavender-lilac": ["#bfa3de", "#d7c2eb", "#f5eff7", "#9e7ab8", "#a6b2de"],
  "champagne-pearl": ["#ebd4ad", "#f6f0e8", "#dda9a0", "#e3c378", "#e2d4c6"],
  "butter-mint": ["#f2d67c", "#9ad4be", "#f7f3e8", "#b0ccb0", "#e6c36c"],
  "fiesta-pastel": ["#ee9db2", "#f4d672", "#8fd1b5", "#8fc2e8", "#c1a6e3"],
};

function swatchForItem(item, index, paletteKey) {
  if (CHARACTER_SET.has(item.style)) {
    return CHARACTER_SWATCH_MAP[item.style] || "#e5a3ac";
  }
  if (item.color && item.color !== "auto" && SINGLE_COLOR_SWATCH_MAP[item.color]) {
    return SINGLE_COLOR_SWATCH_MAP[item.color];
  }
  const arr = PALETTE_SWATCHES[paletteKey] || PALETTE_SWATCHES["blush-gold"];
  return arr[index % arr.length];
}

export function BalloonsStudio({ config, onChange, stageState }) {
  const count = Math.max(1, Math.min(5, Number(config.count) || 3));
  const slots = getBalloonSlotDescriptors(count);
  const items = resolveBalloonItems(config);
  const heroIndex = Math.max(0, slots.findIndex((s) => s.hero));

  const rawSelected = stageState?.selectedBalloon ?? null;
  const selectedIndex =
    count > 1 && typeof rawSelected === "number" && rawSelected >= 0 && rawSelected < count
      ? rawSelected
      : null;
  const setSelectedIndex = stageState?.setSelectedBalloon || (() => {});

  // Keep selected index valid if count shrinks
  useEffect(() => {
    if (rawSelected !== null && (count <= 1 || rawSelected >= count)) {
      setSelectedIndex(null);
    }
  }, [count, rawSelected, setSelectedIndex]);

  const isEditingSingle = count === 1 || selectedIndex !== null;
  const activeIdx = selectedIndex !== null ? selectedIndex : heroIndex;
  const activeItem = items[activeIdx] || items[0];
  const activeSlot = slots[activeIdx] || slots[0];

  const allSameStyle = items.every((it) => it.style === items[0]?.style);
  const hasMixedItems =
    !allSameStyle || items.some((it) => it.color !== items[0]?.color);
  const displayedStyle = isEditingSingle
    ? activeItem.style
    : allSameStyle
      ? items[0].style
      : "";

  const isDisplayedChar = CHARACTER_SET.has(displayedStyle);
  const anyClassic = items.some((it) => !CHARACTER_SET.has(it.style));

  function handleCountChange(nextCount) {
    const nextSlots = getBalloonSlotDescriptors(nextCount);
    const baseStyle = allSameStyle ? items[0].style : config.style || "latex";
    const nextItems = nextSlots.map((slot, idx) => {
      if (idx < items.length) return { ...items[idx] };
      return {
        style: baseStyle,
        color: "auto",
        text: "",
      };
    });
    const nextHero = Math.max(0, nextSlots.findIndex((s) => s.hero));
    onChange({
      count: nextCount,
      items: nextItems,
      customName: nextItems[nextHero]?.text || "",
    });
  }

  function handleStyleSelect(nextStyle) {
    if (isEditingSingle) {
      const nextItems = items.map((it, idx) =>
        idx === activeIdx ? { ...it, style: nextStyle } : it,
      );
      onChange({
        style: activeIdx === heroIndex ? nextStyle : config.style,
        items: nextItems,
      });
    } else {
      const nextItems = items.map((it) => ({ ...it, style: nextStyle }));
      onChange({
        style: nextStyle,
        items: nextItems,
      });
    }
  }

  function handlePaletteSelect(nextPalette) {
    const nextItems = items.map((it) => ({ ...it, color: "auto" }));
    onChange({
      palette: nextPalette,
      items: nextItems,
    });
  }

  function handleSingleColorSelect(nextColor) {
    const nextItems = items.map((it, idx) =>
      idx === activeIdx ? { ...it, color: nextColor } : it,
    );
    onChange({ items: nextItems });
  }

  function handleApplyCurrentToAll() {
    const targetStyle = activeItem.style;
    const targetColor = activeItem.color;
    const nextItems = items.map((it) => ({
      ...it,
      style: targetStyle,
      color: targetColor,
    }));
    onChange({
      style: targetStyle,
      items: nextItems,
    });
  }

  function handleTextChange(rawValue) {
    const clean = sanitizeSingleLine(rawValue, MAX_BALLOON_TEXT);
    const targetIdx = isEditingSingle ? activeIdx : heroIndex;
    const nextItems = items.map((it, idx) =>
      idx === targetIdx ? { ...it, text: clean } : it,
    );
    onChange({
      items: nextItems,
      customName: targetIdx === heroIndex ? clean : config.customName,
    });
  }

  const textVal = activeItem?.text || "";
  const targetOptions = [
    { value: "all", label: "All balloons" },
    ...slots.map((slot) => ({
      value: String(slot.index),
      label: `#${slot.index + 1} ${slot.label}`,
      swatch: swatchForItem(items[slot.index], slot.index, config.palette),
    })),
  ];

  return (
    <div className="gs-studio-slot">
      <StudioOptionGroup
        label="Balloon count"
        value={count}
        options={[1, 2, 3, 4, 5].map((n) => ({
          value: n,
          label: n === 1 ? "1 balloon" : `${n} balloons`,
        }))}
        onSelect={handleCountChange}
      />

      {count > 1 && (
        <fieldset className="gs-group">
          <legend className="gs-legend">
            <span>Customize balloon</span>
            {selectedIndex !== null && hasMixedItems ? (
              <button
                type="button"
                className="gs-inline-link"
                onClick={handleApplyCurrentToAll}
              >
                Apply #{selectedIndex + 1} to all
              </button>
            ) : (
              <span className="gs-legend-hint">
                Tap a balloon on the preview or choose here
              </span>
            )}
          </legend>
          <div className="gs-pills" role="group" aria-label="Customize balloon">
            {targetOptions.map((opt) => {
              const active =
                opt.value === "all"
                  ? selectedIndex === null
                  : String(selectedIndex) === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  className="gs-pill"
                  aria-pressed={active}
                  onClick={() =>
                    setSelectedIndex(opt.value === "all" ? null : Number(opt.value))
                  }
                >
                  {opt.swatch && (
                    <span
                      className="gs-pill-dot"
                      style={{ background: opt.swatch }}
                      aria-hidden="true"
                    />
                  )}
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      <StudioOptionGroup
        label={
          selectedIndex !== null
            ? `Balloon #${selectedIndex + 1} classic finish`
            : "Classic finishes"
        }
        value={displayedStyle}
        options={BALLOON_CLASSIC_STYLES}
        onSelect={handleStyleSelect}
      />

      <StudioOptionGroup
        label={
          selectedIndex !== null
            ? `Balloon #${selectedIndex + 1} character foil`
            : "Character-inspired foils"
        }
        hint="15 iconic silhouettes"
        value={displayedStyle}
        options={BALLOON_CHARACTER_STYLES}
        onSelect={handleStyleSelect}
      />

      {isEditingSingle ? (
        !isDisplayedChar && (
          <StudioOptionGroup
            label={
              count === 1
                ? "Balloon color"
                : `Balloon #${activeIdx + 1} (${activeSlot.label}) color`
            }
            value={activeItem.color || "auto"}
            options={BALLOON_SINGLE_COLORS}
            onSelect={handleSingleColorSelect}
          />
        )
      ) : (
        anyClassic && (
          <StudioOptionGroup
            label="Color palette"
            value={config.palette}
            options={BALLOON_PALETTE_OPTIONS}
            onSelect={handlePaletteSelect}
          />
        )
      )}

      <label className="gs-inline-field">
        <span className="gs-legend">
          <span>
            {selectedIndex !== null
              ? `Balloon #${selectedIndex + 1} text (optional)`
              : "Balloon text (optional)"}
          </span>
          <span className="gs-legend-hint">
            {selectedIndex === null && count > 1 ? "Front balloon · " : ""}
            {textVal.length} / {MAX_BALLOON_TEXT}
          </span>
        </span>
        <input
          type="text"
          dir="auto"
          maxLength={MAX_BALLOON_TEXT}
          placeholder={
            selectedIndex !== null
              ? `Short text on balloon #${selectedIndex + 1}…`
              : "e.g., Happy Birthday, Anna!"
          }
          value={textVal}
          onChange={(e) => handleTextChange(e.target.value)}
        />
      </label>
    </div>
  );
}
