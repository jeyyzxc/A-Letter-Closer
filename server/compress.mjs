import { constants as zlibConstants, createBrotliCompress, createGzip } from "node:zlib";

const COMPRESSIBLE_RE =
  /^(?:text\/|application\/(?:json|javascript|xml|xhtml\+xml)|image\/svg\+xml)/i;
const MIN_BYTES = 512;

function pickEncoding(acceptEncoding) {
  if (typeof acceptEncoding !== "string" || !acceptEncoding) return null;
  const lower = acceptEncoding.toLowerCase();
  if (/\bbr\b/.test(lower) && !/\bbr\s*;\s*q=0(?:\.0+)?\b/.test(lower)) {
    return "br";
  }
  if (/\bgzip\b/.test(lower) && !/\bgzip\s*;\s*q=0(?:\.0+)?\b/.test(lower)) {
    return "gzip";
  }
  return null;
}

function makeCompressor(encoding) {
  if (encoding === "br") {
    return createBrotliCompress({
      params: {
        [zlibConstants.BROTLI_PARAM_QUALITY]: 4,
      },
    });
  }
  return createGzip({ level: 6 });
}

/**
 * Lightweight zero-dependency Brotli + gzip Express compression middleware.
 * Compresses JSON, HTML, CSS, JS, and SVG responses >= 512 bytes while skipping
 * already-compressed binary media (WebP, JPEG, PNG, WOFF2, audio) and 204/304.
 */
export function compress() {
  return function compressionMiddleware(req, res, next) {
    if (req.method === "HEAD") return next();
    const encoding = pickEncoding(req.headers["accept-encoding"]);
    if (!encoding) return next();

    const origWrite = res.write.bind(res);
    const origEnd = res.end.bind(res);
    const origOn = res.on.bind(res);

    let stream = null;
    let decided = false;
    let bypassed = false;
    let pendingChunks = [];
    let pendingLength = 0;

    function shouldCompress(totalBytes) {
      if (res.statusCode === 204 || res.statusCode === 304) return false;
      if (res.getHeader("content-encoding")) return false;
      const cc = String(res.getHeader("cache-control") || "");
      if (/\bno-transform\b/i.test(cc)) return false;
      const ct = String(res.getHeader("content-type") || "");
      if (!COMPRESSIBLE_RE.test(ct)) return false;
      const declaredLen = Number(res.getHeader("content-length"));
      if (Number.isFinite(declaredLen) && declaredLen > 0) {
        return declaredLen >= MIN_BYTES;
      }
      return totalBytes >= MIN_BYTES;
    }

    function appendVary() {
      const existing = String(res.getHeader("vary") || "");
      if (!/\baccept-encoding\b/i.test(existing)) {
        res.setHeader(
          "Vary",
          existing ? `${existing}, Accept-Encoding` : "Accept-Encoding",
        );
      }
    }

    function startCompressed() {
      decided = true;
      appendVary();
      res.removeHeader("content-length");
      res.setHeader("Content-Encoding", encoding);
      stream = makeCompressor(encoding);
      let socketPaused = false;
      stream.on("data", (chunk) => {
        if (!origWrite(chunk)) {
          socketPaused = true;
          stream.pause();
        }
      });
      origOn("drain", () => {
        if (socketPaused) {
          socketPaused = false;
          stream?.resume();
        }
      });
      stream.on("drain", () => {
        if (!socketPaused) res.emit("drain");
      });
      stream.on("end", () => {
        origEnd();
      });
      stream.on("error", () => {
        try {
          origEnd();
        } catch {
          /* ignore */
        }
      });
      origOn("close", () => {
        if (stream && !stream.destroyed) stream.destroy();
      });
      let ok = true;
      for (const item of pendingChunks) {
        ok = stream.write(item.chunk, item.enc);
      }
      pendingChunks = [];
      return ok;
    }

    function startBypass() {
      decided = true;
      bypassed = true;
      let ok = true;
      for (const item of pendingChunks) {
        ok = origWrite(item.chunk, item.enc);
      }
      pendingChunks = [];
      return ok;
    }

    res.write = function write(chunk, enc, cb) {
      if (typeof enc === "function") {
        cb = enc;
        enc = undefined;
      }
      if (bypassed) return origWrite(chunk, enc, cb);
      if (stream) return stream.write(chunk, enc, cb);

      const buf = Buffer.isBuffer(chunk)
        ? chunk
        : Buffer.from(chunk ?? "", enc || "utf8");
      pendingChunks.push({ chunk: buf, enc: undefined });
      pendingLength += buf.length;

      // Once we know content-type and either hit MIN_BYTES or see a non-compressible type, decide
      const ct = String(res.getHeader("content-type") || "");
      if (ct && !COMPRESSIBLE_RE.test(ct)) {
        const ok = startBypass();
        cb?.();
        return ok;
      }
      if (pendingLength >= MIN_BYTES) {
        const ok = shouldCompress(pendingLength)
          ? startCompressed()
          : startBypass();
        cb?.();
        return ok;
      }
      cb?.();
      return true;
    };

    res.end = function end(chunk, enc, cb) {
      if (typeof chunk === "function") {
        cb = chunk;
        chunk = undefined;
        enc = undefined;
      } else if (typeof enc === "function") {
        cb = enc;
        enc = undefined;
      }

      if (bypassed) return origEnd(chunk, enc, cb);
      if (stream) {
        if (cb) res.once("finish", cb);
        if (chunk !== undefined) stream.end(chunk, enc);
        else stream.end();
        return res;
      }

      if (chunk !== undefined && chunk !== null) {
        const buf = Buffer.isBuffer(chunk)
          ? chunk
          : Buffer.from(chunk, enc || "utf8");
        pendingChunks.push({ chunk: buf, enc: undefined });
        pendingLength += buf.length;
      }

      if (!decided && shouldCompress(pendingLength)) {
        if (cb) res.once("finish", cb);
        startCompressed();
        stream.end();
        return res;
      }

      startBypass();
      return origEnd(undefined, undefined, cb);
    };

    next();
  };
}
