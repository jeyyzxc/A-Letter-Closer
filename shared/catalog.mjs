import {
  DEFAULT_GIFT_BOX,
  DEFAULT_PHOTOBOOTH,
  DEFAULT_QR_CARD,
  DEFAULT_VOICE_NOTE,
} from "./gifts.mjs";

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
export const openingCategories = [
  { value: "all", label: "All" },
  { value: "nature", label: "Magical & Nature" },
  { value: "celebration", label: "Celebration" },
  { value: "romantic", label: "Romantic" },
  { value: "classic", label: "Classic Stationery" },
];

export const openingMeta = [
  {
    id: "Butterflies",
    name: "Moonlight Glowing Butterflies",
    subtitle: "Sapphire & cyan butterflies fluttering through velvet twilight stardust.",
    category: "nature",
    prompt: "Tap to unseal & open",
    tone: "dark",
    duration: 2150,
  },
  {
    id: "Sakura",
    name: "Dancing Sakura Petal Heart",
    subtitle: "Swirling cherry blossoms gathering into a luminous floating heart.",
    category: "romantic",
    prompt: "Tap to unseal & open",
    tone: "rose",
    duration: 2250,
  },
  {
    id: "RosePetals",
    name: "Rose Petal Cascade",
    subtitle: "Layered crimson, blush, and ivory rose petals tumbling across candlelight bokeh.",
    category: "romantic",
    prompt: "Tap to unseal & open",
    tone: "rose",
    duration: 2200,
  },
  {
    id: "Fireworks",
    name: "Festive Fireworks",
    subtitle: "Sparkling rockets bursting into gold, rose, and sky-blue fireworks.",
    category: "celebration",
    prompt: "Tap to unseal & open",
    tone: "dark",
    duration: 2150,
  },
  {
    id: "PastelConfetti",
    name: "Pastel Ribbon & Confetti Shower",
    subtitle: "Lively pastel silk streamers, foil confetti squares, and delicate curls raining down.",
    category: "celebration",
    prompt: "Tap to unseal & open",
    tone: "warm",
    duration: 2100,
  },
  {
    id: "SoapBubbles",
    name: "Floating Soap Bubbles & Prisms",
    subtitle: "Iridescent pastel rainbow bubbles drifting upward and popping into soft prismatic sparkles.",
    category: "celebration",
    prompt: "Tap to unseal & open",
    tone: "warm",
    duration: 2100,
  },
  {
    id: "Fireflies",
    name: "Enchanted Firefly Meadow",
    subtitle: "Warm golden-emerald fireflies pulsing organically above twilight botanical silhouettes.",
    category: "nature",
    prompt: "Tap to unseal & open",
    tone: "dark",
    duration: 2150,
  },
  {
    id: "OceanPearl",
    name: "Ocean Sunbeams & Pearl Shimmer",
    subtitle: "Luminous aqua-and-champagne water caustics with rising iridescent pearl bubbles.",
    category: "nature",
    prompt: "Tap to unseal & open",
    tone: "frost",
    duration: 2150,
  },
  {
    id: "CosmicStardust",
    name: "Cosmic Golden Stardust",
    subtitle: "Swirling champagne-gold constellation lines and starlight dust spiraling gently outward.",
    category: "romantic",
    prompt: "Tap to unseal & open",
    tone: "dark",
    duration: 2200,
  },
  {
    id: "Autumn",
    name: "Crimson Autumn & Golden Ginkgo",
    subtitle: "Crimson maple and golden ginkgo leaves drifting through warm bokeh.",
    category: "nature",
    prompt: "Tap to unseal & open",
    tone: "amber",
    duration: 2100,
  },
  {
    id: "Snow",
    name: "Shimmering Snow & Ice Crystals",
    subtitle: "Glowing snowflakes and frost glints swirling in winter twilight.",
    category: "nature",
    prompt: "Tap to unseal & open",
    tone: "frost",
    duration: 2100,
  },
  {
    id: "Aurora",
    name: "Starry Night Aurora Comet",
    subtitle: "Flowing emerald and rose aurora ribbons unveiled by a bright comet.",
    category: "nature",
    prompt: "Tap to unseal & open",
    tone: "dark",
    duration: 2200,
  },
  {
    id: "Lanterns",
    name: "Golden Sky Lanterns",
    subtitle: "Warm paper lanterns drifting upward with floating golden embers.",
    category: "celebration",
    prompt: "Tap to unseal & open",
    tone: "dark",
    duration: 2150,
  },
  {
    id: "Wildflowers",
    name: "Sunlit Wildflower Breeze",
    subtitle: "Pastel petals and golden sunbeams sweeping gently across the page.",
    category: "celebration",
    prompt: "Tap to unseal & open",
    tone: "warm",
    duration: 2050,
  },
  {
    id: "Classic",
    name: "Classic Wax Seal & Silk Ribbon",
    subtitle: "Delicate silk ribbon untie, embossed wax seal glint, and warm gold-leaf shimmer.",
    category: "classic",
    prompt: "Tap to unseal & open",
    tone: "parchment",
    duration: 1950,
  },
  {
    id: "Instant",
    name: "Instant Reveal",
    subtitle: "Graceful editorial fade-in straight to your letter with zero delay.",
    category: "classic",
    prompt: "Open letter",
    tone: "parchment",
    duration: 0,
  },
];

export const openingMetaMap = Object.fromEntries(
  openingMeta.map((o) => [o.id, o]),
);

export const openings = Object.fromEntries(
  openingMeta.map((o) => [o.id, [o.name, o.subtitle]]),
);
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
    opening: "Fireworks",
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
    opening: "Butterflies",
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
    opening: "Classic",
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
    opening: "Sakura",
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
    opening: "Snow",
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
    opening: "Aurora",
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
    opening: "Lanterns",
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
    opening: "Wildflowers",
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
  giftBox: {
    ...DEFAULT_GIFT_BOX,
    decorations: [...DEFAULT_GIFT_BOX.decorations],
  },
  photobooth: { ...DEFAULT_PHOTOBOOTH, decorations: [], photos: [] },
  voiceNote: { ...DEFAULT_VOICE_NOTE },
  qrCard: { ...DEFAULT_QR_CARD },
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
