// Preview strip of moves: node tools/p4_strip.js out.png move1[,move2...] [nFrames]
// Bakes each move with the body springs (natural), lays N evenly spaced frames side by side, prints the checks.
const G = __dirname + "/../game/"; require(G + "body.js"); require(G + "motion.js"); require(G + "moves.js");
const { writePNG } = require(__dirname + "/../phase3/png.js");
const M = globalThis.JuneMotion;
const [out, list, nf] = [process.argv[2], process.argv[3].split(","), +(process.argv[4] || 6)];
const rows = [];
for (const name of list) {
  const mv = M.byName[name]; if (!mv) { console.log("no move", name); continue; }
  const t0 = Date.now(), c = M.compile(mv), t1 = Date.now();
  const bk = new M.Baker(c, {}); while (!bk.step(1e9)); const t2 = Date.now();
  const idx = []; for (let k = 0; k < nf; k++) idx.push(Math.round(k * (c.frames.length - 1) / (nf - 1)));
  rows.push({ name, c, bk, idx });
  console.log(name.padEnd(16), (c.report.ok ? "OK  " : "FAIL") + " solve " + (t1 - t0) + " ms, bake " + c.frames.length + " frames " + (t2 - t1) + " ms |", c.report.text, "| limited:", c.report.limited.join(","), "| content", JSON.stringify(bk.checks));
}
const k = 2, pad = 4;
const W = Math.max(...rows.map(r => r.idx.length * (r.bk.size.w + pad))) * k, H = rows.reduce((a, r) => a + r.bk.size.h + pad, 0) * k;
const img = new Uint8ClampedArray(W * H * 4);
for (let i = 0; i < W * H; i++) { img[i * 4] = 232; img[i * 4 + 1] = 224; img[i * 4 + 2] = 210; img[i * 4 + 3] = 255; }
let y0 = 0;
for (const r of rows) {
  const { w, h, ox, oy } = r.bk.size;
  r.idx.forEach((fi, n) => {
    const f = r.bk.frames[fi], x0 = n * (w + pad);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let c = null; const j = (y * w + x) * 4;
      if (f.rgba[j + 3]) c = [f.rgba[j], f.rgba[j + 1], f.rgba[j + 2]];
      else if (y === Math.round(M.FLOOR + oy) + 1) c = [200, 188, 170];
      else { // stand-in furniture (front faces)
        for (const nm of r.c.room) for (const b of (M.WORLD.boxes[nm] || [])) if (x - ox >= b[0] && x - ox <= b[1] && y - oy >= b[2] && y - oy <= b[3]) c = [196, 206, 214];
      }
      if (!c) continue;
      for (let dy = 0; dy < k; dy++) for (let dx = 0; dx < k; dx++) { const o = (((y0 + y) * k + dy) * W + (x0 + x) * k + dx) * 4; img[o] = c[0]; img[o + 1] = c[1]; img[o + 2] = c[2]; }
    }
  });
  y0 += h + pad;
}
writePNG(out, W, H, img);
