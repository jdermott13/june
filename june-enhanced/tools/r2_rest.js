// Round 2: lingerie / stockings / chemise / robe at rest vs the locked 2D refs. node tools/r2_rest.js outDir [filter]
const fs = require("fs"), zlib = require("zlib");
const G = __dirname + "/../game/"; require(G + "body.js"); require(G + "clothes.js"); require(G + "lingerie.js");
const { writePNG } = require(__dirname + "/../phase3/png.js");
const JB = globalThis.JuneBody, JC = globalThis.JuneClothes, JL = globalThis.JuneLingerie;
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
const outDir = process.argv[2] || "/home/user/r2/out", only = process.argv[3];
fs.mkdirSync(outDir, { recursive: true });
const cases = [];
for (const s of JL.ORDER) { cases.push([`set_${s}`, { set: s }, null]); cases.push([`chemise_${s}`, { set: s }, "chemise"]); }
cases.push(["garterA_black", { set: "black", hose: "A" }, null], ["garterB_ivory", { set: "ivory", hose: "B" }, null], ["robe_red", { set: "red" }, "robe"]);
let tot = 0;
for (const [name, spec, outfit] of cases) {
  if (only && !new RegExp(only).test(name)) continue;
  for (const view of ["front", "back"]) {
    const ref = readPNG(`/home/user/r2/ref/${name}_${view}.png`);
    const pose = view === "back" ? { root: { yaw: 180 } } : {}, M = JB.fk(JB.clampPose(pose).pose);
    let garb = null; const L = new JL.Layer(spec);
    const oid = JL.resolveOutfit(outfit, spec);
    if (oid) { const O = new JC.Outfit(oid); O.reset(M); garb = O.garb(); }
    garb = JL.merge(L.garb(), garb);
    const r = JB.render(pose, { garb });
    let diff = 0; const W = ref.w * 3 + 8, H = ref.h, img = new Uint8ClampedArray(W * H * 4);
    const bg = [200, 196, 186];
    for (let y = 0; y < H; y++) for (let x = 0; x < ref.w; x++) {
      const i = y * ref.w + x;
      const comp = (d, o) => { const al = d[o + 3] / 255; return al ? [0, 1, 2].map(k => Math.round(d[o + k] * al + bg[k] * (1 - al))) : null; };
      const a = comp(ref.data, i * 4), b = comp(r.rgba, i * 4);
      const same = (!a && !b) || (a && b && a.join() === b.join()); if (!same) diff++;
      const put = (xx, c) => { const o = (y * W + xx) * 4; img[o] = c[0]; img[o + 1] = c[1]; img[o + 2] = c[2]; img[o + 3] = 255; };
      put(x, a || bg); put(x + ref.w + 4, b || bg); put(x + 2 * ref.w + 8, same ? (a ? [a[0] / 3 + 30, a[1] / 3 + 30, a[2] / 3 + 30] : [40, 40, 48]) : [255, 0, 255]);
    }
    tot += diff;
    console.log(name.padEnd(16), view.padEnd(6), "differ", String(diff).padStart(5), "px | checks", JSON.stringify(r.checks));
    writePNG(`${outDir}/rest_${name}_${view}.png`, W, H, img);
  }
}
console.log("total differ", tot);
