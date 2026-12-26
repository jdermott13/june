require("./body.js"); const B = globalThis.JuneBody; const fs = require("fs");
const O = { w: 110, h: 180, ox: 13, oy: 12 };
const dump = (name, r) => fs.writeFileSync(`out/${name}.raw`, Buffer.from(r.rgba.buffer));
dump("rest84", B.render({}, {}));
for (const y of [0, 20, 45, 90, 135, 180]) dump("yaw" + y, B.render({ root: { yaw: y } }, O));
const P = { wave: B.DEMOS.wave.fn(0.25), bend: B.DEMOS.bend.fn(1.5), hug: B.DEMOS.hug.fn(1.7), sit: B.DEMOS.sit.fn(2), crouch: B.DEMOS.hop.fn(0.18), sway: B.DEMOS.sway.fn(0.6) };
for (const k in P) dump("pose_" + k, B.render(P[k], O));
// bones overlay data for the rest pose
const M = B.fk({}); const lines = [];
for (const [n, p, pv] of B.BONES) { if (!p || p === "root") continue; const pp = B.BONE[p].pivot; const a = [M[p][0]*pp[0]+M[p][1]*pp[1]+M[p][2]*pp[2]+M[p][3], M[p][4]*pp[0]+M[p][5]*pp[1]+M[p][6]*pp[2]+M[p][7]]; lines.push([a, [pv[0], pv[1]], n]); }
fs.writeFileSync("out/bones.json", JSON.stringify(lines));
