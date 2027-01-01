import { useEffect, useState } from "react";

const urlCache = new Map();
const decodedImageCache = new Map();
const pendingDecodes = new Map();
const MAX_DECODED_CACHE = 48;

function scopeKey({ id, token } = {}) {
  return token ? `t:${token}` : id ? `i:${id}` : "";
}

/**
 * Direct binary media GET URL backed by `Cache-Control: public, max-age=31536000, immutable`
 * for instant browser disk/memory cached image loads across reloads & recipient links.
 */
export function buildMediaUrl(assetKey, { id, token } = {}) {
  if (!assetKey) return "";
  if (token) {
    return `/api/media/${encodeURIComponent(assetKey)}?token=${encodeURIComponent(token)}`;
  }
  if (id) {
    return `/api/media/${encodeURIComponent(assetKey)}?id=${encodeURIComponent(id)}`;
  }
  return "";
}

/**
 * Prime the in-memory URL cache with a freshly compressed local `blob:` URL right after
 * upload so transitioning from an optimistic slot preview to a persisted server key has
 * zero flicker and zero redundant network download.
 */
export function primeAssetUrl(assetKey, scope, blobUrl) {
  const sc = scopeKey(scope);
  if (!assetKey || !sc || !blobUrl) return;
  const cacheKey = `${sc}:${assetKey}`;
  const prev = urlCache.get(cacheKey);
  if (prev && prev !== blobUrl && prev.startsWith("blob:")) {
    try {
      URL.revokeObjectURL(prev);
    } catch {
      /* ignore */
    }
    decodedImageCache.delete(prev);
  }
  urlCache.set(cacheKey, blobUrl);
  warmDecodedImage(blobUrl).catch(() => {});
}

export function evictAssetUrl(assetKey, scope) {
  const sc = scopeKey(scope);
  if (!assetKey || !sc) return;
  const cacheKey = `${sc}:${assetKey}`;
  const prev = urlCache.get(cacheKey);
  urlCache.delete(cacheKey);
  if (prev && prev.startsWith("blob:")) {
    decodedImageCache.delete(prev);
    try {
      URL.revokeObjectURL(prev);
    } catch {
      /* ignore */
    }
  }
  const direct = buildMediaUrl(assetKey, scope);
  if (direct) decodedImageCache.delete(direct);
}

export function getCachedDecodedImage(src) {
  if (!src) return null;
  const img = decodedImageCache.get(src) || null;
  if (img) {
    // Refresh LRU order
    decodedImageCache.delete(src);
    decodedImageCache.set(src, img);
  }
  return img;
}

/**
 * Decodes and caches an `HTMLImageElement` in memory so switching strip frames,
 * colors, captions, overlays, or exporting PNGs never re-fetches or re-decodes images.
 */
export function warmDecodedImage(src) {
  if (!src || typeof Image === "undefined") return Promise.resolve(null);
  const cached = getCachedDecodedImage(src);
  if (cached) return Promise.resolve(cached);
  const inflight = pendingDecodes.get(src);
  if (inflight) return inflight;

  const task = new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      const done = () => {
        if (decodedImageCache.size >= MAX_DECODED_CACHE) {
          const oldest = decodedImageCache.keys().next().value;
          if (oldest) decodedImageCache.delete(oldest);
        }
        decodedImageCache.set(src, img);
        pendingDecodes.delete(src);
        resolve(img);
      };
      if (typeof img.decode === "function") {
        img.decode().then(done, done);
      } else {
        done();
      }
    };
    img.onerror = () => {
      pendingDecodes.delete(src);
      reject(new Error("Could not decode image"));
    };
    img.src = src;
  });
  pendingDecodes.set(src, task);
  return task;
}

/**
 * Returns the fastest cached URL for a letter attachment:
 * - Images return either the primed local `blob:` URL or the direct `GET /api/media/:key`
 *   URL synchronously on render #1 (0ms waterfall, backed by immutable browser HTTP cache)
 *   and keep the decoded image warm in memory.
 * - Non-image binary attachments keep authenticated `POST /api/media` chunked blob loading.
 */
export function useAssetUrl(assetKey, { id, token, assets } = {}) {
  const sc = scopeKey({ id, token });
  const cacheKey = assetKey && sc ? `${sc}:${assetKey}` : "";
  const assetMeta = Array.isArray(assets)
    ? assets.find((a) => a.key === assetKey)
    : null;
  const expectedMime = assetMeta?.mime || "";
  const isNonImage = Boolean(expectedMime && !expectedMime.startsWith("image/"));

  const resolvedImmediate = !assetKey || !sc
    ? ""
    : urlCache.get(cacheKey) ||
      (!isNonImage ? buildMediaUrl(assetKey, { id, token }) : "");

  const [url, setUrl] = useState(resolvedImmediate);

  const expectedSize = assetMeta?.size || 0;

  useEffect(() => {
    if (!assetKey || !sc) {
      setUrl("");
      return;
    }
    const primed = urlCache.get(cacheKey);
    if (primed) {
      setUrl(primed);
      if (!isNonImage) warmDecodedImage(primed).catch(() => {});
      return;
    }
    if (!isNonImage) {
      const directUrl = buildMediaUrl(assetKey, { id, token });
      setUrl(directUrl);
      warmDecodedImage(directUrl).catch(() => {});
      return;
    }

    const controller = new AbortController();
    let active = true;

    async function fetchMedia() {
      const blocks = [];
      let mime = expectedMime || "application/octet-stream";
      if (expectedSize > 0) {
        for (let offset = 0; offset < expectedSize; ) {
          const r = await fetch("/api/media", {
            method: "POST",
            headers: { "X-Letter": "1", "Content-Type": "application/json" },
            body: JSON.stringify(
              token
                ? { key: assetKey, token, offset }
                : { key: assetKey, id, offset },
            ),
            signal: controller.signal,
          });
          if (!r.ok) throw new Error("Media unavailable");
          mime = r.headers.get("content-type") || mime;
          const chunk = await r.blob();
          if (!chunk.size) break;
          blocks.push(chunk);
          offset += chunk.size;
        }
      } else {
        const r = await fetch("/api/media", {
          method: "POST",
          headers: { "X-Letter": "1", "Content-Type": "application/json" },
          body: JSON.stringify(
            token ? { key: assetKey, token, offset: 0 } : { key: assetKey, id, offset: 0 },
          ),
          signal: controller.signal,
        });
        if (!r.ok) throw new Error("Media unavailable");
        mime = r.headers.get("content-type") || mime;
        blocks.push(await r.blob());
      }
      const blob = new Blob(blocks, { type: mime });
      const blobUrl = URL.createObjectURL(blob);
      if (!active || controller.signal.aborted) {
        URL.revokeObjectURL(blobUrl);
        return;
      }
      urlCache.set(cacheKey, blobUrl);
      setUrl(blobUrl);
    }

    fetchMedia().catch(() => {
      if (active) setUrl("");
    });

    return () => {
      active = false;
      controller.abort();
    };
  }, [assetKey, sc, cacheKey, id, token, expectedSize, expectedMime, isNonImage]);

  return resolvedImmediate || url;
}
