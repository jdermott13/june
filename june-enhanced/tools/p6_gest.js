// Phase 6: each gesture alone on a base. node tools/p6_gest.js [base] [gestures|all] [hand]
const G = __dirname + "/../game/"; for (const f of ["body.js", "clothes.js", "lingerie.js", "motion.js", "moves.js", "looks.js", "compose.js"]) require(G + f);
const C = globalThis.JuneCompose, base = process.argv[2] || "idle", hand = process.argv[4] || "right";
const list = !process.argv[3] || process.argv[3] === "all" ? Object.keys(C.GESTURES) : process.argv[3].split(",");
for (const g of list) {
  const b = C.build({ name: "t_" + g, steps: [{ move: base, seconds: 4 }], gestures: [{ g, hand, at: 0.2 }] }), c = C.check(b, {});
  const miss = c.comp ? Math.max(...c.comp.frames.map(f => f.report.miss)) : -1;
  console.log((c.ok ? "OK   " : "FAIL ") + g.padEnd(14), b.notes.join(";"), "| miss", miss.toFixed(1), "| jerk", c.motion ? c.motion.jerk.toFixed(1) : "-", "flip", c.motion ? Math.round(c.motion.flip) : "-", "|", c.issues.map(x => x.text).join("; "));
}
