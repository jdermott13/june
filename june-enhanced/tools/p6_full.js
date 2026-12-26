// Phase 6 full re-check. node tools/p6_full.js prebuilt|base comboFrom comboTo
// prebuilt: every check (safety, looks incl. pixels vs its bases, clothing failsafe = 0). base: clothing failsafe = 0 + no errors.
const G = __dirname + "/../game/"; for (const f of ["body.js", "clothes.js", "lingerie.js", "motion.js", "moves.js", "looks.js", "compose.js"]) require(G + f);
const M = globalThis.JuneMotion, C = globalThis.JuneCompose;
const COMBOS = [
  ["cottons", null, {}], ["black+A", null, { set: "black", hose: "A" }], ["red", null, { set: "red" }], ["ivory+B", null, { set: "ivory", hose: "B" }],
  ["blue", null, { set: "blue" }], ["emerald", null, { set: "emerald" }], ["chemise (red)", "chemise", { set: "red" }], ["robe+black+A", "robe", { set: "black", hose: "A" }],
  ["housedress", "housedress", {}], ["gingham", "gingham", {}], ["sunday_navy", "sunday_navy", {}], ["sunday_turquoise", "sunday_turquoise", {}], ["nightgown", "nightgown", {}], ["nightshirt", "nightshirt", {}],
];
const [kind, a, b] = [process.argv[2], +process.argv[3], +process.argv[4]];
let bad = 0, n = 0;
for (const [lab, outfit, lingerie] of COMBOS.slice(a, b)) {
  if (kind === "prebuilt") for (const r of C.PREBUILT) {
    let c; try { c = C.check(C.build(r), { px: true, outfit, lingerie }); } catch (e) { c = { ok: false, issues: [{ text: "ERROR " + e.message }] }; }
    n++; if (!c.ok) bad++;
    console.log((c.ok ? "OK   " : "FAIL ") + lab.padEnd(17) + r.name.padEnd(16) + (c.ok ? "" : c.issues.map(x => x.text).join("; ")));
  } else for (const mv of M.LIBRARY) {
    if (mv.recipe) continue;
    let res;
    try { const c = M.compile(mv, { outfit }), bk = new M.Baker(c, { outfit, lingerie, tier: 0 }); while (!bk.step(1e9)); res = bk.checks; } catch (e) { res = { error: e.message }; }
    n++; const ok = !res.error && res.underwear === 0 && res.nipple === 0; if (!ok) bad++;
    console.log((ok ? "OK   " : "FAIL ") + lab.padEnd(17) + mv.name.padEnd(16) + JSON.stringify(res));
  }
}
console.log(`SUMMARY ${kind} combos ${a}-${b}: ${n} checked, ${bad} failed`);
