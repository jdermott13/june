// Phase 5: dump baked frames of moves in an outfit. node tools/p5_frames.js outDir outfit move1,move2 [yaw]
const fs = require("fs");
const G = __dirname + "/../game/"; require(G + "body.js"); require(G + "clothes.js"); require(G + "motion.js"); require(G + "moves.js");
const { writePNG } = require(__dirname + "/../phase3/png.js");
const M = globalThis.JuneMotion, [out, outfit, listS, yawS, tierS] = process.argv.slice(2);   // tierS: how close she feels (0-3)
for (const name of listS.split(",")) {
  const mv = M.byName[name]; if (!mv) { console.log("no move", name); continue; }
  const c = M.compile(mv, { outfit }), t0 = Date.now(); const bk = new M.Baker(c, { outfit, yaw: +(yawS || 0), tier: +(tierS || 0) }); while (!bk.step(1e9));
  const dir = `${out}/${outfit}_${name}${+yawS ? "_" + yawS : ""}${tierS ? "_t" + tierS : ""}`; fs.mkdirSync(dir, { recursive: true });
  const { w, h, ox, oy } = bk.size;
  bk.frames.forEach((f, i) => {
    const img = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const j = (y * w + x) * 4; let col = [230, 222, 207];
      if (f.rgba[j + 3]) col = [f.rgba[j], f.rgba[j + 1], f.rgba[j + 2]];
      else if (y === Math.round(M.FLOOR + oy) + 1) col = [207, 195, 173];
      else for (const nm of c.room) for (const b of (M.WORLD.boxes[nm] || [])) if (x - ox >= b[0] && x - ox <= b[1] && y - oy >= b[2] && y - oy <= b[3]) col = [196, 206, 214];
      img[j] = col[0]; img[j + 1] = col[1]; img[j + 2] = col[2]; img[j + 3] = 255;
    }
    writePNG(dir + "/" + String(i).padStart(3, "0") + ".png", w, h, img);
  });
  fs.writeFileSync(dir + "/meta.json", JSON.stringify({ name, label: mv.label + " (" + outfit + ")", fps: c.fps, frames: c.frames.length, checks: bk.checks }));
  console.log(outfit, name, c.frames.length, "frames", ((Date.now() - t0) / c.frames.length).toFixed(0), "ms/frame", JSON.stringify(bk.checks));
}
