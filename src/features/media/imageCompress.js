/**
 * Re-exports from our universal imageProcessor utility (`src/utils/imageProcessor.js`)
 * to preserve clean compatibility across Photobooth Studio and Gift Studios.
 */
export {
  ACCEPTED_IMAGE_ATTR,
  compressImageForUpload,
  compressPhotoboothImage,
  detectHeicSignature,
  inspectImageFileSync,
  processImageForUpload,
} from "../../utils/imageProcessor";
