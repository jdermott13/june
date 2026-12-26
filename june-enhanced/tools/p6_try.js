// Phase 6: build + check recipes. node tools/p6_try.js [prebuilt names|all] [px] [outfit]
const G = __dirname + "/../game/"; for (const f of ["body.js", "clothes.js", "lingerie.js", "motion.js", "moves.js", "looks.js", "compose.js"]) require(G + f);
const C = globalThis.JuneCompose;
const want = !process.argv[2] || process.argv[2] === "all" ? null : process.argv[2].split(",");
const opts = { px: process.argv[3] === "px", outfit: process.argv[4] && process.argv[4] !== "-" ? process.argv[4] : null };
for (const r of C.PREBUILT) {
  if (want && !want.includes(r.name)) continue;
  const t0 = Date.now(), b = C.build(r), c = C.check(b, opts);
  console.log((c.ok ? "OK   " : "FAIL ") + r.name.padEnd(16), b.move.seconds + " s", (Date.now() - t0) + " ms", b.errs.concat(b.notes).join("; "), "|", c.issues.map(x => x.text).join("; "),
    "| jerk", c.motion ? c.motion.jerk.toFixed(1) : "-", "flip", c.motion ? Math.round(c.motion.flip) : "-", "cross", c.motion ? c.motion.cross.toFixed(1) : "-");
}
