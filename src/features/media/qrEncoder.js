/**
 * Standards-compliant, zero-dependency ISO/IEC 18004 QR Code encoder.
 * Supports Byte mode, Error Correction Levels M (15%) and H (30%), Versions 1–16
 * (up to 253 UTF-8 bytes at Level H and 450 bytes at Level M).
 * Runs 100% offline with zero external network calls (strict CSP compatible).
 */

// Galois Field GF(256) with primitive polynomial x^8 + x^4 + x^3 + x^2 + 1 (0x11d)
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
{
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
}

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data, ecCount) {
  const gen = rsGeneratorPoly(ecCount);
  const rem = new Uint8Array(ecCount);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ rem[0];
    for (let j = 0; j < ecCount - 1; j++) {
      rem[j] = rem[j + 1] ^ gfMul(gen[j + 1], factor);
    }
    rem[ecCount - 1] = gfMul(gen[ecCount], factor);
  }
  return rem;
}

// Alignment pattern center coordinates per ISO/IEC 18004 Annex E (Versions 1..16)
const ALIGNMENT_CENTERS = [
  null,
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50],
  [6, 30, 54],
  [6, 32, 58],
  [6, 34, 62],
  [6, 26, 46, 66],
  [6, 26, 48, 70],
  [6, 26, 50, 74],
];

// ISO/IEC 18004 Table 9: [totalCodewords, ecPerBlock, g1Blocks, g1DataCW, g2Blocks, g2DataCW]
const VERSION_SPECS = {
  // Error Correction Level M (~15% recovery, format indicator bits 00)
  M: [
    null,
    [26, 10, 1, 16, 0, 0],
    [44, 16, 1, 28, 0, 0],
    [70, 26, 1, 44, 0, 0],
    [100, 18, 2, 32, 0, 0],
    [134, 24, 2, 43, 0, 0],
    [172, 16, 4, 27, 0, 0],
    [196, 18, 4, 31, 0, 0],
    [242, 22, 2, 38, 2, 39],
    [292, 22, 3, 36, 2, 37],
    [346, 26, 4, 43, 1, 44],
    [404, 30, 1, 50, 4, 51],
    [466, 22, 6, 36, 2, 37],
    [532, 22, 8, 37, 1, 38],
    [581, 24, 4, 40, 5, 41],
    [655, 24, 5, 41, 5, 42],
    [733, 28, 7, 45, 3, 46],
  ],
  // Error Correction Level H (~30% recovery, format indicator bits 10)
  H: [
    null,
    [26, 17, 1, 9, 0, 0],
    [44, 28, 1, 16, 0, 0],
    [70, 22, 2, 13, 0, 0],
    [100, 16, 4, 9, 0, 0],
    [134, 22, 2, 11, 2, 12],
    [172, 28, 4, 15, 0, 0],
    [196, 26, 4, 13, 1, 14],
    [242, 26, 4, 14, 2, 15],
    [292, 24, 4, 12, 4, 13],
    [346, 28, 6, 15, 2, 16],
    [404, 24, 3, 12, 8, 13],
    [466, 28, 7, 14, 4, 15],
    [532, 22, 12, 11, 4, 12],
    [581, 24, 11, 12, 5, 13],
    [655, 24, 11, 12, 7, 13],
    [733, 30, 3, 15, 13, 16],
  ],
};

// Format indicator bits per ISO/IEC 18004 Table 12: L=01, M=00, Q=11, H=10
const EC_INDICATOR = { M: 0b00, H: 0b10 };

/**
 * Exact BCH(15, 5) format info bitstring masked with 0x5412 per ISO/IEC 18004 Annex C.
 */
function computeFormatBits(ecLevel, mask) {
  const data = ((EC_INDICATOR[ecLevel] ?? 0) << 3) | (mask & 0b111);
  let rem = data << 10;
  for (let i = 14; i >= 10; i--) {
    if ((rem >>> i) & 1) {
      rem ^= 0x537 << (i - 10);
    }
  }
  return ((data << 10) | rem) ^ 0x5412;
}

/**
 * Exact BCH(18, 6) version info bitstring for Versions >= 7 per ISO/IEC 18004 Annex D.
 */
function computeVersionBits(version) {
  let rem = version << 12;
  for (let i = 17; i >= 12; i--) {
    if ((rem >>> i) & 1) {
      rem ^= 0x1f25 << (i - 12);
    }
  }
  return (version << 12) | rem;
}

function selectVersion(byteLen, ecLevel) {
  const table = VERSION_SPECS[ecLevel] || VERSION_SPECS.M;
  for (let v = 1; v < table.length; v++) {
    const [, , g1b, g1d, g2b, g2d] = table[v];
    const totalDataCW = g1b * g1d + g2b * g2d;
    const countBits = v <= 9 ? 8 : 16;
    const headerBits = 4 + countBits;
    const maxBytes = Math.floor((totalDataCW * 8 - headerBits) / 8);
    if (byteLen <= maxBytes) return v;
  }
  return table.length - 1;
}

function encodeDataCodewords(bytes, version, ecLevel) {
  const [, , g1b, g1d, g2b, g2d] = VERSION_SPECS[ecLevel][version];
  const totalDataCW = g1b * g1d + g2b * g2d;
  const bits = [];

  function pushBits(val, count) {
    for (let i = count - 1; i >= 0; i--) {
      bits.push((val >>> i) & 1);
    }
  }

  // Byte mode indicator (0100) + byte length
  pushBits(0b0100, 4);
  pushBits(bytes.length, version <= 9 ? 8 : 16);
  for (let i = 0; i < bytes.length; i++) {
    pushBits(bytes[i], 8);
  }
  const capacityBits = totalDataCW * 8;
  const term = Math.min(4, capacityBits - bits.length);
  pushBits(0, term);
  while (bits.length % 8 !== 0) bits.push(0);

  const codewords = [];
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
    codewords.push(b);
  }
  const pads = [0xec, 0x11];
  let pi = 0;
  while (codewords.length < totalDataCW) {
    codewords.push(pads[pi++ % 2]);
  }
  return codewords;
}

function interleaveWithEc(dataCW, version, ecLevel) {
  const [, ecPerBlock, g1b, g1d, g2b, g2d] = VERSION_SPECS[ecLevel][version];
  const dataBlocks = [];
  const ecBlocks = [];
  let offset = 0;

  for (let i = 0; i < g1b; i++) {
    const blk = dataCW.slice(offset, offset + g1d);
    offset += g1d;
    dataBlocks.push(blk);
    ecBlocks.push(rsRemainder(blk, ecPerBlock));
  }
  for (let i = 0; i < g2b; i++) {
    const blk = dataCW.slice(offset, offset + g2d);
    offset += g2d;
    dataBlocks.push(blk);
    ecBlocks.push(rsRemainder(blk, ecPerBlock));
  }

  const out = [];
  const maxDataLen = Math.max(g1d, g2d);
  for (let col = 0; col < maxDataLen; col++) {
    for (let b = 0; b < dataBlocks.length; b++) {
      if (col < dataBlocks[b].length) out.push(dataBlocks[b][col]);
    }
  }
  for (let col = 0; col < ecPerBlock; col++) {
    for (let b = 0; b < ecBlocks.length; b++) {
      out.push(ecBlocks[b][col]);
    }
  }
  return out;
}

function createMatrix(size) {
  return Array.from({ length: size }, () => new Uint8Array(size));
}

function placeFinder(modules, isFunc, r0, c0, size) {
  for (let dr = -1; dr <= 7; dr++) {
    for (let dc = -1; dc <= 7; dc++) {
      const r = r0 + dr;
      const c = c0 + dc;
      if (r < 0 || r >= size || c < 0 || c >= size) continue;
      const onBorder = dr === -1 || dr === 7 || dc === -1 || dc === 7;
      const dark =
        !onBorder &&
        (dr === 0 ||
          dr === 6 ||
          dc === 0 ||
          dc === 6 ||
          (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
      modules[r][c] = dark ? 1 : 0;
      isFunc[r][c] = 1;
    }
  }
}

function placeAlignment(modules, isFunc, cr, cc) {
  for (let dr = -2; dr <= 2; dr++) {
    for (let dc = -2; dc <= 2; dc++) {
      const dark =
        Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
      modules[cr + dr][cc + dc] = dark ? 1 : 0;
      isFunc[cr + dr][cc + dc] = 1;
    }
  }
}

function placeFormat(modules, size, formatBits) {
  const bit = (i) => (formatBits >>> i) & 1;
  const tlCoords = [
    [8, 0],
    [8, 1],
    [8, 2],
    [8, 3],
    [8, 4],
    [8, 5],
    [8, 7],
    [8, 8],
    [7, 8],
    [5, 8],
    [4, 8],
    [3, 8],
    [2, 8],
    [1, 8],
    [0, 8],
  ];
  for (let i = 0; i < 15; i++) {
    const [r, c] = tlCoords[i];
    modules[r][c] = bit(14 - i);
  }
  for (let i = 0; i < 7; i++) {
    modules[size - 1 - i][8] = bit(14 - i);
  }
  for (let i = 0; i < 8; i++) {
    modules[8][size - 8 + i] = bit(7 - i);
  }
}

function placeVersion(modules, isFunc, size, version) {
  const bits = computeVersionBits(version);
  for (let i = 0; i < 18; i++) {
    const v = (bits >>> i) & 1;
    const r = Math.floor(i / 3);
    const c = size - 11 + (i % 3);
    modules[r][c] = v;
    isFunc[r][c] = 1;
    modules[c][r] = v;
    isFunc[c][r] = 1;
  }
}

function maskCondition(mask, r, c) {
  switch (mask) {
    case 0:
      return (r + c) % 2 === 0;
    case 1:
      return r % 2 === 0;
    case 2:
      return c % 3 === 0;
    case 3:
      return (r + c) % 3 === 0;
    case 4:
      return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5:
      return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6:
      return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    case 7:
      return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    default:
      return false;
  }
}

function penaltyScore(modules, size) {
  let score = 0;
  for (let r = 0; r < size; r++) {
    let run = 1;
    for (let c = 1; c < size; c++) {
      if (modules[r][c] === modules[r][c - 1]) {
        run++;
        if (run === 5) score += 3;
        else if (run > 5) score += 1;
      } else {
        run = 1;
      }
    }
  }
  for (let c = 0; c < size; c++) {
    let run = 1;
    for (let r = 1; r < size; r++) {
      if (modules[r][c] === modules[r - 1][c]) {
        run++;
        if (run === 5) score += 3;
        else if (run > 5) score += 1;
      } else {
        run = 1;
      }
    }
  }
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = modules[r][c];
      if (
        v === modules[r][c + 1] &&
        v === modules[r + 1][c] &&
        v === modules[r + 1][c + 1]
      ) {
        score += 3;
      }
    }
  }
  // Rule 3: Finder-like 1:1:3:1:1 patterns
  for (let r = 0; r < size; r++) {
    for (let c = 0; c <= size - 11; c++) {
      if (
        (modules[r][c] === 1 &&
          modules[r][c + 1] === 0 &&
          modules[r][c + 2] === 1 &&
          modules[r][c + 3] === 1 &&
          modules[r][c + 4] === 1 &&
          modules[r][c + 5] === 0 &&
          modules[r][c + 6] === 1 &&
          modules[r][c + 7] === 0 &&
          modules[r][c + 8] === 0 &&
          modules[r][c + 9] === 0 &&
          modules[r][c + 10] === 0) ||
        (modules[r][c] === 0 &&
          modules[r][c + 1] === 0 &&
          modules[r][c + 2] === 0 &&
          modules[r][c + 3] === 0 &&
          modules[r][c + 4] === 1 &&
          modules[r][c + 5] === 0 &&
          modules[r][c + 6] === 1 &&
          modules[r][c + 7] === 1 &&
          modules[r][c + 8] === 1 &&
          modules[r][c + 9] === 0 &&
          modules[r][c + 10] === 1)
      ) {
        score += 40;
      }
    }
  }
  let dark = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (modules[r][c]) dark++;
    }
  }
  const pct = (dark * 100) / (size * size);
  score += Math.floor(Math.abs(pct - 50) / 5) * 10;
  return score;
}

/**
 * Generates an ISO/IEC 18004 QR code matrix for `text`.
 * Pass `ecLevel = "H"` (30% error correction) whenever rendering a center emblem,
 * or `"M"` (15%) for clean emblem-free codes.
 * Returns `{ size, version, ecLevel, mask, modules }`.
 */
export function encodeQrMatrix(text, ecLevel = "M") {
  const level = ecLevel === "H" ? "H" : "M";
  const bytes = new TextEncoder().encode(String(text || "https://example.com"));
  const version = selectVersion(bytes.length, level);
  const size = version * 4 + 17;
  const dataCW = encodeDataCodewords(bytes, version, level);
  const stream = interleaveWithEc(dataCW, version, level);

  const base = createMatrix(size);
  const isFunc = createMatrix(size);

  // Finder patterns (TL, TR, BL)
  placeFinder(base, isFunc, 0, 0, size);
  placeFinder(base, isFunc, 0, size - 7, size);
  placeFinder(base, isFunc, size - 7, 0, size);

  // Alignment patterns
  const centers = ALIGNMENT_CENTERS[version];
  for (const r of centers) {
    for (const c of centers) {
      if (isFunc[r][c]) continue;
      placeAlignment(base, isFunc, r, c);
    }
  }

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    if (!isFunc[6][i]) {
      base[6][i] = i % 2 === 0 ? 1 : 0;
      isFunc[6][i] = 1;
    }
    if (!isFunc[i][6]) {
      base[i][6] = i % 2 === 0 ? 1 : 0;
      isFunc[i][6] = 1;
    }
  }

  // Reserve format info areas & dark module
  base[size - 8][8] = 1;
  isFunc[size - 8][8] = 1;
  for (let i = 0; i <= 8; i++) {
    isFunc[8][i] = 1;
    isFunc[i][8] = 1;
  }
  for (let i = 0; i < 8; i++) {
    isFunc[8][size - 1 - i] = 1;
    if (i < 7) isFunc[size - 1 - i][8] = 1;
  }

  if (version >= 7) {
    placeVersion(base, isFunc, size, version);
  }

  // Zigzag data placement
  let bitIdx = 0;
  const totalBits = stream.length * 8;
  let upward = true;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let dx = 0; dx < 2; dx++) {
        const c = right - dx;
        if (isFunc[r][c]) continue;
        let bit = 0;
        if (bitIdx < totalBits) {
          bit = (stream[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1;
          bitIdx++;
        }
        base[r][c] = bit;
      }
    }
    upward = !upward;
  }

  let bestMask = 0;
  let bestScore = Infinity;
  let bestModules = null;

  for (let mask = 0; mask < 8; mask++) {
    const candidate = base.map((row) => Uint8Array.from(row));
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!isFunc[r][c] && maskCondition(mask, r, c)) {
          candidate[r][c] ^= 1;
        }
      }
    }
    placeFormat(candidate, size, computeFormatBits(level, mask));
    const score = penaltyScore(candidate, size);
    if (score < bestScore) {
      bestScore = score;
      bestMask = mask;
      bestModules = candidate;
    }
  }

  return { size, version, ecLevel: level, mask: bestMask, modules: bestModules };
}
