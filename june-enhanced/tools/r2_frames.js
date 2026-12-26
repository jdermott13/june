// Round 2: bake moves in lingerie. node tools/r2_frames.js outDir outfit|- set|- hose|- move1,move2 [yaw] [tier]
const fs = require("fs");
const G = __dirname + "/../game/"; require(G + "body.js"); require(G + "clothes.js"); require(G + "lingerie.js"); require(G + "motion.js"); require(G + "moves.js");
const { writePNG } = require(__dirname + "/../phase3/png.js");
const M = globalThis.JuneMotion, [out, outfitS, setS, hoseS, listS, yawS, tierS] = process.argv.slice(2);
const outfit = outfitS === "-" ? null : outfitS, lingerie = { set: setS === "-" ? null : setS, hose: hoseS === "-" ? null : hoseS };
const tag = [outfit || "none", lingerie.set || "cotton", lingerie.hose || ""].filter(Boolean).join("_");
let all = 0;
for (const name of listS.split(",")) {
  const mv = M.byName[name]; if (!mv) { console.log("no move", name); continue; }
  const c = M.compile(mv, { outfit }), t0 = Date.now(); const bk = new M.Baker(c, { outfit, lingerie, yaw: +(yawS || 0), tier: +(tierS || 0) }); while (!bk.step(1e9));
  const dir = `${out}/${tag}_${name}${+yawS ? "_" + yawS : ""}`; fs.mkdirSync(dir, { recursive: true });
  const { w, h, ox, oy } = bk.size;
  bk.frames.forEach((f, i) => {
    const img = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const j = (y * w + x) * 4; let col = [230, 222, 207];
      if (y === Math.round(M.FLOOR + oy) + 1) col = [207, 195, 173];
      else for (const nm of c.room) for (const b of (M.WORLD.boxes[nm] || [])) if (x - ox >= b[0] && x - ox <= b[1] && y - oy >= b[2] && y - oy <= b[3]) col = [196, 206, 214];
      const a = f.rgba[j + 3] / 255; if (a) col = col.map((v, k) => Math.round(f.rgba[j + k] * a + v * (1 - a)));
      img[j] = col[0]; img[j + 1] = col[1]; img[j + 2] = col[2]; img[j + 3] = 255;
    }
    writePNG(dir + "/" + String(i).padStart(3, "0") + ".png", w, h, img);
  });
  fs.writeFileSync(dir + "/meta.json", JSON.stringify({ name, label: mv.label + " (" + tag + ")", fps: c.fps, frames: c.frames.length, checks: bk.checks }));
  all += bk.checks.underwear + bk.checks.nipple;
  console.log(tag, name, c.frames.length, "frames", ((Date.now() - t0) / c.frames.length).toFixed(0), "ms/frame", JSON.stringify(bk.checks));
}
console.log("fixes total", all);
