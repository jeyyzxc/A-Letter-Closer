import {
  isTrustedApplePreviewUrl,
  isTrustedAppleStoreUrl,
  upgradeAppleArtworkUrl,
} from "../shared/music.mjs";

const ITUNES_SEARCH_URL = "https://itunes.apple.com/search";
const ITUNES_LOOKUP_URL = "https://itunes.apple.com/lookup";
const CACHE_TTL_MS = 15 * 60 * 1000;
const CACHE_MAX_ENTRIES = 250;
const UPSTREAM_WINDOW_MS = 60 * 1000;
const UPSTREAM_MAX_CALLS_PER_MIN = 18;
const FETCH_TIMEOUT_MS = 8500;
const MAX_RESULTS = 12;

const cache = new Map();
const upstreamTimestamps = [];

const KARAOKE_RE =
  /\b(karaoke|instrumental tribute|tribute to|originally performed by|made famous by|in the style of|backing track|minus one|sing along|ringtone|lullaby version|8-bit|music box cover|piano cover|acoustic cover|cover version)\b/i;

const KARAOKE_ARTIST_RE =
  /\b(karaoke|prosource|ameritz|midifine|sing king|tribute band|hit crew|party tyme|mega tracks|starlite|zoom karaoke|backing tracks)\b/i;

const USER_WANTS_KARAOKE_RE = /\b(karaoke|instrumental|minus one|backing track)\b/i;

/**
 * Normalizes spacing, diacritics, punctuation, and "&" / "and" / "n" variations
 * so searches like "ben and ben" or "ben n ben" match "Ben&Ben" cleanly.
 */
function foldForMatch(text) {
  return String(text || "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\s*&\s*/g, " and ")
    .replace(/\b['’]?n['’]?\b/g, " and ")
    .replace(/[^a-z0-9\s]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function compactFold(text) {
  return foldForMatch(text).replace(/\band\b/g, "").replace(/\s+/g, "");
}

/**
 * Normalizes raw user queries cleanly before calling Apple's iTunes Search API.
 * Never logs or persists user queries.
 */
export function normalizeSearchQuery(raw) {
  if (typeof raw !== "string") return "";
  let q = raw
    .replace(/[\u0000-\u001F\u007F-\u009F]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100);
  // Canonicalize well-known Filipino/band ampersand shorthand ("ben and ben" / "ben n ben" -> "Ben&Ben")
  q = q.replace(/\bben\s+(?:and|&|['’]?n['’]?)\s+ben\b/gi, "Ben&Ben");
  return q;
}

function cacheGet(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    cache.delete(key);
    return null;
  }
  // Refresh LRU recency
  cache.delete(key);
  cache.set(key, entry);
  return entry.value;
}

function cacheSet(key, value) {
  if (cache.size >= CACHE_MAX_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) cache.delete(oldestKey);
  }
  cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
}

function consumeUpstreamQuota() {
  const now = Date.now();
  while (upstreamTimestamps.length && upstreamTimestamps[0] <= now - UPSTREAM_WINDOW_MS) {
    upstreamTimestamps.shift();
  }
  if (upstreamTimestamps.length >= UPSTREAM_MAX_CALLS_PER_MIN) {
    return false;
  }
  upstreamTimestamps.push(now);
  return true;
}

function toTrackDto(item) {
  if (!item || typeof item !== "object") return null;
  if (item.wrapperType && item.wrapperType !== "track") return null;
  if (item.kind && item.kind !== "song") return null;
  const trackId = Number(item.trackId);
  if (!Number.isSafeInteger(trackId) || trackId <= 0) return null;
  const trackName = typeof item.trackName === "string" ? item.trackName.trim() : "";
  const artistName = typeof item.artistName === "string" ? item.artistName.trim() : "";
  const albumName =
    typeof item.collectionName === "string" ? item.collectionName.trim() : "";
  const previewUrl =
    typeof item.previewUrl === "string"
      ? item.previewUrl.trim().replace(/^http:\/\//i, "https://")
      : "";
  const trackViewUrl =
    typeof item.trackViewUrl === "string"
      ? item.trackViewUrl.trim().replace(/^http:\/\//i, "https://")
      : "";
  const artworkUrl = upgradeAppleArtworkUrl(
    item.artworkUrl100 || item.artworkUrl60 || item.artworkUrl30 || "",
  );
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
    trackName: trackName.slice(0, 160),
    artistName: artistName.slice(0, 140),
    albumName: albumName.slice(0, 160),
    artworkUrl,
    previewUrl,
    trackViewUrl,
    isExplicit:
      item.trackExplicitness === "explicit" ||
      item.collectionExplicitness === "explicit",
    previewDurationSec: 30,
  };
}

function isKaraokeOrCover(track) {
  const title = `${track.trackName} ${track.albumName}`;
  return KARAOKE_RE.test(title) || KARAOKE_ARTIST_RE.test(track.artistName);
}

export function rankAndFilterTracks(rawItems, rawQuery, limit = MAX_RESULTS) {
  const qFold = foldForMatch(rawQuery);
  const qCompact = compactFold(rawQuery);
  const qTokens = qFold.split(" ").filter(Boolean);
  const wantsKaraoke = USER_WANTS_KARAOKE_RE.test(rawQuery);

  const scored = [];
  for (let idx = 0; idx < rawItems.length; idx++) {
    const dto = toTrackDto(rawItems[idx]);
    if (!dto) continue;
    const titleFold = foldForMatch(dto.trackName);
    const artistFold = foldForMatch(dto.artistName);
    const albumFold = foldForMatch(dto.albumName);
    const combinedFold = `${artistFold} ${titleFold}`;
    const artistCompact = compactFold(dto.artistName);
    const titleCompact = compactFold(dto.trackName);
    const karaoke = isKaraokeOrCover(dto);

    let score = Math.max(0, 40 - idx); // gentle tie-breaker preserving Apple relevance

    // Exact & strong artist / title alignment
    if (artistFold === qFold || (qCompact && artistCompact === qCompact)) score += 140;
    else if (artistFold.startsWith(qFold) || (qCompact && artistCompact.startsWith(qCompact))) score += 95;
    else if (artistFold.includes(qFold) || (qCompact && artistCompact.includes(qCompact))) score += 68;

    if (titleFold === qFold || (qCompact && titleCompact === qCompact)) score += 135;
    else if (titleFold.startsWith(qFold)) score += 88;
    else if (titleFold.includes(qFold)) score += 62;

    if (qTokens.length > 1) {
      const matchedTokens = qTokens.filter(
        (tok) => combinedFold.includes(tok) || albumFold.includes(tok),
      ).length;
      if (matchedTokens === qTokens.length) score += 75;
      else score += matchedTokens * 18;
    }

    // Push karaoke / tribute / cover clutter firmly to the bottom unless explicitly requested
    if (karaoke && !wantsKaraoke) {
      score -= 260;
    }

    scored.push({ dto, score, karaoke, dedupKey: `${titleFold}::${artistFold}` });
  }

  // Sort highest score first before deduplicating so official tracks win over karaoke dupes
  scored.sort((a, b) => b.score - a.score);

  const seen = new Set();
  const deduped = [];
  for (const entry of scored) {
    if (seen.has(entry.dedupKey)) continue;
    seen.add(entry.dedupKey);
    deduped.push(entry.dto);
    if (deduped.length >= limit) break;
  }
  return deduped;
}

async function fetchItunesJson(url, fetchImpl = fetch) {
  if (!consumeUpstreamQuota()) {
    const err = new Error("Music search is busy right now. Please try again in a moment.");
    err.status = 429;
    throw err;
  }
  let res;
  try {
    // Strictly zero client PII headers (no cookies, no X-Forwarded-For, no user identity)
    res = await fetchImpl(url, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
  } catch (err) {
    const wrapped = new Error(
      err?.name === "TimeoutError"
        ? "Song search timed out. Please try again."
        : "Song search is temporarily unavailable. Please try again.",
    );
    wrapped.status = 503;
    throw wrapped;
  }

  if (res.status === 403 || res.status === 429) {
    const err = new Error("Song search is temporarily paused due to high traffic. Try again shortly.");
    err.status = 429;
    throw err;
  }
  if (!res.ok) {
    const err = new Error("Could not reach the song catalog right now.");
    err.status = 502;
    throw err;
  }

  const data = await res.json().catch(() => null);
  if (!data || !Array.isArray(data.results)) {
    return [];
  }
  return data.results;
}

/**
 * Searches Apple's iTunes Search API with PH-first OPM support, US fallback,
 * anti-karaoke ranking, 15-minute TTL cache, and zero PII/query persistence.
 */
export async function searchItunesTracks(rawQuery, { fetchImpl = fetch } = {}) {
  const normalized = normalizeSearchQuery(rawQuery);
  if (!normalized) return { results: [], cached: true };

  const cacheKey = "search:" + foldForMatch(normalized);
  const hit = cacheGet(cacheKey);
  if (hit) return { results: hit, cached: true };

  const buildUrl = (country) => {
    const params = new URLSearchParams({
      term: normalized,
      country,
      media: "music",
      entity: "song",
      explicit: "Yes",
      limit: "25",
    });
    return `${ITUNES_SEARCH_URL}?${params.toString()}`;
  };

  let raw = await fetchItunesJson(buildUrl("PH"), fetchImpl);
  let ranked = rankAndFilterTracks(raw, normalized, MAX_RESULTS);

  // Graceful fallback to US storefront if PH returns zero valid previewable tracks
  if (!ranked.length) {
    raw = await fetchItunesJson(buildUrl("US"), fetchImpl);
    ranked = rankAndFilterTracks(raw, normalized, MAX_RESULTS);
  }

  cacheSet(cacheKey, ranked);
  return { results: ranked, cached: false };
}

/**
 * Refreshes an Apple track by trackId (e.g., if a saved letter's previewUrl expired).
 */
export async function lookupItunesTrack(rawId, { fetchImpl = fetch } = {}) {
  const idStr = String(rawId || "").trim();
  if (!/^\d{4,15}$/.test(idStr)) {
    const err = new Error("Invalid track ID.");
    err.status = 400;
    throw err;
  }

  const cacheKey = "lookup:" + idStr;
  const hit = cacheGet(cacheKey);
  if (hit !== null) return { track: hit, cached: true };

  const buildUrl = (country) => {
    const params = new URLSearchParams({
      id: idStr,
      entity: "song",
      country,
    });
    return `${ITUNES_LOOKUP_URL}?${params.toString()}`;
  };

  let raw = await fetchItunesJson(buildUrl("PH"), fetchImpl);
  let track = raw.map(toTrackDto).find(Boolean) || null;

  if (!track) {
    raw = await fetchItunesJson(buildUrl("US"), fetchImpl);
    track = raw.map(toTrackDto).find(Boolean) || null;
  }

  cacheSet(cacheKey, track);
  return { track, cached: false };
}

export function clearMusicCache() {
  cache.clear();
  upstreamTimestamps.length = 0;
}
