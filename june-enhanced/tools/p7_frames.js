// Phase 7: bake moves with their props into frame dirs. node tools/p7_frames.js outDir names [outfit] [set] [item] [yaw]
const fs = require("fs"), G = __dirname + "/../game/";
for (const f of ["body.js", "clothes.js", "lingerie.js", "motion.js", "moves.js", "looks.js", "compose.js", "props.js"]) require(G + f);
const { writePNG } = require(__dirname + "/../phase3/png.js");
const M = globalThis.JuneMotion, JP = globalThis.JuneProps;
const [out, listS, outfitS, setS, itemS, yawS] = process.argv.slice(2);
const outfit = outfitS === "none" ? null : outfitS && outfitS !== "-" ? outfitS : "housedress", lingerie = { set: setS && setS !== "-" ? setS : null, hose: null };
const item = itemS && itemS !== "-" ? itemS : "coffee_cup", yaw = +(yawS || 0);
for (const name of listS.split(",")) {
  const mv = M.byName[name]; if (!mv) { console.log("no move", name); continue; }
  const t0 = Date.now();
  const tier = +(process.env.TIER || 0), c = M.compile(mv, { outfit, item }), bk = new M.Baker(c, { outfit, lingerie, tier, item, yaw, noProps: !!process.env.NOPROPS }); while (!bk.step(1e9));
  const pc = JP.checkMove(mv, c.frames, c.frames.map((f, k) => bk.bones(k)), { item, fps: c.fps, yaw });
  const tag = name + (mv.props && mv.props.some(p => p.id === "$item") ? "_" + item : "") + (yaw ? "_y" + yaw : "");
  const dir = `${out}/${tag}`; fs.mkdirSync(dir, { recursive: true });
  const { w, h, ox, oy } = bk.size, JB = globalThis.JuneBody, pan = (mv.props || []).some(p => p.id === "saucepan");
  const R = yaw ? JB.fk({ root: { yaw } }).root : null;
  const turnBox = (b0, i) => { if (!R) return b0; const q = JB.mapp(JB.fk(bk.pose(i)).root, JB.CX, 0, 0), xs = [];
    for (const x of [b0[0], b0[1]]) for (const z of [b0[4], b0[5]]) xs.push(q[0] + R[0] * (x - q[0]) + R[2] * (z - q[2])); return [Math.min(...xs), Math.max(...xs), b0[2], b0[3]]; };
  bk.frames.forEach((f, i) => {
    const img = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const j = (y * w + x) * 4; let col = [230, 222, 207];
      if (y === Math.round(M.FLOOR + oy) + 1) col = [207, 195, 173];
      else for (const nm of c.room || []) (M.WORLD.boxes[nm] || []).forEach((b0, bi) => { if (pan && nm === "stove" && bi === 1) return; const b = turnBox(b0, i); if (x - ox >= b[0] && x - ox <= b[1] && y - oy >= b[2] && y - oy <= b[3]) col = [196, 206, 214]; });
      const a = f.rgba[j + 3] / 255; if (a) col = col.map((v, k) => Math.round(f.rgba[j + k] * a + v * (1 - a)));
      img[j] = col[0]; img[j + 1] = col[1]; img[j + 2] = col[2]; img[j + 3] = 255;
    }
    writePNG(dir + "/" + String(i).padStart(3, "0") + ".png", w, h, img);
  });
  fs.writeFileSync(dir + "/meta.json", JSON.stringify({ name: tag, label: mv.label + (tag !== name ? " (" + item + ")" : ""), fps: c.fps, loop: !!mv.loop, frames: c.frames.length, checks: bk.checks, props: pc.text }));
  console.log(tag, c.frames.length, "frames", JSON.stringify(bk.checks), "|", M.summarize ? "" : "", pc.text, ((Date.now() - t0) / 1000).toFixed(1) + "s");
}
