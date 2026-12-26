// compare the JS body at rest with the Python reference (internals) and the locked golden
const fs = require("fs");
require(process.argv[2] || "./body.js");
const B = globalThis.JuneBody;
const ref = JSON.parse(fs.readFileSync(__dirname + "/ref/front_ref.json"));
const r = B.render({}, {});
const W = 84, H = 160;
let own = 0, img = 0, list = [];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = y * W + x, ro = ref.owner[y][x];
  const jo = r.owner[i].replace(/^torso$/, "torso");
  if (ro !== jo) { own++; if (list.length < 30) list.push(`own ${x},${y} py=${ro} js=${jo}`); }
  const rc = ref.img[`${x},${y}`] || null, jc = r.img[i];
  if (rc !== jc) { img++; if (list.length < 60) list.push(`img ${x},${y} py=${rc} js=${jc} owner=${ro}/${jo}`); }
}
console.log("owner diffs", own, "image diffs", img, "ms", r.info.ms.toFixed(1), "checks", JSON.stringify(r.checks));
console.log(list.join("\n"));
