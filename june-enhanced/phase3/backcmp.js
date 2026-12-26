require("./body.js"); const B = globalThis.JuneBody; const fs = require("fs");
const ref = JSON.parse(fs.readFileSync(__dirname + "/ref/back_ref.json"));
const r = B.render({ root: { yaw: 180 } }, {});
const W = 84, H = 160; const cnt = {}; let diff = 0;
const rows = [];
for (let y = 60; y < 100; y += 1) { let a = "", b = ""; for (let x = 14; x < 70; x++) { const i = y * W + x; const code = n => !n ? "." : n.startsWith("seat") ? "S" : n === "torso" ? "t" : n.startsWith("thigh") ? "h" : n.startsWith("hand") ? "a" : n.startsWith("fore") ? "f" : n.startsWith("upper") ? "u" : "?";
  a += code(ref.owner[y][x]); b += code(r.owner[i]); } rows.push(y + " " + a + "  " + b); }
console.log(rows.join("\n"));
let d = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if ((ref.img[`${x},${y}`] || null) !== r.img[y * W + x]) d++; } console.log("back image pixels differing from the locked back:", d, "of", W * H);
