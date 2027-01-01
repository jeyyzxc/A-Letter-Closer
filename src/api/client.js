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

export function loadData(path) {
  const { page, id } = parseHashRoute(path);
  if (page === "read") return api("seal", { token: id, withDesk: true });
  if (page === "letters") return api("list", { withDesk: true });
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

export async function api(action, values = {}) {
  const headers = { "Content-Type": "application/json", "X-Letter": "1" };
  const backup = action === "desk" || values.withDesk ? legacyDeskCode() : "";
  if (backup) headers["X-Desk-Backup"] = backup;
  let response;
  try {
    response = await fetch("/api/" + action, {
      method: "POST",
      headers,
      body: JSON.stringify(values),
      keepalive: action === "save" && JSON.stringify(values).length < 15000,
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
  return result;
}

// One request in flight per editor. While the server is busy, coalesce new
// keystrokes into the latest snapshot, without losing the saved revision.
let pending = Promise.resolve();
let activeTransfers = 0;
let unsaved = false;
export const flush = () => pending;
export const hasUnsaved = () => unsaved || activeTransfers > 0;
export const discardUnsaved = () => {
  unsaved = false;
};
export function draftWriter(initial, onStatus) {
  let updated = initial.updated;
  let next,
    saving = false;
  async function write() {
    saving = true;
    try {
      while (next) {
        const snapshot = next;
        next = null;
        try {
          const saved = await api("save", { ...snapshot, updated });
          updated = Math.max(updated, saved.updated);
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
  const writeDraft = (snapshot) => {
    next = snapshot;
    unsaved = true;
    onStatus("Saving…", null);
    if (!saving) pending = pending.then(() => write());
  };
  writeDraft.revision = () => updated;
  writeDraft.advance = (version) => {
    if (Number.isFinite(version)) {
      updated = Math.max(updated, version);
    }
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
