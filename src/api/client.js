export const go = (route) => {
  location.hash = route;
};

export const editorPages = ["write", "style", "extras", "opening", "preview"];

export function loadData(path) {
  const [page, id] = path.split("/");
  if (page === "read") return api("seal", { token: id, withSession: true });
  if (page === "letters") return api("list", { withSession: true });
  if (editorPages.includes(page)) return api("get", { id, withSession: true });
  return api("session");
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
  let response;
  try {
    response = await fetch("/api/" + action, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Letter": "1" },
      body: JSON.stringify(values),
      keepalive: action === "save" && JSON.stringify(values).length < 15000,
      signal: AbortSignal.timeout(
        ["complete", "delete", "detach", "delete-account"].includes(action)
          ? 60000
          : 15000,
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
    throw error;
  }
  return result;
}

// One request in flight per editor. While the server is busy, coalesce new
// keystrokes into the latest snapshot, without losing the saved revision.
let pending = Promise.resolve();
let unsaved = false;
export const flush = () => pending;
export const hasUnsaved = () => unsaved;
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
          updated = saved.updated;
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
    if (!saving) pending = write();
  };
  writeDraft.revision = () => updated;
  writeDraft.advance = (version) => {
    updated = version;
  };
  return writeDraft;
}

export async function uploadMedia(file, id, updated, rights) {
  const target = await api("prepare", {
    id,
    updated,
    rights,
    mime: file.type,
    size: file.size,
  });
  if (!target.local) {
    const response = await fetch(target.url, {
      method: "PUT",
      body: file,
      credentials: "omit",
      referrerPolicy: "no-referrer",
      redirect: "error",
      headers: { "Content-Type": file.type },
      signal: AbortSignal.timeout(120000),
    });
    if (!response.ok) throw new Error("The private upload failed. Try again.");
    return api("complete", { id, updated, key: target.key });
  }
  const response = await fetch("/api/upload", {
    method: "POST",
    headers: {
      "Content-Type": file.type,
      "X-Letter": "1",
      "X-Letter-Id": id,
      "X-Revision": String(updated),
      "X-Audio-Rights": rights ? "yes" : "no",
    },
    signal: AbortSignal.timeout(60000),
    body: file,
  });
  const result = await response.json();
  if (!response.ok)
    throw new Error(result.error || "Could not attach this file.");
  return result;
}
// Guard hash navigation and refresh while a file is being replaced or stored.
export function trackTransfer(task) {
  unsaved = true;
  pending = task().finally(() => {
    unsaved = false;
  });
  return pending;
}
