// The Halloween costumes standing still, seconds instead of minutes: node tools/costume_rest.js out.png [outfits(,)] [yaws(,)]
const G = __dirname + "/../game/"; for (const f of ["body.js", "clothes.js", "costumes.js", "holiday_outfits.js"]) require(G + f);
const { writePNG } = require(__dirname + "/../phase3/png.js"), JB = globalThis.JuneBody, JC = globalThis.JuneClothes;
const [out, os, ys] = process.argv.slice(2), rows = [(ys || "0,40,90,180").split(",").map(Number)], ids = (os || globalThis.JuneHolidayOutfits.IDS.join()).split(",");
const K = +(process.env.K || 3), w = 92, h = 184, ox = 4, oy = 24, yaw = rows[0], W = ids.length * w * K, H = yaw.length * h * K, img = new Uint8ClampedArray(W * H * 4);
for (let i = 0; i < W * H; i++) img.set([214, 204, 196, 255], i * 4);
ids.forEach((id, c) => yaw.forEach((a, r) => { const O = new JC.Outfit(id), p = { root: { yaw: a } }; O.reset(JB.fk(JB.clampPose(p).pose));
  const R = JB.render(p, { garb: O.garb(), w, h, ox, oy }); console.log(id, a, JSON.stringify(R.checks), Math.round(R.info.ms) + " ms");
  for (let y = 0; y < h * K; y++) for (let x = 0; x < w * K; x++) { const s = (Math.floor(y / K) * w + Math.floor(x / K)) * 4; if (R.rgba[s + 3]) img.set(R.rgba.slice(s, s + 4), ((r * h * K + y) * W + c * w * K + x) * 4); } }));
writePNG(out, W, H, img);
