export const go = (route) => {
  location.hash = route;
};

export const editorPages = ["write", "style", "extras", "opening", "preview"];

// Older releases saved a recovery code in localStorage. Give an existing
// visitor one chance to reconnect before removing that copy. Never write
// a code back to browser storage.
const LEGACY_DESK_KEY = "alc-desk-code";

function legacyDeskCode() {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(LEGACY_DESK_KEY) || "";
  } catch {
    return "";
  }
}

export function parseHashRoute(
  rawHash = typeof location !== "undefined" ? location.hash : "",
) {
  const hashPart = String(rawHash || "").replace(/^#/, "");
  const qIdx = hashPart.indexOf("?");
  const cleanPath = qIdx === -1 ? hashPart : hashPart.slice(0, qIdx);
  const queryString = qIdx === -1 ? "" : hashPart.slice(qIdx + 1);
  const [page = "", id] = cleanPath.split("/");
  return { cleanPath, page, id, queryString };
}

// =========================================================================
// In-Memory Stale-While-Revalidate (SWR) Route Cache
// Keyed to the active anonymous desk so switching between Write, Steps 1-5,
// and My Letters renders in 0ms while silently refreshing in the background.
// Never caches recipient share links (#read/:token) so revocations take effect
// immediately.
// =========================================================================
const MAX_CACHE_ENTRIES = 24;
const routeCache = new Map();
let cachedDeskId = null;

function cacheKeyForPath(path) {
  const { page, id } = parseHashRoute(path);
  if (page === "letters") return "letters";
  if (editorPages.includes(page) && id) return "letter:" + id;
  return "";
}

function touchDeskScope(desk) {
  const nextId = desk?.id || null;
  if (nextId && cachedDeskId && nextId !== cachedDeskId) {
    routeCache.clear();
  }
  if (nextId) cachedDeskId = nextId;
}

export function clearRouteCache() {
  routeCache.clear();
  cachedDeskId = null;
}

export function invalidateRouteCache(keyOrPrefix = "") {
  if (!keyOrPrefix) {
    routeCache.clear();
    return;
  }
  if (routeCache.has(keyOrPrefix)) {
    routeCache.delete(keyOrPrefix);
    return;
  }
  for (const key of routeCache.keys()) {
    if (key.startsWith(keyOrPrefix)) routeCache.delete(key);
  }
}

export function peekRouteCache(path) {
  const key = cacheKeyForPath(path);
  if (!key) return null;
  const entry = routeCache.get(key);
  if (!entry) return null;
  // Refresh LRU order
  routeCache.delete(key);
  routeCache.set(key, entry);
  return entry;
}

export function primeRouteCache(pathOrKey, data, desk = null) {
  if (desk) touchDeskScope(desk);
  const key =
    pathOrKey === "letters" || pathOrKey.startsWith("letter:")
      ? pathOrKey
      : cacheKeyForPath(pathOrKey);
  if (!key || data === undefined) return;
  if (routeCache.has(key)) routeCache.delete(key);
  routeCache.set(key, { data, desk: desk || null, ts: Date.now() });
  while (routeCache.size > MAX_CACHE_ENTRIES) {
    const oldest = routeCache.keys().next().value;
    routeCache.delete(oldest);
  }
}

async function fetchLettersSummary() {
  const headers = { Accept: "application/json" };
  const backup = legacyDeskCode();
  if (backup) headers["X-Desk-Backup"] = backup;
  let response;
  try {
    response = await fetch("/api/letters", {
      method: "GET",
      headers,
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    const error = new Error("Connection error. Please try again.");
    error.network = true;
    throw error;
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) {
    const error = new Error(
      result?.error ||
        (response.status >= 500
          ? "Something went wrong on our end. Please try again."
          : "Something went wrong. Please try again."),
    );
    error.status = response.status;
    throw error;
  }
  if (result?.desk?.code && backup) {
    try {
      window.localStorage.removeItem(LEGACY_DESK_KEY);
    } catch {
      /* ignore */
    }
  }
  if (result?.desk) touchDeskScope(result.desk);
  const data = {
    letters: Array.isArray(result.letters) ? result.letters : [],
    received: Array.isArray(result.received) ? result.received : [],
  };
  primeRouteCache("letters", data, result.desk || null);
  return { desk: result.desk || null, data };
}

export function loadData(path) {
  const { page, id } = parseHashRoute(path);
  if (page === "read") return api("seal", { token: id, withDesk: true });
  if (page === "letters") return fetchLettersSummary();
  if (editorPages.includes(page)) return api("get", { id, withDesk: true });
  return api("desk");
}

export function isSystemError(error) {
  if (!error) return false;
  if (error.network) return true;
  return (
    typeof error.status === "number" &&
    error.status >= 500 &&
    error.status !== 501
  );
}

const MUTATING_LIST_ACTIONS = new Set([
  "new",
  "save",
  "save-qr",
  "finish",
  "revoke",
  "edit",
  "open",
  "delete",
  "remove-received",
  "complete",
  "detach",
]);

export async function api(action, values = {}) {
  const headers = { "Content-Type": "application/json", "X-Letter": "1" };
  const backup = action === "desk" || values.withDesk ? legacyDeskCode() : "";
  if (backup) headers["X-Desk-Backup"] = backup;
  const serialized = JSON.stringify(values);
  let response;
  try {
    response = await fetch("/api/" + action, {
      method: "POST",
      headers,
      body: serialized,
      keepalive: action === "save" && serialized.length < 15000,
      signal: AbortSignal.timeout(
        ["complete", "delete", "detach"].includes(action) ? 60000 : 15000,
      ),
    });
  } catch {
    const error = new Error("Connection error. Please try again.");
    error.network = true;
    throw error;
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) {
    const error = new Error(
      result?.error ||
        (response.status >= 500
          ? "Something went wrong on our end. Please try again."
          : "Something went wrong. Please try again."),
    );
    error.status = response.status;
    error.field = result?.field;
    throw error;
  }
  if (result?.desk?.code && (backup || action === "desk-restore")) {
    try {
      window.localStorage.removeItem(LEGACY_DESK_KEY);
    } catch {
      /* The browser may block storage access. */
    }
  }

  // Keep in-memory SWR cache consistent across every API mutation & read
  if (action === "desk-restore") {
    clearRouteCache();
    if (result?.desk) touchDeskScope(result.desk);
  } else {
    if (result?.desk) touchDeskScope(result.desk);
    if (action === "list") {
      const data = result.data !== undefined ? result.data : result;
      primeRouteCache("letters", data, result.desk || null);
    } else if (action === "get" && values?.id) {
      const data = result.data !== undefined ? result.data : result;
      primeRouteCache("letter:" + values.id, data, result.desk || null);
    } else if (action === "new") {
      const data = result.data !== undefined ? result.data : result;
      if (data?.id && data.status) {
        primeRouteCache("letter:" + data.id, data, result.desk || null);
      }
      invalidateRouteCache("letters");
    } else if (action === "delete" && values?.id) {
      invalidateRouteCache("letter:" + values.id);
      invalidateRouteCache("letters");
    } else if (
      ["finish", "revoke", "edit", "open"].includes(action) &&
      values?.id
    ) {
      if (result?.id) primeRouteCache("letter:" + values.id, result);
      else invalidateRouteCache("letter:" + values.id);
      invalidateRouteCache("letters");
    } else if (MUTATING_LIST_ACTIONS.has(action)) {
      invalidateRouteCache("letters");
    }
  }
  return result;
}

// =========================================================================
// Debounced Background Autosave with Dirty-Checking & Instant Flush
// Coalesces rapid typing in Steps 1-3 into a single background write after
// ~850ms of idle, skips no-op writes, and flushes immediately on navigation
// or media transfers so zero keystrokes are ever lost.
// =========================================================================
const AUTOSAVE_DEBOUNCE_MS = 850;
let pending = Promise.resolve();
let activeTransfers = 0;
let unsaved = false;
let activeFlusher = null;

export const flush = () => {
  if (activeFlusher) activeFlusher();
  return pending;
};
export const hasUnsaved = () => unsaved || activeTransfers > 0;
export const discardUnsaved = () => {
  unsaved = false;
};

function draftFingerprint(obj) {
  if (!obj || typeof obj !== "object") return "";
  const {
    id,
    status,
    token,
    created,
    updated,
    assets,
    isTimeCapsule,
    openAt,
    ...editable
  } = obj;
  try {
    return JSON.stringify(editable);
  } catch {
    return String(Date.now());
  }
}

export function draftWriter(initial, onStatus) {
  let updated = initial.updated;
  let lastSavedSig = draftFingerprint(initial);
  let next = null;
  let saving = false;
  let debounceTimer = 0;

  async function write() {
    saving = true;
    try {
      while (next) {
        const snapshot = next;
        next = null;
        const sig = draftFingerprint(snapshot);
        if (sig === lastSavedSig && !unsaved) {
          continue;
        }
        try {
          const saved = await api("save", { ...snapshot, updated });
          updated = Math.max(updated, saved.updated);
          lastSavedSig = sig;
          if (snapshot.id) {
            primeRouteCache("letter:" + snapshot.id, {
              ...snapshot,
              updated,
            });
          }
        } catch (error) {
          if (next && ![401, 404, 409].includes(error.status)) continue;
          next = null;
          unsaved = true;
          onStatus("Unsaved", error);
          return;
        }
      }
      unsaved = false;
      onStatus("Saved", null);
    } finally {
      saving = false;
    }
  }

  function kickNow() {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
      debounceTimer = 0;
    }
    if (next && !saving) {
      pending = pending.then(() => write());
    }
  }

  activeFlusher = kickNow;

  const writeDraft = (snapshot, { immediate = false } = {}) => {
    const sig = draftFingerprint(snapshot);
    if (!immediate && !unsaved && !next && sig === lastSavedSig) {
      return;
    }
    next = snapshot;
    unsaved = true;
    if (snapshot?.id) {
      primeRouteCache("letter:" + snapshot.id, { ...snapshot, updated });
    }
    onStatus("Saving…", null);
    if (immediate) {
      kickNow();
      return;
    }
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      debounceTimer = 0;
      if (!saving && next) pending = pending.then(() => write());
    }, AUTOSAVE_DEBOUNCE_MS);
  };

  writeDraft.revision = () => updated;
  writeDraft.advance = (version) => {
    if (Number.isFinite(version)) {
      updated = Math.max(updated, version);
    }
  };
  writeDraft.dispose = () => {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
      debounceTimer = 0;
    }
    if (activeFlusher === kickNow) activeFlusher = null;
  };
  return writeDraft;
}

function normalizeUploadMime(raw) {
  const clean = String(raw || "")
    .split(";")[0]
    .trim()
    .toLowerCase();
  if (clean === "image/jpg") return "image/jpeg";
  return clean;
}

function networkUploadError(message) {
  const err = new Error(
    message ||
      "Connection hiccup while uploading your file. Check your connection and try again.",
  );
  err.network = true;
  return err;
}

async function fetchUploadWithRetry(url, init, retries = 1) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fetch(url, {
        ...init,
        signal: AbortSignal.timeout(init.timeoutMs || 60000),
      });
    } catch (err) {
      lastErr = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 350 * (attempt + 1)));
      }
    }
  }
  throw networkUploadError(
    lastErr?.name === "TimeoutError"
      ? "Upload timed out. Please try again."
      : "Couldn’t reach the server to finish this upload. Please try again.",
  );
}

export async function uploadMedia(
  file,
  id,
  updated,
  rights,
  purpose = "",
  { batch = false } = {},
) {
  const cleanMime = normalizeUploadMime(file?.type);
  let bytes;
  try {
    bytes = await file.arrayBuffer();
  } catch {
    throw new Error("Could not read the selected file. Please choose it again.");
  }
  const byteSize = bytes.byteLength;
  const target = await api("prepare", {
    id,
    updated,
    rights,
    purpose: purpose || undefined,
    batch: batch || undefined,
    mime: cleanMime,
    size: byteSize,
  });
  if (!target.local) {
    const response = await fetchUploadWithRetry(
      target.url,
      {
        method: "PUT",
        body: bytes,
        credentials: "omit",
        referrerPolicy: "no-referrer",
        redirect: "error",
        headers: { "Content-Type": cleanMime },
        timeoutMs: 120000,
      },
      1,
    );
    if (!response.ok) {
      const err = new Error("The private upload failed. Please try again.");
      err.status = response.status;
      throw err;
    }
    return api("complete", {
      id,
      updated,
      key: target.key,
      purpose: purpose || undefined,
      batch: batch || undefined,
    });
  }
  const headers = {
    "Content-Type": cleanMime,
    "X-Letter": "1",
    "X-Letter-Id": id,
    "X-Revision": String(updated),
    "X-Audio-Rights": rights ? "yes" : "no",
  };
  const backup = legacyDeskCode();
  if (backup) headers["X-Desk-Backup"] = backup;
  if (purpose) headers["X-Asset-Purpose"] = purpose;
  if (batch) headers["X-Batch-Upload"] = "1";
  const response = await fetchUploadWithRetry(
    "/api/upload",
    {
      method: "POST",
      headers,
      body: bytes,
      timeoutMs: 60000,
    },
    1,
  );
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) {
    const err = new Error(
      result?.error ||
        (response.status === 413
          ? "This file is too large to upload. Try a smaller photo."
          : response.status >= 500
            ? "The server couldn’t save this file right now. Please try again."
            : "Could not attach this file. Please try again."),
    );
    err.status = response.status;
    throw err;
  }
  invalidateRouteCache("letters");
  return result;
}

// Guard hash navigation and refresh while one or more files are being transferred.
export function trackTransfer(task) {
  activeTransfers += 1;
  unsaved = true;
  const run = Promise.resolve()
    .then(task)
    .finally(() => {
      activeTransfers = Math.max(0, activeTransfers - 1);
      if (activeTransfers === 0) unsaved = false;
    });
  const prev = pending;
  pending = Promise.allSettled([prev, run]).then(() => {});
  return run;
}
