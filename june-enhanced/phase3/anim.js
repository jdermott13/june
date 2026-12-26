// render a demo with physics to raw frames: node anim.js demo strength seconds out
require("./body.js"); const B = globalThis.JuneBody; const fs = require("fs");
const [demo, st, secs, out, fps0] = [process.argv[2], +process.argv[3], +process.argv[4], process.argv[5], +(process.argv[6] || 20)];
const D = B.DEMOS[demo], O = { w: 110, h: 180, ox: 13, oy: 12 }, P = new B.Physics();
const sim = 120, fps = fps0; let t = 0; P.reset(D.fn(0)); const frames = [];
let maxOff = {};
for (let f = 0; f < secs * fps; f++) {
  const tEnd = (f + 1) / fps;
  while (t < tEnd - 1e-9) { t += 1 / sim; const tt = D.loop ? t % D.len : Math.min(t, D.len); P.step(1 / sim, D.fn(tt), st, D.contacts ? D.contacts(tt) : []); 
    for (const k in P.pts) { const o = P.pts[k].off || [0,0,0]; maxOff[k] = Math.max(maxOff[k] || 0, Math.hypot(...o)); } }
  const tt = D.loop ? t % D.len : Math.min(t, D.len);
  const r = B.render(D.fn(tt), Object.assign({ phys: P }, O));
  if (!r.checks.ok) console.log("CHECK", f, JSON.stringify(r.checks));
  frames.push(Buffer.from(r.rgba.buffer));
}
fs.writeFileSync(out, Buffer.concat(frames));
console.log(demo, st, "frames", frames.length, "max spring offsets px", JSON.stringify(Object.fromEntries(Object.entries(maxOff).map(([k, v]) => [k, +v.toFixed(2)]))), "squish", JSON.stringify(P.squish));
