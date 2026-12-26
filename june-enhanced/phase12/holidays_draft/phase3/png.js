const zlib = require("zlib"), fs = require("fs");
function crc32(buf) { let c, crc = 0xffffffff; for (let n = 0; n < buf.length; n++) { c = (crc ^ buf[n]) & 0xff; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crc = (crc >>> 8) ^ c; } return (crc ^ 0xffffffff) >>> 0; }
function chunk(t, d) { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc32(td)); return Buffer.concat([l, td, c]); }
function writePNG(path, w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; Buffer.from(rgba.buffer, rgba.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1); }
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 6; ih[10] = 0; ih[11] = 0; ih[12] = 0;
  fs.writeFileSync(path, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ih), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]));
}
// sheet: frames side by side at scale k on a background
function sheet(frames, k, bg) {
  const fw = Math.max(...frames.map(f => f.w)), fh = Math.max(...frames.map(f => f.h)), W = frames.length * fw * k, H = fh * k;
  const out = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < W * H; i++) { out[i * 4] = bg[0]; out[i * 4 + 1] = bg[1]; out[i * 4 + 2] = bg[2]; out[i * 4 + 3] = 255; }
  frames.forEach((f, n) => { for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) { const j = (y * f.w + x) * 4; if (!f.rgba[j + 3]) continue;
    for (let dy = 0; dy < k; dy++) for (let dx = 0; dx < k; dx++) { const o = ((y * k + dy) * W + n * fw * k + x * k + dx) * 4; out[o] = f.rgba[j]; out[o + 1] = f.rgba[j + 1]; out[o + 2] = f.rgba[j + 2]; } } });
  return { w: W, h: H, rgba: out };
}
module.exports = { writePNG, sheet };
