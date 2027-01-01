/**
 * High-performance client-side image processor for Photobooth Strip Studio & Keepsakes:
 * - Universal format support: JPG, JPEG, JFIF, PNG, WebP, AVIF, BMP, GIF (first frame),
 *   and Apple HEIC/HEIF (lazy-loaded off-thread via `heic-to/csp` ONLY when needed — 0 KB
 *   in the initial bundle for everyone else).
 * - Off-main-thread decoding via `createImageBitmap(..., { imageOrientation: "from-image" })`
 *   with automatic EXIF orientation handling and clean HTMLImageElement fallback.
 * - Proportional resize (max 1280px longest side) + WebP @ 0.82 (automatic JPEG @ 0.85 fallback),
 *   shrinking typical 5-8 MB phone photos down to ~70-180 KB.
 */

export const ACCEPTED_IMAGE_ATTR =
  ".jpg,.jpeg,.jfif,.png,.webp,.avif,.bmp,.gif,.heic,.heif,image/jpeg,image/png,image/webp,image/avif,image/bmp,image/gif,image/heic,image/heif";

const STANDARD_IMAGE_MIMES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/pjpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/bmp",
  "image/x-ms-bmp",
  "image/gif",
]);

const HEIC_MIMES = new Set([
  "image/heic",
  "image/heif",
  "image/heic-sequence",
  "image/heif-sequence",
]);

const EXT_TO_INFO = {
  ".jpg": { mime: "image/jpeg", isHeic: false },
  ".jpeg": { mime: "image/jpeg", isHeic: false },
  ".jfif": { mime: "image/jpeg", isHeic: false },
  ".png": { mime: "image/png", isHeic: false },
  ".webp": { mime: "image/webp", isHeic: false },
  ".avif": { mime: "image/avif", isHeic: false },
  ".bmp": { mime: "image/bmp", isHeic: false },
  ".gif": { mime: "image/gif", isHeic: false },
  ".heic": { mime: "image/heic", isHeic: true },
  ".heif": { mime: "image/heif", isHeic: true },
};

const HEIC_BRANDS = new Set(["heic", "heix", "hevc", "hevx", "mif1", "msf1"]);
const MAX_SOURCE_BYTES = 40 * 1024 * 1024;
const TARGET_MAX_UPLOAD_BYTES = 4.5 * 1024 * 1024;

let webpEncodeSupportPromise = null;
let heicLoaderPromise = null;

function getFileExtension(name) {
  const clean = String(name || "").trim().toLowerCase();
  const dot = clean.lastIndexOf(".");
  return dot !== -1 ? clean.slice(dot) : "";
}

/**
 * Synchronous fast classification of a File/Blob so the UI can show instant
 * optimistic previews (<50ms) for standard web formats and a calm per-slot
 * spinner for Apple HEIC/HEIF files.
 */
export function inspectImageFileSync(file) {
  if (!file) {
    return { supported: false, isHeic: false, canInstantPreview: false, mime: "" };
  }
  const rawMime = String(file.type || "")
    .split(";")[0]
    .trim()
    .toLowerCase();
  const ext = getFileExtension(file.name);
  const extInfo = EXT_TO_INFO[ext] || null;

  if (HEIC_MIMES.has(rawMime) || extInfo?.isHeic) {
    return {
      supported: true,
      isHeic: true,
      canInstantPreview: false,
      mime: rawMime || extInfo?.mime || "image/heic",
    };
  }
  if (STANDARD_IMAGE_MIMES.has(rawMime)) {
    const normalized =
      rawMime === "image/jpg" || rawMime === "image/pjpeg"
        ? "image/jpeg"
        : rawMime === "image/x-ms-bmp"
          ? "image/bmp"
          : rawMime;
    return {
      supported: true,
      isHeic: false,
      canInstantPreview: true,
      mime: normalized,
    };
  }
  if (extInfo) {
    return {
      supported: true,
      isHeic: false,
      canInstantPreview: true,
      mime: extInfo.mime,
    };
  }
  return { supported: false, isHeic: false, canInstantPreview: false, mime: rawMime };
}

/**
 * Inspect ISOBMFF header bytes (`ftyp` box) to catch HEIC/HEIF files even when the
 * OS omits `file.type` or gives an unusual filename.
 */
export async function detectHeicSignature(file) {
  if (!file || typeof file.slice !== "function" || file.size < 12) return false;
  try {
    const header = new Uint8Array(await file.slice(0, 16).arrayBuffer());
    const box = String.fromCharCode(header[4], header[5], header[6], header[7]);
    if (box !== "ftyp") return false;
    const brand = String.fromCharCode(
      header[8],
      header[9],
      header[10],
      header[11],
    ).toLowerCase();
    return HEIC_BRANDS.has(brand);
  } catch {
    return false;
  }
}

function loadHeicModule() {
  if (!heicLoaderPromise) {
    // Dynamically imported ONLY when a HEIC/HEIF file requires client decoding:
    // adds 0 KB to the initial page bundle and runs off-thread inside a CSP-safe Worker.
    heicLoaderPromise = import("heic-to/csp").catch((err) => {
      heicLoaderPromise = null;
      throw err;
    });
  }
  return heicLoaderPromise;
}

function checkWebpEncodeSupport() {
  if (!webpEncodeSupportPromise) {
    webpEncodeSupportPromise = new Promise((resolve) => {
      try {
        const c = document.createElement("canvas");
        c.width = 2;
        c.height = 2;
        if (typeof c.toBlob !== "function") return resolve(false);
        c.toBlob(
          (b) => resolve(Boolean(b && b.type === "image/webp" && b.size > 0)),
          "image/webp",
          0.8,
        );
      } catch {
        resolve(false);
      }
    });
  }
  return webpEncodeSupportPromise;
}

async function decodeWithImageElement(blob) {
  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.decoding = "async";
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Image decode failed"));
      el.src = objectUrl;
    });
    if (typeof img.decode === "function") {
      await img.decode().catch(() => {});
    }
    const width = img.naturalWidth || img.width;
    const height = img.naturalHeight || img.height;
    if (!width || !height) throw new Error("Image dimensions are invalid.");
    return { source: img, width, height, release: () => {} };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function decodeNativeBitmap(blob) {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(blob, {
        imageOrientation: "from-image",
      });
      if (bitmap && bitmap.width > 0 && bitmap.height > 0) {
        return {
          source: bitmap,
          width: bitmap.width,
          height: bitmap.height,
          release: () => {
            try {
              bitmap.close?.();
            } catch {
              /* ignore */
            }
          },
        };
      }
      bitmap?.close?.();
    } catch {
      // Fall through cleanly to HTMLImageElement or HEIC decoder
    }
  }
  return decodeWithImageElement(blob);
}

async function decodeHeicBitmap(file) {
  // 1. Safari / iOS decode HEIC natively at full hardware speed — try native first!
  try {
    return await decodeNativeBitmap(file);
  } catch {
    // 2. Chrome / Brave / Edge / Firefox: lazy-load CSP-safe off-thread Worker decoder
  }
  try {
    const { heicTo } = await loadHeicModule();
    if (typeof createImageBitmap === "function") {
      const bitmap = await heicTo({
        blob: file,
        type: "bitmap",
        options: { imageOrientation: "from-image" },
      });
      if (bitmap && bitmap.width > 0 && bitmap.height > 0) {
        return {
          source: bitmap,
          width: bitmap.width,
          height: bitmap.height,
          release: () => {
            try {
              bitmap.close?.();
            } catch {
              /* ignore */
            }
          },
        };
      }
      bitmap?.close?.();
    }
    const jpegBlob = await heicTo({
      blob: file,
      type: "image/jpeg",
      quality: 0.92,
    });
    return await decodeNativeBitmap(jpegBlob);
  } catch {
    throw new Error(
      "Could not open this HEIC/HEIF photo. It may be corrupted or use an unsupported variant.",
    );
  }
}

async function canvasToEncodedBlob(canvas, preferWebp, webpQuality, jpegQuality) {
  const mime = preferWebp ? "image/webp" : "image/jpeg";
  const quality = preferWebp ? webpQuality : jpegQuality;

  if (typeof OffscreenCanvas !== "undefined" && canvas instanceof OffscreenCanvas) {
    try {
      const out = await canvas.convertToBlob({ type: mime, quality });
      if (out && out.size > 0 && (!preferWebp || out.type === "image/webp")) {
        return out;
      }
    } catch {
      // Fallback to JPEG below
    }
    const fallback = await canvas.convertToBlob({
      type: "image/jpeg",
      quality: jpegQuality,
    });
    if (fallback && fallback.size > 0) return fallback;
    throw new Error("Could not compress this photo.");
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (primaryBlob) => {
        if (
          primaryBlob &&
          primaryBlob.size > 0 &&
          (!preferWebp || primaryBlob.type === "image/webp")
        ) {
          return resolve(primaryBlob);
        }
        canvas.toBlob(
          (jpegBlob) => {
            if (jpegBlob && jpegBlob.size > 0) {
              return resolve(
                jpegBlob.type === "image/jpeg"
                  ? jpegBlob
                  : new Blob([jpegBlob], { type: "image/jpeg" }),
              );
            }
            reject(new Error("Could not compress this photo."));
          },
          "image/jpeg",
          jpegQuality,
        );
      },
      mime,
      quality,
    );
  });
}

function drawScaledToCanvas(source, srcW, srcH, maxDim) {
  const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
  const dstW = Math.max(1, Math.round(srcW * scale));
  const dstH = Math.max(1, Math.round(srcH * scale));

  let canvas;
  if (typeof OffscreenCanvas !== "undefined") {
    try {
      canvas = new OffscreenCanvas(dstW, dstH);
    } catch {
      canvas = null;
    }
  }
  if (!canvas) {
    canvas = document.createElement("canvas");
    canvas.width = dstW;
    canvas.height = dstH;
  }

  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("Image compression is unavailable in this browser.");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = "#fffdf9";
  ctx.fillRect(0, 0, dstW, dstH);
  ctx.drawImage(source, 0, 0, dstW, dstH);
  return { canvas, width: dstW, height: dstH, scale };
}

/**
 * Universal client-side decode, EXIF-safe resize, and WebP/JPEG compression pipeline.
 * Returns `{ blob, width, height, mime, size, thumbBlob }`.
 */
export async function processImageForUpload(
  file,
  {
    maxDim = 1280,
    quality = 0.82,
    jpegQuality = 0.85,
    createThumb = false,
    thumbMaxDim = 360,
  } = {},
) {
  if (!file) {
    throw new Error("Please select a photo to upload.");
  }
  if (file.size > MAX_SOURCE_BYTES) {
    throw new Error("Please choose a photo smaller than 40 MB.");
  }

  let info = inspectImageFileSync(file);
  if (!info.supported || !info.isHeic) {
    const hasHeicMagic = await detectHeicSignature(file);
    if (hasHeicMagic) {
      info = {
        supported: true,
        isHeic: true,
        canInstantPreview: false,
        mime: "image/heic",
      };
    }
  }

  if (!info.supported) {
    throw new Error(
      "Unsupported photo format. Try JPG, PNG, WebP, AVIF, BMP, GIF, or HEIC.",
    );
  }

  let decoded;
  try {
    decoded = info.isHeic
      ? await decodeHeicBitmap(file)
      : await decodeNativeBitmap(file);
  } catch (err) {
    if (info.isHeic) throw err;
    throw new Error(
      "Could not read this image. It may be damaged or use an unsupported format.",
    );
  }

  try {
    const preferWebp = await checkWebpEncodeSupport();
    const { canvas, width, height, scale } = drawScaledToCanvas(
      decoded.source,
      decoded.width,
      decoded.height,
      maxDim,
    );

    let blob = await canvasToEncodedBlob(canvas, preferWebp, quality, jpegQuality);
    for (const nextQ of [0.72, 0.62, 0.52]) {
      if (blob.size <= TARGET_MAX_UPLOAD_BYTES) break;
      blob = await canvasToEncodedBlob(
        canvas,
        preferWebp,
        nextQ,
        Math.min(0.82, nextQ + 0.05),
      );
    }

    // Preserve already tiny, properly oriented WebP/JPEG uploads without unnecessary re-encoding
    const serverNativeMime =
      info.mime === "image/webp" || info.mime === "image/jpeg";
    if (
      scale === 1 &&
      !info.isHeic &&
      serverNativeMime &&
      file.size <= blob.size &&
      file.size <= 220 * 1024
    ) {
      blob = file.type === info.mime ? file : new Blob([file], { type: info.mime });
    }

    let thumbBlob = null;
    if (createThumb) {
      const thumb = drawScaledToCanvas(
        decoded.source,
        decoded.width,
        decoded.height,
        thumbMaxDim,
      );
      thumbBlob = await canvasToEncodedBlob(thumb.canvas, preferWebp, 0.76, 0.8);
    }

    return {
      blob,
      width,
      height,
      mime: blob.type || (preferWebp ? "image/webp" : "image/jpeg"),
      size: blob.size,
      thumbBlob,
    };
  } finally {
    decoded.release();
  }
}

export async function compressImageForUpload(file, options = {}) {
  const result = await processImageForUpload(file, options);
  return result.blob;
}

export async function compressPhotoboothImage(file) {
  const result = await processImageForUpload(file, {
    maxDim: 1280,
    quality: 0.82,
    jpegQuality: 0.85,
  });
  return result.blob;
}
