// Full check of the bought outfits: node tools/costume_full.js <outfit> <out dir> [part/parts]
// every move she can do in them (the private ones are never offered in these) x its props: clothing checks, prop checks, and a picture of the middle frame.
// Moves already in <out dir>/<outfit>.jsonl are skipped, so it can be stopped and started again.
const fs = require("fs"), G = __dirname + "/../game/"; for (const f of ["body.js", "clothes.js", "costumes.js", "holiday_outfits.js", "lingerie.js", "motion.js", "moves.js", "looks.js", "compose.js", "props.js"]) require(G + f);
const { writePNG } = require(__dirname + "/../phase3/png.js"), M = globalThis.JuneMotion, JP = globalThis.JuneProps, U = globalThis.JuneBody.RAMPS.under_blush.map(h => parseInt(h.slice(1), 16));
const [outfit, dir] = process.argv.slice(2), log = `${dir}/${outfit}${process.argv[4] ? "_" + process.argv[4][0] : ""}.jsonl`, done = new Set(fs.existsSync(log) ? fs.readFileSync(log, "utf8").trim().split("\n").map(l => JSON.parse(l).k) : []);
const PRIVATE = /^(bend_|hike_|perch|part_knees|strap|after_glow|tease_|rummy_|undress_|lift_hem)/, PANTS = /^(skirt_swish|smooth_skirt|curtsy)$/, pants = !!globalThis.JuneClothes.OUTFITS[outfit].pants;
const [part, parts] = (process.argv[4] || "0/1").split("/").map(Number); let nth = 0;
for (const mv of Object.values(M.byName)) {
  if (nth++ % parts !== part) continue;
  if (PRIVATE.test(mv.name) || (pants && PANTS.test(mv.name))) continue;
  const items = (mv.props || []).some(p => p.id === "$item") ? JP.CATALOG.filter(d => d.uses.includes(mv.name)).map(d => d.id) : [null];
  for (const item of items.length ? items : [null]) {
    const k = mv.name + (item ? "~" + item : ""); if (done.has(k)) continue;
    let r; try {
      const c = M.compile(mv, { outfit, item: item || undefined }), bk = new M.Baker(c, { outfit, tier: 1, strength: .5, wear: [], item: item || undefined }); while (!bk.step(1e9));
      const pc = mv.props ? JP.checkMove(c.move, c.frames, c.frames.map((f, i) => bk.bones(i)), { item, fps: c.fps }) : { ok: true };
      let und = 0; for (const f of bk.frames) { let n = 0; for (let i = 0; i < f.rgba.length; i += 4) if (f.rgba[i + 3] && U.includes(f.rgba[i] << 16 | f.rgba[i + 1] << 8 | f.rgba[i + 2])) n++; und = Math.max(und, n); }
      const { w, h } = bk.size, f = bk.frames[bk.frames.length >> 1]; writePNG(`${dir}/${outfit}@${k}.png`, w, h, new Uint8ClampedArray(f.rgba));
      r = { k, checks: bk.checks, und, frames: bk.frames.length, prop: pc.ok ? "" : pc.text };
    } catch (e) { r = { k, error: String(e.message) }; }
    fs.appendFileSync(log, JSON.stringify(r) + "\n");
  }
}
console.log(outfit, "done");
