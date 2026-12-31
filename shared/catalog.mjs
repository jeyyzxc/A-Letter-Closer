import { DEFAULT_PHOTOBOOTH, DEFAULT_VOICE_NOTE } from "./gifts.mjs";

// Values here are stable storage keys. Old letters keep their original finishes.
export const paperColors = {
  Cream: "#fffbf5",
  Ivory: "#f9f3e4",
  Almond: "#f2e5d5",
  Pearl: "#f8f7f4",
  Sand: "#efdfca",
  "Antique Linen": "#ede4d5",
  Rose: "#f8dfdc",
  "Dusty Rose": "#efd2d4",
  Peach: "#fde4cc",
  Butter: "#fff1cb",
  Sage: "#e3e8d9",
  "Sage Mist": "#dde6de",
  Mint: "#dcefe8",
  Sky: "#e0e9f2",
  Slate: "#e3e7ed",
  Lilac: "#eee5f5",
};
export const inks = {
  Wine: "#703d4b",
  Burgundy: "#5e1d2f",
  Black: "#262024",
  Charcoal: "#383539",
  Espresso: "#472e21",
  Sepia: "#623e26",
  Forest: "#264c42",
  Navy: "#1e3150",
  Indigo: "#2f405f",
  Plum: "#58395e",
};
export const wraps = {
  Ivory: "#efd7b6",
  Champagne: "#dfd0b4",
  Kraft: "#b58b68",
  Terracotta: "#b66b52",
  Blush: "#dda4a4",
  Claret: "#924854",
  Burgundy: "#6a2333",
  Honey: "#d7a45b",
  Fern: "#96ae94",
  Pine: "#466b60",
  Forest: "#2f4d43",
  Iris: "#b6a5cf",
  Dusk: "#7893ae",
  Midnight: "#405474",
  Navy: "#273957",
  Charcoal: "#464449",
};
export const wax = {
  Bordeaux: "#902d40",
  Gold: "#bc8231",
  Jade: "#357166",
  Plum: "#744161",
  Copper: "#b65836",
  Pearl: "#d4ac9c",
  Ink: "#304970",
  Scarlet: "#bd3930",
  Peony: "#ce6684",
  Lavender: "#9171b5",
  Celadon: "#86a688",
  Lagoon: "#218d9b",
  Azure: "#477dc0",
  Silver: "#a2a9b6",
  Onyx: "#393440",
};
export const sealDesigns = [
  "Heart",
  "Laurel",
  "Crest",
  "Rose",
  "Star",
  "Ribbon",
  "Olive",
  "Plain",
  "Crescent",
  "Sunburst",
  "Butterfly",
  "Lotus",
  "Key",
  "Letter",
  "Clover",
  "Quill",
];
export const tones = {
  Berry: "#ba5363",
  Honey: "#e3a342",
  Lilac: "#9a75ae",
  Sea: "#498b85",
  Blue: "#537aa7",
  Peach: "#db8562",
};
export const gifts = [
  "Rose",
  "Tulip",
  "Sunflower",
  "Bouquet",
  "Chocolates",
  "Teddy bear",
  "Gift box",
  "Balloons",
  "Cake",
  "Locket",
  "Music box",
  "Keepsake key",
  "Candle",
  "Tea cup",
  "Book",
  "Heart",
];
export const openings = {
  Classic: ["Classic Wax Seal", "Break the seal and lift the flap."],
  Ribbon: ["Ribbon Gift", "Untie the bow to unwrap the letter."],
  Album: ["Memory Scrapbook", "Turn a photo page to find the letter."],
  Stars: ["Starlit Unfold", "Light a constellation to unfold the page."],
  Party: ["Celebration", "Open with a soft shower of confetti."],
  Instant: ["Instant open", "Read straight away with a single tap."],
};
export const motifs = [
  "Heart",
  "Flower",
  "Moon",
  "Cake",
  "Rose",
  "Holly",
  "Crown",
  "Sparkler",
  "Cap",
  "Bow",
  "Sunflower",
  "Dove",
  "Leaf",
  "Sun",
  "Butterfly",
  "Rings",
  "Star",
  "Tulip",
  "Balloons",
  "Gift box",
  "Tea cup",
  "Book",
  "Locket",
  "Candle",
];
export const choices = {
  paper: Object.keys(paperColors),
  texture: [
    "Smooth",
    "Cotton",
    "Linen",
    "Laid",
    "Flecked",
    "Watercolor",
    "Deckle",
    "Crosshatch",
    "Ruled",
    "Grid",
  ],
  border: [
    "None",
    "Hairline",
    "Double Fine",
    "Double",
    "Framed",
    "Letterpress",
    "Botanical",
    "Dotted",
    "Air mail",
    "Scallop",
    "Filigree",
    "Gilt",
  ],
  corner: [
    "None",
    "Sprigs",
    "Laurel",
    "Scroll",
    "Bracket",
    "Fans",
    "Hearts",
    "Diamonds",
    "Stars",
    "Bows",
    "Blooms",
    "Acorn",
    "Wisteria",
    "Crescent",
    "Lace",
    "Deco",
    "Butterfly",
    "Berries",
    "Shell",
    "Lotus",
  ],
  envelope: Object.keys(wraps),
  seal: ["None", ...Object.keys(wax)],
  sealDesign: sealDesigns,
  stamp: ["None", ...motifs],
  font: [
    "Serif",
    "Editorial",
    "Formal",
    "Italic",
    "Humanist",
    "Sans",
    "Script",
    "Typewriter",
  ],
  ink: Object.keys(inks),
  opening: Object.keys(openings),
};
export const DEFAULT_OCCASION = "No occasion";

const plainStyle = {
  paper: "Cream",
  envelope: "Ivory",
  seal: "Bordeaux",
  sealDesign: "Heart",
  ink: "Wine",
  texture: "Smooth",
  border: "Hairline",
  corner: "None",
  stamp: "Heart",
  font: "Serif",
};

function set(title, spec, sealDesign = "Heart") {
  const [paper, texture, border, corner, stamp, envelope, seal, ink, font] =
    spec.split(" ");
  return {
    title,
    style: {
      paper,
      texture,
      border: border.replace("-", " "),
      corner,
      stamp: stamp.replace("-", " "),
      envelope,
      seal,
      sealDesign,
      ink,
      font,
    },
  };
}

// 8 curated common celebrated occasions, each with 5 ready-to-use letter & envelope sets (40 total).
export const collections = [
  {
    name: "Birthday",
    opening: "Party",
    stamp: "Cake",
    sets: [
      set("Buttercream Confetti", "Butter Flecked Dotted Stars Cake Blush Gold Wine Serif", "Star"),
      set("Apricot Post", "Peach Laid Air-mail Bows Balloons Honey Copper Sepia Script", "Ribbon"),
      set("Midnight Wishes", "Lilac Flecked Double Stars Gift-box Midnight Gold Indigo Italic", "Star"),
      set("Garden Party", "Mint Linen Scallop Blooms Flower Fern Jade Forest Sans", "Laurel"),
      set("Warm Candlelight", "Cream Smooth Gilt None Candle Ivory Bordeaux Black Serif", "Heart"),
    ],
  },
  {
    name: "Anniversary",
    opening: "Album",
    stamp: "Rose",
    sets: [
      set("Rose Garden", "Rose Linen Double Sprigs Rose Claret Gold Wine Serif", "Rose"),
      set("Golden Years", "Butter Laid Gilt Fans Rings Ivory Gold Sepia Script", "Laurel"),
      set("Deep Claret Linen", "Cream Linen Hairline Hearts Locket Claret Bordeaux Wine Italic", "Heart"),
      set("Champagne Keepsake", "Sand Smooth Double None Candle Honey Pearl Sepia Serif", "Plain"),
      set("Twilight Letters", "Lilac Flecked Hairline Sprigs Moon Dusk Plum Plum Typewriter", "Olive"),
    ],
  },
  {
    name: "Wedding",
    opening: "Ribbon",
    stamp: "Rings",
    sets: [
      set("Ivory Gold Foil", "Cream Linen Gilt Blooms Rings Ivory Gold Wine Serif", "Laurel"),
      set("Blush Atelier", "Rose Laid Double Bows Dove Blush Pearl Wine Italic", "Ribbon"),
      set("Something Blue", "Sky Smooth Gilt Fans Bow Dusk Pearl Indigo Script", "Crest"),
      set("Olive & Parchment", "Sage Linen Hairline Sprigs Leaf Fern Gold Forest Serif", "Olive"),
      set("Pearl Vows", "Pearl Smooth Double None Flower Ivory Bordeaux Black Italic", "Rose"),
    ],
  },
  {
    name: "Valentine’s Day",
    opening: "Ribbon",
    stamp: "Heart",
    sets: [
      set("Velvet Claret", "Rose Laid Scallop Hearts Heart Claret Bordeaux Wine Serif", "Heart"),
      set("Blush Love Note", "Peach Ruled Hairline Bows Bow Blush Copper Wine Script", "Ribbon"),
      set("Pressed Rose", "Cream Linen Double Sprigs Rose Claret Gold Wine Italic", "Rose"),
      set("Plum Serenade", "Lilac Smooth Double Hearts Locket Iris Plum Plum Serif", "Heart"),
      set("Postscript Darling", "Sand Flecked Air-mail None Tulip Kraft Bordeaux Sepia Typewriter", "Olive"),
    ],
  },
  {
    name: "Christmas",
    opening: "Ribbon",
    stamp: "Holly",
    sets: [
      set("Holly & Pine", "Mint Laid Gilt Stars Holly Pine Bordeaux Forest Serif", "Laurel"),
      set("Hearthside Claret", "Cream Linen Double Sprigs Candle Claret Gold Wine Script", "Ribbon"),
      set("Silent Night", "Sky Flecked Double Stars Star Midnight Pearl Indigo Italic", "Star"),
      set("Winter Parchment", "Sand Laid Hairline Sprigs Gift-box Kraft Bordeaux Sepia Serif", "Olive"),
      set("Snowfall Ivory", "Pearl Smooth Gilt Bows Bow Pine Gold Forest Sans", "Crest"),
    ],
  },
  {
    name: "New Year",
    opening: "Stars",
    stamp: "Sparkler",
    sets: [
      set("Midnight Sky", "Sky Flecked Gilt Fans Sparkler Midnight Gold Indigo Serif", "Star"),
      set("Champagne Toast", "Butter Smooth Gilt Diamonds Sun Honey Gold Sepia Script", "Crest"),
      set("First Light", "Peach Laid Hairline Stars Moon Ivory Copper Sepia Italic", "Star"),
      set("Silver Resolution", "Pearl Grid Double None Star Dusk Ink Black Sans", "Plain"),
      set("Gilded Eve", "Cream Linen Gilt Fans Candle Midnight Gold Black Serif", "Laurel"),
    ],
  },
  {
    name: "Graduation",
    opening: "Party",
    stamp: "Cap",
    sets: [
      set("Honors Folio", "Pearl Linen Double Fans Cap Midnight Gold Indigo Serif", "Crest"),
      set("New Chapter", "Sand Laid Hairline Diamonds Book Kraft Copper Forest Script", "Olive"),
      set("North Star", "Sky Smooth Gilt Stars Star Dusk Ink Indigo Italic", "Star"),
      set("Laurel & Pine", "Sage Linen Double Sprigs Leaf Pine Gold Forest Serif", "Laurel"),
      set("Archival Cream", "Cream Ruled Hairline None Sun Ivory Bordeaux Black Typewriter", "Plain"),
    ],
  },
  {
    name: "Debut",
    opening: "Ribbon",
    stamp: "Crown",
    sets: [
      set("Lavender Ball", "Lilac Linen Scallop Bows Crown Iris Gold Plum Serif", "Crest"),
      set("Rose Silk", "Rose Smooth Double Bows Bow Blush Pearl Wine Script", "Ribbon"),
      set("Starlit Gown", "Sky Flecked Gilt Diamonds Butterfly Midnight Gold Indigo Italic", "Star"),
      set("Champagne Waltz", "Cream Laid Gilt Blooms Flower Ivory Gold Wine Serif", "Rose"),
      set("Burgundy Soiree", "Pearl Linen Double Hearts Rose Claret Bordeaux Wine Italic", "Heart"),
    ],
  },
];

export const occasions = [DEFAULT_OCCASION, ...collections.map((c) => c.name)];
export const signStyles = [
  "None",
  "Classic",
  "Fountain",
  "Fine Nib",
  "Handwritten",
  "Casual",
  "Calligraphy",
];
export const psModes = ["scratch", "pin"];
export const signMarks = [
  "None",
  "Heart",
  "Moon",
  "Sun",
  "Star",
  "Rose",
  "Sunflower",
  "Butterfly",
  "Dove",
  "Coffee",
  "Cat",
  "Dog",
  "Bouquet",
  "Chocolate",
  "Teddy Bear",
  "Music",
  "Clover",
];
export const defaults = {
  occasion: DEFAULT_OCCASION,
  ...plainStyle,
  opening: "Classic",
  pinned: [],
  stickers: [],
  gifts: [],
  photobooth: { ...DEFAULT_PHOTOBOOTH, decorations: [], photos: [] },
  voiceNote: { ...DEFAULT_VOICE_NOTE },
  ps: "",
  psMode: "scratch",
  psPin: "",
  signText: "",
  signStyle: "None",
  signMark: "None",
  handSign: [],
};
export const styleKeys = Object.keys(choices).filter(
  (key) => key !== "opening",
);
export function selectOccasion(d, name, variant = 0) {
  const collection = collections.find((c) => c.name === name);
  if (!collection) return { occasion: DEFAULT_OCCASION };
  const chosen = collection.sets[variant] || collection.sets[0];
  const suggested = {
    ...chosen.style,
    opening: collection.opening,
  };
  return {
    occasion: collection.name,
    ...Object.fromEntries(
      Object.entries(suggested).filter(([key]) => !d.pinned.includes(key)),
    ),
  };
}
export function applyStationerySet(d, name, variant = 0) {
  const collection = collections.find((c) => c.name === name);
  if (!collection) return { occasion: DEFAULT_OCCASION };
  const chosen = collection.sets[variant] || collection.sets[0];
  const next = {
    occasion: collection.name,
    ...chosen.style,
    pinned: d.pinned.filter((k) => !styleKeys.includes(k)),
  };
  if (d.occasion !== collection.name && !d.pinned.includes("opening")) {
    next.opening = collection.opening;
  }
  return next;
}
export const customize = (d, fields) => ({
  ...fields,
  pinned: [...new Set([...d.pinned, ...Object.keys(fields)])],
});
export const limitsMB = { photo: 6, audio: 16, letter: 20, account: 80 };
