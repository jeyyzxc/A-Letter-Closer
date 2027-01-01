import {
  choices,
  DEFAULT_OCCASION,
  defaults,
  motifs,
  occasions,
  psModes,
  signMarks,
  signStyles,
  styleKeys,
} from "./catalog.mjs";
import {
  MAX_GIFTS,
  normalizeGift,
  normalizeGiftBox,
  normalizePhotobooth,
  normalizeQrCard,
  normalizeVoiceNote,
  validateGiftBoxConfig,
  validateGiftEntry,
  validatePhotoboothConfig,
  validateQrCardConfig,
  validateVoiceNoteConfig,
} from "./gifts.mjs";

import { musicTrack, normalizeSoundtrack, validateSoundtrack } from "./music.mjs";
import {
  MIN_MESSAGE_CHARS,
  MAX_LETTERS_PER_ACCOUNT,
  limits,
  SINGLE_LINE_FIELDS,
  truncateCodeUnits,
  sanitizeSingleLine,
  sanitizeMultiLine,
  hasUnsafeControlChars,
  hasLineBreak,
  counterTone,
  unfinishedBasic,
} from "./text.mjs";

export {
  MIN_MESSAGE_CHARS,
  MAX_LETTERS_PER_ACCOUNT,
  limits,
  SINGLE_LINE_FIELDS,
  truncateCodeUnits,
  sanitizeSingleLine,
  sanitizeMultiLine,
  hasUnsafeControlChars,
  hasLineBreak,
  counterTone,
  unfinishedBasic,
};

const legacySignStyleMap = {
  Monoline: "Fine Nib",
  Intimate: "Handwritten",
  Editorial: "Classic",
};

const legacyOpeningMap = {
  Ribbon: "Classic",
  Album: "Sakura",
  Stars: "Aurora",
  Party: "Fireworks",
};

export function hydrate(body) {
  const original = JSON.parse(body);
  const pinned = styleKeys.filter(
    (k) => k in original && original[k] !== defaults[k],
  );
  const merged = { ...defaults, pinned, ...original };
  if (merged.opening in legacyOpeningMap) {
    merged.opening = legacyOpeningMap[merged.opening];
  }
  if (!choices.opening.includes(merged.opening)) {
    merged.opening = defaults.opening;
  }
  if (!occasions.includes(merged.occasion)) {
    merged.occasion = DEFAULT_OCCASION;
  }
  if (!choices.sealDesign.includes(merged.sealDesign)) {
    merged.sealDesign = defaults.sealDesign;
  }
  if (merged.signStyle in legacySignStyleMap) {
    merged.signStyle = legacySignStyleMap[merged.signStyle];
  }
  if (!signStyles.includes(merged.signStyle)) merged.signStyle = "None";
  if (!psModes.includes(merged.psMode)) merged.psMode = "scratch";
  if (typeof merged.psPin !== "string" || !/^\d{0,4}$/.test(merged.psPin)) {
    merged.psPin = "";
  }
  merged.gifts = Array.isArray(merged.gifts)
    ? merged.gifts
        .map((item, idx) => normalizeGift(item, idx))
        .filter(Boolean)
        .slice(0, MAX_GIFTS)
    : [];
  merged.giftBox = normalizeGiftBox(merged.giftBox);
  merged.photobooth = normalizePhotobooth(merged.photobooth);
  merged.voiceNote = normalizeVoiceNote(merged.voiceNote);
  merged.musicId = musicTrack(merged.musicId)?.id || "";
  merged.soundtrack = normalizeSoundtrack(merged.soundtrack);
  merged.qrCard = normalizeQrCard(merged.qrCard);
  return merged;
}

export function blankLetter(kind) {
  return {
    kind,
    to: kind === "self" ? "Myself" : "",
    sender: "",
    greeting: kind === "self" ? "Dear me," : "",
    message: "",
    signature: "",
    ...defaults,
    pinned: [],
    stickers: [],
    gifts: [],
    giftBox: normalizeGiftBox(null),
    handSign: [],
    photobooth: normalizePhotobooth(null),
    voiceNote: normalizeVoiceNote(null),
    musicId: "",
    soundtrack: null,
    qrCard: normalizeQrCard(null),
    signStyle: "Classic",
  };
}

const letterLimitKeys = [
  "to",
  "sender",
  "greeting",
  "message",
  "signature",
  "signText",
  "ps",
  "psPin",
];

export function validateFields(data) {
  if ("musicId" in data && data.musicId !== "" && !musicTrack(data.musicId))
    return "Choose a track from the music library.";
  if ("soundtrack" in data && !validateSoundtrack(data.soundtrack))
    return "Choose a valid song preview from the soundtrack catalog.";
  for (const key of letterLimitKeys) {
    const max = limits[key];
    const value = data[key];
    if (
      typeof value !== "string" ||
      value.length > max ||
      hasUnsafeControlChars(value)
    )
      return "Check the text and length of your letter.";
  }
  for (const key of SINGLE_LINE_FIELDS) {
    if (hasLineBreak(data[key]))
      return "Line breaks are not allowed in single-line fields.";
  }
  for (const [key, values] of Object.entries({
    ...choices,
    occasion: occasions,
  })) {
    if (!values.includes(data[key]))
      return "Choose one of the available stationery options.";
  }
  const validList = (list, values, max) =>
    Array.isArray(list) &&
    list.length <= max &&
    new Set(list).size === list.length &&
    list.every((v) => values.includes(v));
  if (
    !validList(
      data.pinned,
      Object.keys(choices),
      Object.keys(choices).length,
    ) ||
    !validList(data.stickers, motifs, 3)
  )
    return "Check the selected ornaments and settings.";
  if (
    !Array.isArray(data.gifts) ||
    data.gifts.length > MAX_GIFTS ||
    !data.gifts.every((g) =>
      validateGiftEntry(g, {
        maxNote: limits.giftNote,
        hasUnsafeCtrl: hasUnsafeControlChars,
        hasLineBreak,
      }),
    )
  )
    return `Choose up to three gifts and keep each note single-line and under ${limits.giftNote + 1} characters.`;
  if (
    "giftBox" in data &&
    !validateGiftBoxConfig(data.giftBox, {
      hasUnsafeCtrl: hasUnsafeControlChars,
      hasLineBreak,
    })
  )
    return "Check your keepsake gift box settings.";
  if (
    !validatePhotoboothConfig(data.photobooth, {
      hasUnsafeCtrl: hasUnsafeControlChars,
      hasLineBreak,
    })
  )
    return "Check your photobooth strip settings.";
  if (
    "qrCard" in data &&
    !validateQrCardConfig(data.qrCard, {
      hasUnsafeCtrl: hasUnsafeControlChars,
      hasLineBreak,
    })
  )
    return "Check your QR keepsake card settings.";
  if (
    !validateVoiceNoteConfig(data.voiceNote, {
      hasUnsafeCtrl: hasUnsafeControlChars,
    })
  )
    return "Check your voice note recording settings.";
  if (!psModes.includes(data.psMode))
    return "Choose how your hidden P.S. should be revealed.";
  if (!/^\d{0,4}$/.test(data.psPin))
    return "Hidden P.S. PIN must contain digits only (up to 4 digits).";
  if (!signStyles.includes(data.signStyle))
    return "Choose one of the available signature styles.";
  if (!signMarks.includes(data.signMark))
    return "Choose one of the available personal marks.";
  if (!Array.isArray(data.handSign) || data.handSign.length > 36)
    return "Your handwritten signature is too large. Try a shorter stroke.";
  let totalPoints = 0;
  for (const stroke of data.handSign) {
    if (!Array.isArray(stroke) || stroke.length < 2 || stroke.length > 160)
      return "Your handwritten signature could not be saved. Try signing again.";
    totalPoints += stroke.length;
    if (totalPoints > 1600)
      return "Your handwritten signature is too detailed. Try a simpler signature.";
    for (const pt of stroke) {
      if (
        !Array.isArray(pt) ||
        pt.length !== 2 ||
        typeof pt[0] !== "number" ||
        typeof pt[1] !== "number" ||
        !Number.isFinite(pt[0]) ||
        !Number.isFinite(pt[1]) ||
        pt[0] < 0 ||
        pt[0] > 360 ||
        pt[1] < 0 ||
        pt[1] > 120
      )
        return "Your handwritten signature could not be saved. Try signing again.";
    }
  }
  return null;
}

export function unfinished(data) {
  const fieldErr = validateFields(data);
  if (fieldErr) return fieldErr;
  return unfinishedBasic(data);
}
