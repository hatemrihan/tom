// strip-exif.ts
// Takes the hidden data out of a JPEG before it leaves the device.
//
// A phone writes where a photo was taken into the file itself. Someone who
// posts a picture from home is publishing their address without knowing.
// A JPEG is a row of segments; the hidden data sits in the APP1 to APP15
// segments and in comments. This copies the file without them. The pixels
// are not touched, so nothing is re-compressed.

export interface Segment {
  /** For example "APP1 (Exif)" or "COM". */
  name: string;
  bytes: number;
}

const SOI = 0xd8; // start of image
const SOS = 0xda; // start of scan: the picture itself follows
const COM = 0xfe; // a comment

const isJpeg = (b: Uint8Array) => b.length > 3 && b[0] === 0xff && b[1] === SOI;

const text = (b: Uint8Array, from: number, length: number) =>
  String.fromCharCode(...b.subarray(from, Math.min(from + length, b.length)));

/** The colour profile lives in APP2 and is worth keeping. */
const isColourProfile = (b: Uint8Array, at: number) => text(b, at + 4, 11) === "ICC_PROFILE";

function isHidden(b: Uint8Array, at: number): boolean {
  const marker = b[at + 1];
  if (marker === COM) return true;
  if (marker < 0xe1 || marker > 0xef) return false; // APP0 (0xe0) stays
  return !(marker === 0xe2 && isColourProfile(b, at));
}

function nameOf(b: Uint8Array, at: number): string {
  const marker = b[at + 1];
  if (marker === COM) return "COM";
  const label = text(b, at + 4, 4);
  const known = label === "Exif" ? " (Exif)" : label === "http" ? " (XMP)" : "";
  return `APP${marker - 0xe0}${known}`;
}

/** Walks the segments before the picture and reports each one. */
function walk(b: Uint8Array, visit: (at: number, end: number) => void): number {
  let at = 2;
  while (at + 4 <= b.length && b[at] === 0xff && b[at + 1] !== SOS) {
    const end = at + 2 + ((b[at + 2] << 8) | b[at + 3]);
    if (end > b.length) break;
    visit(at, end);
    at = end;
  }
  return at;
}

/** What is hidden in this file. An empty list means nothing is. */
export function hiddenSegments(bytes: Uint8Array): Segment[] {
  const found: Segment[] = [];
  if (!isJpeg(bytes)) return found;
  walk(bytes, (at, end) => {
    if (isHidden(bytes, at)) found.push({ name: nameOf(bytes, at), bytes: end - at });
  });
  return found;
}

/** The same picture, without the hidden segments. */
export function stripExif(bytes: Uint8Array): Uint8Array {
  if (!isJpeg(bytes)) return bytes;

  const kept: Uint8Array[] = [bytes.subarray(0, 2)];
  const rest = walk(bytes, (at, end) => {
    if (!isHidden(bytes, at)) kept.push(bytes.subarray(at, end));
  });
  kept.push(bytes.subarray(rest));

  const out = new Uint8Array(kept.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of kept) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}
