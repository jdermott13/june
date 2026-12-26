// node tools/dates_reach.js   For each bite she feeds you: finds the hand places (in the words the moves use) that put her hand, or the tip of what she
// holds, exactly on a point of the date's picture. Edit T below when a dish moves, run it, and paste the places into DATE_FEED (dates.js) with "write".
const fs = require("fs"), vm = require("vm"), G = __dirname + "/../game/";
for (const f of ["body.js", "clothes.js", "lingerie.js", "motion.js", "moves.js", "looks.js", "compose.js", "props.js"]) require(G + f);
const M = globalThis.JuneMotion, JP = globalThis.JuneProps, A = JSON.parse(fs.readFileSync(G + "assets/dates.json", "utf8"));
// place|move: { seq: the place of each key in DATE_FEED, places: { NAME: [picture x, picture y, inches forward, what else she does, prop tip in inches (or none = her fingers)] } }
const T = JSON.parse(fs.readFileSync(__dirname + "/dates_reach.json", "utf8")), only = process.argv[2] === "write" ? null : process.argv[2], write = process.argv.includes("write");
let src = fs.readFileSync(G + "dates.js", "utf8");
const load = s => vm.runInThisContext("(()=>{" + s.slice(s.indexOf("const DATE_POSE")) + ";return {DATE_POSE,DATE_FEED,dateMoveDef}})()");
const words = (o, f, d) => `waist height, ${o >= 0 ? "out" : "in"} ${Math.abs(o).toFixed(1)} in, forward ${f} in, ${d >= 0 ? "down" : "up"} ${Math.abs(d).toFixed(1)} in`;
for (const key in T) {
  if (only && !key.includes(only)) continue; const [id, name] = key.split("|"), D = load(src), F = D.DATE_FEED[id][name], [vx, vy] = A[id].vis.slice(2), P = {}; Q = T[key].places; F.raw = T[key].seq;
  for (const n in Q) P[n] = { o: 5, d: 0 };
  for (let it = 0; it < 7; it++) {
    F.keys.forEach((k, i) => { const q = Q[F.raw[i]]; k[1] = words(P[F.raw[i]].o, q[2], P[F.raw[i]].d); k[2] = q[3] || {}; });
    const def = D.dateMoveDef(id, name, false), c = M.compile(def, { outfit: D.DATE_POSE[id].outfit, raw: false }), bk = new M.Baker(c, { outfit: D.DATE_POSE[id].outfit, tier: 0, lingerie: { bra: true }, strength: 0 }), S = F.hand === "right" ? "R" : "L"; let worst = 0; const pl = JP.plan(c.move || def, c.frames, c.frames.map((f, k) => bk.bones(k)), { fps: c.fps });
    const seen = {};
    F.keys.forEach((k, i) => { const n = F.raw[i]; if (seen[n]) return; const nx = F.raw[i + 1] === n ? F.keys[i + 1][0] : k[0]; seen[n] = 1; const j = Math.min(c.frames.length - 1, Math.round(((k[0] + nx) / 2 + 0.4) * c.fps)), q = Q[n]; let g = JP.gripPt(bk.bones(j), S);
      if (q[4]) { const e = pl[j].find(e => e.M); if (e) g = JP.tipOf(e.M, q[4]); }
      const ex = q[0] - vx - (g[0] + 18), ey = q[1] - vy - (g[1] + 32), out = (S === "R" ? -1 : 1) * (id === "drivein" ? -1.3 : 1);          // (at the drive-in she has her back to you: her left hand is on your left)
       worst = Math.max(worst, Math.hypot(ex, ey)); P[n].e = [+ex.toFixed(1), +ey.toFixed(1)]; P[n].o += ex * out / 1.88 * .9; P[n].d += ey / 1.88 * .9; });
    if (worst < .7 || it === 6) { console.log(key, it, "worst", worst.toFixed(1), "px", c.report.ok ? "ok" : JSON.stringify(c.report.issues), JSON.stringify(P)); break; }
  }
  if (write) { const at = src.indexOf(name + ": {"), a = src.indexOf("keys: [", at), b = src.indexOf("]]", a) + 2; src = src.slice(0, a) + "keys: [" + F.keys.map((k, i) => `[${k[0]}, ${JSON.stringify(k[1])}${Object.keys(k[2]).length ? ", " + JSON.stringify(k[2]) : ""}]`).join(", ") + "]" + src.slice(b); }
}
if (write) fs.writeFileSync(G + "dates.js", src);
