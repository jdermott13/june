// prop checks only (no drawing): node tools/p7_check.js [moves|all] [items|all] [outfit] [yaw]
const G = __dirname + "/../game/";
for (const f of ["body.js", "clothes.js", "lingerie.js", "motion.js", "moves.js", "looks.js", "compose.js", "props.js"]) require(G + f);
const M = globalThis.JuneMotion, JP = globalThis.JuneProps;
const [mS, iS, oS, yS] = process.argv.slice(2), outfit = oS && oS !== "-" ? oS : "housedress", yaw = +(yS || 0);
const moves = !mS || mS === "all" ? Object.values(M.byName).filter(m => m.props).map(m => m.name) : mS.split(",");
let bad = 0, n = 0;
for (const name of moves) {
  const mv = M.byName[name], uses$ = mv.props.some(p => p.id === "$item");
  const items = uses$ ? (!iS || iS === "all" ? JP.CATALOG.filter(d => d.uses.includes(name)).map(d => d.id) : iS.split(",")) : [null];
  for (const item of items) {
    const c = M.compile(mv, { outfit, item: item || undefined }), bk = new M.Baker(c, { outfit, item: item || undefined, yaw });
    const r = JP.checkMove(c.move, c.frames, c.frames.map((f, k) => bk.bones(k)), { item, fps: c.fps, yaw }); n++;
    if (!r.ok) bad++;
    console.log((r.ok ? "ok  " : "FAIL") + " " + name + (item ? " (" + item + ")" : "") + (r.ok ? "" : ": " + r.text));
  }
}
console.log(n - bad, "of", n, "pass");
