// Compile every base move and print its checks: node tools/p4_checkall.js [name,...]
const G = __dirname + "/../game/"; require(G + "body.js"); require(G + "motion.js"); require(G + "moves.js");
const M = globalThis.JuneMotion, only = process.argv[2] ? process.argv[2].split(",") : null;
let ok = 0, n = 0;
for (const mv of M.LIBRARY) {
  if (only && only.indexOf(mv.name) < 0) continue; n++;
  try { const c = M.compile(mv); if (!c.report.ok) console.log(mv.name.padEnd(14), c.report.text); else ok++; }
  catch (e) { console.log(mv.name, "ERROR", e.message, e.stack.split("\n")[1]); }
}
console.log(ok, "of", n, "moves pass every check");
