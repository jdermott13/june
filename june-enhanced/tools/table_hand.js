// Where her arm passes over the dining table's edge while she moves a checker, frame by frame: node tools/table_hand.js [game dir]
// Run it again whenever table_move in moves.js, her body, an outfit's sleeves or her place at the table changes. Writes tablehand.js.
// Every outfit is drawn once (about 4 at a time) and each pixel says which part of her it is: her left arm, sleeve, cuff, glove and
// hand go over the table, the rest of her stays behind it. Rows are [y, x0, x1) from her own anchor (the frame's ox, oy).
// Outfits with the same arm share a list: of = outfit -> list. (Nightclothes aren't here: she dresses before a game.)
const fs = require("fs"), cl = require("cluster"), G = (process.argv[2] || __dirname + "/../game") + "/";
require(G + "body.js");
let names = null; const r0 = JuneBody.render; JuneBody.render = (...a) => { const r = r0(...a); if (r && r.owner) names = r.owner.slice(); return r; };
for (const f of ["clothes.js", "costumes.js", "holiday_outfits.js", "lingerie.js", "motion.js", "moves.js", "props.js", "stage.js"]) require(G + f);
const JS = globalThis.JuneStage, EDGE = 73, NIGHT = ["nightgown", "nightshirt"];          // EDGE: the table's edge, in rows below her anchor
const PART = /^(upperarm|forearm|hand|furcuff|sleeve|glove|cuff|puff)[a-z_]*1$/i;
function outfit(o) {
  const b = JS._bake({ move: "table_move", outfit: o, yaw: 0, tier: 0, phys: 0.5 }), own = [], seen = new Set();
  while (!b.step(0.01)) if (b.bk.frames.length > own.length) own[b.bk.frames.length - 1] = names;
  own[b.bk.frames.length - 1] = own[b.bk.frames.length - 1] || names;
  const s = b.bk.size, C = b.comp, edge = s.oy + EDGE, out = {};
  C.frames.forEach((f, i) => {
    const N = own[i]; if (!N) throw Error("no names " + o + " " + i);
    const tip = s.oy + Math.round(JuneBody.mapp(JuneBody.fk(f.pose).handL, ...JuneMotion.LIMBS.armL.eff)[1]) + 3, R = [];          // nothing lower than her fingers: her elbow stays behind the table
    if (i < 8 || i > 33) return;          // (before and after, her hand is behind the table)
    for (let y = edge; y <= Math.min(tip, edge + 18); y++) { let a = 1e9, z = -1; for (let x = 0; x < s.w; x++) { const n = N[y * s.w + x]; if (n) seen.add(n); if (n && PART.test(n) && b.bk.frames[i].rgba[(y * s.w + x) * 4 + 3]) { a = Math.min(a, x); z = x + 1; } } if (z > 0) R.push([y - s.oy, a - s.ox, z - s.ox]); }
    if (R.length) out[i] = R;
  });
  return { out, parts: [...seen].filter(n => /1$/.test(n)) };
}
if (cl.isPrimary) {
  const T = (process.env.ONLY ? process.env.ONLY.split(",") : Object.keys(JuneClothes.OUTFITS)).filter(o => !NIGHT.includes(o)), res = {}; let parts = {};
  for (let i = 0; i < 4; i++) cl.fork();
  cl.on("message", (w, m) => { if (m.o) { res[m.o] = m.r.out; parts[m.o] = m.r.parts; } const o = T.shift(); o ? w.send(o) : w.kill(); });
  cl.on("exit", () => { if (Object.keys(cl.workers).length) return;
    const lists = [], of = {}; for (const o of Object.keys(JuneClothes.OUTFITS)) if (res[o]) { const t = JSON.stringify(res[o]); let k = lists.indexOf(t); if (k < 0) k = lists.push(t) - 1; of[o] = k; }
    fs.writeFileSync(G + "tablehand.js", "// made by tools/table_hand.js: her arm over the dining table's edge while she moves a checker\nconst TABLE_HAND = { of: " + JSON.stringify(of) + ",\n  lists: [" + lists.join(",\n    ") + "] };\n");
    console.log(Object.keys(res).length, "outfits", lists.length, "different arms", JSON.stringify(of), "\n", parts.santa.join(" ")); });
} else { process.on("message", o => process.send({ o, r: outfit(o) })); process.send({}); }
