// Phase 6: bake pre-built recipes (as built, no fallback) into frame dirs. node tools/p6_frames.js outDir names|all [outfit] [set]
const fs = require("fs"), G = __dirname + "/../game/";
for (const f of ["body.js", "clothes.js", "lingerie.js", "motion.js", "moves.js", "looks.js", "compose.js"]) require(G + f);
const { writePNG } = require(__dirname + "/../phase3/png.js");
const M = globalThis.JuneMotion, C = globalThis.JuneCompose;
const [out, listS, outfitS, setS] = process.argv.slice(2);
const outfit = outfitS && outfitS !== "-" ? outfitS : "housedress", lingerie = { set: setS && setS !== "-" ? setS : null, hose: null };
const want = !listS || listS === "all" ? null : listS.split(",");
const items = C.PREBUILT.filter(r => !want || want.includes(r.name)).map(r => ({ r, mv: C.build(r).move }));
if (want) for (const n of want) if (!items.find(i => i.r.name === n) && M.byName[n]) items.push({ r: { name: n }, mv: M.byName[n] });
for (const { r, mv } of items) {
  const c = M.compile(mv, { outfit }), bk = new M.Baker(c, { outfit, lingerie, tier: 0 }); while (!bk.step(1e9));
  const dir = `${out}/${r.name}`; fs.mkdirSync(dir, { recursive: true });
  const { w, h, ox, oy } = bk.size;
  bk.frames.forEach((f, i) => {
    const img = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const j = (y * w + x) * 4; let col = [230, 222, 207];
      if (y === Math.round(M.FLOOR + oy) + 1) col = [207, 195, 173];
      else for (const nm of c.room) for (const b of (M.WORLD.boxes[nm] || [])) if (x - ox >= b[0] && x - ox <= b[1] && y - oy >= b[2] && y - oy <= b[3]) col = [196, 206, 214];
      const a = f.rgba[j + 3] / 255; if (a) col = col.map((v, k) => Math.round(f.rgba[j + k] * a + v * (1 - a)));
      img[j] = col[0]; img[j + 1] = col[1]; img[j + 2] = col[2]; img[j + 3] = 255;
    }
    writePNG(dir + "/" + String(i).padStart(3, "0") + ".png", w, h, img);
  });
  fs.writeFileSync(dir + "/meta.json", JSON.stringify({ name: r.name, label: mv.label, fps: c.fps, loop: false, frames: c.frames.length, checks: bk.checks, layers: (mv.layers || []).map(l => [l.name, +l.t0.toFixed(2), +(l.t0 + l.dur).toFixed(2)]) }));
  console.log(r.name, c.frames.length, "frames", JSON.stringify(bk.checks));
}
