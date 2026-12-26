// The dates' idle movements, drawn the way the game draws them: node tools/dates_idle.js outDir place[,place]
// Prints the clothing failsafe counts (must be 0) and the motion checks; writes every frame's picture.
const fs = require("fs"), vm = require("vm"), G = __dirname + "/../game/";
for (const f of ["body.js", "clothes.js", "lingerie.js", "motion.js", "moves.js", "looks.js", "compose.js", "props.js"]) require(G + f);
const { writePNG } = require(__dirname + "/../phase3/png.js"), M = globalThis.JuneMotion;
const src = fs.readFileSync(G + "dates.js", "utf8"), part = src.slice(src.indexOf("const DATE_POSE")), D = vm.runInThisContext(part + ";({dateMoveDefs,DATE_POSE,DATE_CAN,dateMoveDef,dateMoveList})");
const [out, only, moves] = process.argv.slice(2);          // third word: "checks" = only the motion checks of her date moves, "moves" = draw them, or a list of names
for (const id of only.split(",")) {
  const q = D.dateMoveDefs(id), P = D.DATE_POSE[id];
  const list = []; if (moves) for (const up of D.DATE_CAN[id].up ? [false, true] : [false]) for (const [n] of [...D.dateMoveList(id, up), ...(up ? [["stand0"], ["stand1"]] : [])]) if (/^(checks|moves)$/.test(moves) || moves.split("+").includes(n)) list.push(D.dateMoveDef(id, n, up));
  for (const def of moves ? list : [...q.loops, q.turn, q.look].filter(Boolean)) {
    if (moves === "checks") { const r = M.compile(def, { outfit: P.outfit }).report; console.log(r.ok ? "ok  " : "BAD ", def.name, def.seconds, r.ok ? "" : JSON.stringify(r.issues)); continue; }
    const t0 = Date.now(), c = M.compile(def, { outfit: P.outfit }), bk = new M.Baker(c, { outfit: P.outfit, lingerie: { set: null, hose: null, bra: true }, tier: 0, yaw: 0, faceKit: true, strength: 1, clothesState: P.cs || null });
    while (!bk.step(1e9)); const dir = `${out}/${def.name}`; fs.mkdirSync(dir, { recursive: true }); const { w, h, ox, oy } = bk.size;
    bk.frames.forEach((f, i) => writePNG(`${dir}/${String(i).padStart(3, "0")}.png`, w, h, Uint8ClampedArray.from(f.rgba)));
    console.log(def.name, bk.frames.length, "frames", w, h, ox, oy, Date.now() - t0, "ms", JSON.stringify(bk.checks), c.report ? JSON.stringify(c.report).slice(0, 260) : "");
  }
}
