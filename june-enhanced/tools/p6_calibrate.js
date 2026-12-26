// Phase 6: measure the looks checks on a set of moves. node tools/p6_calibrate.js [gameDir] [moves|all] [px]
const G = (process.argv[2] && process.argv[2] !== "-" ? process.argv[2] : __dirname + "/../game") + "/";
require(__dirname + "/../game/body.js"); require(G + "motion.js"); require(__dirname + "/../game/clothes.js"); require(G + "moves.js"); require(__dirname + "/../game/looks.js");
const M = globalThis.JuneMotion, LK = globalThis.JuneLooks;
const list = !process.argv[3] || process.argv[3] === "all" ? M.LIBRARY.map(m => m.name) : process.argv[3].split(",");
const px = process.argv[4] === "px";
const rows = [];
for (const n of list) {
  const c = M.compile(M.byName[n]), m = LK.motion(c);
  let p = null; if (px) { const bk = new M.Baker(c, { looks: true, outfit: process.argv[5] || null });  while (!bk.step(1e9)); p = LK.pixelSeries(bk); }
  const r = { n, jerk: +m.jerk.toFixed(2), jerkPart: m.jerkPart, jerkAt: m.at(m.jerkAt), rev: +m.reverse.toFixed(2), flip: Math.round(m.flip), flipAt: m.at(m.flipAt), cross: +m.cross.toFixed(1),
    bumps: p ? Math.max(...p.map(q => q.bumps)) : null, strays: p ? Math.max(...p.map(q => q.strays)) : null };
  rows.push(r); console.log(JSON.stringify(r));
}
