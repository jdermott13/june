// Phase 7 full re-check. node tools/p7_full.js comboFrom comboTo [tier]
// every move with props x every item it uses x outfit combo: full bake (clothing failsafe = 0, no errors) + prop checks
const G = __dirname + "/../game/"; for (const f of ["body.js", "clothes.js", "lingerie.js", "motion.js", "moves.js", "looks.js", "compose.js", "props.js"]) require(G + f);
const M = globalThis.JuneMotion, JP = globalThis.JuneProps;
const COMBOS = [
  ["cottons", null, {}], ["black+A", null, { set: "black", hose: "A" }], ["red", null, { set: "red" }], ["ivory+B", null, { set: "ivory", hose: "B" }],
  ["blue", null, { set: "blue" }], ["emerald", null, { set: "emerald" }], ["chemise (red)", "chemise", { set: "red" }], ["robe+black+A", "robe", { set: "black", hose: "A" }],
  ["housedress", "housedress", {}], ["gingham", "gingham", {}], ["sunday_navy", "sunday_navy", {}], ["sunday_turquoise", "sunday_turquoise", {}], ["nightgown", "nightgown", {}], ["nightshirt", "nightshirt", {}],
];
const [a, b, tierS] = [+process.argv[2], +process.argv[3], process.argv[4]], tier = +(tierS || 0);
const ONLY = process.env.ONLY ? process.env.ONLY.split(",") : null;
const moves = Object.values(M.byName).filter(m => (ONLY || m.props) && (!ONLY || ONLY.includes(m.name)));
let bad = 0, n = 0;
for (const [lab, outfit, lingerie] of COMBOS.slice(a, b)) for (const mv of moves) {
  const uses$ = (mv.props || []).some(p => p.id === "$item"), items = uses$ ? JP.CATALOG.filter(d => d.uses.includes(mv.name)).map(d => d.id) : [null];
  for (const item of items) {
    let res, pc;
    try { const c = M.compile(mv, { outfit, item: item || undefined }), bk = new M.Baker(c, { outfit, lingerie, tier, item: item || undefined }); while (!bk.step(1e9)); res = bk.checks;
      pc = !mv.props ? { ok: true } : JP.checkMove(c.move, c.frames, c.frames.map((f, k) => bk.bones(k)), { item, fps: c.fps }); } catch (e) { res = { error: e.message }; pc = { ok: false, text: "" }; }
    n++; const ok = !res.error && res.underwear === 0 && res.nipple === 0 && pc.ok; if (!ok) bad++;
    console.log((ok ? "OK   " : "FAIL ") + lab.padEnd(17) + (mv.name + (item ? "(" + item + ")" : "")).padEnd(30) + JSON.stringify(res) + (pc.ok ? "" : " " + pc.text));
  }
}
console.log(`SUMMARY props tier ${tier} combos ${a}-${b}: ${n} checked, ${bad} failed`);
