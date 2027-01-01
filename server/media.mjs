export const formats = {
  "image/jpeg": "jpeg",
  "image/png": "png",
  "image/webp": "webp",
  "audio/mpeg": "mp3",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/wave": "wav",
  "audio/webm": "webm",
  "audio/mp4": "mp4",
  "audio/x-m4a": "mp4",
  "audio/ogg": "ogg",
};
export function migrate(db) {
  db.exec("PRAGMA foreign_keys = ON");
  const version = db.prepare("PRAGMA user_version").get().user_version;
  if (version > 1)
    throw new Error("This database needs a newer version of A Letter Closer.");
  if (version === 0)
    db.exec(`
  BEGIN IMMEDIATE;
  CREATE TABLE IF NOT EXISTS attachments(
    key TEXT PRIMARY KEY, letter TEXT NOT NULL REFERENCES letters(id) ON DELETE CASCADE,
    mime TEXT NOT NULL, bytes BLOB NOT NULL
  );
  CREATE INDEX IF NOT EXISTS attached_to ON attachments(letter);
  PRAGMA user_version=1;
  COMMIT;
 `);
}
function ensure(ok) {
  if (!ok) throw Error("Invalid media");
}
// Rebuild a canonical PCM WAVE. Discard INFO, artwork and other optional chunks.
function wave(data) {
  const tag = (i) => data.toString("latin1", i, i + 4);
  ensure(
    tag(0) === "RIFF" &&
      tag(8) === "WAVE" &&
      data.readUInt32LE(4) + 8 === data.length,
  );
  let fmt,
    pcm,
    offset = 12;
  while (offset + 8 <= data.length) {
    const size = data.readUInt32LE(offset + 4),
      start = offset + 8,
      end = start + size;
    ensure(end <= data.length);
    if (tag(offset) === "fmt ") {
      ensure(!fmt && size >= 16);
      fmt = data.subarray(start, start + 16);
    }
    if (tag(offset) === "data") {
      ensure(!pcm);
      pcm = data.subarray(start, end);
    }
    offset = end + (size % 2);
  }
  ensure(
    fmt && pcm?.length && offset === data.length && fmt.readUInt16LE(0) === 1,
  );
  const channels = fmt.readUInt16LE(2),
    rate = fmt.readUInt32LE(4),
    bits = fmt.readUInt16LE(14),
    align = (bits / 8) * channels;
  ensure(
    [1, 2].includes(channels) &&
      [8, 16, 24, 32].includes(bits) &&
      rate >= 8000 &&
      rate <= 96000 &&
      fmt.readUInt16LE(12) === align &&
      fmt.readUInt32LE(8) === rate * align &&
      pcm.length % align === 0,
  );
  const header = Buffer.alloc(44);
  header.write("RIFF");
  header.writeUInt32LE(36 + pcm.length + (pcm.length % 2), 4);
  header.write("WAVEfmt ", 8);
  header.writeUInt32LE(16, 16);
  fmt.copy(header, 20);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm, Buffer.alloc(pcm.length % 2)]);
}
// Accept consecutive MPEG Layer III frames only, without surrounding ID3 tags.
function mp3(data) {
  let start = 0,
    end = data.length;
  if (data.toString("latin1", 0, 3) === "ID3") {
    ensure([2, 3, 4].includes(data[3]));
    const size = data.subarray(6, 10);
    ensure(size.length === 4 && size.every((n) => n < 128));
    start =
      10 +
      size.reduce((s, n) => s * 128 + n, 0) +
      (data[3] === 4 && data[5] & 16 ? 10 : 0);
  }
  if (data.toString("latin1", end - 128, end - 125) === "TAG") end -= 128;
  let pos = start,
    count = 0,
    frequency;
  while (pos < end) {
    const h = data.readUInt32BE(pos),
      v = (h >> 19) & 3,
      index = (h >> 12) & 15;
    ensure(
      h >>> 21 === 2047 &&
        v !== 1 &&
        ((h >> 17) & 3) === 1 &&
        index > 0 &&
        index < 15 &&
        (h & 3) !== 2,
    );
    const rate =
      [44100, 48000, 32000][(h >> 10) & 3] / (v === 3 ? 1 : v === 2 ? 2 : 4);
    const bitrate = (
      v === 3
        ? [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320]
        : [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]
    )[index];
    ensure(rate && (!frequency || frequency === rate));
    frequency = rate;
    pos +=
      Math.floor(((v === 3 ? 144000 : 72000) * bitrate) / rate) +
      ((h >> 9) & 1);
    count++;
  }
  ensure(pos === end && count >= 3);
  return data.subarray(start, end);
}
function webmAudio(data) {
  // EBML header magic 0x1A 0x45 0xDF 0xA3 + webm/matroska DocType inside header
  ensure(
    data.length >= 24 &&
      data[0] === 0x1a &&
      data[1] === 0x45 &&
      data[2] === 0xdf &&
      data[3] === 0xa3,
  );
  const head = data.subarray(0, Math.min(96, data.length)).toString("latin1");
  ensure(head.includes("webm") || head.includes("matroska"));
  return data;
}
function mp4Audio(data) {
  // ISO Base Media ftyp box at offset 4 with valid audio/mp4 brand
  ensure(data.length >= 24 && data.toString("latin1", 4, 8) === "ftyp");
  const boxSize = data.readUInt32BE(0);
  ensure(boxSize >= 16 && boxSize <= Math.min(data.length, 256));
  const brand = data.toString("latin1", 8, 12);
  ensure(
    ["M4A ", "mp42", "mp41", "isom", "iso5", "iso6", "dash", "qt  "].includes(
      brand,
    ),
  );
  return data;
}
function oggAudio(data) {
  // Ogg capture pattern "OggS" + stream structure version 0
  ensure(
    data.length >= 28 &&
      data.toString("latin1", 0, 4) === "OggS" &&
      data[4] === 0,
  );
  return data;
}
export async function sanitize(bytes, format) {
  if (format === "wav") return ["audio/wav", wave(bytes)];
  if (format === "mp3") return ["audio/mpeg", mp3(bytes)];
  if (format === "webm") return ["audio/webm", webmAudio(bytes)];
  if (format === "mp4") return ["audio/mp4", mp4Audio(bytes)];
  if (format === "ogg") return ["audio/ogg", oggAudio(bytes)];
  const check = {
    jpeg: bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255,
    png: bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a",
    webp:
      bytes.toString("latin1", 0, 4) === "RIFF" &&
      bytes.toString("latin1", 8, 12) === "WEBP",
  };
  ensure(check[format]);
  const { default: sharp } = await import("sharp");
  const image = sharp(bytes, { limitInputPixels: 24000000, failOn: "warning" });
  const info = await image.metadata();
  ensure(info.format === format && (!info.pages || info.pages === 1));
  return [
    "image/webp",
    await image
      .rotate()
      .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 84, effort: 2 })
      .toBuffer(),
  ];
}
