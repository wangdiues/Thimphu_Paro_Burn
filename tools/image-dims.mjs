// Adds width and height to <img> tags that lack them, read from the image files, so the browser reserves
// each image's space before it loads. Without this, lazy images grew while the page scrolled and
// same-page links (sidebar, block index) stopped far from their target.
import { readFileSync } from "node:fs";

const cache = new Map();

export function imageSize(file) {
  if (cache.has(file)) return cache.get(file);
  let dims = null;
  try {
    const b = readFileSync(file);
    if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) dims = [b.readUInt32BE(16), b.readUInt32BE(20)];          // PNG
    else if (b[0] === 0xff && b[1] === 0xd8) {                                                                       // JPEG
      for (let i = 2; i < b.length - 9;) {
        if (b[i] !== 0xff) { i++; continue; }
        const m = b[i + 1];
        if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) { dims = [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; break; }
        if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) { i += 2; continue; }
        i += 2 + b.readUInt16BE(i + 2);
      }
    } else if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") {                        // WebP
      const kind = b.toString("ascii", 12, 16);
      if (kind === "VP8X") dims = [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
      else if (kind === "VP8 ") dims = [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
      else if (kind === "VP8L") { const v = b.readUInt32LE(21); dims = [1 + (v & 0x3fff), 1 + ((v >> 14) & 0x3fff)]; }
    } else if (b.toString("ascii", 0, 3) === "GIF") dims = [b.readUInt16LE(6), b.readUInt16LE(8)];                 // GIF
  } catch { /* missing file: leave the tag alone */ }
  cache.set(file, dims);
  return dims;
}

export function addImageDims(html, srcRoot) {
  return html.replace(/<img\b[^>]*>/g, (tag) => {
    if (/\swidth=/.test(tag) || /\sheight=/.test(tag)) return tag;
    const src = tag.match(/\ssrc="([^"]+)"/)?.[1];
    if (!src || /^(https?:|data:)/.test(src)) return tag;
    const dims = imageSize(new URL(src.split(/[?#]/)[0].replace(/^\.?\//, ""), srcRoot));
    if (!dims || !dims[0] || !dims[1]) return tag;
    return tag.replace(/^<img\b/, `<img width="${dims[0]}" height="${dims[1]}"`);
  });
}
