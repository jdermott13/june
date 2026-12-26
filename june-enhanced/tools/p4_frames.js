// Dump every baked frame of moves as PNGs (with the floor line and stand-in furniture) for review sheets/GIFs.
// node tools/p4_frames.js outDir [move1,move2,...]   -> outDir/<move>/000.png ... + outDir/<move>/meta.json
const fs = require("fs");
const G = __dirname + "/../game/"; require(G + "body.js"); require(G + "motion.js"); require(G + "moves.js");
const { writePNG } = require(__dirname + "/../phase3/png.js");
const M = globalThis.JuneMotion, out = process.argv[2];
const list = process.argv[3] ? process.argv[3].split(",") : M.LIBRARY.map(m => m.name);
for (const name of list) {
  const mv = M.byName[name]; const c = M.compile(mv); const bk = new M.Baker(c, {}); while (!bk.step(1e9));
  const dir = out + "/" + name; fs.mkdirSync(dir, { recursive: true });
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
  fs.writeFileSync(dir + "/meta.json", JSON.stringify({ name, label: mv.label, group: mv.group, says: c.says, fps: c.fps, loop: c.loop, frames: c.frames.length, ok: c.report.ok, text: c.report.text, checks: bk.checks }));
  console.log(name, c.frames.length, "frames", c.report.ok ? "OK" : c.report.text, JSON.stringify(bk.checks));
}
