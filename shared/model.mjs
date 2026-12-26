import {
  choices,
  defaults,
  gifts,
  motifs,
  occasions,
  psModes,
  signMarks,
  signStyles,
  tones,
  styleKeys,
} from "./catalog.mjs";
export const limits = {
  to: 80,
  sender: 80,
  greeting: 150,
  message: 12000,
  signature: 150,
  signText: 80,
  ps: 400,
  psPin: 4,
};
const legacySignStyleMap = {
  Monoline: "Fine Nib",
  Intimate: "Handwritten",
  Editorial: "Classic",
};
export function hydrate(body) {
  const original = JSON.parse(body);
  const pinned = styleKeys.filter(
    (k) => k in original && original[k] !== defaults[k],
  );
  const merged = { ...defaults, pinned, ...original };
  if (merged.signStyle in legacySignStyleMap) {
    merged.signStyle = legacySignStyleMap[merged.signStyle];
  }
  if (!signStyles.includes(merged.signStyle)) merged.signStyle = "None";
  if (!psModes.includes(merged.psMode)) merged.psMode = "scratch";
  if (typeof merged.psPin !== "string" || !/^\d{0,4}$/.test(merged.psPin)) {
    merged.psPin = "";
  }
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
    signStyle: "Classic",
  };
}

export function validateFields(data) {
  for (const [key, max] of Object.entries(limits)) {
    if (
      typeof data[key] !== "string" ||
      data[key].length > max ||
      data[key].includes("\0")
    )
      return "Check the text and length of your letter.";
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
    data.gifts.length > 3 ||
    !data.gifts.every(
      (g) =>
        g &&
        Object.keys(g).length === 3 &&
        gifts.includes(g.type) &&
        Object.keys(tones).includes(g.tone) &&
        typeof g.note === "string" &&
        g.note.length <= 100 &&
        !g.note.includes("\0"),
    )
  )
    return "Choose up to three gifts and keep each note under 101 characters.";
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
  if (!data.to.trim()) return "Who is this letter for? Add a recipient name.";
  if (!data.message.trim()) return "Add a message before continuing.";
  if (data.ps?.trim() && data.psMode === "pin" && !/^\d{4}$/.test(data.psPin || ""))
    return "Enter a 4-digit PIN for your hidden P.S.";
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
