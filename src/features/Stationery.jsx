import React, { useState } from "react";
import { Check, Search, RotateCcw, ArrowRight, ArrowLeft } from "lucide-react";
import {
  collections,
  choices,
  customize,
  selectOccasion,
  paperColors,
  inks,
  wraps,
  wax,
  motifs,
  styleKeys,
} from "../../shared/catalog.mjs";
import { Art, Envelope } from "../components/Art";

function Corner({ type }) {
  const flower = {
    Sprigs: "Leaf",
    Stars: "Star",
    Hearts: "Heart",
    Bows: "Bow",
    Blooms: "Flower",
  }[type];
  if (flower) return <Art type={flower} />;
  return (
    <svg
      viewBox="0 0 60 60"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      {type === "Fans" ? (
        <>
          {[0, 15, 30, 45, 60, 75, 90].map((n) => (
            <path
              key={n}
              transform={"rotate(" + n + " 5 5)"}
              d="M5 5Q30 5 47 9Q25 15 5 5"
            />
          ))}
        </>
      ) : (
        <path d="M6 6H54L35 13L23 6L6 24L13 35L6 54ZM18 28L28 18L37 28L28 37Z" />
      )}
    </svg>
  );
}
export function Paper({ letter: d }) {
  return (
    <article
      className={[
        "paper",
        d.paper,
        d.ink,
        d.font,
        "tex-" + d.texture,
        "edge-" + d.border.replace(" ", ""),
      ].join(" ")}
      aria-label="Letter"
      style={{ "--tint": paperColors[d.paper], "--pen": inks[d.ink] }}
    >
      {d.corner !== "None" && (
        <div aria-hidden="true" className="corners">
          {[0, 1, 2, 3].map((i) => (
            <span key={i}>
              <Corner type={d.corner} />
            </span>
          ))}
        </div>
      )}
      {d.stamp !== "None" && (
        <div className="stamp" aria-label={d.stamp + " stamp"} role="img">
          <Art type={d.stamp} />
        </div>
      )}
      <div className="salutation" dir="auto">
        {d.greeting.trim() ? d.greeting : "Dear " + d.to.trim() + ","}
      </div>
      <p dir="auto">{d.message}</p>
      {d.signature && <div dir="auto">{d.signature}</div>}
      {d.sender && <div dir="auto">{d.sender}</div>}
      {!!d.stickers.length && (
        <div className="stickers">
          {d.stickers.map((s) => (
            <span key={s} role="img" aria-label={s + " sticker"}>
              <Art type={s} />
            </span>
          ))}
        </div>
      )}
    </article>
  );
}
export function StepBar({ back, backLabel, next, nextLabel, children }) {
  return (
    <div className="bar actions-row">
      {back ? (
        <button className="back" onClick={back}>
          <ArrowLeft />
          {backLabel}
        </button>
      ) : (
        <span>{children}</span>
      )}
      <button className="primary" onClick={next}>
        {nextLabel}
        <ArrowRight />
      </button>
    </div>
  );
}
export function Occasion({ d, change, next }) {
  return (
    <div className="occasions">
      <h1>Choose an occasion</h1>
      <p className="subtitle">
        Start simply or pick a collection. Your words and personal touches will
        stay yours.
      </p>
      <div className="oc-grid">
        {collections.map(({ name, sets, stamp }) => {
          const selected = d.occasion === name;
          return (
            <button
              key={name}
              aria-pressed={selected}
              className="occasion"
              onClick={() => change(selectOccasion(d, name))}
            >
              <span
                className="motif"
                style={{ backgroundColor: paperColors[sets[0].style.paper] }}
              >
                <Art type={stamp} />
              </span>
              <span>{name}</span>
              {selected && <Check />}
            </button>
          );
        })}
      </div>
      <StepBar next={next} nextLabel="Write your letter">
        {d.occasion}
      </StepBar>
    </div>
  );
}
const groups = {
  Collections: [],
  Paper: ["paper", "texture"],
  Details: ["border", "corner", "stamp", "stickers"],
  Envelope: ["envelope", "seal"],
  Lettering: ["font", "ink"],
};
const labels = {
  paper: "Paper color",
  texture: "Texture",
  border: "Border",
  corner: "Corner flourishes",
  stamp: "Postage stamp",
  stickers: "Stickers",
  envelope: "Envelope paper",
  seal: "Wax seal",
  font: "Font style",
  ink: "Ink color",
};
const palettes = { paper: paperColors, ink: inks, envelope: wraps, seal: wax };
function Sample({ field, v }) {
  const color = palettes[field]?.[v];
  if (color)
    return (
      <span
        className={"chip " + field + "-chip"}
        style={{ backgroundColor: color }}
      />
    );
  if (v === "None") return null;
  if (field === "font")
    return (
      <span className={"type-sample " + v} aria-hidden="true">
        Aa
      </span>
    );
  if (field === "texture") return <span className={"tile tex-" + v} />;
  if (field === "border")
    return <span className={"tile edge-" + v.replace(" ", "")} />;
  if (field === "corner") return <Corner type={v} />;
  return <Art type={v} />;
}
export function Stationery({ d, change, back, next }) {
  const [tab, setTab] = useState("Collections");
  const [query, setQuery] = useState("");
  const [showWrap, wrap] = useState(false);
  const collection = collections.find((c) => c.name === d.occasion);
  const search = query.trim().toLowerCase();
  const available = (key) =>
    (key === "stickers" ? motifs : choices[key]).filter(
      (v) => !search || (labels[key] + " " + v).toLowerCase().includes(search),
    );
  const fields = (search ? Object.keys(labels) : groups[tab]).filter(
    (key) => available(key).length,
  );
  const sets = search
    ? collections
        .flatMap((c) => c.sets.map((s, i) => ({ ...s, c, i })))
        .filter((s) =>
          (s.title + " " + s.c.name).toLowerCase().includes(search),
        )
    : tab === "Collections"
      ? collection.sets.map((s, i) => ({ ...s, c: collection, i }))
      : [];
  function select(field, value) {
    wrap(["seal", "envelope"].includes(field));
    if (field === "stickers") {
      change({
        stickers: d.stickers.includes(value)
          ? d.stickers.filter((s) => s !== value)
          : [...d.stickers, value],
      });
    } else change(customize(d, { [field]: value }));
  }
  function reset() {
    change({
      ...collection.sets[0].style,
      stickers: [],
      pinned: d.pinned.filter((k) => !styleKeys.includes(k)),
    });
    wrap(false);
  }
  return (
    <>
      <h1>Personalize your letter</h1>
      <div className="studio">
        <div className="live">
          {showWrap ? (
            <div className="env-view">
              <Envelope d={d} />
            </div>
          ) : (
            <Paper letter={d} />
          )}
          <button className="text-link" onClick={() => wrap(!showWrap)}>
            {showWrap ? "Show letter" : "Show envelope"}
          </button>
        </div>
        <div className="catalog">
          <div className="catalog-head">
            <strong>{d.occasion}</strong>
            <button className="text-link" onClick={reset}>
              <RotateCcw />
              Reset stationery
            </button>
          </div>
          <label className="search">
            <Search />
            <input
              type="search"
              placeholder="Search the catalog"
              aria-label="Search the catalog"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <div className="tabs" role="group" aria-label="Stationery categories">
            {Object.keys(groups).map((k) => (
              <button
                key={k}
                aria-pressed={!search && tab === k}
                onClick={() => {
                  setTab(k);
                  setQuery("");
                  wrap(k === "Envelope");
                }}
              >
                {k}
              </button>
            ))}
          </div>
          <div className="catalog-body">
            {sets.length > 0 && (
              <div className="sets">
                <p>
                  Coordinated sets keep any handpicked details. Reset stationery
                  to use the full set.
                </p>
                {sets.map(({ title, style, c, i }) => (
                  <button
                    key={title}
                    aria-pressed={
                      c.name === d.occasion &&
                      styleKeys.every((k) => style[k] === d[k])
                    }
                    onClick={() => {
                      const values = selectOccasion(d, c.name, i);
                      if (d.occasion === c.name) delete values.opening;
                      change(values);
                      wrap(false);
                    }}
                  >
                    <span className="swatch-set">
                      <Envelope d={style} />
                      <Art type={style.stamp} />
                    </span>
                    <span>
                      {title}
                      <small>
                        {search ? c.name + " · " : ""}
                        {style.paper} · {style.texture} · {style.font}
                      </small>
                    </span>
                  </button>
                ))}
              </div>
            )}
            {fields.map((k) => (
              <fieldset key={k} className="picks">
                <legend>
                  {labels[k]}{" "}
                  {k === "stickers" && "(" + d.stickers.length + "/3)"}
                </legend>
                <div className="pick-grid">
                  {available(k).map((v) => {
                    const multi = k === "stickers",
                      selected = multi ? d.stickers.includes(v) : d[k] === v;
                    return (
                      <button
                        key={v}
                        aria-pressed={selected}
                        disabled={multi && !selected && d.stickers.length >= 3}
                        onClick={() => select(k, v)}
                      >
                        <Sample field={k} v={v} />
                        {v}
                      </button>
                    );
                  })}
                </div>
                {k === "stickers" && !!d.stickers.length && (
                  <button
                    className="text-link"
                    onClick={() => change({ stickers: [] })}
                  >
                    Clear stickers
                  </button>
                )}
              </fieldset>
            ))}
            {!fields.length && !sets.length && (
              <p role="status">No match. Try a color, motif or occasion.</p>
            )}
          </div>
        </div>
      </div>
      <StepBar
        back={back}
        backLabel="Edit letter"
        next={next}
        nextLabel="Gifts & media"
      />
    </>
  );
}
