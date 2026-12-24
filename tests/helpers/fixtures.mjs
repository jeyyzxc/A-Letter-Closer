import sharp from "sharp";
// Fictional coastal postcard. No real photos or recordings.
export async function postcard() {
  const svg = `<svg width="800" height="510" viewBox="0 0 800 510" xmlns="http://www.w3.org/2000/svg">
 <rect width="800" height="510" fill="#f3c0aa"/><circle cx="494" cy="184" r="86" fill="#ffedb6"/>
 <path fill="#98768a" d="M0 135Q190 100 310 200L515 265H0Z"/>
 <path fill="#5c7c80" d="M455 277Q610 195 790 147L800 303Z"/>
 <path fill="#819ea1" d="M0 250H800V510H0Z"/>
 <path fill="#4f6e73" d="M0 182Q144 230 300 273L0 291Z"/>
 <path fill="#48636a" d="M800 202L545 292L800 310Z"/>
 <path fill="#fff2cd" d="M402 274H536L468 279H535L398 292L560 301L395 316L526 320L454 327L524 341L381 366L536 346L492 335L596 329L504 322L559 314L470 312L590 298L497 291L550 282Z"/>
 <g transform="translate(270 300)"><path d="M0 31H104L81 49H16Z" fill="#903f47"/><path d="M9 24L58 -50V24ZM64 -49L96 24H64Z" fill="#fff1d2"/></g>
 <path d="M0 326L170 378L330 424L415 510H0Z" fill="#274955"/><path d="M800 315L580 406L484 510H800Z" fill="#375159"/>
 <path d="M246 80Q271 75 282 94Q290 70 312 66M577 88Q594 86 603 96Q608 82 628 80" stroke="#55363c" fill="none" stroke-width="5"/>
 </svg>`;
  return sharp(Buffer.from(svg))
    .withExif({ IFD0: { Artist: "Fictional test metadata" } })
    .jpeg()
    .toBuffer();
}
export function silence(bytes = 160000) {
  const b = Buffer.alloc(44 + bytes);
  b.write("RIFF");
  b.writeUInt32LE(36 + bytes, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(8000, 24);
  b.writeUInt32LE(16000, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(bytes, 40);
  return b;
}

// MPEG-1 layer III silent frames with empty side information and no samples.
export function silentMp3() {
  const frame = Buffer.alloc(417);
  frame.set([0xff, 0xfb, 0x90, 0]);
  const tag = Buffer.from([73, 68, 51, 4, 0, 0, 0, 0, 0, 3, 0, 0, 0]);
  return Buffer.concat([tag, ...Array(160).fill(frame)]);
}
