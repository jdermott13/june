// Phase 5: bake moves in an outfit, report content checks + skirt health (no NaN, no runaway points). node tools/p5_check.js outfit [moves]
const G = __dirname + "/../game/"; require(G + "body.js"); require(G + "clothes.js"); require(G + "motion.js"); require(G + "moves.js");
const M = globalThis.JuneMotion, outfit = process.argv[2], list = process.argv[3] ? process.argv[3].split(",") : M.LIBRARY.map(m => m.name);
let bad = 0;
for (const name of list) {
  const c = M.compile(M.byName[name], { outfit }), bk = new M.Baker(c, { outfit }); let worst = 0, nan = false;
  const st = bk.clothes.step.bind(bk.clothes);
  bk.clothes.step = (dt, Mb, o) => { st(dt, Mb, o); const sk = bk.clothes.skirt; for (let v = 0; v < sk.m.N; v++) { const k = v * 3; if (!isFinite(sk.x[k] + sk.x[k + 1] + sk.x[k + 2])) nan = true; worst = Math.max(worst, Math.hypot(sk.x[k] - sk.T[k], sk.x[k + 1] - sk.T[k + 1], sk.x[k + 2] - sk.T[k + 2])); } };
  const t0 = Date.now(); while (!bk.step(1e9));
  const ok = !nan && bk.checks.underwear === 0 && bk.checks.nipple === 0 && worst < 60; if (!ok) bad++;
  console.log((ok ? "OK   " : "FAIL ") + name.padEnd(16), c.frames.length + " fr", ((Date.now() - t0) / c.frames.length).toFixed(0) + " ms/fr", "content", JSON.stringify(bk.checks), "max swing", worst.toFixed(1), nan ? "NaN!" : "");
}
console.log(bad ? bad + " FAILED" : "ALL OK");
