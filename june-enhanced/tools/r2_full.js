// Phase 8 round 2 full re-check (after the person's OK): every library move x 14 outfit/set combos through the stage
// baker (as the game bakes it, tier 4, phys 0.5). Clothing failsafe must be 0 repaints and no errors.
// node tools/r2_full.js comboFrom comboTo
const G = __dirname + "/../game/"; for (const f of ["body.js", "clothes.js", "lingerie.js", "motion.js", "moves.js", "props.js", "stage.js"]) require(G + f);
const M = globalThis.JuneMotion, JS = globalThis.JuneStage;
const COMBOS = [
  ["cottons", null, {}], ["black+A", null, { set: "black", hose: "A" }], ["red", null, { set: "red" }], ["ivory+B", null, { set: "ivory", hose: "B" }],
  ["blue", null, { set: "blue" }], ["emerald", null, { set: "emerald" }], ["chemise (red)", "chemise", { set: "red" }], ["robe+black+A", "robe", { set: "black", hose: "A" }],
  ["housedress", "housedress", {}], ["gingham", "gingham", {}], ["sunday_navy", "sunday_navy", {}], ["sunday_turquoise", "sunday_turquoise", {}], ["nightgown", "nightgown", {}], ["nightshirt", "nightshirt", {}],
];
const [a, b] = [+process.argv[2], +process.argv[3]];
let bad = 0, n = 0;
for (const [lab, outfit, lin] of COMBOS.slice(a, b)) for (const mv of M.LIBRARY) {
  if (mv.recipe) continue;
  let res;
  try { const d = Object.assign({ move: mv.name, outfit, yaw: 0, tier: 4, phys: 0.5 }, lin), bk = JS._bake(d); while (!bk.step(1e9)); res = bk.checks || (bk.bk && bk.bk.checks); } catch (e) { res = { error: e.message }; }
  n++; const ok = res && !res.error && res.underwear === 0 && res.nipple === 0; if (!ok) bad++;
  console.log((ok ? "OK   " : "FAIL ") + lab.padEnd(17) + mv.name.padEnd(18) + JSON.stringify(res));
}
console.log(`SUMMARY combos ${a}-${b}: ${n} checked, ${bad} failed`);
