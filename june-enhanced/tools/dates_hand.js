// Where her hand and what it holds pass in front of the table, frame by frame: node tools/dates_hand.js [show dir]
// Run it after sheet.py whenever a feeding move that reaches over a table (over: 1 in DATE_FEED) or its place changes. Writes "hand" in assets/dates.json.
// Every frame is drawn twice, in two different dresses: a pixel that is the same in both is her or the thing she holds, not the dress (which stays behind the table).
const fs = require("fs"), vm = require("vm"), G = __dirname + "/../game/";
for (const f of ["body.js", "clothes.js", "lingerie.js", "motion.js", "moves.js", "looks.js", "compose.js", "props.js"]) require(G + f);
const M = globalThis.JuneMotion, src = fs.readFileSync(G + "dates.js", "utf8"), D = vm.runInThisContext(src.slice(src.indexOf("const DATE_POSE")) + ";({DATE_POSE,DATE_FEED,dateMoveDef,DATE_BODY_AT:typeof DATE_BODY_AT==='undefined'?null:DATE_BODY_AT})");
const at = D.DATE_BODY_AT || eval((fs.readFileSync(G + "game.js", "utf8").match(/DATE_BODY_AT = (\[[^\]]*\])/) || [])[1]), fn = G + "assets/dates.json", A = JSON.parse(fs.readFileSync(fn, "utf8"));
const REACH = 18, OTHER = { gingham: "sunday_navy", sunday_turquoise: "gingham" };          // how far beside "over" her hand can be
const bake = (def, own, outfit, cs) => { const bk = new M.Baker(M.compile(def, { outfit: own }), { outfit, lingerie: { set: null, hose: null, bra: true }, tier: 0, yaw: 0, faceKit: true, strength: 1, clothesState: cs || null }); while (!bk.step(1e9)); return bk; };
for (const id of Object.keys(D.DATE_FEED)) for (const name of Object.keys(D.DATE_FEED[id])) {
  if (!D.DATE_FEED[id][name].over) continue;
  const P = D.DATE_POSE[id], def = D.dateMoveDef(id, name, false), a = bake(def, P.outfit, P.outfit, P.cs), b = bake(def, P.outfit, OTHER[P.outfit], P.cs), o = A[id].over, v = A[id].vis, out = {}; let n = 0;
  const px = (k, i, x, y) => { const s = k.size, X = x - v[2] - at[0] + s.ox, Y = y - v[3] - at[1] + s.oy; if (X < 0 || Y < 0 || X >= s.w || Y >= s.h) return 0; const q = (Y * s.w + X) * 4, d = k.frames[i].rgba; return d[q + 3] ? 1 + (d[q] << 16 | d[q + 1] << 8 | d[q + 2]) : 0; };
  a.frames.forEach((_, i) => { const R = []; for (let y = o[1]; y < o[3]; y++) for (let x = o[2]; x < o[2] + REACH; x++) { const c = px(a, i, x, y); if (!c || c !== px(b, i, x, y)) continue; const l = R[R.length - 1]; if (l && l[0] === y && l[2] === x) l[2]++; else R.push([y, x, x + 1]); n++; } if (R.length) out[i] = R; });
  (A[id].hand = A[id].hand || {})[name] = out; console.log(id, name, a.frames.length, "frames,", n, "pixels");
}
fs.writeFileSync(fn, JSON.stringify(A));
