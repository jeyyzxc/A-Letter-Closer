/**
 * Client-side image compression and resizing for Photobooth Strip and Gift photo uploads.
 * Resizes large phone/camera images via Canvas (WebP with JPEG fallback, max 1600px)
 * BEFORE upload so payloads stay lightweight, crisp on Retina displays, and safely
 * underneath server body-size and letter storage limits.
 */

const ALLOWED_IMAGE_MIMES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

const EXT_TO_MIME = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

const MAX_SOURCE_BYTES = 35 * 1024 * 1024;
const TARGET_MAX_UPLOAD_BYTES = 4.5 * 1024 * 1024;

function resolveImageMime(file) {
  const raw = String(file?.type || "")
    .split(";")[0]
    .trim()
    .toLowerCase();
  if (raw === "image/jpg") return "image/jpeg";
  if (ALLOWED_IMAGE_MIMES.has(raw)) return raw;
  const name = String(file?.name || "").toLowerCase();
  const dot = name.lastIndexOf(".");
  if (dot !== -1 && EXT_TO_MIME[name.slice(dot)]) {
    return EXT_TO_MIME[name.slice(dot)];
  }
  return "";
}

function encodeCanvas(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (webpBlob) => {
        if (webpBlob && webpBlob.size > 0) {
          return resolve(
            webpBlob.type === "image/webp"
              ? webpBlob
              : new Blob([webpBlob], { type: "image/webp" }),
          );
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
          Math.min(0.9, quality + 0.03),
        );
      },
      "image/webp",
      quality,
    );
  });
}

export async function compressImageForUpload(
  file,
  { maxDim = 1600, quality = 0.82 } = {},
) {
  const mime = resolveImageMime(file);
  if (!file || !mime) {
    throw new Error("Please select a JPEG, PNG, or WebP photo.");
  }
  if (file.size > MAX_SOURCE_BYTES) {
    throw new Error("Please choose a photo smaller than 35 MB.");
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () =>
        reject(new Error("Could not open this image. Try saving it as JPEG or PNG."));
      el.src = objectUrl;
    });

    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (!srcW || !srcH) throw new Error("Image dimensions are invalid.");

    const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
    const dstW = Math.max(1, Math.round(srcW * scale));
    const dstH = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement("canvas");
    canvas.width = dstW;
    canvas.height = dstH;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Image compression is unavailable in this browser.");

    ctx.fillStyle = "#fffdf9";
    ctx.fillRect(0, 0, dstW, dstH);
    ctx.drawImage(img, 0, 0, dstW, dstH);

    // Step quality down gently if an unusually dense image still exceeds 4.5 MB
    let blob = await encodeCanvas(canvas, quality);
    for (const nextQ of [0.72, 0.62, 0.52]) {
      if (blob.size <= TARGET_MAX_UPLOAD_BYTES) break;
      blob = await encodeCanvas(canvas, nextQ);
    }

    // Keep tiny already-optimized WebP/JPEG files if smaller than re-encoded output
    if (
      scale === 1 &&
      (mime === "image/webp" || mime === "image/jpeg") &&
      file.size <= blob.size &&
      file.size <= TARGET_MAX_UPLOAD_BYTES
    ) {
      return file.type === mime ? file : new Blob([file], { type: mime });
    }
    return blob;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function compressPhotoboothImage(file) {
  return compressImageForUpload(file, { maxDim: 1600, quality: 0.82 });
}
