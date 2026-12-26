// per-frame hand + prop speeds (px/frame): node tools/p7_speed.js move [item]
const G = __dirname + "/../game/";
for (const f of ["body.js", "clothes.js", "lingerie.js", "motion.js", "moves.js", "looks.js", "compose.js", "props.js"]) require(G + f);
const M = globalThis.JuneMotion, JP = globalThis.JuneProps;
const [name, item] = process.argv.slice(2);
const c = M.compile(M.byName[name], { outfit: "housedress", item: item || "coffee_cup" }), bk = new M.Baker(c, { outfit: "housedress", item: item || "coffee_cup" });
const Ms = c.frames.map((f, k) => bk.bones(k)), P = bk.propPlan || [];
const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
let pr = null;
for (let i = 0; i < Ms.length; i++) {
  const R = JP.gripPt(Ms[i], "R"), L = JP.gripPt(Ms[i], "L");
  const ps = (P[i] || []).map(e => e.M ? [e.M[3], e.M[7], e.M[11]] : null);
  const row = [i, c.frames[i].t.toFixed(2)];
  if (pr) { row.push("R " + d(R, pr.R).toFixed(2), "L " + d(L, pr.L).toFixed(2)); ps.forEach((p, k) => row.push((P[i][k].id).slice(0, 6) + " " + (p && pr.ps[k] ? d(p, pr.ps[k]).toFixed(2) : "-"))); }
  console.log(row.join("  "));
  pr = { R, L, ps };
}
