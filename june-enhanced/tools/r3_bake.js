// Round 3: bake stage moves in Node with a full stage spec and dump frames + checks.
// node tools/r3_bake.js outDir '<json d or [d,...]>' [frames: all|N (evenly spaced)|last]
// Each d: { move, outfit, set, hose, cs, item, tier, yaw, ... } (as the game sends to stage.js). Writes
// outDir/<tag>/NNN.png and prints the motion report + content-check counts.
const fs = require("fs"), G = __dirname + "/../game/";
for (const f of ["body.js", "clothes.js", "lingerie.js", "motion.js", "moves.js", "props.js", "stage.js"]) require(G + f);
const { writePNG } = require(__dirname + "/../phase3/png.js");
const JS = globalThis.JuneStage;
const [out, js, which] = process.argv.slice(2);
let L = JSON.parse(js); if (!Array.isArray(L)) L = [L];
for (const d0 of L) {
  const d = Object.assign({ outfit: "housedress", yaw: 0, tier: 4, phys: 0.5 }, d0);
  const tag = d.tag || [d.move, d.outfit || "none", d.set || "", d.hose || "", d.cs ? Object.entries(d.cs).map(e => e.join("=")).join("+") : ""].filter(Boolean).join("_");
  const dir = out + "/" + tag; fs.mkdirSync(dir, { recursive: true });
  const t0 = Date.now(), b = JS._bake(d); while (!b.step(1e9)); const r = JS._pack(b.comp, b.bk);
  let idx;
  if (which === "all") idx = [...Array(r.n).keys()];
  else if (which === "last") idx = [r.n - 1];
  else { const k = +(which || 6); idx = [...new Set([...Array(k).keys()].map(i => Math.round(i * (r.n - 1) / Math.max(1, k - 1))))]; }
  for (const i of idx) {
    const img = new Uint8ClampedArray(r.w * r.h * 4), ax = (i % r.cols) * r.w, ay = Math.floor(i / r.cols) * r.h;
    for (let y = 0; y < r.h; y++) img.set(r.atlas.subarray(((ay + y) * r.AW + ax) * 4, ((ay + y) * r.AW + ax + r.w) * 4), y * r.w * 4);
    writePNG(`${dir}/${String(i).padStart(3, "0")}.png`, r.w, r.h, img);
  }
  const rep = b.comp.report || {};
  console.log(tag, "lastnip", b.bk.frames[b.bk.frames.length - 1].chk, "perframe", b.bk.frames.map(f => f.chk).join(""), "n", r.n, "ms", Date.now() - t0, "checks", JSON.stringify(r.checks), "motion:", rep.text || "-", rep.limited && rep.limited.length ? "limited " + rep.limited.join(",") : "");
}
