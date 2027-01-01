// Shared soundtrack catalog, normalization, and Apple iTunes URL validation.
// Preserves legacy CC BY 3.0 `musicId` tracks for older letters while adding
// full iTunes Search API 30-second preview soundtracks (`soundtrack`).

export const musicLibrary = [
  {
    id: "cc-26157",
    title: "Heart On Redial",
    artist: "loveshadow",
    featuring: "Mana Junkie and Airtone",
    genre: "Acoustic",
    url: "https://ccmixter.org/files/Loveshadow/26157",
  },
  {
    id: "cc-62227",
    title: "Where the Moon Shines Bright",
    artist: "Kara Square",
    featuring: "Mr_Yesterday, Stefan Kartenberg",
    genre: "Folk",
    url: "https://ccmixter.org/files/mindmapthat/62227",
  },
  {
    id: "cc-28153",
    title: "Love Will Open Your Heart (Dance Mix)",
    artist: "J.Lang",
    featuring: "Machines_In_Transit, Alexandra Hamnede",
    genre: "Pop",
    url: "https://ccmixter.org/files/djlang59/28153",
  },
  {
    id: "cc-22835",
    title: "winterSunlight",
    artist: "airtone",
    featuring: "Leza Boyland",
    genre: "Chill",
    url: "https://ccmixter.org/files/airtone/22835",
  },
  {
    id: "cc-41275",
    title: "Secret Things",
    artist: "Madam Snowflake",
    featuring: "Ivan Chew, spinningmerkaba",
    genre: "Folk",
    url: "https://ccmixter.org/files/snowflake/41275",
  },
  {
    id: "cc-47457",
    title: "Homesick (Keymix)",
    artist: "keytronic",
    featuring: "Kizzylotus",
    genre: "Chill",
    url: "https://ccmixter.org/files/Keytronic/47457",
  },
  {
    id: "cc-24847",
    title: "Harmony",
    artist: "wellman",
    featuring: "Snowflake (vocals), Pitx (guitar)",
    genre: "Acoustic",
    url: "https://ccmixter.org/files/wellman/24847",
  },
  {
    id: "cc-46164",
    title: "A Foolish Game",
    artist: "Madam Snowflake",
    featuring: "Admiral Bob",
    genre: "Acoustic",
    url: "https://ccmixter.org/files/snowflake/46164",
  },
  {
    id: "cc-35396",
    title: "Flyer",
    artist: "Madam Snowflake",
    featuring: "Alex Beroza",
    genre: "Pop",
    url: "https://ccmixter.org/files/snowflake/35396",
  },
  {
    id: "cc-40622",
    title: "Auld Lang Syne",
    artist: "Jeris",
    featuring: "SackJo22, Admiral Bob (admiralbob77)",
    genre: "Folk",
    url: "https://ccmixter.org/files/VJ_Memes/40622",
  },
  {
    id: "cc-59709",
    title: "Unify",
    artist: "Madam Snowflake",
    featuring: "Apoxode",
    genre: "Chill",
    url: "https://ccmixter.org/files/snowflake/59709",
  },
  {
    id: "cc-54335",
    title: "Hanging Eleven",
    artist: "Kara Square",
    featuring: "Blue Wave Theory",
    genre: "Rock",
    url: "https://ccmixter.org/files/mindmapthat/54335",
  },
];

export function musicTrack(id) {
  return musicLibrary.find((track) => track.id === id);
}

const CTRL_RE =
  /[\u0000-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/g;
const LINE_BREAK_RE = /[\r\n\u2028\u2029]+/g;

function cleanText(val, max) {
  if (typeof val !== "string") return "";
  return val.replace(LINE_BREAK_RE, " ").replace(CTRL_RE, "").trim().slice(0, max);
}

function parseHttpsUrl(raw) {
  if (typeof raw !== "string" || raw.length > 600) return null;
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== "https:") return null;
    return u;
  } catch {
    return null;
  }
}

export function isTrustedAppleArtworkUrl(raw) {
  if (!raw) return true;
  const u = parseHttpsUrl(raw);
  if (!u) return false;
  return u.hostname === "mzstatic.com" || u.hostname.endsWith(".mzstatic.com");
}

export function isTrustedApplePreviewUrl(raw) {
  const u = parseHttpsUrl(raw);
  if (!u) return false;
  return (
    u.hostname.endsWith(".itunes.apple.com") ||
    u.hostname.endsWith(".apple.com") ||
    u.hostname.endsWith(".mzstatic.com")
  );
}

export function isTrustedAppleStoreUrl(raw) {
  const u = parseHttpsUrl(raw);
  if (!u) return false;
  return (
    u.hostname === "music.apple.com" ||
    u.hostname === "itunes.apple.com" ||
    u.hostname.endsWith(".music.apple.com")
  );
}

export function upgradeAppleArtworkUrl(raw) {
  if (typeof raw !== "string" || !raw.trim()) return "";
  const upgraded = raw
    .trim()
    .replace(/^http:\/\//i, "https://")
    .replace(/\/\d+x\d+bb\.(jpg|jpeg|png|webp)$/i, "/300x300bb.$1");
  return isTrustedAppleArtworkUrl(upgraded) ? upgraded : "";
}

export function normalizeSoundtrack(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const trackId = Number(raw.trackId);
  if (!Number.isSafeInteger(trackId) || trackId <= 0) return null;
  const trackName = cleanText(raw.trackName, 160);
  const artistName = cleanText(raw.artistName, 140);
  const albumName = cleanText(raw.albumName || "", 160);
  const artworkUrl = upgradeAppleArtworkUrl(raw.artworkUrl || "");
  const previewUrl =
    typeof raw.previewUrl === "string"
      ? raw.previewUrl.trim().replace(/^http:\/\//i, "https://")
      : "";
  const trackViewUrl =
    typeof raw.trackViewUrl === "string"
      ? raw.trackViewUrl.trim().replace(/^http:\/\//i, "https://")
      : "";
  if (
    !trackName ||
    !artistName ||
    !isTrustedApplePreviewUrl(previewUrl) ||
    !isTrustedAppleStoreUrl(trackViewUrl)
  ) {
    return null;
  }
  return {
    trackId,
    trackName,
    artistName,
    albumName,
    artworkUrl,
    previewUrl,
    trackViewUrl,
    isExplicit: Boolean(raw.isExplicit),
    previewDurationSec: 30,
  };
}

export function validateSoundtrack(raw) {
  if (raw === null || raw === undefined) return true;
  if (typeof raw !== "object" || Array.isArray(raw)) return false;
  const normalized = normalizeSoundtrack(raw);
  if (!normalized) return false;
  if (raw.artworkUrl && !isTrustedAppleArtworkUrl(raw.artworkUrl.replace(/^http:\/\//i, "https://"))) {
    return false;
  }
  return true;
}

/**
 * Resolves either a new Apple Music / iTunes soundtrack or a legacy ccMixter track
 * into a unified descriptor used across Step 3, Step 5, Opening Preview, and Recipient View.
 */
export function resolveSongDescriptor(source) {
  if (!source) return null;
  const apple = normalizeSoundtrack(source.soundtrack);
  if (apple) {
    return {
      ...apple,
      id: `itunes-${apple.trackId}`,
      provider: "apple",
      title: apple.trackName,
      artist: apple.artistName,
      album: apple.albumName,
      url: apple.trackViewUrl,
    };
  }
  const legacy = musicTrack(source.musicId);
  if (legacy) {
    return {
      ...legacy,
      provider: "cc",
      trackId: null,
      trackName: legacy.title,
      artistName: legacy.artist,
      albumName: "",
      artworkUrl: "",
      previewUrl: "/music/" + legacy.id + ".mp3",
      trackViewUrl: legacy.url,
      isExplicit: false,
      previewDurationSec: 30,
    };
  }
  return null;
}
