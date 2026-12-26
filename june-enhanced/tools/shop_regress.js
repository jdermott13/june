// old outfits must draw exactly the same: node tools/shop_regress.js <gamedir> outfits(,) moves(,) -> hash per outfit/move
const G = require("path").resolve(process.argv[2]) + "/"; for (const f of ["body.js", "clothes.js", "lingerie.js", "motion.js", "moves.js", "props.js"]) require(G + f);
const M = globalThis.JuneMotion, C = require("crypto");
for (const o of process.argv[3].split(",")) for (const m of process.argv[4].split(",")) {
  const c = M.compile(M.byName[m], { outfit: o }), b = new M.Baker(c, { outfit: o, yaw: 0, tier: 1, strength: .5, wear: [] }); while (!b.step(1e9));
  const h = C.createHash("md5"); b.frames.forEach(f => h.update(Buffer.from(f.rgba.buffer, f.rgba.byteOffset, f.rgba.byteLength))); console.log(o, m, h.digest("hex")); }
