// New shop outfits: node tools/shop_sheet.js out.png outfits(,) moves(,) [frame 0..1 list] -> one row per outfit, columns move@frac
const G = __dirname + "/../game/"; for (const f of ["body.js", "clothes.js", "costumes.js", "holiday_outfits.js", "lingerie.js", "motion.js", "moves.js", "props.js"]) require(G + f);
const { writePNG } = require(__dirname + "/../phase3/png.js"), M = globalThis.JuneMotion;
const JB = globalThis.JuneBody, UND = (JB.RAMPS || {})[process.env.UND || "under_blush"] || []; if (!UND.length) console.log("ramps", Object.keys(JB), Object.keys(JB.RAMPS || {}).join(" "));
const [out, os, ms] = process.argv.slice(2), K = +(process.env.K || 2), cw = 96, ch = 172;
const cols = ms.split(",").map(m => { const [n, f, y] = m.split("@"); return { n, f: +(f || 0), y: +(y || 0) }; }), rows = os.split(",");
const W = cols.length * cw * K, H = rows.length * ch * K, img = new Uint8ClampedArray(W * H * 4).fill(255);
for (let i = 0; i < W * H; i++) { img[i * 4] = 214; img[i * 4 + 1] = 204; img[i * 4 + 2] = 196; }
rows.forEach((o, r) => { const done = {}; cols.forEach((c, q) => {
  const k = c.n + c.y; let bk = done[k];
  if (!bk) { const comp = M.compile(M.byName[c.n], { outfit: o }); bk = done[k] = new M.Baker(comp, { outfit: o, yaw: c.y, tier: 1, strength: .5, wear: [] }); while (!bk.step(1e9)); 
    // underwear colours showing anywhere (the failsafe only counts bare skin): worst frame
    const U = UND.map(h => parseInt(h.slice(1), 16)); let mx = 0; for (const f of bk.frames) { let n = 0; for (let i = 0; i < f.rgba.length; i += 4) if (f.rgba[i + 3] && U.includes(f.rgba[i] << 16 | f.rgba[i + 1] << 8 | f.rgba[i + 2])) n++; mx = Math.max(mx, n); }
    console.log(o, c.n, c.y, JSON.stringify(bk.checks), "underwear colour px", mx); }
  const f = bk.frames[Math.min(bk.frames.length - 1, Math.floor(c.f * bk.frames.length))], { w, h, ox, oy } = bk.size;
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const X = x + ox - 6, Y = y + oy - 16; if (X < 0 || X >= w || Y < 0 || Y >= h) continue; const j = (Y * w + X) * 4; if (!f.rgba[j + 3]) continue;
    for (let a = 0; a < K; a++) for (let b = 0; b < K; b++) { const p = (((r * ch + y) * K + a) * W + (q * cw + x) * K + b) * 4; img[p] = f.rgba[j]; img[p + 1] = f.rgba[j + 1]; img[p + 2] = f.rgba[j + 2]; } } }); });
writePNG(out, W, H, img);
