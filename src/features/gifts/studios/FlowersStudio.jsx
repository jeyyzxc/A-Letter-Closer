import React, { useMemo, useState } from "react";
import { Check, Minus, Plus, Shuffle, Trash2 } from "lucide-react";
import {
  FLOWER_CATEGORIES,
  FLOWER_PETITE_WRAPS,
  FLOWER_PREMADE_BOUQUETS,
  FLOWER_RIBBON_COLORS,
  FLOWER_STEM_CATALOG,
  FLOWER_STEM_MAP,
  FLOWER_WRAP_COLORS,
  FLOWER_WRAP_STYLES,
  MAX_FLOWER_STEMS,
  createFlowerStemId,
} from "../../../../shared/gifts.mjs";
import { UprightStemThumb } from "../artwork/FlowerStemSvg";
import { FlowersArtwork } from "../artwork/FlowersArtwork";
import { StudioOptionGroup } from "./StudioParts";

function SwatchCircleGroup({ label, options, value, onSelect }) {
  const activeObj = options.find((o) => o.value === value) || options[0];
  return (
    <fieldset className="gs-group">
      <legend className="gs-legend">
        <span>{label}</span>
        {activeObj && <span className="gs-legend-hint">{activeObj.label}</span>}
      </legend>
      <div className="fl-swatches" role="group" aria-label={label}>
        {options.map((opt) => {
          const active = value === opt.value;
          const isDark = opt.value === "burgundy" || opt.value === "espresso";
          return (
            <button
              key={opt.value}
              type="button"
              className={`fl-swatch-dot${active ? " is-active" : ""}${isDark ? " is-dark" : ""}`}
              style={{ "--sw": opt.swatch }}
              aria-label={opt.label}
              aria-pressed={active}
              title={opt.label}
              onClick={() => onSelect(opt.value)}
            >
              {active && <Check aria-hidden="true" />}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/**
 * Dual-mode Botanical Florist Studio:
 * - Custom Stems (up to 8 upright botanical stems with category filters, quantity steppers,
 *   shuffle arrangement, wrapper style/color, and ribbon color)
 * - Pre-made Bouquets (10 curated luxury arrangements with one-click selection)
 */
export function FlowersStudio({ config, onChange, stageState }) {
  const [category, setCategory] = useState("all");

  const mode = config.mode === "premade" ? "premade" : "custom";
  const stems = Array.isArray(config.stems) ? config.stems : [];
  const totalStems = stems.length;
  const atCap = totalStems >= MAX_FLOWER_STEMS;

  const countsByStemId = useMemo(() => {
    const map = Object.create(null);
    for (const s of stems) {
      map[s.stemId] = (map[s.stemId] || 0) + 1;
    }
    return map;
  }, [stems]);

  const visibleStems = useMemo(() => {
    if (category === "all") return FLOWER_STEM_CATALOG;
    return FLOWER_STEM_CATALOG.filter((item) => item.category === category);
  }, [category]);

  const isSmallBouquet = totalStems >= 1 && totalStems <= 3;
  const activePetiteWrap = config.petiteWrap || "clutch";
  const isUnwrappedPetite = isSmallBouquet && activePetiteWrap === "none";
  const showMaterialStyles =
    !isSmallBouquet || activePetiteWrap === "clutch";

  function handleAddStem(stemId) {
    if (atCap) return;
    const meta = FLOWER_STEM_MAP[stemId];
    const defaultLayer =
      meta?.role === "back" ? 0 : meta?.role === "focal" ? 2 : 1;
    const nextStem = {
      id: createFlowerStemId(),
      stemId,
      tilt: 0,
      layer: defaultLayer,
      offsetX: 0,
      offsetY: 0,
    };
    onChange({
      mode: "custom",
      stems: [...stems, nextStem],
    });
  }

  function handleRemoveOneStem(stemId) {
    // Remove the most recently added instance of this stem
    const idx = [...stems].map((s) => s.stemId).lastIndexOf(stemId);
    if (idx < 0) return;
    const removed = stems[idx];
    if (stageState?.selectedStemId === removed.id) {
      stageState.setSelectedStemId(null);
    }
    const next = stems.filter((_, i) => i !== idx);
    onChange({ stems: next });
  }

  function handleShuffle() {
    if (totalStems < 2) return;
    const nextSeed = ((config.arrangeSeed || 0) + 1) % 100 || 1;
    onChange({
      arrangeSeed: nextSeed,
      stems: stems.map((s) => ({ ...s, tilt: 0, offsetX: 0, offsetY: 0 })),
    });
  }

  function handleClearStems() {
    if (totalStems === 0) return;
    stageState?.setSelectedStemId?.(null);
    onChange({ stems: [], arrangeSeed: 0 });
  }

  return (
    <div className="gs-studio-slot fl-studio">
      {/* Top Dual-Mode Segmented Control */}
      <div className="fl-mode-bar" role="group" aria-label="Bouquet builder mode">
        <button
          type="button"
          className={`fl-mode-btn${mode === "custom" ? " is-active" : ""}`}
          aria-pressed={mode === "custom"}
          onClick={() => onChange({ mode: "custom" })}
        >
          <span>Custom Stems</span>
          <span
            className={`fl-mode-count${atCap ? " is-full" : ""}`}
            aria-label={`${totalStems} of ${MAX_FLOWER_STEMS} stems`}
          >
            {totalStems} / {MAX_FLOWER_STEMS}
          </span>
        </button>
        <button
          type="button"
          className={`fl-mode-btn${mode === "premade" ? " is-active" : ""}`}
          aria-pressed={mode === "premade"}
          onClick={() => {
            stageState?.setSelectedStemId?.(null);
            onChange({ mode: "premade" });
          }}
        >
          <span>Pre-made Bouquets</span>
        </button>
      </div>

      {mode === "custom" ? (
        <div className="fl-custom-pane">
          {/* Arrangement utility row */}
          <div className="fl-util-row">
            <span className={`fl-stem-status${totalStems === 0 ? " is-empty" : ""}`}>
              {totalStems === 0
                ? "Add at least 1 stem to build your bouquet"
                : atCap
                  ? `Full bouquet (${MAX_FLOWER_STEMS} / ${MAX_FLOWER_STEMS} stems)`
                  : `${totalStems} of ${MAX_FLOWER_STEMS} stems`}
            </span>
            <div className="fl-util-actions">
              <button
                type="button"
                className="fl-util-btn"
                disabled={totalStems < 2}
                onClick={handleShuffle}
              >
                <Shuffle aria-hidden="true" />
                <span>Shuffle arrangement</span>
              </button>
              {totalStems > 0 && (
                <button
                  type="button"
                  className="fl-util-btn is-subtle"
                  aria-label="Clear all stems"
                  onClick={handleClearStems}
                >
                  <Trash2 aria-hidden="true" />
                  <span>Clear</span>
                </button>
              )}
            </div>
          </div>

          {/* Botanical Category Filter Pills */}
          <div className="fl-cat-strip" role="group" aria-label="Flower categories">
            {FLOWER_CATEGORIES.map((cat) => {
              const active = category === cat.value;
              return (
                <button
                  key={cat.value}
                  type="button"
                  className={`fl-cat-pill${active ? " is-active" : ""}`}
                  aria-pressed={active}
                  onClick={() => setCategory(cat.value)}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {/* Upright Botanical Stems Catalog Grid (Warm Editorial, Full Readable Names) */}
          <div className="fl-stem-grid" role="group" aria-label="Botanical stems catalog">
            {visibleStems.map((item) => {
              const count = countsByStemId[item.id] || 0;
              return (
                <div
                  key={item.id}
                  className={`fl-stem-card${count > 0 ? " has-count" : ""}`}
                >
                  {count > 0 && (
                    <span className="fl-stem-badge" aria-hidden="true">
                      ×{count}
                    </span>
                  )}
                  <button
                    type="button"
                    className="fl-stem-preview-hit"
                    disabled={atCap}
                    aria-label={`Add ${item.label}`}
                    onClick={() => handleAddStem(item.id)}
                  >
                    <div className="fl-stem-art-bay">
                      <UprightStemThumb stemId={item.id} className="fl-stem-thumb" />
                    </div>
                    <span className="fl-stem-name">{item.label}</span>
                  </button>

                  {count === 0 ? (
                    <button
                      type="button"
                      className="fl-stem-add"
                      disabled={atCap}
                      aria-label={`Add ${item.label} stem`}
                      onClick={() => handleAddStem(item.id)}
                    >
                      <Plus aria-hidden="true" />
                      <span>Add</span>
                    </button>
                  ) : (
                    <div className="fl-stem-stepper" aria-label={`${item.label} quantity`}>
                      <button
                        type="button"
                        className="fl-step-btn"
                        aria-label={`Remove one ${item.label}`}
                        onClick={() => handleRemoveOneStem(item.id)}
                      >
                        <Minus aria-hidden="true" />
                      </button>
                      <span className="fl-step-val" aria-live="polite">
                        {count}
                      </span>
                      <button
                        type="button"
                        className="fl-step-btn"
                        disabled={atCap}
                        aria-label={`Add one more ${item.label}`}
                        onClick={() => handleAddStem(item.id)}
                      >
                        <Plus aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Wrapper Options (Dedicated 1–3 Stem Wrap + Wrapper Style, Color & Ribbon) */}
          <div className="fl-wrap-section">
            {isSmallBouquet && (
              <div className="fl-petite-wrap-box">
                <StudioOptionGroup
                  label="Small bouquet wrap"
                  hint="For 1–3 stems"
                  value={activePetiteWrap}
                  options={FLOWER_PETITE_WRAPS}
                  onSelect={(petiteWrap) => onChange({ petiteWrap })}
                />
              </div>
            )}

            {showMaterialStyles && (
              <StudioOptionGroup
                label="Wrapper style"
                value={config.wrapStyle || "frosted"}
                options={FLOWER_WRAP_STYLES}
                onSelect={(wrapStyle) => onChange({ wrapStyle })}
              />
            )}

            {!isUnwrappedPetite && (
              <SwatchCircleGroup
                label={
                  isSmallBouquet && activePetiteWrap === "sleeve"
                    ? "Inner tissue color"
                    : "Wrapper color"
                }
                options={FLOWER_WRAP_COLORS}
                value={config.wrapColor || "blush"}
                onSelect={(wrapColor) => onChange({ wrapColor })}
              />
            )}

            <SwatchCircleGroup
              label="Ribbon color"
              options={FLOWER_RIBBON_COLORS}
              value={config.ribbonColor || "burgundy"}
              onSelect={(ribbonColor) => onChange({ ribbonColor })}
            />
          </div>
        </div>
      ) : (
        <div className="fl-premade-pane">
          <p className="fl-premade-intro">
            Ten signature florist bouquets, each arranged and wrapped to tuck with your letter.
          </p>
          <div className="fl-premade-grid" role="group" aria-label="Pre-made bouquets">
            {FLOWER_PREMADE_BOUQUETS.map((bouquet) => {
              const active = (config.premadeId || "spring-melody") === bouquet.id;
              return (
                <button
                  key={bouquet.id}
                  type="button"
                  className={`fl-premade-card${active ? " is-active" : ""}`}
                  aria-pressed={active}
                  onClick={() =>
                    onChange({
                      mode: "premade",
                      premadeId: bouquet.id,
                    })
                  }
                >
                  {active && (
                    <span className="fl-premade-check" aria-hidden="true">
                      <Check />
                    </span>
                  )}
                  <div className="fl-premade-art">
                    <FlowersArtwork
                      config={{ mode: "premade", premadeId: bouquet.id }}
                      className="fl-premade-svg"
                    />
                  </div>
                  <span className="fl-premade-copy">
                    <span className="fl-premade-title">{bouquet.label}</span>
                    <span className="fl-premade-desc">{bouquet.subtitle}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
