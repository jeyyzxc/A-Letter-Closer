import {
  choices,
  defaults,
  gifts,
  motifs,
  occasions,
  tones,
  styleKeys,
} from "./catalog.mjs";
export const limits = {
  to: 80,
  sender: 80,
  greeting: 150,
  message: 12000,
  signature: 150,
};
export function hydrate(body) {
  const original = JSON.parse(body);
  const pinned = styleKeys.filter(
    (k) => k in original && original[k] !== defaults[k],
  );
  return { ...defaults, pinned, ...original };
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
  return null;
}

export function unfinished(data) {
  if (!data.to.trim()) return "Who is this letter for? Add a recipient name.";
  if (!data.message.trim()) return "Add a message before continuing.";
  return null;
}
