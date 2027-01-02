/**
 * Unified, extensible schemas, catalogs, defaults, legacy adapters, and validators for:
 * - 9 Interactive Keepsake Gift Studios (Batch 1 full customizers: Flowers, Chocolates, Balloons, Cake)
 * - Photobooth Strip Studio (1 | 2 | 3 | 4 | 8 layouts)
 * - 2-Minute Voice Note Studio (capped at 120s)
 *
 * @typedef {"flowers"|"chocolates"|"musicBox"|"balloons"|"cake"|"teddyBear"|"book"|"necklace"|"drawing"} GiftStudioType
 *
 * @typedef {Object} FlowersConfig
 * @property {"single"|"petite"|"classic"|"full"} size
 * @property {Array<"rose"|"tulip"|"sunflower"|"lily"|"peony"|"babys-breath">} varieties
 * @property {"burgundy"|"blush"|"cream"|"sunlit"} palette
 * @property {"kraft"|"blush"|"ivory"|"sage"|"burgundy"|"frost"} wrap
 * @property {"round"|"cascading"|"minimal"} layout
 *
 * @typedef {Object} ChocolatesConfig
 * @property {"gold-truffles"|"red-wafer"|"purple-milk"|"brown-silver"|"praline-box"} style
 * @property {boolean} hasRibbon
 * @property {"burgundy"|"gold"|"blush"|"ivory"|"forest"} ribbonColor
 *
 * @typedef {Object} MusicBoxConfig
 * @property {"walnut"|"ivory-porcelain"|"brass-filigree"|"frosted-crystal"|"midnight-enamel"} design
 * @property {"happy-birthday"|"canon-in-d"|"clair-de-lune"|"auld-lang-syne"|"spring-waltz"} melody
 *
 * @typedef {Object} BalloonsConfig
 * @property {1|2|3|4|5} count
 * @property {"latex"|"metallic"|"heart"|"star"|"confetti"|"sea-sponge"|"goggle-pal"|"ribbon-kitten"|"floppy-pup"|"classic-ears"} style
 * @property {"blush-gold"|"ivory-wine"|"sky-cream"|"sage-peach"|"champagne-pearl"} palette
 * @property {string} customName
 *
 * @typedef {Object} CakeConfig
 * @property {"bento"|"lambeth"|"two-tier"|"rustic"} style
 * @property {"vanilla-cream"|"chocolate-ganache"|"strawberry-shortcake"|"matcha-cream"|"red-velvet"|"ube-cream"} flavor
 * @property {string} inscription
 * @property {Array<"strawberries"|"macarons"|"rosettes"|"gold-leaf"|"sprinkles"|"pearls">} toppings
 * @property {1|3|5} candles
 * @property {"striped"|"gold"} candleStyle
 *
 * @typedef {Object} TeddyBearConfig
 * @property {"honey-bear"|"cocoa-bear"|"knit-bear"|"forest-spirit"|"thunder-pal"|"cloud-pup"|"calico-cat"|"sleepy-bunny"} companion
 * @property {"bow"|"heart"|"envelope"|"none"} accent
 * @property {"burgundy"|"blush"|"gold"|"sage"|"sky"} accentColor
 *
 * @typedef {Object} BookConfig
 * @property {"linen"|"leather"|"pressed-flower"|"gilt-pocket"} binding
 * @property {"claret"|"parchment"|"forest"|"midnight"|"espresso"|"rose"} coverColor
 * @property {"blank"|"ruled"|"dot-grid"} paperStyle
 * @property {string} hiddenQuote
 * @property {string} author
 *
 * @typedef {Object} NecklaceConfig
 * @property {"warm-gold"|"rose-gold"|"sterling"} metal
 * @property {"heart"|"circle"|"teardrop"|"oval"|"clover"} pendant
 * @property {string|null} photoKey
 * @property {number} cropX
 * @property {number} cropY
 * @property {number} cropZoom
 *
 * @typedef {Object} DrawingConfig
 * @property {"ivory"|"cream"|"blush"|"sage"} paper
 * @property {string} ink
 * @property {string|null} imageKey
 * @property {Array<Array<[number, number]>>} strokes
 *
 * @typedef {Object} GiftEntry
 * @property {string} id
 * @property {GiftStudioType} type
 * @property {string} note
 * @property {FlowersConfig|ChocolatesConfig|MusicBoxConfig|BalloonsConfig|CakeConfig|TeddyBearConfig|BookConfig|NecklaceConfig|DrawingConfig} config
 *
 * @typedef {Object} PhotoboothConfig
 * @property {1|2|3|4|8} layout
 * @property {"strip"|"grid"} gridMode
 * @property {"ivory"|"cream"|"charcoal"|"rose"|"sage"|"butter"|"film-dark"|"burgundy"} frameColor
 * @property {string[]} decorations
 * @property {string} caption
 * @property {boolean} dateStamp
 * @property {string} dateText
 * @property {string[]} photos
 * @property {Record<string, {x: number, y: number}>} framing
 *
 * @typedef {Object} VoiceNoteConfig
 * @property {string|null} blobId
 * @property {string|null} audioUrl
 * @property {number} durationSeconds
 * @property {string|null} mimeType
 */

export const MAX_GIFTS = 3;
export const MAX_PHOTOBOOTH_PHOTOS = 8;
export const MAX_VOICE_NOTE_SECONDS = 120;
export const MAX_BALLOON_TEXT = 32;
export const MAX_CAKE_INSCRIPTION = 36;
export const MAX_BOOK_QUOTE = 240;
export const MAX_BOOK_AUTHOR = 60;
export const MAX_LOCKET_ENGRAVING = 24;

export const GIFT_STUDIOS = [
  {
    type: "flowers",
    label: "Flowers",
    tagline: "Botanical stems & wrapped bouquet",
    idleMotion: "sway",
  },
  {
    type: "chocolates",
    label: "Chocolates",
    tagline: "Foil-wrapped confections & praline box",
    idleMotion: "shimmer",
  },
  {
    type: "musicBox",
    label: "Music Box",
    tagline: "Collectible music box with melody",
    idleMotion: "breathe",
  },
  {
    type: "balloons",
    label: "Balloons",
    tagline: "Glossy & foil balloons with custom text",
    idleMotion: "float",
  },
  {
    type: "cake",
    label: "Cake",
    tagline: "Custom-iced cake with blow-out candles",
    idleMotion: "flame",
  },
  {
    type: "teddyBear",
    label: "Teddy Bear",
    tagline: "Plush companion with soft ribbon",
    idleMotion: "nod",
  },
  {
    type: "book",
    label: "Book",
    tagline: "Keepsake notebook with hidden quote",
    idleMotion: "breathe",
  },
  {
    type: "necklace",
    label: "Photo Locket",
    tagline: "Hinged locket with photo & engraving",
    idleMotion: "shimmer",
  },
  {
    type: "drawing",
    label: "Drawing",
    tagline: "Personal hand-drawn sketch",
    idleMotion: "poise",
  },
];

export const GIFT_STUDIO_TYPES = GIFT_STUDIOS.map((s) => s.type);

export const GIFT_STUDIO_MAP = Object.fromEntries(
  GIFT_STUDIOS.map((s) => [s.type, s]),
);

/* =========================================================
   Batch 1 Curated Option Catalogs (Zero Trademarked Names)
   ========================================================= */

export const MAX_FLOWER_STEMS = 8;

export const FLOWER_CATEGORIES = [
  { value: "all", label: "All" },
  { value: "roses", label: "Roses" },
  { value: "focal", label: "Focal Blooms" },
  { value: "delicate", label: "Delicate & Fillers" },
  { value: "foliage", label: "Foliage & Branches" },
];

/**
 * Asset-ready upright botanical stem registry.
 * Each entry supports an optional `imageSrc` (transparent PNG drop-in)
 * while falling back to our detailed layered upright SVG renderer.
 */
export const FLOWER_STEM_CATALOG = [
  // Roses (10 curated colorways)
  { id: "velvet-red-rose", label: "Velvet Red Rose", category: "roses", swatch: "#9f2238", role: "focal", height: 1.0, imageSrc: null },
  { id: "pure-white-rose", label: "Pure White Rose", category: "roses", swatch: "#f6f1e9", role: "focal", height: 1.0, imageSrc: null },
  { id: "soft-pink-rose", label: "Soft Pink Rose", category: "roses", swatch: "#efaec0", role: "focal", height: 1.0, imageSrc: null },
  { id: "dusty-rose", label: "Dusty Rose", category: "roses", swatch: "#c88692", role: "focal", height: 1.0, imageSrc: null },
  { id: "magenta-rose", label: "Magenta Rose", category: "roses", swatch: "#c43072", role: "focal", height: 1.0, imageSrc: null },
  { id: "royal-blue-rose", label: "Royal Blue Rose", category: "roses", swatch: "#3d69b8", role: "focal", height: 1.0, imageSrc: null },
  { id: "sunny-yellow-rose", label: "Sunny Yellow Rose", category: "roses", swatch: "#ebb83d", role: "focal", height: 1.0, imageSrc: null },
  { id: "sunset-peach-rose", label: "Sunset Peach Rose", category: "roses", swatch: "#ee9a78", role: "focal", height: 1.0, imageSrc: null },
  { id: "lavender-rose", label: "Mystic Lavender Rose", category: "roses", swatch: "#a789cb", role: "focal", height: 1.0, imageSrc: null },
  { id: "midnight-black-rose", label: "Midnight Black Rose", category: "roses", swatch: "#3a2531", role: "focal", height: 1.0, imageSrc: null },

  // Focal Blooms (15 iconic blossoms)
  { id: "blush-peony", label: "Blush Peony", category: "focal", swatch: "#eca9b8", role: "focal", height: 0.98, imageSrc: null },
  { id: "pink-tulip", label: "Pink Tulip", category: "focal", swatch: "#e78ea4", role: "mid", height: 1.04, imageSrc: null },
  { id: "blue-tulip", label: "Blue Tulip", category: "focal", swatch: "#6d9bd6", role: "mid", height: 1.04, imageSrc: null },
  { id: "stargazer-lily", label: "Stargazer Lily", category: "focal", swatch: "#df6893", role: "tall", height: 1.12, imageSrc: null },
  { id: "golden-lily", label: "Golden Sunlight Lily", category: "focal", swatch: "#eab43a", role: "tall", height: 1.12, imageSrc: null },
  { id: "white-calla-lily", label: "White Calla Lily", category: "focal", swatch: "#f5efe6", role: "tall", height: 1.1, imageSrc: null },
  { id: "blush-carnation", label: "Blush Carnation", category: "focal", swatch: "#e28ea2", role: "focal", height: 0.96, imageSrc: null },
  { id: "coral-gerbera", label: "Coral Gerbera", category: "focal", swatch: "#eb7c68", role: "focal", height: 1.0, imageSrc: null },
  { id: "blue-hydrangea", label: "Blue Hydrangea", category: "focal", swatch: "#8cb7e3", role: "mid", height: 0.95, imageSrc: null },
  { id: "bright-sunflower", label: "Bright Sunflower", category: "focal", swatch: "#e6a825", role: "focal", height: 1.04, imageSrc: null },
  { id: "royal-dahlia", label: "Royal Dahlia", category: "focal", swatch: "#9f3658", role: "focal", height: 0.98, imageSrc: null },
  { id: "red-spider-lily", label: "Red Spider Lily", category: "focal", swatch: "#cc3340", role: "tall", height: 1.1, imageSrc: null },
  { id: "violet-balloon-flower", label: "Violet Balloon Flower", category: "focal", swatch: "#836bc2", role: "mid", height: 1.04, imageSrc: null },
  { id: "blue-orchid", label: "Azure Blue Orchid", category: "focal", swatch: "#5a91d6", role: "tall", height: 1.15, imageSrc: null },
  { id: "golden-orchid", label: "Golden Orchid", category: "focal", swatch: "#e7b944", role: "tall", height: 1.14, imageSrc: null },

  // Delicate & Fillers (9 airy stems)
  { id: "babys-breath", label: "Ivory Baby’s Breath", category: "delicate", swatch: "#fbf8f2", role: "back", height: 1.12, imageSrc: null },
  { id: "blue-babys-breath", label: "Sky Baby’s Breath", category: "delicate", swatch: "#b9d7f4", role: "back", height: 1.12, imageSrc: null },
  { id: "lily-of-the-valley", label: "Lily of the Valley", category: "delicate", swatch: "#f5f3ec", role: "back", height: 1.06, imageSrc: null },
  { id: "white-daisy", label: "White Daisy", category: "delicate", swatch: "#fffdf6", role: "mid", height: 1.02, imageSrc: null },
  { id: "french-lavender", label: "French Lavender", category: "delicate", swatch: "#987bc7", role: "back", height: 1.14, imageSrc: null },
  { id: "sky-delphinium", label: "Sky Delphinium", category: "delicate", swatch: "#87b4e4", role: "back", height: 1.16, imageSrc: null },
  { id: "forget-me-not", label: "Forget Me Not", category: "delicate", swatch: "#7eaee4", role: "back", height: 1.06, imageSrc: null },
  { id: "sweet-pea", label: "Blush & Violet Sweet Pea", category: "delicate", swatch: "#d49cc4", role: "back", height: 1.1, imageSrc: null },
  { id: "sakura-branch", label: "Sakura Blossom Branch", category: "delicate", swatch: "#f4bac8", role: "back", height: 1.16, imageSrc: null },

  // Foliage & Branches (5 botanical accents)
  { id: "silver-eucalyptus", label: "Silver Eucalyptus", category: "foliage", swatch: "#8ba79c", role: "back", height: 1.14, imageSrc: null },
  { id: "blush-eucalyptus", label: "Blush Eucalyptus", category: "foliage", swatch: "#c2929b", role: "back", height: 1.14, imageSrc: null },
  { id: "autumn-maple", label: "Autumn Maple Branch", category: "foliage", swatch: "#c9623b", role: "back", height: 1.14, imageSrc: null },
  { id: "ginkgo-sprig", label: "Ginkgo Biloba Sprig", category: "foliage", swatch: "#d8b44c", role: "back", height: 1.12, imageSrc: null },
  { id: "dusty-miller", label: "Dusty Miller Greenery", category: "foliage", swatch: "#b5c2bc", role: "back", height: 1.08, imageSrc: null },
];

export const FLOWER_STEM_MAP = Object.fromEntries(
  FLOWER_STEM_CATALOG.map((s) => [s.id, s]),
);

export const FLOWER_STEM_IDS = FLOWER_STEM_CATALOG.map((s) => s.id);

export const FLOWER_WRAP_STYLES = [
  { value: "frosted", label: "Frosted Translucent" },
  { value: "linen", label: "Soft Linen" },
  { value: "kraft", label: "Kraft Paper" },
  { value: "organza", label: "Ruffled Organza" },
  { value: "satin", label: "Silky Satin" },
];

/** Dedicated florist wrap silhouettes shown exclusively for small 1, 2, or 3-stem bouquets */
export const FLOWER_PETITE_WRAPS = [
  { value: "clutch", label: "Diagonal Clutch" },
  { value: "sleeve", label: "Cellophane Sleeve" },
  { value: "cone", label: "Mini Paper Cone" },
  { value: "pouch", label: "Organza Pouch" },
  { value: "none", label: "Ribbon-Tied Only" },
];

export const FLOWER_WRAP_COLORS = [
  { value: "ivory", label: "Ivory", swatch: "#f6efe3" },
  { value: "blush", label: "Blush Pink", swatch: "#f2d3da" },
  { value: "lavender", label: "Lavender Mist", swatch: "#ded4ed" },
  { value: "sky", label: "Sky Blue", swatch: "#cfe2f4" },
  { value: "sage", label: "Sage", swatch: "#cfdccc" },
  { value: "champagne", label: "Champagne", swatch: "#efe0c6" },
  { value: "kraft", label: "Warm Kraft", swatch: "#cfa982" },
  { value: "burgundy", label: "Deep Burgundy", swatch: "#6d2438" },
];

export const FLOWER_RIBBON_COLORS = [
  { value: "burgundy", label: "Burgundy", swatch: "#7c263b" },
  { value: "blush", label: "Blush", swatch: "#df94a4" },
  { value: "ivory", label: "Ivory Silk", swatch: "#f3eadb" },
  { value: "champagne", label: "Champagne", swatch: "#d4b27e" },
  { value: "lavender", label: "Lavender", swatch: "#9f88c2" },
  { value: "sky", label: "Sky Blue", swatch: "#7ca6d1" },
  { value: "sage", label: "Sage", swatch: "#7d967c" },
  { value: "twine", label: "Natural Twine", swatch: "#b28d66" },
  { value: "espresso", label: "Espresso", swatch: "#4d2f2b" },
];

/**
 * 10 Signature Pre-made Luxury Bouquets (Asset-ready registry with optional `imageSrc`).
 */
export const FLOWER_PREMADE_BOUQUETS = [
  {
    id: "spring-melody",
    label: "Spring Melody",
    subtitle: "Stargazer lily, blush tulips & baby’s breath in iridescent frosted wrap",
    silhouette: "frosted-iridescent",
    wrapStyle: "frosted",
    wrapColor: "ivory",
    ribbonColor: "blush",
    imageSrc: null,
    stems: [
      { id: "pm_1", stemId: "babys-breath", tilt: -6, layer: 0 },
      { id: "pm_2", stemId: "silver-eucalyptus", tilt: 5, layer: 0 },
      { id: "pm_3", stemId: "pink-tulip", tilt: -8, layer: 1 },
      { id: "pm_4", stemId: "pink-tulip", tilt: 8, layer: 1 },
      { id: "pm_5", stemId: "babys-breath", tilt: 6, layer: 1 },
      { id: "pm_6", stemId: "stargazer-lily", tilt: 0, layer: 3 },
      { id: "pm_7", stemId: "soft-pink-rose", tilt: -4, layer: 2 },
    ],
  },
  {
    id: "sunset-glow",
    label: "Sunset Glow",
    subtitle: "Peach & coral roses with lilac blooms in sheer lavender pleated wrap",
    silhouette: "sheer-pleated",
    wrapStyle: "frosted",
    wrapColor: "lavender",
    ribbonColor: "twine",
    imageSrc: null,
    stems: [
      { id: "pm_1", stemId: "french-lavender", tilt: -6, layer: 0 },
      { id: "pm_2", stemId: "sweet-pea", tilt: 6, layer: 0 },
      { id: "pm_3", stemId: "sunset-peach-rose", tilt: -7, layer: 1 },
      { id: "pm_4", stemId: "coral-gerbera", tilt: 5, layer: 1 },
      { id: "pm_5", stemId: "lavender-rose", tilt: 9, layer: 2 },
      { id: "pm_6", stemId: "sunset-peach-rose", tilt: 0, layer: 3 },
      { id: "pm_7", stemId: "blush-carnation", tilt: -4, layer: 2 },
    ],
  },
  {
    id: "pastel-cloud",
    label: "Pastel Cloud Baby’s Breath",
    subtitle: "Fluffy sky-blue & ivory gypsophila cloud in woven pastel wrap",
    silhouette: "pastel-cloud",
    wrapStyle: "linen",
    wrapColor: "sky",
    ribbonColor: "sky",
    imageSrc: null,
    stems: [
      { id: "pm_1", stemId: "blue-babys-breath", tilt: -10, layer: 0 },
      { id: "pm_2", stemId: "babys-breath", tilt: -4, layer: 0 },
      { id: "pm_3", stemId: "blue-babys-breath", tilt: 4, layer: 1 },
      { id: "pm_4", stemId: "babys-breath", tilt: 10, layer: 1 },
      { id: "pm_5", stemId: "blue-babys-breath", tilt: -2, layer: 2 },
      { id: "pm_6", stemId: "babys-breath", tilt: 2, layer: 2 },
      { id: "pm_7", stemId: "forget-me-not", tilt: 0, layer: 3 },
    ],
  },
  {
    id: "rose-quartz-wings",
    label: "Rose Quartz Fairy Wings",
    subtitle: "Blush peony & soft roses framed by winged translucent pink organza",
    silhouette: "fairy-wings",
    wrapStyle: "organza",
    wrapColor: "blush",
    ribbonColor: "blush",
    imageSrc: null,
    stems: [
      { id: "pm_1", stemId: "babys-breath", tilt: -7, layer: 0 },
      { id: "pm_2", stemId: "blush-eucalyptus", tilt: 7, layer: 0 },
      { id: "pm_3", stemId: "soft-pink-rose", tilt: -8, layer: 1 },
      { id: "pm_4", stemId: "dusty-rose", tilt: 8, layer: 1 },
      { id: "pm_5", stemId: "soft-pink-rose", tilt: -3, layer: 2 },
      { id: "pm_6", stemId: "blush-peony", tilt: 0, layer: 3 },
      { id: "pm_7", stemId: "blush-carnation", tilt: 4, layer: 2 },
    ],
  },
  {
    id: "sapphire-wings",
    label: "Sapphire Fairy Wings",
    subtitle: "Royal blue & white roses framed by shimmering ice-blue winged wrap",
    silhouette: "fairy-wings",
    wrapStyle: "organza",
    wrapColor: "sky",
    ribbonColor: "sky",
    imageSrc: null,
    stems: [
      { id: "pm_1", stemId: "sky-delphinium", tilt: -7, layer: 0 },
      { id: "pm_2", stemId: "babys-breath", tilt: 7, layer: 0 },
      { id: "pm_3", stemId: "royal-blue-rose", tilt: -8, layer: 1 },
      { id: "pm_4", stemId: "pure-white-rose", tilt: 8, layer: 1 },
      { id: "pm_5", stemId: "pure-white-rose", tilt: -3, layer: 2 },
      { id: "pm_6", stemId: "royal-blue-rose", tilt: 0, layer: 3 },
      { id: "pm_7", stemId: "blue-hydrangea", tilt: 4, layer: 2 },
    ],
  },
  {
    id: "princess-pink-dome",
    label: "Princess Pink Pearl Dome",
    subtitle: "Pastel pink rose dome in ruffled organza pleats & draped pearls",
    silhouette: "princess-pearl-dome",
    wrapStyle: "organza",
    wrapColor: "blush",
    ribbonColor: "blush",
    imageSrc: null,
    stems: [
      { id: "pm_1", stemId: "soft-pink-rose", tilt: -10, layer: 1 },
      { id: "pm_2", stemId: "soft-pink-rose", tilt: 10, layer: 1 },
      { id: "pm_3", stemId: "blush-peony", tilt: -5, layer: 2 },
      { id: "pm_4", stemId: "soft-pink-rose", tilt: 5, layer: 2 },
      { id: "pm_5", stemId: "soft-pink-rose", tilt: -2, layer: 3 },
      { id: "pm_6", stemId: "soft-pink-rose", tilt: 2, layer: 3 },
      { id: "pm_7", stemId: "blush-peony", tilt: 0, layer: 4 },
    ],
  },
  {
    id: "eternal-crimson-dome",
    label: "Eternal Crimson Rose Dome",
    subtitle: "Lush dome of deep crimson roses set in a matte dark florist bowl",
    silhouette: "crimson-hatbox-dome",
    wrapStyle: "satin",
    wrapColor: "burgundy",
    ribbonColor: "burgundy",
    imageSrc: null,
    stems: [
      { id: "pm_1", stemId: "silver-eucalyptus", tilt: -12, layer: 0 },
      { id: "pm_2", stemId: "silver-eucalyptus", tilt: 12, layer: 0 },
      { id: "pm_3", stemId: "velvet-red-rose", tilt: -9, layer: 1 },
      { id: "pm_4", stemId: "velvet-red-rose", tilt: 9, layer: 1 },
      { id: "pm_5", stemId: "velvet-red-rose", tilt: -4, layer: 2 },
      { id: "pm_6", stemId: "velvet-red-rose", tilt: 4, layer: 2 },
      { id: "pm_7", stemId: "velvet-red-rose", tilt: 0, layer: 3 },
      { id: "pm_8", stemId: "velvet-red-rose", tilt: 1, layer: 4 },
    ],
  },
  {
    id: "golden-sunlight-cascade",
    label: "Golden Sunlight Cascade",
    subtitle: "Hand-tied golden lilies, violet blooms & silver foliage with satin tails",
    silhouette: "hand-tied-cascade",
    wrapStyle: "satin",
    wrapColor: "champagne",
    ribbonColor: "champagne",
    imageSrc: null,
    stems: [
      { id: "pm_1", stemId: "silver-eucalyptus", tilt: -10, layer: 0 },
      { id: "pm_2", stemId: "babys-breath", tilt: 10, layer: 0 },
      { id: "pm_3", stemId: "violet-balloon-flower", tilt: -8, layer: 1 },
      { id: "pm_4", stemId: "french-lavender", tilt: 8, layer: 1 },
      { id: "pm_5", stemId: "golden-lily", tilt: -4, layer: 2 },
      { id: "pm_6", stemId: "golden-lily", tilt: 4, layer: 2 },
      { id: "pm_7", stemId: "sunny-yellow-rose", tilt: 0, layer: 3 },
    ],
  },
  {
    id: "sakura-silky-dream",
    label: "Sakura Silky Dream",
    subtitle: "Wide-fanned cherry blossom branches draped in glossy blush silk",
    silhouette: "silky-draped",
    wrapStyle: "satin",
    wrapColor: "blush",
    ribbonColor: "blush",
    imageSrc: null,
    stems: [
      { id: "pm_1", stemId: "sakura-branch", tilt: -12, layer: 0 },
      { id: "pm_2", stemId: "sakura-branch", tilt: 12, layer: 0 },
      { id: "pm_3", stemId: "sakura-branch", tilt: -6, layer: 1 },
      { id: "pm_4", stemId: "sakura-branch", tilt: 6, layer: 1 },
      { id: "pm_5", stemId: "soft-pink-rose", tilt: -3, layer: 2 },
      { id: "pm_6", stemId: "sakura-branch", tilt: 0, layer: 3 },
      { id: "pm_7", stemId: "babys-breath", tilt: 4, layer: 2 },
    ],
  },
  {
    id: "azure-royal-orchid",
    label: "Azure Royal Orchid",
    subtitle: "Tall arching blue orchids in crisp geometric folded sky-blue wrap",
    silhouette: "geometric-orchid",
    wrapStyle: "linen",
    wrapColor: "sky",
    ribbonColor: "sky",
    imageSrc: null,
    stems: [
      { id: "pm_1", stemId: "silver-eucalyptus", tilt: -8, layer: 0 },
      { id: "pm_2", stemId: "dusty-miller", tilt: 8, layer: 0 },
      { id: "pm_3", stemId: "blue-orchid", tilt: -7, layer: 1 },
      { id: "pm_4", stemId: "blue-orchid", tilt: 7, layer: 1 },
      { id: "pm_5", stemId: "blue-orchid", tilt: 0, layer: 2 },
      { id: "pm_6", stemId: "white-calla-lily", tilt: -3, layer: 3 },
    ],
  },
];

export const FLOWER_PREMADE_MAP = Object.fromEntries(
  FLOWER_PREMADE_BOUQUETS.map((b) => [b.id, b]),
);

export const FLOWER_PREMADE_IDS = FLOWER_PREMADE_BOUQUETS.map((b) => b.id);

export function createFlowerStemId() {
  return `st_${Math.random().toString(36).slice(2, 8)}`;
}

export const CHOCOLATE_STYLES = [
  {
    value: "gold-truffles",
    label: "Gold Foil Hazelnut Truffles",
    short: "Gold Foil Truffles",
    swatch: "#e2b24f",
  },
  {
    value: "red-wafer",
    label: "Crimson Crispy Wafer Bar",
    short: "Crimson Wafer Bar",
    swatch: "#b82433",
  },
  {
    value: "purple-milk",
    label: "Royal-Purple Milk Bar",
    short: "Royal-Purple Bar",
    swatch: "#592b82",
  },
  {
    value: "brown-silver",
    label: "Classic Cocoa & Silver Bar",
    short: "Cocoa & Silver Bar",
    swatch: "#563225",
  },
  {
    value: "silver-drops",
    label: "Silver Foil Drops Pouch",
    short: "Silver Foil Drops",
    swatch: "#cfd5de",
  },
  {
    value: "matcha-truffles",
    label: "Matcha Green Truffle Box",
    short: "Matcha Truffle Box",
    swatch: "#6b8f5e",
  },
  {
    value: "praline-box",
    label: "Assorted Praline Heart Box",
    short: "Praline Heart Box",
    swatch: "#7b2638",
  },
  {
    value: "berry-sticks",
    label: "Strawberry Biscuit Sticks",
    short: "Strawberry Sticks",
    swatch: "#e48fa0",
  },
  {
    value: "sea-salt-dark",
    label: "Dark Sea-Salt Artisan Bar",
    short: "Dark Sea-Salt Bar",
    swatch: "#35211c",
  },
  {
    value: "white-berry-bark",
    label: "White Chocolate Berry Bark",
    short: "White Berry Bark",
    swatch: "#f6ebd9",
  },
  {
    value: "belgian-seashells",
    label: "Belgian Seashell Pralines",
    short: "Seashell Pralines",
    swatch: "#c79a74",
  },
  {
    value: "mint-thins",
    label: "Mint Dark Chocolate Thins",
    short: "Mint Dark Thins",
    swatch: "#35614c",
  },
];

export const CHOCOLATE_RIBBONS = [
  { value: "burgundy", label: "Deep Burgundy", swatch: "#7c2337" },
  { value: "gold", label: "Champagne Gold", swatch: "#dfb96a" },
  { value: "blush", label: "Blush Pink", swatch: "#e7b2ba" },
  { value: "ivory", label: "Ivory Silk", swatch: "#f7efe4" },
  { value: "forest", label: "Forest Green", swatch: "#365c4a" },
  { value: "dusty-rose", label: "Dusty Rose", swatch: "#c88291" },
  { value: "navy", label: "Midnight Navy", swatch: "#293b5c" },
  { value: "sage", label: "Sage Green", swatch: "#8aa892" },
  { value: "lavender", label: "Lavender Mist", swatch: "#b59dd4" },
  { value: "terracotta", label: "Warm Terracotta", swatch: "#bf664d" },
  { value: "peach", label: "Soft Peach", swatch: "#ebb496" },
  { value: "crimson", label: "Classic Red", swatch: "#b52130" },
];

export const BALLOON_CLASSIC_STYLES = [
  { value: "latex", label: "Glossy Pastel" },
  { value: "metallic", label: "Chrome Metallic" },
  { value: "confetti", label: "Confetti Clear" },
  { value: "heart", label: "Heart Foil" },
  { value: "star", label: "Star Foil" },
  { value: "crescent", label: "Crescent Moon Foil" },
];

export const BALLOON_CHARACTER_STYLES = [
  { value: "sea-sponge", label: "Sunny Sea-Square", swatch: "#f4d94c" },
  { value: "goggle-pal", label: "Goggle Buddy", swatch: "#f2ca3c" },
  { value: "ribbon-kitten", label: "Bow Kitten", swatch: "#f7f3ee" },
  { value: "floppy-pup", label: "Cloud Puppy", swatch: "#fdf6ec" },
  { value: "classic-ears", label: "Classic Ears", swatch: "#3a2d33" },
  { value: "happy-bear", label: "Honey Bear Foil", swatch: "#d9a26a" },
  { value: "pastel-bunny", label: "Pastel Bunny Foil", swatch: "#f4cfd8" },
  { value: "spark-mouse", label: "Spark Mouse Foil", swatch: "#f7d44c" },
  { value: "forest-spirit", label: "Forest Spirit Foil", swatch: "#9ba1a8" },
  { value: "mint-frog", label: "Mint Frog Foil", swatch: "#86c98a" },
  { value: "cozy-panda", label: "Cozy Panda Foil", swatch: "#f6f3ee" },
  { value: "star-unicorn", label: "Star Unicorn Foil", swatch: "#f3e3f7" },
  { value: "peach-dino", label: "Baby Dino Foil", swatch: "#8fc4a8" },
  { value: "royal-crown", label: "Golden Crown Foil", swatch: "#e5be5e" },
  { value: "sleepy-penguin", label: "Penguin Pal Foil", swatch: "#7a95b3" },
];

export const BALLOON_PALETTE_OPTIONS = [
  { value: "blush-gold", label: "Rose Gold & Ivory", swatch: "#e5a3ac" },
  { value: "pastel-macaron", label: "Pastel Macaron", swatch: "#f0b4c4" },
  { value: "ivory-wine", label: "Berry & Blush", swatch: "#8e2f46" },
  { value: "sage-peach", label: "Sage & Cream", swatch: "#8eab97" },
  { value: "sunset-coral", label: "Sunset Peach & Coral", swatch: "#ea917a" },
  { value: "sky-cream", label: "Sky & Cloud", swatch: "#8aaec9" },
  { value: "lavender-lilac", label: "Lavender & Lilac", swatch: "#bca1dc" },
  { value: "champagne-pearl", label: "Champagne & Pearl", swatch: "#e6cfa8" },
  { value: "butter-mint", label: "Vintage Butter & Mint", swatch: "#ebd482" },
  { value: "fiesta-pastel", label: "Fiesta Rainbow Pastel", swatch: "#e89cb0" },
];

export const BALLOON_SINGLE_COLORS = [
  { value: "auto", label: "Match palette" },
  { value: "blush", label: "Blush Rose", swatch: "#e89ca8" },
  { value: "gold", label: "Champagne Gold", swatch: "#e7ba5c" },
  { value: "ivory", label: "Warm Ivory", swatch: "#f7e6dc" },
  { value: "wine", label: "Deep Wine", swatch: "#912c44" },
  { value: "sky", label: "Powder Sky", swatch: "#82add0" },
  { value: "sage", label: "Sage Mist", swatch: "#8bae96" },
  { value: "peach", label: "Soft Peach", swatch: "#e7ae8a" },
  { value: "lavender", label: "Lavender", swatch: "#bfa4dc" },
  { value: "mint", label: "Mint Sorbet", swatch: "#9ad4be" },
  { value: "butter", label: "Butter Yellow", swatch: "#f2d67c" },
  { value: "coral", label: "Coral Blush", swatch: "#ea867e" },
  { value: "charcoal", label: "Onyx Pearl", swatch: "#4b3d46" },
];

export const BALLOON_CHARACTER_VALUES = BALLOON_CHARACTER_STYLES.map((x) => x.value);
const BALLOON_SINGLE_COLOR_VALUES = BALLOON_SINGLE_COLORS.map((x) => x.value);

/**
 * Visual left-to-right slot descriptors for 1–5 balloons.
 * `z` controls SVG paint order so the front center hero always sits cleanly in front.
 */
export function getBalloonSlotDescriptors(count) {
  const n = Math.max(1, Math.min(5, Number(count) || 3));
  switch (n) {
    case 1:
      return [{ index: 0, label: "Center", x: 60, y: 46, s: 1.22, tilt: 0, hero: true, phase: 0, z: 3 }];
    case 2:
      return [
        { index: 0, label: "Left", x: 40, y: 49, s: 0.88, tilt: -9, hero: false, phase: 1, z: 1 },
        { index: 1, label: "Right", x: 70, y: 42, s: 1.08, tilt: 5, hero: true, phase: 0, z: 3 },
      ];
    case 4:
      return [
        { index: 0, label: "Left", x: 27, y: 55, s: 0.76, tilt: -14, hero: false, phase: 2, z: 1 },
        { index: 1, label: "Upper", x: 42, y: 33, s: 0.82, tilt: -7, hero: false, phase: 1, z: 2 },
        { index: 2, label: "Center", x: 67, y: 44, s: 1.02, tilt: 3, hero: true, phase: 0, z: 4 },
        { index: 3, label: "Right", x: 93, y: 53, s: 0.76, tilt: 14, hero: false, phase: 3, z: 1 },
      ];
    case 5:
      return [
        { index: 0, label: "Far left", x: 25, y: 55, s: 0.73, tilt: -16, hero: false, phase: 3, z: 1 },
        { index: 1, label: "Upper left", x: 39, y: 31, s: 0.78, tilt: -8, hero: false, phase: 1, z: 2 },
        { index: 2, label: "Center", x: 60, y: 44, s: 1.02, tilt: 0, hero: true, phase: 0, z: 5 },
        { index: 3, label: "Upper right", x: 81, y: 31, s: 0.78, tilt: 8, hero: false, phase: 2, z: 2 },
        { index: 4, label: "Far right", x: 95, y: 55, s: 0.73, tilt: 16, hero: false, phase: 4, z: 1 },
      ];
    case 3:
    default:
      return [
        { index: 0, label: "Left", x: 34, y: 49, s: 0.84, tilt: -10, hero: false, phase: 1, z: 1 },
        { index: 1, label: "Center", x: 60, y: 41, s: 1.06, tilt: 0, hero: true, phase: 0, z: 3 },
        { index: 2, label: "Right", x: 86, y: 47, s: 0.84, tilt: 10, hero: false, phase: 2, z: 2 },
      ];
  }
}

/**
 * Resolves each balloon slot (0..count-1) cleanly with full backward compatibility
 * for saved letters that predate per-balloon `items`.
 */
export function resolveBalloonItems(config) {
  const count = Math.max(1, Math.min(5, Number(config?.count) || 3));
  const fallbackStyle = GIFT_ENUMS.balloons.style.includes(config?.style)
    ? config.style
    : "latex";
  const isCharFallback = BALLOON_CHARACTER_VALUES.includes(fallbackStyle);
  const rawItems = Array.isArray(config?.items) ? config.items : [];
  const slots = getBalloonSlotDescriptors(count);

  return slots.map((slot, idx) => {
    const saved = rawItems[idx];
    if (saved && typeof saved === "object") {
      const style = GIFT_ENUMS.balloons.style.includes(saved.style)
        ? saved.style
        : slot.hero
          ? fallbackStyle
          : isCharFallback
            ? "latex"
            : fallbackStyle;
      const color = BALLOON_SINGLE_COLOR_VALUES.includes(saved.color)
        ? saved.color
        : "auto";
      const text =
        typeof saved.text === "string"
          ? saved.text.slice(0, MAX_BALLOON_TEXT)
          : slot.hero
            ? (config?.customName || "").slice(0, MAX_BALLOON_TEXT)
            : "";
      return { style, color, text };
    }
    return {
      style: slot.hero ? fallbackStyle : isCharFallback ? "latex" : fallbackStyle,
      color: "auto",
      text: slot.hero ? (config?.customName || "").slice(0, MAX_BALLOON_TEXT) : "",
    };
  });
}

export const CAKE_STYLES = [
  { value: "bento", label: "Minimalist Bento" },
  { value: "lambeth", label: "Vintage Lambeth Piping" },
  { value: "two-tier", label: "Two-Tier Celebration" },
  { value: "three-tier", label: "Three-Tier Grand" },
  { value: "heart-vintage", label: "Heart-Shaped Vintage" },
  { value: "rustic", label: "Rustic Naked Berry" },
  { value: "japanese-shortcake", label: "Japanese Shortcake" },
  { value: "drip-ganache", label: "Drip Ganache Cake" },
  { value: "coquette-ribbon", label: "Ribbon-Tied Coquette" },
  { value: "square-patisserie", label: "Square Patisserie" },
];

export const CAKE_FLAVOR_OPTIONS = [
  { value: "vanilla-cream", label: "Vanilla Cream", swatch: "#fbf0df" },
  { value: "chocolate-ganache", label: "Chocolate Ganache", swatch: "#5c3629" },
  { value: "strawberry-shortcake", label: "Strawberry Shortcake", swatch: "#f5ccd3" },
  { value: "matcha-cream", label: "Matcha Cream", swatch: "#c8d9bd" },
  { value: "red-velvet", label: "Red Velvet", swatch: "#9f2a3a" },
  { value: "ube-cream", label: "Ube Cream", swatch: "#c5a7db" },
  { value: "mango-cream", label: "Mango Cream", swatch: "#f7cf72" },
  { value: "cookies-cream", label: "Cookies & Cream", swatch: "#ece6de" },
  { value: "tiramisu", label: "Tiramisu", swatch: "#c79e79" },
  { value: "lemon-curd", label: "Lemon Curd Buttercream", swatch: "#f8e284" },
  { value: "salted-caramel", label: "Salted Caramel", swatch: "#c98b52" },
  { value: "pistachio-rose", label: "Pistachio Rose", swatch: "#b8cca2" },
  { value: "earl-grey", label: "Earl Grey Lavender", swatch: "#ddd3df" },
];

export const CAKE_TOPPINGS = [
  { value: "strawberries", label: "Fresh Strawberries", swatch: "#b82d41" },
  { value: "macarons", label: "Pastel Macarons", swatch: "#ebbac4" },
  { value: "rosettes", label: "Piped Rosettes", swatch: "#fff7ec" },
  { value: "gold-leaf", label: "Gold Leaf Flakes", swatch: "#e0b653" },
  { value: "pearls", label: "Pearl Dragees", swatch: "#f4ede6" },
  { value: "cherries", label: "Maraschino Cherries", swatch: "#9e1c2e" },
  { value: "choc-shavings", label: "Chocolate Shavings", swatch: "#5b3627" },
  { value: "mini-bows", label: "Satin Mini Bows", swatch: "#e799ac" },
  { value: "blueberries", label: "Blueberry Cluster", swatch: "#475987" },
  { value: "pressed-flowers", label: "Edible Pressed Flowers", swatch: "#e5a8be" },
  { value: "raspberry-swirls", label: "Raspberry Swirls", swatch: "#c4385c" },
  { value: "wafer-rolls", label: "Wafer Rolls", swatch: "#d9a973" },
  { value: "sprinkles", label: "Sprinkles", swatch: "#e39ca8" },
];

export const CAKE_CANDLE_STYLES = [
  { value: "striped", label: "Classic Striped" },
  { value: "gold", label: "Metallic Gold" },
  { value: "pastel-spiral", label: "Pastel Spiral" },
  { value: "heart-topped", label: "Heart-Topped" },
  { value: "star-sparkler", label: "Star Sparkler" },
  { value: "pearl-taper", label: "Pearl-Dotted" },
  { value: "vintage-bow", label: "Vintage Bow" },
];

/* =========================================================
   Batch 2 Curated Option Catalogs (Zero Trademarked Names)
   ========================================================= */

export const MUSICBOX_DESIGNS = [
  { value: "walnut", label: "Carved Walnut Keepsake", short: "Carved Walnut", swatch: "#7c4e35" },
  { value: "ivory-porcelain", label: "Gilded Ivory Porcelain", short: "Ivory Porcelain", swatch: "#f3e8d8" },
  { value: "brass-filigree", label: "Vintage Brass Filigree", short: "Brass Filigree", swatch: "#cfa352" },
  { value: "frosted-crystal", label: "Frosted Crystal Glass", short: "Crystal Glass", swatch: "#e7ecef" },
  { value: "midnight-enamel", label: "Midnight Celestial Enamel", short: "Midnight Enamel", swatch: "#29395a" },
  { value: "rose-carousel", label: "Blush Rose Carousel", short: "Rose Carousel", swatch: "#e8b9c3" },
  { value: "sakura-wood", label: "Sakura Wood Keepsake", short: "Sakura Wood", swatch: "#d9a99c" },
  { value: "victorian-velvet", label: "Victorian Velvet Box", short: "Victorian Velvet", swatch: "#6b263d" },
  { value: "pearl-shell", label: "Antique Pearl Shell", short: "Pearl Shell", swatch: "#ece4ec" },
  { value: "emerald-conservatory", label: "Emerald & Gold Conservatory", short: "Emerald Box", swatch: "#265947" },
];

export const MUSICBOX_MELODIES = [
  { value: "happy-birthday", label: "Happy Birthday", mood: "Warm celebration" },
  { value: "canon-in-d", label: "Canon in D", mood: "Pachelbel romance" },
  { value: "clair-de-lune", label: "Clair de Lune", mood: "Debussy moonlight" },
  { value: "brahms-lullaby", label: "Brahms’ Lullaby", mood: "Cradle song" },
  { value: "twinkle-lullaby", label: "Starlight Lullaby", mood: "Gentle bedtime chime" },
  { value: "fur-elise", label: "Für Elise", mood: "Delicate classical" },
  { value: "gymnopedie", label: "Gymnopédie No. 1", mood: "Satie slow waltz" },
  { value: "moonlight-sonata", label: "Moonlight Sonata", mood: "Soft opening" },
  { value: "minuet-in-g", label: "Minuet in G", mood: "Graceful baroque" },
  { value: "swan-lake", label: "Swan Lake Theme", mood: "Lyrical & soft" },
  { value: "auld-lang-syne", label: "Auld Lang Syne", mood: "Warm nostalgia" },
  { value: "paris-waltz", label: "Romantic Rose Waltz", mood: "Parisian cafe waltz" },
];

export const PLUSH_CLASSIC_COMPANIONS = [
  { value: "honey-bear", label: "Honey Classic Teddy", swatch: "#c7915c" },
  { value: "cocoa-bear", label: "Mocha Vintage Bear", swatch: "#7a4e39" },
  { value: "knit-bear", label: "Cream Knit Bear", swatch: "#e7dac6" },
  { value: "cinnamon-patchwork", label: "Cinnamon Patchwork Bear", swatch: "#b87449" },
];

export const PLUSH_TRIO_COMPANIONS = [
  { value: "grizzly-bear", label: "Warm Brown Grizzly", swatch: "#8f5b3a" },
  { value: "panda-bear", label: "Chubby Panda Plush", swatch: "#f5f2ed" },
  { value: "polar-bear", label: "Cool White Polar Bear", swatch: "#f6f8fa" },
  { value: "stacked-bears", label: "Stacked Bear Trio", swatch: "#a67554" },
];

export const PLUSH_CHARACTER_COMPANIONS = [
  { value: "forest-spirit", label: "Sleepy Forest Spirit", swatch: "#8f949a" },
  { value: "thunder-pal", label: "Rosy Thunder-Ear", swatch: "#f2cf4e" },
  { value: "cloud-pup", label: "Fluffy Floppy-Ear Pup", swatch: "#fbf5ec" },
  { value: "calico-cat", label: "Cream Calico Kitty", swatch: "#e8c49a" },
  { value: "sleepy-bunny", label: "Pastel Lop Bunny", swatch: "#e8c5cb" },
  { value: "chubby-penguin", label: "Chubby Penguin Plush", swatch: "#5d748c" },
  { value: "cozy-shiba", label: "Cozy Shiba Inu", swatch: "#dfa468" },
  { value: "capybara-orange", label: "Capybara & Mini Orange", swatch: "#a87956" },
  { value: "peach-koala", label: "Sleepy Peach Koala", swatch: "#bfa8a2" },
  { value: "mint-dino", label: "Mint Baby Dinosaur", swatch: "#94c4a8" },
];

export const PLUSH_ALL_COMPANIONS = [
  ...PLUSH_CLASSIC_COMPANIONS,
  ...PLUSH_TRIO_COMPANIONS,
  ...PLUSH_CHARACTER_COMPANIONS,
];

export const PLUSH_ACCENTS = [
  { value: "bow", label: "Satin Neck Ribbon" },
  { value: "bowtie", label: "Gingham Bowtie" },
  { value: "heart", label: "Held Mini Heart" },
  { value: "rose", label: "Held Mini Rose" },
  { value: "envelope", label: "Held Tiny Envelope" },
  { value: "scarf", label: "Cozy Knit Scarf" },
  { value: "crown", label: "Mini Crown" },
  { value: "strawberry", label: "Tiny Strawberry" },
  { value: "flower-crown", label: "Soft Flower Crown" },
  { value: "star-pillow", label: "Mini Star Pillow" },
  { value: "none", label: "None" },
];

export const PLUSH_ACCENT_COLORS = [
  { value: "burgundy", label: "Burgundy", swatch: "#8a2940" },
  { value: "blush", label: "Dusty Rose", swatch: "#d9929f" },
  { value: "gold", label: "Champagne Gold", swatch: "#dfb868" },
  { value: "sage", label: "Sage Green", swatch: "#769881" },
  { value: "sky", label: "Sky Blue", swatch: "#7d9fc0" },
  { value: "lavender", label: "Lavender", swatch: "#b69fd6" },
  { value: "butter", label: "Butter Yellow", swatch: "#f0d378" },
  { value: "ivory", label: "Ivory Cream", swatch: "#f7efe4" },
  { value: "coral", label: "Coral Peach", swatch: "#e89882" },
  { value: "espresso", label: "Espresso Brown", swatch: "#5d3b2e" },
  { value: "mint", label: "Soft Mint", swatch: "#94cbb4" },
  { value: "terracotta", label: "Terracotta", swatch: "#c26950" },
];

export const BOOK_BINDINGS = [
  { value: "linen", label: "Linen Hardcover" },
  { value: "leather", label: "Stitched Leather Journal" },
  { value: "pressed-flower", label: "Pressed-Flower Cloth" },
  { value: "gilt-pocket", label: "Gold-Foil Pocket Diary" },
  { value: "velvet-ribbon", label: "Velvet Ribbon Keepsake" },
  { value: "botanical-tome", label: "Embossed Botanical Tome" },
  { value: "brass-clasp", label: "Vintage Brass-Clasp" },
  { value: "monogram", label: "Minimalist Monogram" },
  { value: "gilded-spine", label: "Gilded Spine Classic" },
];

export const BOOK_COVER_COLORS = [
  { value: "parchment", label: "Warm Ivory", swatch: "#ede0cd" },
  { value: "claret", label: "Deep Burgundy", swatch: "#78283c" },
  { value: "forest", label: "Forest Green", swatch: "#395a4c" },
  { value: "rose", label: "Dusty Rose", swatch: "#c88d97" },
  { value: "midnight", label: "Midnight Navy", swatch: "#2e4061" },
  { value: "sage", label: "Sage Linen", swatch: "#96ad98" },
  { value: "terracotta", label: "Warm Terracotta", swatch: "#ba654c" },
  { value: "caramel", label: "Caramel Leather", swatch: "#a66c41" },
  { value: "lavender", label: "Soft Lavender", swatch: "#b5a0c9" },
  { value: "champagne", label: "Champagne Sand", swatch: "#d9c4a3" },
  { value: "espresso", label: "Espresso Cocoa", swatch: "#543429" },
  { value: "slate", label: "Slate Blue", swatch: "#576e87" },
];

export const BOOK_PAPER_STYLES = [
  { value: "blank", label: "Warm Blank Parchment" },
  { value: "ruled", label: "Classic Faint Ruled" },
  { value: "dot-grid", label: "Fine Dot Grid" },
  { value: "deckle-cream", label: "Deckle-Edge Cream" },
  { value: "floral-watermark", label: "Floral Watermark" },
  { value: "graph-linen", label: "Graph Linen Grid" },
  { value: "antique-letterpress", label: "Antique Letterpress" },
  { value: "blush-margin", label: "Blush Margin Stationery" },
];

export const NECKLACE_PENDANTS = [
  { value: "heart", label: "Classic Heart" },
  { value: "oval", label: "Vintage Oval" },
  { value: "circle", label: "Sculpted Circle" },
  { value: "teardrop", label: "Teardrop" },
  { value: "clover", label: "Scalloped Floral" },
  { value: "book-locket", label: "Book-Shaped Locket" },
  { value: "octagon", label: "Emerald-Cut Octagon" },
  { value: "starburst", label: "Starburst Medallion" },
  { value: "cushion", label: "Cushion Square" },
  { value: "crescent", label: "Crescent Moon Frame" },
];

export const NECKLACE_METALS = [
  { value: "warm-gold", label: "Warm 18k Gold", swatch: "#d9a749" },
  { value: "rose-gold", label: "Rose Gold", swatch: "#d39084" },
  { value: "sterling", label: "Sterling Silver", swatch: "#c1c7d2" },
  { value: "champagne-pearl", label: "Champagne & Pearls", swatch: "#efe1c6" },
  { value: "antique-brass", label: "Antique Brushed Brass", swatch: "#b58b46" },
  { value: "platinum", label: "White Gold / Platinum", swatch: "#e4e8f0" },
  { value: "two-tone", label: "Two-Tone Gold & Silver", swatch: "#d8c38e" },
];

export const DRAWING_PAPERS = [
  { value: "ivory", label: "Warm ivory", swatch: "#fffcf6" },
  { value: "cream", label: "Cream cotton", swatch: "#f8efe2" },
  { value: "blush", label: "Soft blush", swatch: "#faeae8" },
  { value: "sage", label: "Pale sage", swatch: "#edf1ea" },
  { value: "mist", label: "Linen mist", swatch: "#eff2f6" },
  { value: "sand", label: "Antique sand", swatch: "#f2e6d5" },
];

export const DRAWING_INKS = [
  { value: "#4a1f2d", label: "Burgundy", swatch: "#4a1f2d" },
  { value: "#2c2427", label: "Charcoal", swatch: "#2c2427" },
  { value: "#233956", label: "Midnight Navy", swatch: "#233956" },
  { value: "#2a4e3f", label: "Forest Green", swatch: "#2a4e3f" },
  { value: "#6b3e26", label: "Warm Sepia", swatch: "#6b3e26" },
  { value: "#a94058", label: "Roseberry", swatch: "#a94058" },
  { value: "#ba8236", label: "Ochre Gold", swatch: "#ba8236" },
  { value: "#6c4b75", label: "Dusty Plum", swatch: "#6c4b75" },
  { value: "#527868", label: "Sage Ink", swatch: "#527868" },
  { value: "#b55d45", label: "Terracotta", swatch: "#b55d45" },
];

export const PHOTOBOOTH_LAYOUTS = [1, 2, 3, 4, 8];
export const PHOTOBOOTH_GRID_MODES = ["strip", "grid"];
export const PHOTOBOOTH_FRAME_COLORS = {
  ivory: { label: "Warm Ivory", bg: "#fffbf4", border: "#e4d4c5", ink: "#4b2532" },
  butter: { label: "Butter Yellow", bg: "#fff0b5", border: "#e7ce76", ink: "#523910" },
  blush: { label: "Blush Pink", bg: "#ffdbe5", border: "#eab2c3", ink: "#5d2034" },
  strawberry: { label: "Strawberry Milk", bg: "#ffedf3", border: "#f1c4d3", ink: "#64253b" },
  sky: { label: "Sky Blue", bg: "#d9efff", border: "#a8d2f4", ink: "#1e3d5a" },
  mint: { label: "Mint Sorbet", bg: "#d6f4e8", border: "#a3dac3", ink: "#1c4a38" },
  lavender: { label: "Lavender Mist", bg: "#ece2ff", border: "#cbb9f2", ink: "#3c2966" },
  peach: { label: "Peach Cream", bg: "#ffe4d2", border: "#efc1a4", ink: "#5c2f1a" },
  coral: { label: "Coral Pop", bg: "#ffc9bd", border: "#ee9d8c", ink: "#5e2017" },
  matcha: { label: "Matcha Pastel", bg: "#e2eed4", border: "#bcd2a5", ink: "#2a451f" },
  periwinkle: { label: "Periwinkle", bg: "#dfe6ff", border: "#b2c2f5", ink: "#253466" },
  gingham: { label: "Soft Gingham", bg: "#fff5f7", border: "#ecc0ce", ink: "#5b2235", pattern: "gingham" },
  polka: { label: "Pastel Polka", bg: "#fff8e8", border: "#ead2a4", ink: "#533220", pattern: "polka" },
};
export const PHOTOBOOTH_DECORATION_OPTIONS = [
  { value: "glitter", label: "Glitter & Sparkle Dust" },
  { value: "hearts", label: "Cute Hearts" },
  { value: "stars", label: "Twinkling Stars" },
  { value: "celestial", label: "Crescent Moon & Celestial" },
  { value: "coquette-lace", label: "Coquette Bows & Ribbons" },
  { value: "daisies", label: "Daisies & Floral Petals" },
  { value: "confetti", label: "Pastel Confetti" },
  { value: "washi-tape", label: "Washi Tape Corners" },
  { value: "doodles", label: "Cute Doodles & Swirls" },
  { value: "booth-marks", label: "Classic Booth Frame Marks" },
];
export const PHOTOBOOTH_DECORATIONS = PHOTOBOOTH_DECORATION_OPTIONS.map((d) => d.value);
export const PHOTOBOOTH_STICKER_KINDS = PHOTOBOOTH_DECORATIONS.filter(
  (d) => d !== "booth-marks",
);
export const MAX_PHOTOBOOTH_OVERLAYS = 36;

export const PHOTOBOOTH_OVERLAY_PRESETS = {
  glitter: [
    { variant: 0, x: 24, y: 4, scale: 1, rotate: 0 },
    { variant: 1, x: 93, y: 20, scale: 0.95, rotate: 8 },
    { variant: 2, x: 7, y: 54, scale: 0.85, rotate: -6 },
    { variant: 3, x: 93, y: 80, scale: 1, rotate: 0 },
  ],
  hearts: [
    { variant: 0, x: 35, y: 4, scale: 1, rotate: -8 },
    { variant: 1, x: 93, y: 38, scale: 0.95, rotate: 10 },
    { variant: 2, x: 7, y: 70, scale: 0.95, rotate: -10 },
    { variant: 3, x: 72, y: 95, scale: 1, rotate: 6 },
  ],
  stars: [
    { variant: 0, x: 68, y: 4, scale: 1, rotate: 8 },
    { variant: 1, x: 7, y: 32, scale: 0.95, rotate: -8 },
    { variant: 2, x: 93, y: 66, scale: 0.95, rotate: 12 },
    { variant: 3, x: 28, y: 95, scale: 1, rotate: -6 },
  ],
  celestial: [
    { variant: 0, x: 16, y: 14, scale: 1.05, rotate: -6 },
    { variant: 1, x: 84, y: 84, scale: 1.05, rotate: 8 },
    { variant: 2, x: 90, y: 12, scale: 0.9, rotate: 12 },
  ],
  "coquette-lace": [
    { variant: 0, x: 50, y: 3, scale: 1.05, rotate: 0 },
    { variant: 1, x: 82, y: 95, scale: 1, rotate: -8 },
  ],
  daisies: [
    { variant: 0, x: 7, y: 20, scale: 1, rotate: -10 },
    { variant: 1, x: 93, y: 16, scale: 0.9, rotate: 14 },
    { variant: 0, x: 8, y: 86, scale: 0.92, rotate: 12 },
    { variant: 1, x: 92, y: 84, scale: 1.02, rotate: -8 },
  ],
  confetti: [
    { variant: 0, x: 20, y: 6, scale: 1, rotate: 0 },
    { variant: 1, x: 82, y: 7, scale: 1, rotate: 0 },
    { variant: 2, x: 18, y: 93, scale: 1, rotate: 0 },
    { variant: 3, x: 80, y: 93, scale: 1, rotate: 0 },
  ],
  "washi-tape": [
    { variant: 0, x: 10, y: 4, scale: 1, rotate: -32 },
    { variant: 1, x: 90, y: 95, scale: 1, rotate: -32 },
  ],
  doodles: [
    { variant: 0, x: 26, y: 7, scale: 1, rotate: -4 },
    { variant: 1, x: 88, y: 10, scale: 1, rotate: 8 },
    { variant: 2, x: 20, y: 92, scale: 1, rotate: 4 },
    { variant: 3, x: 86, y: 90, scale: 1, rotate: -6 },
  ],
};

export function createDefaultOverlaysForKind(kind) {
  const presets = PHOTOBOOTH_OVERLAY_PRESETS[kind];
  if (!presets) return [];
  return presets.map((p, idx) => ({
    id: `${kind}_${idx + 1}`,
    kind,
    variant: p.variant,
    x: p.x,
    y: p.y,
    scale: p.scale,
    rotate: p.rotate,
  }));
}

export function buildDefaultPhotoboothOverlays(decorations = []) {
  const out = [];
  for (const kind of decorations) {
    if (!PHOTOBOOTH_STICKER_KINDS.includes(kind)) continue;
    for (const item of createDefaultOverlaysForKind(kind)) {
      if (out.length < MAX_PHOTOBOOTH_OVERLAYS) out.push(item);
    }
  }
  return out;
}

export function resolvePhotoboothOverlays(pb) {
  if (!pb) return [];
  if (Array.isArray(pb.overlayItems)) return pb.overlayItems;
  return buildDefaultPhotoboothOverlays(pb.decorations || []);
}

export function formatDefaultPhotoboothDate(d = new Date()) {
  const months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  return `${months[d.getMonth()]} ${String(d.getDate()).padStart(2, "0")}, ${d.getFullYear()}`;
}

export const VOICE_MIME_TYPES = [
  "audio/webm",
  "audio/mp4",
  "audio/ogg",
  "audio/wav",
  "audio/mpeg",
];

const GIFT_ENUMS = {
  flowers: {
    mode: ["custom", "premade"],
    wrapStyle: FLOWER_WRAP_STYLES.map((x) => x.value),
    petiteWrap: FLOWER_PETITE_WRAPS.map((x) => x.value),
    wrapColor: FLOWER_WRAP_COLORS.map((x) => x.value),
    ribbonColor: FLOWER_RIBBON_COLORS.map((x) => x.value),
    premadeId: FLOWER_PREMADE_IDS,
  },
  chocolates: {
    style: CHOCOLATE_STYLES.map((x) => x.value),
    ribbonColor: CHOCOLATE_RIBBONS.map((x) => x.value),
  },
  musicBox: {
    design: MUSICBOX_DESIGNS.map((x) => x.value),
    melody: MUSICBOX_MELODIES.map((x) => x.value),
  },
  balloons: {
    count: [1, 2, 3, 4, 5],
    style: [
      ...BALLOON_CLASSIC_STYLES.map((x) => x.value),
      ...BALLOON_CHARACTER_STYLES.map((x) => x.value),
    ],
    palette: BALLOON_PALETTE_OPTIONS.map((x) => x.value),
  },
  cake: {
    style: CAKE_STYLES.map((x) => x.value),
    flavor: CAKE_FLAVOR_OPTIONS.map((x) => x.value),
    candles: [1, 3, 5],
    candleStyle: CAKE_CANDLE_STYLES.map((x) => x.value),
  },
  teddyBear: {
    companion: PLUSH_ALL_COMPANIONS.map((x) => x.value),
    accent: PLUSH_ACCENTS.map((x) => x.value),
    accentColor: PLUSH_ACCENT_COLORS.map((x) => x.value),
  },
  book: {
    binding: BOOK_BINDINGS.map((x) => x.value),
    coverColor: BOOK_COVER_COLORS.map((x) => x.value),
    paperStyle: BOOK_PAPER_STYLES.map((x) => x.value),
  },
  necklace: {
    metal: NECKLACE_METALS.map((x) => x.value),
    pendant: NECKLACE_PENDANTS.map((x) => x.value),
  },
  drawing: {
    paper: DRAWING_PAPERS.map((x) => x.value),
  },
};

const CAKE_TOPPING_VALUES = CAKE_TOPPINGS.map((x) => x.value);

export function defaultGiftConfig(type) {
  switch (type) {
    case "flowers":
      return {
        mode: "custom",
        stems: [
          { id: "st_1", stemId: "velvet-red-rose", tilt: 0, layer: 2, offsetX: 0, offsetY: 0 },
          { id: "st_2", stemId: "blush-peony", tilt: 0, layer: 3, offsetX: 0, offsetY: 0 },
          { id: "st_3", stemId: "soft-pink-rose", tilt: 0, layer: 2, offsetX: 0, offsetY: 0 },
          { id: "st_4", stemId: "babys-breath", tilt: 0, layer: 0, offsetX: 0, offsetY: 0 },
          { id: "st_5", stemId: "silver-eucalyptus", tilt: 0, layer: 0, offsetX: 0, offsetY: 0 },
        ],
        arrangeSeed: 0,
        wrapStyle: "frosted",
        petiteWrap: "clutch",
        wrapColor: "blush",
        ribbonColor: "burgundy",
        premadeId: "spring-melody",
      };
    case "chocolates":
      return {
        style: "gold-truffles",
        hasRibbon: true,
        ribbonColor: "burgundy",
      };
    case "musicBox":
      return {
        design: "walnut",
        melody: "canon-in-d",
      };
    case "balloons":
      return {
        count: 3,
        style: "latex",
        palette: "blush-gold",
        customName: "",
        items: [],
      };
    case "cake":
      return {
        style: "bento",
        flavor: "vanilla-cream",
        inscription: "",
        toppings: ["strawberries", "pearls"],
        candles: 3,
        candleStyle: "striped",
      };
    case "teddyBear":
      return {
        companion: "honey-bear",
        accent: "bow",
        accentColor: "burgundy",
      };
    case "book":
      return {
        binding: "linen",
        coverColor: "claret",
        paperStyle: "ruled",
        hiddenQuote: "",
        author: "",
      };
    case "necklace":
      return {
        metal: "warm-gold",
        pendant: "heart",
        photoKey: null,
        cropX: 0,
        cropY: 0,
        cropZoom: 1,
        engraving: "",
      };
    case "drawing":
      return {
        paper: "ivory",
        ink: "#4a1f2d",
        imageKey: null,
        strokes: [],
      };
    default:
      return defaultGiftConfig("flowers");
  }
}

export const DEFAULT_PHOTOBOOTH = {
  layout: 4,
  gridMode: "strip",
  frameColor: "ivory",
  decorations: [],
  overlayItems: null,
  caption: "",
  dateStamp: true,
  dateText: "",
  photos: [],
  framing: {},
};

export const DEFAULT_VOICE_NOTE = {
  blobId: null,
  audioUrl: null,
  durationSeconds: 0,
  mimeType: null,
};

export function createGiftId() {
  const rand = Math.random().toString(36).slice(2, 9);
  return `g_${Date.now().toString(36)}_${rand}`;
}

function migrateGiftConfig(type, rawConfig) {
  const base = defaultGiftConfig(type);
  if (!rawConfig || typeof rawConfig !== "object" || Array.isArray(rawConfig)) {
    return base;
  }

  if (type === "flowers") {
    const out = { ...base };
    if (rawConfig.mode === "custom" || rawConfig.mode === "premade") {
      out.mode = rawConfig.mode;
    }
    if (GIFT_ENUMS.flowers.wrapStyle.includes(rawConfig.wrapStyle)) {
      out.wrapStyle = rawConfig.wrapStyle;
    } else if (rawConfig.wrap === "frost") {
      out.wrapStyle = "frosted";
    } else if (rawConfig.wrap === "kraft") {
      out.wrapStyle = "kraft";
    } else if (rawConfig.wrap === "ivory" || rawConfig.wrap === "burgundy") {
      out.wrapStyle = "satin";
    } else if (rawConfig.wrap === "blush" || rawConfig.wrap === "sage" || rawConfig.wrap === "gingham" || rawConfig.wrap === "linen") {
      out.wrapStyle = "linen";
    }
    if (GIFT_ENUMS.flowers.wrapColor.includes(rawConfig.wrapColor)) {
      out.wrapColor = rawConfig.wrapColor;
    } else if (typeof rawConfig.wrap === "string") {
      const legacyWrapColorMap = {
        kraft: "kraft",
        blush: "blush",
        frost: "ivory",
        gingham: "blush",
        ivory: "ivory",
        sage: "sage",
        burgundy: "burgundy",
        linen: "ivory",
      };
      if (legacyWrapColorMap[rawConfig.wrap]) {
        out.wrapColor = legacyWrapColorMap[rawConfig.wrap];
      }
    }
    if (GIFT_ENUMS.flowers.petiteWrap.includes(rawConfig.petiteWrap)) {
      out.petiteWrap = rawConfig.petiteWrap;
    }
    if (GIFT_ENUMS.flowers.ribbonColor.includes(rawConfig.ribbonColor)) {
      out.ribbonColor = rawConfig.ribbonColor;
    }
    if (GIFT_ENUMS.flowers.premadeId.includes(rawConfig.premadeId)) {
      out.premadeId = rawConfig.premadeId;
    }
    if (
      typeof rawConfig.arrangeSeed === "number" &&
      Number.isFinite(rawConfig.arrangeSeed)
    ) {
      out.arrangeSeed = Math.max(0, Math.min(999, Math.round(rawConfig.arrangeSeed)));
    }
    if (Array.isArray(rawConfig.stems)) {
      const cleanStems = [];
      for (let i = 0; i < rawConfig.stems.length && cleanStems.length < MAX_FLOWER_STEMS; i++) {
        const s = rawConfig.stems[i];
        if (!s || typeof s !== "object" || !FLOWER_STEM_IDS.includes(s.stemId)) continue;
        cleanStems.push({
          id:
            typeof s.id === "string" && s.id.trim() && s.id.length <= 32
              ? s.id
              : `st_${i + 1}`,
          stemId: s.stemId,
          tilt:
            typeof s.tilt === "number" && Number.isFinite(s.tilt)
              ? Math.max(-60, Math.min(60, Math.round(s.tilt)))
              : 0,
          layer:
            typeof s.layer === "number" && Number.isFinite(s.layer)
              ? Math.max(0, Math.min(20, Math.round(s.layer)))
              : 1,
          offsetX:
            typeof s.offsetX === "number" && Number.isFinite(s.offsetX)
              ? Math.max(-48, Math.min(48, Math.round(s.offsetX)))
              : 0,
          offsetY:
            typeof s.offsetY === "number" && Number.isFinite(s.offsetY)
              ? Math.max(-40, Math.min(36, Math.round(s.offsetY)))
              : 0,
        });
      }
      if (cleanStems.length > 0 || rawConfig.mode === "premade") {
        out.stems = cleanStems;
      }
    } else if (Array.isArray(rawConfig.varieties) || typeof rawConfig.stem === "string") {
      // Lossless migration from legacy { size, varieties, palette, wrap, layout }
      const pal = rawConfig.palette || "burgundy";
      const mapLegacyVariety = (v) => {
        if (v === "rose") {
          if (pal === "blush") return "soft-pink-rose";
          if (pal === "cream") return "pure-white-rose";
          if (pal === "sunlit") return "sunny-yellow-rose";
          return "velvet-red-rose";
        }
        const direct = {
          tulip: "pink-tulip",
          sunflower: "bright-sunflower",
          lily: "stargazer-lily",
          peony: "blush-peony",
          "babys-breath": "babys-breath",
          carnation: "blush-carnation",
          lavender: "french-lavender",
          hydrangea: "blue-hydrangea",
          orchid: "blue-orchid",
          daisy: "white-daisy",
        };
        return direct[v] || "velvet-red-rose";
      };
      const legacyVars = Array.isArray(rawConfig.varieties) && rawConfig.varieties.length > 0
        ? rawConfig.varieties
        : [rawConfig.stem || "rose"];
      const targetCount =
        rawConfig.size === "single" || rawConfig.arrangement === "stem"
          ? 1
          : rawConfig.size === "petite"
            ? 3
            : rawConfig.size === "full"
              ? 7
              : 5;
      const migrated = [];
      for (let i = 0; i < targetCount; i++) {
        const stemId = mapLegacyVariety(legacyVars[i % legacyVars.length]);
        const meta = FLOWER_STEM_MAP[stemId];
        migrated.push({
          id: `st_${i + 1}`,
          stemId,
          tilt: 0,
          layer: meta?.role === "back" ? 0 : meta?.role === "focal" ? 2 : 1,
        });
      }
      out.stems = migrated;
    }
    return out;
  }

  if (type === "chocolates") {
    const out = { ...base };
    const legacyCollectionMap = {
      "truffle-gold": "gold-truffles",
      "praline-crimson": "praline-box",
      "matcha-cream": "praline-box",
      "hazelnut-bronze": "brown-silver",
    };
    if (GIFT_ENUMS.chocolates.style.includes(rawConfig.style)) {
      out.style = rawConfig.style;
    } else if (rawConfig.collection in legacyCollectionMap) {
      out.style = legacyCollectionMap[rawConfig.collection];
    }
    if (typeof rawConfig.hasRibbon === "boolean") {
      out.hasRibbon = rawConfig.hasRibbon;
    }
    if (GIFT_ENUMS.chocolates.ribbonColor.includes(rawConfig.ribbonColor)) {
      out.ribbonColor = rawConfig.ribbonColor;
    }
    return out;
  }

  if (type === "balloons") {
    const out = { ...base };
    const legacyStyleMap = {
      "pearl-cluster": "latex",
      "heart-trio": "heart",
      "star-drift": "star",
    };
    if (GIFT_ENUMS.balloons.count.includes(rawConfig.count)) {
      out.count = rawConfig.count;
    }
    if (GIFT_ENUMS.balloons.style.includes(rawConfig.style)) {
      out.style = rawConfig.style;
    } else if (rawConfig.style in legacyStyleMap) {
      out.style = legacyStyleMap[rawConfig.style];
    }
    if (GIFT_ENUMS.balloons.palette.includes(rawConfig.palette)) {
      out.palette = rawConfig.palette;
    }
    if (typeof rawConfig.customName === "string") {
      out.customName = rawConfig.customName.slice(0, MAX_BALLOON_TEXT);
    }
    if (Array.isArray(rawConfig.items)) {
      out.items = rawConfig.items.slice(0, 5).map((item) => {
        if (!item || typeof item !== "object" || Array.isArray(item)) {
          return { style: out.style, color: "auto", text: "" };
        }
        return {
          style: GIFT_ENUMS.balloons.style.includes(item.style)
            ? item.style
            : out.style,
          color: BALLOON_SINGLE_COLOR_VALUES.includes(item.color)
            ? item.color
            : "auto",
          text:
            typeof item.text === "string"
              ? item.text.slice(0, MAX_BALLOON_TEXT)
              : "",
        };
      });
    }
    return out;
  }

  if (type === "cake") {
    const out = { ...base };
    const legacyStyleMap = {
      buttercream: "bento",
      "vintage-scallop": "lambeth",
      "ribbon-piped": "two-tier",
    };
    const legacyFlavorMap = {
      "vanilla-berry": "vanilla-cream",
      "strawberry-cream": "strawberry-shortcake",
    };
    if (GIFT_ENUMS.cake.style.includes(rawConfig.style)) {
      out.style = rawConfig.style;
    } else if (rawConfig.icing in legacyStyleMap) {
      out.style = legacyStyleMap[rawConfig.icing];
    }
    if (GIFT_ENUMS.cake.flavor.includes(rawConfig.flavor)) {
      out.flavor = rawConfig.flavor;
    } else if (rawConfig.flavor in legacyFlavorMap) {
      out.flavor = legacyFlavorMap[rawConfig.flavor];
    }
    if (typeof rawConfig.inscription === "string") {
      out.inscription = rawConfig.inscription.slice(0, MAX_CAKE_INSCRIPTION);
    }
    if (Array.isArray(rawConfig.toppings)) {
      out.toppings = [
        ...new Set(rawConfig.toppings.filter((t) => CAKE_TOPPING_VALUES.includes(t))),
      ];
    }
    if (GIFT_ENUMS.cake.candles.includes(rawConfig.candles)) {
      out.candles = rawConfig.candles;
    }
    if (GIFT_ENUMS.cake.candleStyle.includes(rawConfig.candleStyle)) {
      out.candleStyle = rawConfig.candleStyle;
    }
    return out;
  }

  if (type === "musicBox") {
    const out = { ...base };
    const legacyShellMap = {
      walnut: "walnut",
      "ivory-lacquer": "ivory-porcelain",
      rosewood: "midnight-enamel",
    };
    const legacyMelodyMap = {
      "clair-de-lune": "clair-de-lune",
      "music-box-waltz": "paris-waltz",
      "spring-waltz": "paris-waltz",
      "gentle-river": "clair-de-lune",
      lullaby: "brahms-lullaby",
    };
    if (GIFT_ENUMS.musicBox.design.includes(rawConfig.design)) {
      out.design = rawConfig.design;
    } else if (rawConfig.shell in legacyShellMap) {
      out.design = legacyShellMap[rawConfig.shell];
    }
    if (GIFT_ENUMS.musicBox.melody.includes(rawConfig.melody)) {
      out.melody = rawConfig.melody;
    } else if (rawConfig.melody in legacyMelodyMap) {
      out.melody = legacyMelodyMap[rawConfig.melody];
    }
    return out;
  }

  if (type === "teddyBear") {
    const out = { ...base };
    if (GIFT_ENUMS.teddyBear.companion.includes(rawConfig.companion)) {
      out.companion = rawConfig.companion;
    } else if (rawConfig.companion === "cream-pup") {
      out.companion = "cloud-pup";
    } else if (rawConfig.companion === "classic-bear") {
      out.companion =
        rawConfig.fur === "cocoa"
          ? "cocoa-bear"
          : rawConfig.fur === "oat"
            ? "knit-bear"
            : "honey-bear";
    }
    if (GIFT_ENUMS.teddyBear.accent.includes(rawConfig.accent)) {
      out.accent = rawConfig.accent;
    } else if (rawConfig.accessory === "tiny-heart") {
      out.accent = "heart";
    } else if (rawConfig.accessory === "ribbon-bow") {
      out.accent = "bow";
    }
    if (GIFT_ENUMS.teddyBear.accentColor.includes(rawConfig.accentColor)) {
      out.accentColor = rawConfig.accentColor;
    } else if (rawConfig.fur === "blush") {
      out.accentColor = "blush";
    }
    return out;
  }

  if (type === "book") {
    const out = { ...base };
    const legacyCoverMap = {
      "linen-claret": { binding: "linen", coverColor: "claret" },
      "parchment-gold": { binding: "gilt-pocket", coverColor: "parchment" },
      "forest-cloth": { binding: "pressed-flower", coverColor: "forest" },
      "midnight-velvet": { binding: "leather", coverColor: "midnight" },
    };
    if (GIFT_ENUMS.book.binding.includes(rawConfig.binding)) {
      out.binding = rawConfig.binding;
    } else if (rawConfig.binding === "starry-linen") {
      out.binding = "gilded-spine";
    } else if (rawConfig.cover in legacyCoverMap) {
      out.binding = legacyCoverMap[rawConfig.cover].binding;
    }
    if (GIFT_ENUMS.book.coverColor.includes(rawConfig.coverColor)) {
      out.coverColor = rawConfig.coverColor;
    } else if (rawConfig.cover in legacyCoverMap) {
      out.coverColor = legacyCoverMap[rawConfig.cover].coverColor;
    }
    if (GIFT_ENUMS.book.paperStyle.includes(rawConfig.paperStyle)) {
      out.paperStyle = rawConfig.paperStyle;
    }
    if (typeof rawConfig.hiddenQuote === "string") {
      out.hiddenQuote = rawConfig.hiddenQuote.slice(0, MAX_BOOK_QUOTE);
    }
    if (typeof rawConfig.author === "string") {
      out.author = rawConfig.author.slice(0, MAX_BOOK_AUTHOR);
    }
    return out;
  }

  if (type === "necklace") {
    const out = { ...base };
    const legacyPendantMap = {
      "oval-locket": "oval",
      "round-medallion": "circle",
      "heart-charm": "heart",
    };
    if (GIFT_ENUMS.necklace.metal.includes(rawConfig.metal)) {
      out.metal = rawConfig.metal;
    }
    if (GIFT_ENUMS.necklace.pendant.includes(rawConfig.pendant)) {
      out.pendant = rawConfig.pendant;
    } else if (rawConfig.pendant in legacyPendantMap) {
      out.pendant = legacyPendantMap[rawConfig.pendant];
    }
    if (typeof rawConfig.photoKey === "string" && rawConfig.photoKey.length > 0 && rawConfig.photoKey.length <= 80) {
      out.photoKey = rawConfig.photoKey;
    }
    if (typeof rawConfig.cropX === "number" && Number.isFinite(rawConfig.cropX)) {
      out.cropX = Math.max(-1, Math.min(1, rawConfig.cropX));
    }
    if (typeof rawConfig.cropY === "number" && Number.isFinite(rawConfig.cropY)) {
      out.cropY = Math.max(-1, Math.min(1, rawConfig.cropY));
    }
    if (typeof rawConfig.cropZoom === "number" && Number.isFinite(rawConfig.cropZoom)) {
      out.cropZoom = Math.max(1, Math.min(3, rawConfig.cropZoom));
    }
    if (typeof rawConfig.engraving === "string") {
      out.engraving = rawConfig.engraving.slice(0, MAX_LOCKET_ENGRAVING);
    }
    return out;
  }

  if (type === "drawing") {
    const out = { ...base };
    if (GIFT_ENUMS.drawing.paper.includes(rawConfig.paper)) {
      out.paper = rawConfig.paper;
    }
    if (
      typeof rawConfig.ink === "string" &&
      /^#[0-9a-fA-F]{6}$/.test(rawConfig.ink)
    ) {
      out.ink = rawConfig.ink.toLowerCase();
    }
    if (typeof rawConfig.imageKey === "string" && rawConfig.imageKey.length > 0 && rawConfig.imageKey.length <= 80) {
      out.imageKey = rawConfig.imageKey;
    }
    if (Array.isArray(rawConfig.strokes)) {
      out.strokes = rawConfig.strokes.slice(0, 80);
    }
    return out;
  }

  return { ...base, ...rawConfig };
}

export function createGiftEntry(type, overrides = {}) {
  const safeType = GIFT_STUDIO_TYPES.includes(type) ? type : "flowers";
  return {
    id: overrides.id || createGiftId(),
    type: safeType,
    note: typeof overrides.note === "string" ? overrides.note : "",
    config: migrateGiftConfig(safeType, overrides.config),
  };
}

// Backward-compatible migration map for legacy 16 flat virtual gift stickers
const LEGACY_GIFT_TO_STUDIO = {
  Rose: { type: "flowers", config: { size: "single", varieties: ["rose"], palette: "burgundy" } },
  Tulip: { type: "flowers", config: { size: "single", varieties: ["tulip"], palette: "blush" } },
  Sunflower: { type: "flowers", config: { size: "single", varieties: ["sunflower"], palette: "sunlit" } },
  Bouquet: { type: "flowers", config: { size: "full", varieties: ["rose", "peony", "babys-breath"], palette: "burgundy" } },
  Chocolates: { type: "chocolates", config: { style: "gold-truffles", hasRibbon: true, ribbonColor: "burgundy" } },
  "Teddy bear": { type: "teddyBear", config: { companion: "honey-bear", accent: "bow", accentColor: "burgundy" } },
  "Gift box": { type: "chocolates", config: { style: "praline-box", hasRibbon: true, ribbonColor: "gold" } },
  Balloons: { type: "balloons", config: { count: 3, style: "latex" } },
  Cake: { type: "cake", config: { style: "bento", flavor: "vanilla-cream", candles: 3 } },
  Locket: { type: "necklace", config: { pendant: "heart", metal: "warm-gold" } },
  "Music box": { type: "musicBox", config: { design: "walnut", melody: "canon-in-d" } },
  "Keepsake key": { type: "necklace", config: { pendant: "circle", metal: "warm-gold" } },
  Candle: { type: "cake", config: { style: "bento", candles: 1, flavor: "vanilla-cream" } },
  "Tea cup": { type: "chocolates", config: { style: "praline-box", hasRibbon: true, ribbonColor: "forest" } },
  Book: { type: "book", config: { binding: "linen", coverColor: "claret" } },
  Heart: { type: "balloons", config: { count: 3, style: "heart" } },
};

const LEGACY_TONE_TO_PALETTE = {
  Berry: { flowers: "burgundy", balloons: "ivory-wine", book: "claret" },
  Honey: { flowers: "sunlit", balloons: "blush-gold", book: "parchment" },
  Lilac: { flowers: "blush", balloons: "blush-gold", book: "rose" },
  Sea: { flowers: "cream", balloons: "sage-peach", book: "forest" },
  Blue: { flowers: "cream", balloons: "sky-cream", book: "midnight" },
  Peach: { flowers: "blush", balloons: "sage-peach", book: "parchment" },
};

/**
 * Hydrates either a new structured GiftEntry (Phase 1 or Phase 2) OR a previously saved
 * legacy flat sticker gift so older letters never crash on load.
 */
export function normalizeGift(raw, index = 0) {
  if (!raw || typeof raw !== "object") return null;
  const note = typeof raw.note === "string" ? raw.note : "";
  if (GIFT_STUDIO_TYPES.includes(raw.type)) {
    return {
      id:
        typeof raw.id === "string" && raw.id.trim()
          ? raw.id
          : `g_saved_${index}_${raw.type}`,
      type: raw.type,
      note,
      config: migrateGiftConfig(raw.type, raw.config),
    };
  }
  const legacy = LEGACY_GIFT_TO_STUDIO[raw.type];
  if (!legacy) return null;
  const toneHint = LEGACY_TONE_TO_PALETTE[raw.tone];
  const rawLegacyConfig =
    legacy.type === "flowers" && toneHint?.flowers
      ? { ...legacy.config, palette: toneHint.flowers }
      : legacy.config;
  const mappedConfig = migrateGiftConfig(legacy.type, rawLegacyConfig);
  if (toneHint) {
    if (legacy.type === "balloons" && toneHint.balloons) mappedConfig.palette = toneHint.balloons;
    if (legacy.type === "book" && toneHint.book) mappedConfig.coverColor = toneHint.book;
  }
  return {
    id: `g_legacy_${index}_${legacy.type}`,
    type: legacy.type,
    note,
    config: mappedConfig,
  };
}

export function normalizePhotobooth(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {
      ...DEFAULT_PHOTOBOOTH,
      decorations: [],
      overlayItems: null,
      photos: [],
      framing: {},
    };
  }
  const legacyFrameMap = {
    cream: "ivory",
    rose: "blush",
    sage: "matcha",
    charcoal: "ivory",
    "film-dark": "sky",
    burgundy: "blush",
    espresso: "ivory",
    midnight: "periwinkle",
  };
  const legacyDecoMap = {
    sprigs: "daisies",
    ribbons: "coquette-lace",
    postmark: "booth-marks",
    "film-sprockets": "booth-marks",
  };
  const rawFrame = raw.frameColor in legacyFrameMap ? legacyFrameMap[raw.frameColor] : raw.frameColor;
  const decos = Array.isArray(raw.decorations)
    ? [
        ...new Set(
          raw.decorations
            .map((d) => (d in legacyDecoMap ? legacyDecoMap[d] : d))
            .filter((d) => PHOTOBOOTH_DECORATIONS.includes(d)),
        ),
      ].slice(0, PHOTOBOOTH_DECORATIONS.length)
    : [];

  let overlayItems = null;
  if (Array.isArray(raw.overlayItems)) {
    const seenIds = new Set();
    overlayItems = [];
    for (const item of raw.overlayItems) {
      if (overlayItems.length >= MAX_PHOTOBOOTH_OVERLAYS) break;
      if (!item || typeof item !== "object" || Array.isArray(item)) continue;
      const mappedKind =
        item.kind in legacyDecoMap ? legacyDecoMap[item.kind] : item.kind;
      if (!PHOTOBOOTH_STICKER_KINDS.includes(mappedKind)) continue;
      const id =
        typeof item.id === "string" && item.id.trim() && item.id.length <= 40
          ? item.id.trim()
          : `${mappedKind}_${overlayItems.length + 1}`;
      if (seenIds.has(id)) continue;
      seenIds.add(id);
      const x =
        typeof item.x === "number" && Number.isFinite(item.x)
          ? Math.max(0, Math.min(100, Math.round(item.x * 10) / 10))
          : 50;
      const y =
        typeof item.y === "number" && Number.isFinite(item.y)
          ? Math.max(0, Math.min(100, Math.round(item.y * 10) / 10))
          : 50;
      const scale =
        typeof item.scale === "number" && Number.isFinite(item.scale)
          ? Math.max(0.5, Math.min(2, Math.round(item.scale * 100) / 100))
          : 1;
      const rotate =
        typeof item.rotate === "number" && Number.isFinite(item.rotate)
          ? Math.max(-180, Math.min(180, Math.round(item.rotate)))
          : 0;
      const variant =
        typeof item.variant === "number" && Number.isInteger(item.variant)
          ? Math.max(0, Math.min(5, item.variant))
          : 0;
      overlayItems.push({ id, kind: mappedKind, variant, x, y, scale, rotate });
    }
  }

  const photos = Array.isArray(raw.photos)
    ? raw.photos
        .slice(0, MAX_PHOTOBOOTH_PHOTOS)
        .map((p) => (typeof p === "string" && p.length <= 80 ? p : ""))
    : [];
  // Trim trailing empty strings cleanly
  while (photos.length > 0 && !photos[photos.length - 1]) photos.pop();

  const framing = {};
  if (raw.framing && typeof raw.framing === "object" && !Array.isArray(raw.framing)) {
    for (const [k, v] of Object.entries(raw.framing)) {
      if (
        typeof k === "string" &&
        k.length > 0 &&
        k.length <= 80 &&
        v &&
        typeof v === "object" &&
        typeof v.x === "number" &&
        typeof v.y === "number" &&
        Number.isFinite(v.x) &&
        Number.isFinite(v.y)
      ) {
        framing[k] = {
          x: Math.max(0, Math.min(100, Math.round(v.x * 10) / 10)),
          y: Math.max(0, Math.min(100, Math.round(v.y * 10) / 10)),
          zoom:
            typeof v.zoom === "number" && Number.isFinite(v.zoom)
              ? Math.max(100, Math.min(250, Math.round(v.zoom)))
              : 100,
        };
      }
    }
  }

  return {
    layout: PHOTOBOOTH_LAYOUTS.includes(raw.layout) ? raw.layout : DEFAULT_PHOTOBOOTH.layout,
    gridMode: PHOTOBOOTH_GRID_MODES.includes(raw.gridMode) ? raw.gridMode : "strip",
    frameColor: Object.hasOwn(PHOTOBOOTH_FRAME_COLORS, rawFrame)
      ? rawFrame
      : DEFAULT_PHOTOBOOTH.frameColor,
    decorations: decos,
    overlayItems,
    caption: typeof raw.caption === "string" ? raw.caption.slice(0, 80) : "",
    dateStamp: typeof raw.dateStamp === "boolean" ? raw.dateStamp : true,
    dateText: typeof raw.dateText === "string" ? raw.dateText.slice(0, 24) : "",
    photos,
    framing,
  };
}

export function normalizeVoiceNote(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ...DEFAULT_VOICE_NOTE };
  }
  const duration =
    typeof raw.durationSeconds === "number" && Number.isFinite(raw.durationSeconds)
      ? Math.max(0, Math.min(MAX_VOICE_NOTE_SECONDS, Math.round(raw.durationSeconds)))
      : 0;
  return {
    blobId:
      typeof raw.blobId === "string" && raw.blobId.length > 0 && raw.blobId.length <= 80
        ? raw.blobId
        : null,
    audioUrl: null,
    durationSeconds: duration,
    mimeType:
      typeof raw.mimeType === "string" && VOICE_MIME_TYPES.includes(raw.mimeType)
        ? raw.mimeType
        : null,
  };
}

export function summarizeGiftConfig(gift) {
  if (!gift || !gift.type) return "";
  const c = migrateGiftConfig(gift.type, gift.config);
  switch (gift.type) {
    case "flowers": {
      if (c.mode === "premade") {
        const preset = FLOWER_PREMADE_MAP[c.premadeId] || FLOWER_PREMADE_BOUQUETS[0];
        return `${preset.label} · Pre-made bouquet`;
      }
      const stems = Array.isArray(c.stems) ? c.stems : [];
      const countText = `${stems.length} ${stems.length === 1 ? "stem" : "stems"}`;
      const uniqueNames = [
        ...new Set(stems.map((s) => FLOWER_STEM_MAP[s.stemId]?.label).filter(Boolean)),
      ];
      const lead = uniqueNames.slice(0, 2).join(" & ");
      const more = uniqueNames.length > 2 ? ` +${uniqueNames.length - 2}` : "";
      return lead ? `${countText} · ${lead}${more}` : countText;
    }
    case "chocolates": {
      const st = CHOCOLATE_STYLES.find((s) => s.value === c.style);
      const rib = CHOCOLATE_RIBBONS.find((r) => r.value === c.ribbonColor);
      return `${st?.short || "Confections"}${c.hasRibbon && rib ? ` · ${rib.label} ribbon` : ""}`;
    }
    case "musicBox": {
      const des = MUSICBOX_DESIGNS.find((d) => d.value === c.design);
      const mel = MUSICBOX_MELODIES.find((m) => m.value === c.melody);
      return `${des?.short || "Music Box"} · ${mel?.label || "Canon in D"}`;
    }
    case "balloons": {
      const items = resolveBalloonItems(c);
      const countText = `${c.count || 3} ${c.count === 1 ? "balloon" : "balloons"}`;
      const firstText =
        (c.customName || "").trim() ||
        items.find((it) => (it.text || "").trim())?.text?.trim() ||
        "";
      if (firstText) return `${countText} · “${firstText}”`;
      const uniqueStyles = [...new Set(items.map((it) => it.style))];
      const labelOf = (val) =>
        (
          BALLOON_CLASSIC_STYLES.find((s) => s.value === val) ||
          BALLOON_CHARACTER_STYLES.find((s) => s.value === val)
        )?.label;
      if (uniqueStyles.length > 1) {
        const primary = labelOf(uniqueStyles[0]) || "Custom mix";
        return `${countText} · ${primary} & mix`;
      }
      return `${countText} · ${labelOf(uniqueStyles[0] || c.style) || "Glossy Pastel"}`;
    }
    case "cake": {
      const fl = CAKE_FLAVOR_OPTIONS.find((f) => f.value === c.flavor);
      const st = CAKE_STYLES.find((s) => s.value === c.style);
      return `${fl?.label || "Vanilla Cream"} · ${st?.label || "Bento"} · ${c.candles} ${c.candles === 1 ? "candle" : "candles"}`;
    }
    case "teddyBear": {
      const comp = PLUSH_ALL_COMPANIONS.find((x) => x.value === c.companion);
      const acc = PLUSH_ACCENTS.find((x) => x.value === c.accent);
      return `${comp?.label || "Warm Honey Bear"}${c.accent !== "none" && acc ? ` · ${acc.label}` : ""}`;
    }
    case "book": {
      const bind = BOOK_BINDINGS.find((x) => x.value === c.binding);
      const col = BOOK_COVER_COLORS.find((x) => x.value === c.coverColor);
      return `${col?.label || "Claret"} ${bind?.label || "Hardcover"}${c.hiddenQuote ? " · with dedication" : ""}`;
    }
    case "necklace": {
      const met = NECKLACE_METALS.find((x) => x.value === c.metal);
      const pend = NECKLACE_PENDANTS.find((x) => x.value === c.pendant);
      const extras = [
        c.photoKey ? "photo inside" : "",
        c.engraving ? `“${c.engraving}”` : "",
      ].filter(Boolean);
      return `${met?.label || "Warm Gold"} ${pend?.label || "Locket"}${extras.length ? ` · ${extras.join(" · ")}` : ""}`;
    }
    case "drawing": {
      const pap = DRAWING_PAPERS.find((x) => x.value === c.paper);
      const n = Array.isArray(c.strokes) ? c.strokes.length : 0;
      if (c.imageKey) return `Custom sketch · ${pap?.label || "Warm ivory"}`;
      return n > 0 ? `Hand-drawn sketch (${n} strokes)` : `${pap?.label || "Warm ivory"} sketch card`;
    }
    default:
      return "";
  }
}

export function collectGiftAssetKeys(gifts) {
  const keys = new Set();
  if (!Array.isArray(gifts)) return keys;
  for (const g of gifts) {
    if (typeof g?.config?.photoKey === "string" && g.config.photoKey) {
      keys.add(g.config.photoKey);
    }
    if (typeof g?.config?.imageKey === "string" && g.config.imageKey) {
      keys.add(g.config.imageKey);
    }
  }
  return keys;
}

export function validateGiftEntry(g, { maxNote, hasUnsafeCtrl, hasLineBreak }) {
  if (!g || typeof g !== "object" || Array.isArray(g)) return false;
  if (!GIFT_STUDIO_TYPES.includes(g.type)) return false;
  if (typeof g.id !== "string" || !g.id.trim() || g.id.length > 64 || hasUnsafeCtrl(g.id))
    return false;
  if (
    typeof g.note !== "string" ||
    g.note.length > maxNote ||
    hasUnsafeCtrl(g.note) ||
    hasLineBreak(g.note)
  )
    return false;
  if (!g.config || typeof g.config !== "object" || Array.isArray(g.config)) return false;

  const enums = GIFT_ENUMS[g.type];
  const base = defaultGiftConfig(g.type);
  const allowedKeys = Object.keys(base);
  for (const key of Object.keys(g.config)) {
    if (!allowedKeys.includes(key)) return false;
  }
  for (const [k, allowed] of Object.entries(enums)) {
    if (k in g.config && !allowed.includes(g.config[k])) return false;
  }

  // Validate Flowers custom stems & arrangement fields
  if (g.type === "flowers") {
    const mode = g.config.mode || "custom";
    if ("arrangeSeed" in g.config) {
      const seed = g.config.arrangeSeed;
      if (typeof seed !== "number" || !Number.isInteger(seed) || seed < 0 || seed > 999)
        return false;
    }
    if ("stems" in g.config) {
      const stems = g.config.stems;
      if (!Array.isArray(stems) || stems.length > MAX_FLOWER_STEMS) return false;
      if (mode === "custom" && stems.length < 1) return false;
      for (const s of stems) {
        if (!s || typeof s !== "object" || Array.isArray(s)) return false;
        for (const k of Object.keys(s)) {
          if (
            k !== "id" &&
            k !== "stemId" &&
            k !== "tilt" &&
            k !== "layer" &&
            k !== "offsetX" &&
            k !== "offsetY"
          )
            return false;
        }
        if (
          typeof s.id !== "string" ||
          !s.id.trim() ||
          s.id.length > 32 ||
          hasUnsafeCtrl(s.id)
        )
          return false;
        if (!FLOWER_STEM_IDS.includes(s.stemId)) return false;
        if (
          "tilt" in s &&
          (typeof s.tilt !== "number" || !Number.isFinite(s.tilt) || s.tilt < -60 || s.tilt > 60)
        )
          return false;
        if (
          "layer" in s &&
          (typeof s.layer !== "number" || !Number.isInteger(s.layer) || s.layer < 0 || s.layer > 20)
        )
          return false;
        if (
          "offsetX" in s &&
          (typeof s.offsetX !== "number" || !Number.isFinite(s.offsetX) || s.offsetX < -48 || s.offsetX > 48)
        )
          return false;
        if (
          "offsetY" in s &&
          (typeof s.offsetY !== "number" || !Number.isFinite(s.offsetY) || s.offsetY < -40 || s.offsetY > 36)
        )
          return false;
      }
    }
  }
  if (g.type === "chocolates" && "hasRibbon" in g.config) {
    if (typeof g.config.hasRibbon !== "boolean") return false;
  }
  if (g.type === "balloons") {
    if ("customName" in g.config) {
      const v = g.config.customName;
      if (typeof v !== "string" || v.length > MAX_BALLOON_TEXT || hasUnsafeCtrl(v) || hasLineBreak(v))
        return false;
    }
    if ("items" in g.config) {
      const arr = g.config.items;
      if (!Array.isArray(arr) || arr.length > 5) return false;
      for (const item of arr) {
        if (!item || typeof item !== "object" || Array.isArray(item)) return false;
        for (const k of Object.keys(item)) {
          if (k !== "style" && k !== "color" && k !== "text") return false;
        }
        if ("style" in item && !GIFT_ENUMS.balloons.style.includes(item.style)) return false;
        if ("color" in item && !BALLOON_SINGLE_COLOR_VALUES.includes(item.color)) return false;
        if (
          "text" in item &&
          (typeof item.text !== "string" ||
            item.text.length > MAX_BALLOON_TEXT ||
            hasUnsafeCtrl(item.text) ||
            hasLineBreak(item.text))
        )
          return false;
      }
    }
  }
  if (g.type === "cake") {
    if ("inscription" in g.config) {
      const v = g.config.inscription;
      if (
        typeof v !== "string" ||
        v.length > MAX_CAKE_INSCRIPTION ||
        hasUnsafeCtrl(v) ||
        hasLineBreak(v)
      )
        return false;
    }
    if ("toppings" in g.config) {
      const t = g.config.toppings;
      if (
        !Array.isArray(t) ||
        t.length > CAKE_TOPPING_VALUES.length ||
        new Set(t).size !== t.length ||
        !t.every((item) => CAKE_TOPPING_VALUES.includes(item))
      )
        return false;
    }
  }

  // Validate Batch 2 custom fields
  if (g.type === "book") {
    if ("hiddenQuote" in g.config) {
      const v = g.config.hiddenQuote;
      if (typeof v !== "string" || v.length > MAX_BOOK_QUOTE || hasUnsafeCtrl(v))
        return false;
    }
    if ("author" in g.config) {
      const v = g.config.author;
      if (
        typeof v !== "string" ||
        v.length > MAX_BOOK_AUTHOR ||
        hasUnsafeCtrl(v) ||
        hasLineBreak(v)
      )
        return false;
    }
  }
  if (g.type === "necklace") {
    if ("photoKey" in g.config) {
      const v = g.config.photoKey;
      if (v !== null && (typeof v !== "string" || v.length > 80 || hasUnsafeCtrl(v)))
        return false;
    }
    for (const axis of ["cropX", "cropY"]) {
      if (axis in g.config) {
        const n = g.config[axis];
        if (typeof n !== "number" || !Number.isFinite(n) || n < -1 || n > 1)
          return false;
      }
    }
    if ("cropZoom" in g.config) {
      const z = g.config.cropZoom;
      if (typeof z !== "number" || !Number.isFinite(z) || z < 1 || z > 3)
        return false;
    }
    if ("engraving" in g.config) {
      const v = g.config.engraving;
      if (
        typeof v !== "string" ||
        v.length > MAX_LOCKET_ENGRAVING ||
        hasUnsafeCtrl(v) ||
        hasLineBreak(v)
      )
        return false;
    }
  }
  if (g.type === "drawing") {
    if ("ink" in g.config) {
      const v = g.config.ink;
      if (typeof v !== "string" || !/^#[0-9a-fA-F]{6}$/.test(v)) return false;
    }
    if ("imageKey" in g.config) {
      const v = g.config.imageKey;
      if (v !== null && (typeof v !== "string" || v.length > 80 || hasUnsafeCtrl(v)))
        return false;
    }
    if ("strokes" in g.config) {
      const strokes = g.config.strokes;
      if (!Array.isArray(strokes) || strokes.length > 80) return false;
      let pts = 0;
      for (const s of strokes) {
        if (!Array.isArray(s) || s.length < 2 || s.length > 200) return false;
        pts += s.length;
        if (pts > 4000) return false;
        for (const pt of s) {
          if (
            !Array.isArray(pt) ||
            pt.length !== 2 ||
            typeof pt[0] !== "number" ||
            typeof pt[1] !== "number" ||
            !Number.isFinite(pt[0]) ||
            !Number.isFinite(pt[1]) ||
            pt[0] < 0 ||
            pt[0] > 400 ||
            pt[1] < 0 ||
            pt[1] > 400
          )
            return false;
        }
      }
    }
  }
  return true;
}

export function validatePhotoboothConfig(pb, { hasUnsafeCtrl, hasLineBreak }) {
  if (!pb || typeof pb !== "object" || Array.isArray(pb)) return false;
  if (!PHOTOBOOTH_LAYOUTS.includes(pb.layout)) return false;
  if ("gridMode" in pb && !PHOTOBOOTH_GRID_MODES.includes(pb.gridMode)) return false;
  if (!Object.hasOwn(PHOTOBOOTH_FRAME_COLORS, pb.frameColor)) return false;
  if (
    !Array.isArray(pb.decorations) ||
    pb.decorations.length > PHOTOBOOTH_DECORATIONS.length ||
    new Set(pb.decorations).size !== pb.decorations.length ||
    !pb.decorations.every((d) => PHOTOBOOTH_DECORATIONS.includes(d))
  )
    return false;
  if ("overlayItems" in pb && pb.overlayItems !== null) {
    if (
      !Array.isArray(pb.overlayItems) ||
      pb.overlayItems.length > MAX_PHOTOBOOTH_OVERLAYS
    )
      return false;
    const seenIds = new Set();
    for (const item of pb.overlayItems) {
      if (!item || typeof item !== "object" || Array.isArray(item)) return false;
      if (
        typeof item.id !== "string" ||
        !item.id.trim() ||
        item.id.length > 40 ||
        hasUnsafeCtrl(item.id) ||
        seenIds.has(item.id)
      )
        return false;
      seenIds.add(item.id);
      if (!PHOTOBOOTH_STICKER_KINDS.includes(item.kind)) return false;
      if (
        typeof item.variant !== "number" ||
        !Number.isInteger(item.variant) ||
        item.variant < 0 ||
        item.variant > 5
      )
        return false;
      if (
        typeof item.x !== "number" ||
        typeof item.y !== "number" ||
        !Number.isFinite(item.x) ||
        !Number.isFinite(item.y) ||
        item.x < 0 ||
        item.x > 100 ||
        item.y < 0 ||
        item.y > 100
      )
        return false;
      if (
        typeof item.scale !== "number" ||
        !Number.isFinite(item.scale) ||
        item.scale < 0.5 ||
        item.scale > 2
      )
        return false;
      if (
        typeof item.rotate !== "number" ||
        !Number.isFinite(item.rotate) ||
        item.rotate < -180 ||
        item.rotate > 180
      )
        return false;
    }
  }
  if (
    typeof pb.caption !== "string" ||
    pb.caption.length > 80 ||
    hasUnsafeCtrl(pb.caption) ||
    hasLineBreak(pb.caption)
  )
    return false;
  if (typeof pb.dateStamp !== "boolean") return false;
  if ("dateText" in pb) {
    if (
      typeof pb.dateText !== "string" ||
      pb.dateText.length > 24 ||
      hasUnsafeCtrl(pb.dateText) ||
      hasLineBreak(pb.dateText)
    )
      return false;
  }
  if (
    !Array.isArray(pb.photos) ||
    pb.photos.length > MAX_PHOTOBOOTH_PHOTOS ||
    !pb.photos.every(
      (k) => typeof k === "string" && k.length <= 80 && !hasUnsafeCtrl(k),
    )
  )
    return false;
  if ("framing" in pb) {
    if (!pb.framing || typeof pb.framing !== "object" || Array.isArray(pb.framing))
      return false;
    const entries = Object.entries(pb.framing);
    if (entries.length > MAX_PHOTOBOOTH_PHOTOS + 4) return false;
    for (const [k, v] of entries) {
      if (
        typeof k !== "string" ||
        !k.length ||
        k.length > 80 ||
        hasUnsafeCtrl(k) ||
        !v ||
        typeof v !== "object" ||
        typeof v.x !== "number" ||
        typeof v.y !== "number" ||
        !Number.isFinite(v.x) ||
        !Number.isFinite(v.y) ||
        v.x < 0 ||
        v.x > 100 ||
        v.y < 0 ||
        v.y > 100 ||
        ("zoom" in v &&
          (typeof v.zoom !== "number" ||
            !Number.isFinite(v.zoom) ||
            v.zoom < 100 ||
            v.zoom > 250))
      )
        return false;
    }
  }
  return true;
}

export function validateVoiceNoteConfig(vn, { hasUnsafeCtrl }) {
  if (!vn || typeof vn !== "object" || Array.isArray(vn)) return false;
  if (
    vn.blobId !== null &&
    (typeof vn.blobId !== "string" || vn.blobId.length === 0 || vn.blobId.length > 80 || hasUnsafeCtrl(vn.blobId))
  )
    return false;
  if (vn.audioUrl !== null && typeof vn.audioUrl !== "string") return false;
  if (
    typeof vn.durationSeconds !== "number" ||
    !Number.isFinite(vn.durationSeconds) ||
    vn.durationSeconds < 0 ||
    vn.durationSeconds > MAX_VOICE_NOTE_SECONDS
  )
    return false;
  if (vn.mimeType !== null && !VOICE_MIME_TYPES.includes(vn.mimeType)) return false;
  return true;
}

// =========================================================================
// Keepsake Gift Box Customizer Schema (Step 4 & Recipient Keepsakes)
// =========================================================================

export const MAX_GIFT_BOX_TAG = 28;

export const GIFT_BOX_STYLES = [
  {
    value: "classic",
    label: "Classic Square",
    fullLabel: "Classic Square Keepsake Box",
    desc: "Crisp structured lid with bevel folds",
  },
  {
    value: "hatbox",
    label: "Luxury Hatbox",
    fullLabel: "Luxury Round Hatbox",
    desc: "Cylindrical boutique florist & ribbon hatbox",
  },
  {
    value: "velvet",
    label: "Velvet Jewelry",
    fullLabel: "Ribboned Velvet Jewelry Box",
    desc: "Plush hinged keepsake case with brass clasp",
  },
  {
    value: "patisserie",
    label: "Patisserie Box",
    fullLabel: "Scalloped Boutique Patisserie Box",
    desc: "Delicate scalloped lid trim with pastry pleats",
  },
  {
    value: "trunk",
    label: "Vintage Trunk",
    fullLabel: "Keepsake Mailer Trunk",
    desc: "Stitched corner straps & brushed brass latches",
  },
];

export const GIFT_BOX_COLORS = {
  ivory: {
    label: "Warm Ivory Linen",
    short: "Warm Ivory",
    base: "#faf2e4",
    light: "#fffdf8",
    shade: "#e2d0bc",
    stroke: "#d4bfa9",
    isDark: false,
  },
  blush: {
    label: "Blush Rose",
    short: "Blush Rose",
    base: "#f4d8dc",
    light: "#fdf0f2",
    shade: "#dcaeb6",
    stroke: "#cc9ca5",
    isDark: false,
  },
  buttercream: {
    label: "Buttercream Yellow",
    short: "Buttercream",
    base: "#fbf0c8",
    light: "#fffbe8",
    shade: "#e3ce8d",
    stroke: "#d3bb76",
    isDark: false,
  },
  sage: {
    label: "Sage Mist",
    short: "Sage Mist",
    base: "#dce6dc",
    light: "#f1f6f1",
    shade: "#b7c8b8",
    stroke: "#a2b6a3",
    isDark: false,
  },
  periwinkle: {
    label: "Periwinkle Sky",
    short: "Periwinkle",
    base: "#d9e3f4",
    light: "#eff4fc",
    shade: "#b4c5e3",
    stroke: "#9cb1d6",
    isDark: false,
  },
  lavender: {
    label: "Lavender Pastel",
    short: "Lavender",
    base: "#e6ddf2",
    light: "#f6f2fb",
    shade: "#c6b7dc",
    stroke: "#b4a2cd",
    isDark: false,
  },
  terracotta: {
    label: "Terracotta Peach",
    short: "Terracotta",
    base: "#efc9b8",
    light: "#fbe8df",
    shade: "#d39c86",
    stroke: "#bf8770",
    isDark: false,
  },
  burgundy: {
    label: "Deep Burgundy Velvet",
    short: "Deep Burgundy",
    base: "#6f2438",
    light: "#903850",
    shade: "#4a1423",
    stroke: "#3c0e1b",
    isDark: true,
  },
  champagne: {
    label: "Champagne Gold",
    short: "Champagne",
    base: "#ead9b7",
    light: "#f9f1de",
    shade: "#ccb384",
    stroke: "#b99c6b",
    isDark: false,
  },
  dustyRose: {
    label: "Dusty Mauve",
    short: "Dusty Mauve",
    base: "#d8a3ad",
    light: "#ecc2ca",
    shade: "#b77e89",
    stroke: "#a16974",
    isDark: false,
  },
  forest: {
    label: "Forest Pine",
    short: "Forest Pine",
    base: "#2e5044",
    light: "#477263",
    shade: "#1c352c",
    stroke: "#142720",
    isDark: true,
  },
  midnight: {
    label: "Midnight Navy",
    short: "Midnight Navy",
    base: "#263956",
    light: "#3d577d",
    shade: "#17253b",
    stroke: "#101b2c",
    isDark: true,
  },
  cocoa: {
    label: "Warm Espresso",
    short: "Espresso",
    base: "#593b33",
    light: "#78544a",
    shade: "#3d2620",
    stroke: "#2d1a15",
    isDark: true,
  },
};

export const GIFT_BOX_PATTERNS = [
  { value: "solid", label: "Solid Matte Linen" },
  { value: "dots", label: "Fine Gold Polka Dots" },
  { value: "stripes", label: "Soft Pastel Stripes" },
  { value: "gingham", label: "Delicate Gingham" },
  { value: "toile", label: "Botanical Toile Print" },
  { value: "pearl", label: "Subtle Pearl Shimmer" },
  { value: "quilted", label: "Diamond Quilted" },
  { value: "starry", label: "Celestial Starry" },
];

export const GIFT_BOX_RIBBON_STYLES = [
  { value: "satin", label: "Satin Double-Loop" },
  { value: "organza", label: "Sheer Organza Bow" },
  { value: "twine", label: "Cross-Tied Twine" },
  { value: "velvet", label: "Velvet Wide Sash" },
  { value: "pearl", label: "Pearl-Studded Ribbon" },
  { value: "grosgrain", label: "Woven Grosgrain" },
  { value: "lace", label: "Scalloped Silk Lace" },
];

export const GIFT_BOX_RIBBON_COLORS = {
  burgundy: { label: "Burgundy", swatch: "#86273e" },
  crimson: { label: "Crimson Silk", swatch: "#b52d42" },
  blush: { label: "Blush Rose", swatch: "#d8889c" },
  peach: { label: "Peach Silk", swatch: "#e29a82" },
  champagne: { label: "Champagne Gold", swatch: "#c8a05d" },
  ivory: { label: "Ivory Silk", swatch: "#efe4d2" },
  sage: { label: "Sage Green", swatch: "#6a8a74" },
  emerald: { label: "Emerald Velvet", swatch: "#2f6b56" },
  dustyBlue: { label: "Dusty Blue", swatch: "#6284aa" },
  navy: { label: "Midnight Navy", swatch: "#324a72" },
  lilac: { label: "Soft Lilac", swatch: "#a688c2" },
  plum: { label: "Vintage Plum", swatch: "#6d4772" },
  espresso: { label: "Espresso", swatch: "#52362d" },
};

export const GIFT_BOX_DECORATIONS = [
  {
    value: "driedFlower",
    label: "Dried Flower",
    desc: "Mini rose & baby’s breath tucked beside the bow",
  },
  {
    value: "giftTag",
    label: "Gift Tag",
    desc: "Deckled linen tag inscribed for your recipient",
  },
  {
    value: "waxSeal",
    label: "Wax Seal",
    desc: "Miniature embossed seal pressed on the bow knot",
  },
  {
    value: "goldTrim",
    label: "Gold Trim",
    desc: "Fine metallic foil piping & corner detail",
  },
  {
    value: "pearlDrop",
    label: "Pearl Charm",
    desc: "Luminous pearl drop hanging gently from the knot",
  },
  {
    value: "eucalyptus",
    label: "Eucalyptus",
    desc: "Trailing sage eucalyptus sprig resting along the lid",
  },
  {
    value: "brassCharm",
    label: "Heart Charm",
    desc: "Dainty brushed-gold heart pendant tucked beneath the bow",
  },
  {
    value: "ribbonTails",
    label: "Long Tails",
    desc: "Graceful cascading dovetail ribbon tails across the box",
  },
];

export const GIFT_BOX_CONFETTI_STYLES = [
  { value: "gold", label: "Gold", swatch: "#d8a84e" },
  { value: "pastel", label: "Confetti", swatch: "#e49ab0" },
  { value: "petals", label: "Petals", swatch: "#d96b84" },
  { value: "heartsStars", label: "Hearts", swatch: "#b57cc4" },
  { value: "stars", label: "Starlight", swatch: "#e8c468" },
  { value: "butterflies", label: "Butterflies", swatch: "#7aa8dc" },
  { value: "blossoms", label: "Sakura", swatch: "#f0a6bb" },
  { value: "ribbons", label: "Streamers", swatch: "#9f465e" },
];

export const GIFT_BOX_PRESETS = [
  {
    id: "blush-atelier",
    name: "Blush Atelier",
    config: {
      style: "velvet",
      color: "blush",
      pattern: "solid",
      ribbonStyle: "satin",
      ribbonColor: "burgundy",
      decorations: ["driedFlower"],
      tagText: "",
      confetti: "petals",
    },
  },
  {
    id: "ivory-heirloom",
    name: "Ivory Heirloom",
    config: {
      style: "classic",
      color: "ivory",
      pattern: "solid",
      ribbonStyle: "satin",
      ribbonColor: "burgundy",
      decorations: ["waxSeal"],
      tagText: "",
      confetti: "gold",
    },
  },
  {
    id: "sage-garden",
    name: "Sage Garden",
    config: {
      style: "hatbox",
      color: "sage",
      pattern: "solid",
      ribbonStyle: "organza",
      ribbonColor: "ivory",
      decorations: ["driedFlower", "giftTag"],
      tagText: "",
      confetti: "petals",
    },
  },
  {
    id: "patisserie-pastel",
    name: "Patisserie Pastel",
    config: {
      style: "patisserie",
      color: "buttercream",
      pattern: "dots",
      ribbonStyle: "satin",
      ribbonColor: "peach",
      decorations: [],
      tagText: "",
      confetti: "pastel",
    },
  },
  {
    id: "vintage-trunk",
    name: "Vintage Trunk",
    config: {
      style: "trunk",
      color: "champagne",
      pattern: "solid",
      ribbonStyle: "satin",
      ribbonColor: "espresso",
      decorations: ["goldTrim"],
      tagText: "",
      confetti: "gold",
    },
  },
  {
    id: "burgundy-velvet",
    name: "Burgundy Velvet",
    config: {
      style: "velvet",
      color: "burgundy",
      pattern: "solid",
      ribbonStyle: "velvet",
      ribbonColor: "champagne",
      decorations: ["goldTrim"],
      tagText: "",
      confetti: "gold",
    },
  },
];

export const DEFAULT_GIFT_BOX = {
  style: "classic",
  color: "ivory",
  pattern: "solid",
  ribbonStyle: "satin",
  ribbonColor: "burgundy",
  decorations: ["waxSeal"],
  tagText: "",
  confetti: "gold",
};

export function matchGiftBoxPreset(raw) {
  const gb = normalizeGiftBox(raw);
  const sig = (c) =>
    [
      c.style,
      c.color,
      c.pattern,
      c.ribbonStyle,
      c.ribbonColor,
      [...(c.decorations || [])].sort().join(","),
      c.confetti,
    ].join("|");
  const cur = sig(gb);
  return GIFT_BOX_PRESETS.find((p) => sig(p.config) === cur) || null;
}

const SHAPE_SHORT_NAMES = {
  classic: "Classic",
  hatbox: "Hatbox",
  velvet: "Velvet",
  patisserie: "Scalloped",
  trunk: "Trunk",
};

export function getGiftBoxDisplayName(raw) {
  const preset = matchGiftBoxPreset(raw);
  if (preset) return preset.name;
  const gb = normalizeGiftBox(raw);
  const colorName = (GIFT_BOX_COLORS[gb.color]?.short || "Ivory").split(" ")[0];
  const shapeName = SHAPE_SHORT_NAMES[gb.style] || "Classic";
  return `${colorName} ${shapeName}`;
}

const VALID_GB_STYLES = new Set(GIFT_BOX_STYLES.map((s) => s.value));
const VALID_GB_PATTERNS = new Set(GIFT_BOX_PATTERNS.map((p) => p.value));
const VALID_GB_RIBBONS = new Set(GIFT_BOX_RIBBON_STYLES.map((r) => r.value));
const VALID_GB_DECOS = new Set(GIFT_BOX_DECORATIONS.map((d) => d.value));
const VALID_GB_CONFETTI = new Set(GIFT_BOX_CONFETTI_STYLES.map((c) => c.value));

export function normalizeGiftBox(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {
      ...DEFAULT_GIFT_BOX,
      decorations: [...DEFAULT_GIFT_BOX.decorations],
    };
  }
  const decos = Array.isArray(raw.decorations)
    ? [...new Set(raw.decorations.filter((d) => VALID_GB_DECOS.has(d)))]
    : [...DEFAULT_GIFT_BOX.decorations];
  return {
    style: VALID_GB_STYLES.has(raw.style) ? raw.style : DEFAULT_GIFT_BOX.style,
    color: Object.hasOwn(GIFT_BOX_COLORS, raw.color)
      ? raw.color
      : DEFAULT_GIFT_BOX.color,
    pattern: VALID_GB_PATTERNS.has(raw.pattern)
      ? raw.pattern
      : DEFAULT_GIFT_BOX.pattern,
    ribbonStyle: VALID_GB_RIBBONS.has(raw.ribbonStyle)
      ? raw.ribbonStyle
      : DEFAULT_GIFT_BOX.ribbonStyle,
    ribbonColor: Object.hasOwn(GIFT_BOX_RIBBON_COLORS, raw.ribbonColor)
      ? raw.ribbonColor
      : DEFAULT_GIFT_BOX.ribbonColor,
    decorations: decos,
    tagText:
      typeof raw.tagText === "string"
        ? raw.tagText.replace(/[\r\n]+/g, " ").slice(0, MAX_GIFT_BOX_TAG)
        : "",
    confetti: VALID_GB_CONFETTI.has(raw.confetti)
      ? raw.confetti
      : DEFAULT_GIFT_BOX.confetti,
  };
}

export function validateGiftBoxConfig(gb, { hasUnsafeCtrl, hasLineBreak }) {
  if (!gb || typeof gb !== "object" || Array.isArray(gb)) return false;
  if (!VALID_GB_STYLES.has(gb.style)) return false;
  if (!Object.hasOwn(GIFT_BOX_COLORS, gb.color)) return false;
  if (!VALID_GB_PATTERNS.has(gb.pattern)) return false;
  if (!VALID_GB_RIBBONS.has(gb.ribbonStyle)) return false;
  if (!Object.hasOwn(GIFT_BOX_RIBBON_COLORS, gb.ribbonColor)) return false;
  if (
    !Array.isArray(gb.decorations) ||
    gb.decorations.length > GIFT_BOX_DECORATIONS.length ||
    new Set(gb.decorations).size !== gb.decorations.length ||
    !gb.decorations.every((d) => VALID_GB_DECOS.has(d))
  )
    return false;
  if (
    typeof gb.tagText !== "string" ||
    gb.tagText.length > MAX_GIFT_BOX_TAG ||
    hasUnsafeCtrl(gb.tagText) ||
    hasLineBreak(gb.tagText)
  )
    return false;
  if (!VALID_GB_CONFETTI.has(gb.confetti)) return false;
  return true;
}

export function summarizeGiftBox(raw) {
  const gb = normalizeGiftBox(raw);
  const st = GIFT_BOX_STYLES.find((s) => s.value === gb.style)?.label || "Classic Square";
  const col = GIFT_BOX_COLORS[gb.color]?.short || "Warm Ivory";
  const rib =
    GIFT_BOX_RIBBON_STYLES.find((r) => r.value === gb.ribbonStyle)?.label ||
    "Satin Double-Loop";
  return `${st} · ${col} · ${rib}`;
}

/* =========================================================
   Step 5 Personalized QR Keepsake Card Schema & Catalog
   ========================================================= */

export const MAX_QR_CAPTION = 48;

export const QR_PAPER_COLORS = {
  ivory: {
    label: "Ivory",
    bg: "#fffdf8",
    border: "#e5d5c8",
    muted: "#74565e",
    accent: "#8a4256",
  },
  cream: {
    label: "Cream",
    bg: "#fbf2e3",
    border: "#e2cdb5",
    muted: "#735646",
    accent: "#8a5a3f",
  },
  champagne: {
    label: "Champagne",
    bg: "#f6eee2",
    border: "#ddd0bc",
    muted: "#6e5c49",
    accent: "#8e6f44",
  },
  linen: {
    label: "Antique Linen",
    bg: "#f4ece0",
    border: "#dacab4",
    muted: "#6d5948",
    accent: "#87694b",
  },
  peach: {
    label: "Warm Peach",
    bg: "#fdf1e7",
    border: "#e6cbb6",
    muted: "#7a5343",
    accent: "#a25c42",
  },
  butter: {
    label: "Butter",
    bg: "#fdf7e3",
    border: "#e6d8b0",
    muted: "#705a36",
    accent: "#997630",
  },
  blush: {
    label: "Blush",
    bg: "#fdf0f2",
    border: "#e8c8d0",
    muted: "#7a4f5c",
    accent: "#9a465c",
  },
  dustyRose: {
    label: "Dusty Rose",
    bg: "#f6e5e7",
    border: "#dec0c6",
    muted: "#734853",
    accent: "#8e3f53",
  },
  sage: {
    label: "Sage",
    bg: "#f0f5ef",
    border: "#cad9cb",
    muted: "#4b6251",
    accent: "#476e54",
  },
  mint: {
    label: "Soft Mint",
    bg: "#ecf6f1",
    border: "#c5dfd3",
    muted: "#416155",
    accent: "#3a7360",
  },
  sky: {
    label: "Sky Blue",
    bg: "#eef5fb",
    border: "#c4d7e8",
    muted: "#445d72",
    accent: "#3f6a8e",
  },
  periwinkle: {
    label: "Periwinkle",
    bg: "#eff1fb",
    border: "#cdd2eb",
    muted: "#4c537a",
    accent: "#4a5794",
  },
  lavender: {
    label: "Lavender",
    bg: "#f5f0fa",
    border: "#d7cbe6",
    muted: "#5c4c73",
    accent: "#6b508d",
  },
  mist: {
    label: "Pearl Mist",
    bg: "#f4f6f8",
    border: "#d2dae2",
    muted: "#4f5b67",
    accent: "#4d6175",
  },
};

export const QR_INK_COLORS = {
  charcoal: { label: "Charcoal", hex: "#262024", accent: "#4a4046" },
  espresso: { label: "Espresso", hex: "#3d2419", accent: "#6d4430" },
  cocoa: { label: "Warm Cocoa", hex: "#4e3226", accent: "#7a5342" },
  burgundy: { label: "Deep Burgundy", hex: "#5a1e30", accent: "#7b3348" },
  rosewood: { label: "Rosewood", hex: "#6d273c", accent: "#944158" },
  terracotta: { label: "Burnt Terracotta", hex: "#6e2e20", accent: "#994836" },
  olive: { label: "Deep Olive", hex: "#2f4024", accent: "#4f663f" },
  forest: { label: "Forest Ink", hex: "#1f3d2e", accent: "#39614c" },
  teal: { label: "Deep Teal", hex: "#183f44", accent: "#2e666d" },
  navy: { label: "Midnight Navy", hex: "#1c2c4a", accent: "#354d78" },
  slate: { label: "Slate Indigo", hex: "#28344f", accent: "#475a82" },
  plum: { label: "Warm Plum", hex: "#4a2444", accent: "#703a68" },
};

export const QR_DOT_STYLES = [
  { value: "classic", label: "Classic" },
  { value: "rounded", label: "Rounded" },
  { value: "soft", label: "Soft Pill" },
  { value: "dots", label: "Dots" },
  { value: "classy", label: "Classy" },
  { value: "diamond", label: "Diamond" },
  { value: "star", label: "Spark" },
];

export const QR_FRAME_STYLES = [
  { value: "minimal", label: "Minimal" },
  { value: "hairline", label: "Hairline" },
  { value: "postcard", label: "Postcard" },
  { value: "airmail", label: "Airmail" },
  { value: "botanical", label: "Botanical" },
  { value: "scallop", label: "Scallop" },
  { value: "gilded", label: "Art Deco" },
  { value: "ribbon", label: "Silk Ribbon" },
];

export const QR_EMBLEMS = [
  { value: "none", label: "None" },
  { value: "heart", label: "Heart" },
  { value: "wax-seal", label: "Wax Seal" },
  { value: "envelope", label: "Envelope" },
  { value: "star", label: "Star" },
  { value: "flower", label: "Blossom" },
  { value: "bow", label: "Ribbon Bow" },
  { value: "moon", label: "Crescent" },
  { value: "butterfly", label: "Butterfly" },
  { value: "quill", label: "Fountain Nib" },
];

export const QR_CAPTION_PRESETS = [
  "Scan to open your letter",
  "A little letter for you",
  "Open when you’re ready",
  "Tucked with love",
];

export const QR_CARD_PRESETS = [
  {
    id: "match-letter",
    name: "Match Letter",
    dynamic: true,
    config: {
      paper: "ivory",
      ink: "burgundy",
      dotStyle: "rounded",
      frame: "hairline",
      emblem: "wax-seal",
    },
  },
  {
    id: "ivory-heirloom",
    name: "Ivory Heirloom",
    config: {
      paper: "ivory",
      ink: "burgundy",
      dotStyle: "rounded",
      frame: "hairline",
      emblem: "wax-seal",
    },
  },
  {
    id: "blush-keepsake",
    name: "Blush Keepsake",
    config: {
      paper: "blush",
      ink: "espresso",
      dotStyle: "rounded",
      frame: "botanical",
      emblem: "heart",
    },
  },
  {
    id: "vintage-postcard",
    name: "Vintage Postcard",
    config: {
      paper: "cream",
      ink: "espresso",
      dotStyle: "classic",
      frame: "postcard",
      emblem: "envelope",
    },
  },
  {
    id: "sage-botanical",
    name: "Sage Botanical",
    config: {
      paper: "sage",
      ink: "forest",
      dotStyle: "dots",
      frame: "botanical",
      emblem: "none",
    },
  },
  {
    id: "minimalist-linen",
    name: "Minimalist Linen",
    config: {
      paper: "ivory",
      ink: "charcoal",
      dotStyle: "classic",
      frame: "minimal",
      emblem: "none",
    },
  },
  {
    id: "vintage-airmail",
    name: "Vintage Airmail",
    config: {
      paper: "linen",
      ink: "navy",
      dotStyle: "classic",
      frame: "airmail",
      emblem: "envelope",
    },
  },
  {
    id: "coquette-ribbon",
    name: "Coquette Ribbon",
    config: {
      paper: "dustyRose",
      ink: "rosewood",
      dotStyle: "soft",
      frame: "ribbon",
      emblem: "bow",
    },
  },
  {
    id: "celestial-deco",
    name: "Celestial Deco",
    config: {
      paper: "periwinkle",
      ink: "slate",
      dotStyle: "classy",
      frame: "gilded",
      emblem: "moon",
    },
  },
];

export const DEFAULT_QR_CARD = {
  preset: "match-letter",
  paper: "ivory",
  ink: "burgundy",
  dotStyle: "rounded",
  frame: "hairline",
  emblem: "wax-seal",
  caption: "Scan to open your letter",
  showRecipient: true,
};

const VALID_QR_PRESETS = new Set([
  "custom",
  ...QR_CARD_PRESETS.map((p) => p.id),
]);
const VALID_QR_DOTS = new Set(QR_DOT_STYLES.map((s) => s.value));
const VALID_QR_FRAMES = new Set(QR_FRAME_STYLES.map((f) => f.value));
const VALID_QR_EMBLEMS = new Set(QR_EMBLEMS.map((e) => e.value));

export function normalizeQrCard(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ...DEFAULT_QR_CARD };
  }
  const preset = VALID_QR_PRESETS.has(raw.preset)
    ? raw.preset
    : DEFAULT_QR_CARD.preset;
  const caption =
    typeof raw.caption === "string"
      ? raw.caption.replace(/[\r\n]+/g, " ").slice(0, MAX_QR_CAPTION)
      : DEFAULT_QR_CARD.caption;
  return {
    preset,
    paper: Object.hasOwn(QR_PAPER_COLORS, raw.paper)
      ? raw.paper
      : DEFAULT_QR_CARD.paper,
    ink: Object.hasOwn(QR_INK_COLORS, raw.ink)
      ? raw.ink
      : DEFAULT_QR_CARD.ink,
    dotStyle: VALID_QR_DOTS.has(raw.dotStyle)
      ? raw.dotStyle
      : DEFAULT_QR_CARD.dotStyle,
    frame: VALID_QR_FRAMES.has(raw.frame)
      ? raw.frame
      : DEFAULT_QR_CARD.frame,
    emblem: VALID_QR_EMBLEMS.has(raw.emblem)
      ? raw.emblem
      : DEFAULT_QR_CARD.emblem,
    caption,
    showRecipient:
      typeof raw.showRecipient === "boolean"
        ? raw.showRecipient
        : DEFAULT_QR_CARD.showRecipient,
  };
}

export function validateQrCardConfig(qr, { hasUnsafeCtrl, hasLineBreak }) {
  if (!qr || typeof qr !== "object" || Array.isArray(qr)) return false;
  if (!VALID_QR_PRESETS.has(qr.preset)) return false;
  if (!Object.hasOwn(QR_PAPER_COLORS, qr.paper)) return false;
  if (!Object.hasOwn(QR_INK_COLORS, qr.ink)) return false;
  if (!VALID_QR_DOTS.has(qr.dotStyle)) return false;
  if (!VALID_QR_FRAMES.has(qr.frame)) return false;
  if (!VALID_QR_EMBLEMS.has(qr.emblem)) return false;
  if (
    typeof qr.caption !== "string" ||
    qr.caption.length > MAX_QR_CAPTION ||
    hasUnsafeCtrl(qr.caption) ||
    hasLineBreak(qr.caption)
  )
    return false;
  if (typeof qr.showRecipient !== "boolean") return false;
  return true;
}

const STEP2_PAPER_TO_QR = {
  Cream: "cream",
  Ivory: "ivory",
  Pearl: "mist",
  Almond: "champagne",
  "Antique Linen": "linen",
  Sand: "champagne",
  Rose: "blush",
  "Dusty Rose": "dustyRose",
  Peach: "peach",
  Butter: "butter",
  Sage: "sage",
  "Sage Mist": "sage",
  Mint: "mint",
  Lilac: "lavender",
  Sky: "sky",
  Slate: "mist",
};

const STEP2_INK_TO_QR = {
  Wine: "burgundy",
  Burgundy: "burgundy",
  Sepia: "cocoa",
  Espresso: "espresso",
  Forest: "forest",
  Navy: "navy",
  Indigo: "slate",
  Plum: "plum",
  Black: "charcoal",
  Charcoal: "charcoal",
};

const STEP2_BOTANICAL_CORNERS = new Set([
  "Sprigs",
  "Laurel",
  "Blooms",
  "Acorn",
  "Wisteria",
  "Berries",
  "Lotus",
]);

/**
 * Resolves the concrete visual appearance of a QR Keepsake Card.
 * When `preset === "match-letter"`, harmonizes automatically with the letter's
 * actual Step 2 paper color, ink tone, border/corner detail, wax seal, and lettering style.
 */
export function resolveQrCardStyle(rawQr, letter = null) {
  const qr = normalizeQrCard(rawQr);
  if (qr.preset === "match-letter" && letter) {
    const paperKey = STEP2_PAPER_TO_QR[letter.paper] || "ivory";
    const inkKey = STEP2_INK_TO_QR[letter.ink] || "burgundy";
    let frame = "hairline";
    if (letter.border === "Air mail") {
      frame = "airmail";
    } else if (letter.border === "Scallop") {
      frame = "scallop";
    } else if (letter.border === "Gilt" || letter.border === "Filigree") {
      frame = "gilded";
    } else if (letter.corner === "Bows") {
      frame = "ribbon";
    } else if (
      letter.border === "Botanical" ||
      STEP2_BOTANICAL_CORNERS.has(letter.corner)
    ) {
      frame = "botanical";
    } else if (
      letter.border === "None" &&
      (!letter.corner || letter.corner === "None")
    ) {
      frame = "minimal";
    }
    let emblem = "envelope";
    if (letter.seal && letter.seal !== "None") {
      if (letter.sealDesign === "Crescent") {
        emblem = "moon";
      } else if (["Star", "Sunburst"].includes(letter.sealDesign)) {
        emblem = "star";
      } else if (letter.sealDesign === "Butterfly") {
        emblem = "butterfly";
      } else if (letter.sealDesign === "Quill") {
        emblem = "quill";
      } else if (letter.sealDesign === "Ribbon") {
        emblem = "bow";
      } else if (["Rose", "Lotus"].includes(letter.sealDesign)) {
        emblem = "flower";
      } else if (letter.sealDesign === "Letter") {
        emblem = "envelope";
      } else {
        emblem = "wax-seal";
      }
    } else if (letter.stamp === "Heart") {
      emblem = "heart";
    } else if (letter.stamp === "Star") {
      emblem = "star";
    } else if (letter.stamp === "Moon") {
      emblem = "moon";
    } else if (letter.stamp === "Butterfly") {
      emblem = "butterfly";
    } else if (letter.stamp === "Bow") {
      emblem = "bow";
    } else if (["Flower", "Rose", "Tulip"].includes(letter.stamp)) {
      emblem = "flower";
    } else {
      emblem = "none";
    }
    const dotStyle =
      letter.font === "Sans" || letter.font === "Typewriter"
        ? "classic"
        : letter.font === "Script" || letter.font === "Italic"
          ? "soft"
          : letter.font === "Formal"
            ? "classy"
            : "rounded";
    return {
      ...qr,
      paper: paperKey,
      ink: inkKey,
      dotStyle,
      frame,
      emblem,
    };
  }
  const presetDef = QR_CARD_PRESETS.find((p) => p.id === qr.preset);
  if (presetDef && !presetDef.dynamic) {
    return {
      ...qr,
      ...presetDef.config,
    };
  }
  return qr;
}
