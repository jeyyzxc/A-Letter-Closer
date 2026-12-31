import { useEffect, useState } from "react";

const urlCache = new Map();

/**
 * Loads a private or shared letter attachment by key via POST /api/media and returns
 * a CSP-safe blob: URL, cached cleanly across re-renders of the same key/scope.
 */
export function useAssetUrl(assetKey, { id, token, assets } = {}) {
  const scope = token ? `t:${token}` : id ? `i:${id}` : "";
  const cacheKey = assetKey && scope ? `${scope}:${assetKey}` : "";
  const [url, setUrl] = useState(() => (cacheKey ? urlCache.get(cacheKey) || "" : ""));

  const assetMeta = Array.isArray(assets)
    ? assets.find((a) => a.key === assetKey)
    : null;
  const expectedSize = assetMeta?.size || 0;
  const expectedMime = assetMeta?.mime || "";

  useEffect(() => {
    if (!assetKey || !scope) {
      setUrl("");
      return;
    }
    const existing = urlCache.get(cacheKey);
    if (existing) {
      setUrl(existing);
      return;
    }
    const controller = new AbortController();
    let active = true;

    async function fetchMedia() {
      const blocks = [];
      let mime = expectedMime || "image/webp";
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
  }, [assetKey, scope, cacheKey, id, token, expectedSize, expectedMime]);

  return url;
}
