// Phase 5: each outfit at rest vs its locked sprite (front, and back at yaw 180). node tools/p5_rest.js [outDir]
const fs = require("fs"), zlib = require("zlib");
const G = __dirname + "/../game/"; require(G + "body.js"); require(G + "clothes.js");
const { writePNG } = require(__dirname + "/../phase3/png.js");
const JB = globalThis.JuneBody, JC = globalThis.JuneClothes;
function readPNG(file) { const b = fs.readFileSync(file); let p = 8, w, h, idat = [], ct;
  while (p < b.length) { const len = b.readUInt32BE(p), type = b.toString("ascii", p + 4, p + 8), d = b.slice(p + 8, p + 8 + len);
    if (type === "IHDR") { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; } if (type === "IDAT") idat.push(d); p += 12 + len; }
  const bpp = ct === 6 ? 4 : 3, raw = zlib.inflateSync(Buffer.concat(idat)), stride = w * bpp, out = Buffer.alloc(w * h * bpp);
  for (let y = 0; y < h; y++) { const f = raw[y * (stride + 1)], line = raw.slice(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) { const a = x >= bpp ? out[y * stride + x - bpp] : 0, up = y ? out[(y - 1) * stride + x] : 0, c = x >= bpp && y ? out[(y - 1) * stride + x - bpp] : 0;
      let v = line[x]; if (f === 1) v += a; else if (f === 2) v += up; else if (f === 3) v += (a + up) >> 1; else if (f === 4) { const pp = a + up - c, pa = Math.abs(pp - a), pb = Math.abs(pp - up), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
      out[y * stride + x] = v & 255; } }
  const o = Buffer.alloc(w * h * 4); for (let i = 0; i < w * h; i++) { for (let k = 0; k < 3; k++) o[i * 4 + k] = out[i * bpp + k]; o[i * 4 + 3] = bpp === 4 ? out[i * bpp + 3] : 255; }
  return { w, h, data: o };
}
const outDir = process.argv[2] || "/home/user/p5/out", only = process.argv[3];
let tot = 0;
for (const oid of Object.keys(JC.OUTFITS)) {
  if (only && only.split(",").indexOf(oid) < 0) continue;
  for (const view of ["front", "back"]) {
    const ref = readPNG(`/home/user/p5/ref/${oid}_${view}.png`);
    const O = new JC.Outfit(oid), pose = view === "back" ? { root: { yaw: 180 } } : {};
    O.reset(JB.fk(JB.clampPose(pose).pose));
    const t0 = Date.now(), r = JB.render(pose, { garb: O.garb() });
    let diff = 0; const W = ref.w * 3 + 8, H = ref.h, img = new Uint8ClampedArray(W * H * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < ref.w; x++) {
      const i = y * ref.w + x, a = ref.data[i * 4 + 3] ? [ref.data[i * 4], ref.data[i * 4 + 1], ref.data[i * 4 + 2]] : null, b = r.rgba[i * 4 + 3] ? [r.rgba[i * 4], r.rgba[i * 4 + 1], r.rgba[i * 4 + 2]] : null;
      const same = (!a && !b) || (a && b && a.join() === b.join()); if (!same) diff++;
      const put = (xx, c) => { const o = (y * W + xx) * 4; img[o] = c[0]; img[o + 1] = c[1]; img[o + 2] = c[2]; img[o + 3] = 255; };
      put(x, a || [40, 40, 48]); put(x + ref.w + 4, b || [40, 40, 48]); put(x + 2 * ref.w + 8, same ? (a ? [a[0] / 3 + 30, a[1] / 3 + 30, a[2] / 3 + 30] : [40, 40, 48]) : [255, 0, 255]);
    }
    tot += diff;
    console.log(oid.padEnd(18), view.padEnd(6), "differ", String(diff).padStart(5), "px | checks", JSON.stringify(r.checks), r.info.ms.toFixed(0) + " ms (" + (Date.now() - t0) + ")");
    writePNG(`${outDir}/rest_${oid}_${view}.png`, W, H, img);
  }
}
console.log("total differ", tot);
