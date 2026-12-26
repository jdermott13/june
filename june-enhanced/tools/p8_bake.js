// Phase 8: bake a stage move in Node like the game's worker does and dump the packed frames.
// node tools/p8_bake.js outDir move[,move..] [outfit] [yaw] [frames: all|first|last]
const fs = require("fs"), G = __dirname + "/../game/";
for (const f of ["body.js", "clothes.js", "costumes.js", "holiday_outfits.js", "lingerie.js", "motion.js", "moves.js", "props.js", "stage.js"]) require(G + f);
const { writePNG } = require(__dirname + "/../phase3/png.js");
const JS = globalThis.JuneStage;
const [out, list, outfitS, yawS, which, hideS] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
let meta = {}; try { meta = JSON.parse(fs.readFileSync(out + "/meta.json", "utf8")); } catch (e) {}
for (const move of list.split(",")) {
  const d = { move, outfit: outfitS && outfitS !== "-" ? (outfitS === "none" ? null : outfitS) : "housedress", yaw: +(yawS || 0), tier: +(process.env.TIER || 0), phys: 1 };
  if (hideS) d.hide = hideS.split("+");
  if (process.env.WEAR) d.wear = process.env.WEAR.split("+");
  if (process.env.SET) d.set = process.env.SET; if (process.env.HOSE) d.hose = process.env.HOSE;
  const t0 = Date.now(), b = JS._bake(d); while (!b.step(1e9)); const r = JS._pack(b.comp, b.bk);
  const idx = which === "all" ? [...Array(r.n).keys()] : which === "last" ? [r.n - 1] : which === "mid" ? [Math.floor(r.n / 2)] : [0];
  for (const i of idx) {
    const img = new Uint8ClampedArray(r.w * r.h * 4), ax = (i % r.cols) * r.w, ay = Math.floor(i / r.cols) * r.h;
    for (let y = 0; y < r.h; y++) img.set(r.atlas.subarray(((ay + y) * r.AW + ax) * 4, ((ay + y) * r.AW + ax + r.w) * 4), y * r.w * 4);
    writePNG(`${out}/${move}_y${d.yaw}_${String(i).padStart(3, "0")}.png`, r.w, r.h, img);
  }
  meta[move + "_y" + d.yaw] = { w: r.w, h: r.h, ox: r.ox, oy: r.oy, n: r.n, fps: r.fps, loop: r.loop, ms: Date.now() - t0, faces: [...new Set(r.faces)], kits: r.kits.filter(Boolean).length };
  console.log(move, d.yaw, JSON.stringify(meta[move + "_y" + d.yaw]));
}
fs.writeFileSync(out + "/meta.json", JSON.stringify(meta, null, 1));
