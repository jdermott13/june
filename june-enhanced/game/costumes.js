// June (Enhanced): her Halloween costumes (22 Dec). Everyday-modest dresses in the clothes.js outfit format, plus what
// she wears on her head (and the bee's wings): forms of their own on her head / chest bones, drawn like her shoes.
// Loads after clothes.js (page and worker). Which one she wears each year is decided in holidays.js / game.js.
"use strict";
(function (root) {
const JB = root.JuneBody, JC = root.JuneClothes;
if (!JB || !JC) return;
const { CX, HY, RAMPS, Ell, Cap, Clip, Union, clip } = JB, O = JC.OUTFITS, P = JC.P;
JB.addRamps({
  cl_night: ["#0b0a12", "#17141f", "#231f30", "#312b42", "#433b58", "#5c5274", "#80759a"],
  cl_violet: ["#1e1230", "#33204e", "#4c3070", "#684494", "#8860b2", "#aa88cc", "#d0b8e6"],
  cl_pumpkin: ["#4a1e08", "#7c3410", "#ae4c18", "#d66a24", "#ec8a3c", "#f6ae68", "#fcd4a4"],
  cl_gold: ["#4a3208", "#7a5614", "#a87c22", "#d0a236", "#e8c050", "#f6da7c", "#fdf0b4"],
  cl_suede: ["#2c1a10", "#4a2e1a", "#6c4628", "#8e6038", "#ac7c4c", "#c89c6c", "#e2c096"],
  cl_wing: ["#8c98ac", "#a4b2c6", "#bccadc", "#d2deec", "#e4edf6", "#f2f7fc", "#ffffff"],
  shoe_brown: ["#1e100a", "#341e10", "#4e2e1a", "#6a4226", "#865836", "#a8764e", "#cca078"],
  cl_saddle: JB.RAMPS.shoe_brown,          // her leather belt, in the brown of her shoes: a cloth ramp, so the content check knows it covers
}, { cl_night: "#07060c", cl_saddle: JB.LINES.shoe_brown, cl_violet: "#140a22", cl_pumpkin: "#2e1206", cl_gold: "#33210a", cl_suede: "#1c0f08", cl_wing: "#4c5668", shoe_brown: "#120a06" });

const md = (a, b) => ((a % b) + b) % b, LAST = JB.FORMS.length - 1;
// head pieces are written in her head's own coordinates (the hairline is at y 11-14, the top of her hair at y 6)
const down = f => ({ ray: f.ray ? (A, B) => { const r = f.ray([A[0], A[1] - HY, A[2]], B); return r && [r[0], r[1], r[2] + HY, r[3]]; } : undefined,
  ev: (x, y) => f.ev(x, y - HY), in2: (x, y) => f.in2(x, y - HY), nrm: (x, y) => f.nrm(x, y - HY),
  box: [f.box[0], f.box[1] + HY, f.box[2], f.box[3], f.box[4] + HY, f.box[5]], zc: f.zc, off: [0, HY] });
const above = (f, y1) => { const c = Clip(f, (x, y) => y < y1, f.box[1], y1); return { ev: (x, y) => y < y1 ? f.ev(x, y) : null, in2: (x, y) => y < y1 && f.in2(x, y), nrm: f.nrm, box: c.box, zc: f.zc }; };
const head = (name, mat, shape) => ({ name, mat, bone: "head", shape: down(shape), after: LAST, prio: -1 });
// a crown: an upright ring with points all the way round
function Ring(r, y0, y1, tooth, n) {
  const topAt = x => { const a = Math.asin(clip((x - CX) / r, -1, 1)) / Math.PI * n, k = Math.abs(md(a, 1) - 0.5) * 2; return y0 + tooth * k; };
  const ok = (x, y) => Math.abs(x - CX) < r && y > topAt(x) && y < y1;
  return { in2: ok, ev: (x, y) => { if (!ok(x, y)) return null; const d = Math.sqrt(r * r - (x - CX) * (x - CX)); return [-d, d]; },
    nrm: (x) => { const u = (x - CX) / r; return [u, 0, Math.sqrt(clip(1 - u * u, 0.05, 1))]; }, box: [CX - r, y0, -r, CX + r, y1, r], zc: 0 };
}
// a pinched crown: each half lit by its own round, meeting in a crease down the middle
const halves = ps => { const u = Union(ps); return Object.assign(u, { nrm: (x, y) => ps[x < CX ? 0 : 1].nrm(x, y) }); };
const HATS = {
  witch: () => [head("coshat", "cl_night", Union([above(Cap(CX, 11, CX + 0.6, -7, 11.4, 3.6, 0, 1), 11), Cap(CX + 0.8, -7.5, CX + 6.2, -13.5, 3.7, 0.9, 0, 1)])),
    head("brim", "cl_night", Ell(CX, 10.6, 20, 2.3, 1.0, 0.5, 18))],
  cat: () => [-1, 1].flatMap(s => [head("ear", "cl_night", above(Cap(CX + s * 7.6, 8.5, CX + s * 10.4, -1.6, 4.3, 0.7, 0.5, 0.5), 10.5)),
    head("earin", "cl_rose", above(Cap(CX + s * 7.8, 7.6, CX + s * 9.9, 0.8, 2.3, 0.5, 2.4, 0.6), 8.6))]),
  cowgirl: () => [head("coshat", "cl_suede", above(halves([Cap(CX - 4.6, -3.5, CX - 1.2, 11, 4.4, 10.4, 0, 1), Cap(CX + 4.6, -3.5, CX + 1.2, 11, 4.4, 10.4, 0, 1)]), 10.6)),
    head("brim", "cl_suede", Union([Ell(CX, 10.2, 17.5, 2.2, 1.0, 0.5, 16), Cap(CX - 14, 9.6, CX - 21, 4.6, 2.2, 1.3, 0.5, 5), Cap(CX + 14, 9.6, CX + 21, 4.6, 2.2, 1.3, 0.5, 5)]))],
  bee: () => [-1, 1].flatMap(s => [head("stalk", "cl_night", Cap(CX + s * 4.0, 8, CX + s * 8.6, -4.5, 1.0, 0.9, 2, 1)), head("bob", "cl_gold", Ell(CX + s * 9.2, -6.2, 2.9, 2.9, 1.0, 2, 2.9))]),
  princess: () => [head("crown", "cl_gold", Ring(9.8, -1.5, 9.6, 6.4, 5))],
};
// the cat's tail: out from under her sash at the back, round her side and up
const tail = () => [{ name: "tail", mat: "cl_night", bone: "pelvis", after: 0, prio: -1, shape: Union([Cap(CX + 3, 74, CX + 15, 90, 1.9, 1.9, -15, 1), Cap(CX + 15, 90, CX + 24, 88, 1.9, 1.9, -15, 1), Cap(CX + 24, 88, CX + 27.5, 78, 1.9, 1.9, -15, 1), Cap(CX + 27.5, 78, CX + 25, 69.5, 1.9, 1.6, -15, 1)]) }];
const wings = () => [-1, 1].flatMap(s => [[17.5, 41, 8.2, 9.6], [16.2, 56, 6.0, 6.8]].map(([x, y, rx, ry]) => ({ name: "wing", mat: "cl_wing", bone: "chest", shape: Ell(CX + s * x, y, rx, ry, 0.5, -11, 1.2), after: 0, prio: -1 })));

// small paint jobs on the head pieces and her legs, by the piece's own coordinates: fn(x, y, side) -> [ramp, tone shift] or null
function dab(ctx, name, fn, only) {
  const { cv, img, NAME, n } = ctx;
  for (let i = 0; i < n; i++) { if (NAME[i] !== name || !img[i]) continue; const h = JB.IN_RAMP[img[i]]; if (!h || (only && !h.some(q => q[0] === only))) continue;
    const r = fn(cv.lx[i] - CX, cv.ly[i], cv.side[i]); if (r) { const R = RAMPS[r[0]]; img[i] = R[clip(h[0][1] + (r[1] || 0), 1, R.length - 1)]; } }
}
const legs = (ctx, fn) => { for (const s of [-1, 1]) for (const f of ["thigh", "calf", "foot"]) dab(ctx, f + s, (x, y, sd) => y > 98 ? fn(x, y, sd) : null); };          // (thick tights: only below the skirt)
const PAINT = {
  witch(ctx) {
    dab(ctx, "coshat", (x, y) => y > 5.6 && y < 9.6 ? (Math.abs(x) < 2.6 ? (Math.abs(x) < 1.1 && y > 6.7 && y < 8.6 ? ["cl_pumpkin", -1] : ["cl_gold", 1]) : ["cl_pumpkin", 0]) : null);
    legs(ctx, (x, y) => Math.floor(y / 3.5) % 2 ? ["cl_violet", 0] : ["cl_night", 1]);
  },
  cat(ctx) {
    legs(ctx, () => ["cl_night", 1]); dab(ctx, "tail", (x, y) => x > 22 && y < 73 ? ["cl_white", 0] : null);
    const bib = (x, y, sd) => sd >= 0 && y > 45 && Math.pow(x / 5.6, 2) + Math.pow((y - 50) / 9, 2) < 1 ? ["cl_white", 0] : null;
    for (const f of ["torso", "breast-1", "breast1"]) dab(ctx, f, bib, "cl_night");
  },
  cowgirl(ctx) {
    dab(ctx, "coshat", (x, y) => y > 7.2 && y < 10.6 ? ["cl_red", 0] : Math.abs(x) < 1.2 && y < 1.5 ? ["cl_suede", -2] : null);
    const vest = (x, y, sd) => y > 40 && y < 61.6 && (sd < 0 || Math.abs(x) > 5.2 + (y - 50) * 0.06) ? ["cl_suede", Math.abs(x) < 6.4 + (y - 50) * 0.06 && sd >= 0 ? -3 : -1] : null;
    for (const f of ["torso", "breast-1", "breast1"]) dab(ctx, f, vest, "cl_white");
    legs(ctx, (x, y) => y > 131 ? (y < 133 ? ["cl_gold", 0] : ["shoe_brown", 0]) : null);
  },
  bee(ctx) { legs(ctx, () => ["cl_night", 1]); },
  princess(ctx) {
    for (let i = 0; i < ctx.n; i++) if (ctx.lining && ctx.lining[i] && ctx.NAME[i] === "skirt" && ctx.cv.ly[i] > 120 && ctx.img[i]) ctx.img[i] = RAMPS.cl_powder[2];          // the inside of the long skirt, in shadow behind her shoes
    // it's open at the top: looking down into it (when she bows her head) you see her hair, not a gold lid
    const Mi = JB.minv(ctx.M.head), H = RAMPS.hair, { cv, img, NAME, w, n } = ctx;
    for (let i = 0; i < n; i++) if (NAME[i] === "crown" && img[i]) { const p = JB.mapp(Mi, i % w + 0.5 - ctx.ox, Math.floor(i / w) + 0.5 - ctx.oy, cv.z[i]), d = Math.hypot(p[0] - CX, p[2]); if (d < 8.2) img[i] = H[d > 6.6 ? 1 : (i % w + Math.floor(i / w)) % 5 ? 3 : 4]; }
    dab(ctx, "crown", (x, y) => { if (y < 6.4 || y > 9) return null; const k = md(Math.asin(clip(x / 9.8, -1, 1)) / Math.PI * 5, 1); return Math.abs(k - 0.5) < 0.15 ? [md(Math.floor(Math.asin(clip(x / 9.8, -1, 1)) / Math.PI * 5), 2) ? "cl_red" : "cl_turq", 1] : null; }); },
};
const dress = (id, o) => { O[id] = Object.assign(o, { costume: true, extend(g) {
  g.forms = g.forms.concat(HATS[id](), id === "bee" ? wings() : id === "cat" ? tail() : []);
  Object.assign(g.slack, { "coshat>fringe": 3, "brim>fringe": 2, "brim>coshat": 1, "crown>fringe": 6, "crown>hair_back": 9, "ear>fringe": 1, "earin>ear": 1 });
  // seated, the back of her long skirt lies on the floor behind her: it isn't drawn under the front hem, so her shoes rest clear below it
  if (id === "princess") { const F = g.forms.find(f => f.name === "skirt"), ras = F.raster;
    F.raster = (cv, idx, M, ox, oy, sl) => { const seated = M.thighL[5] < .75 && M.pelvis[10] > .5, K = ["owner", "z", "lx", "ly", "side", "nx", "ny", "nz"], was = seated && K.map(k => cv[k].slice());
      ras(cv, idx, M, ox, oy, sl); if (!seated) return;
      const hem = new Int32Array(cv.w).fill(-1); for (let i = 0; i < cv.w * cv.h; i++) if (cv.owner[i] === idx && cv.side[i] > 0) hem[i % cv.w] = Math.floor(i / cv.w);
      for (let i = 0; i < cv.w * cv.h; i++) if (cv.owner[i] === idx && cv.side[i] < 0 && cv.ly[i] > 100 && Math.floor(i / cv.w) > hem[i % cv.w]) K.forEach((k, q) => { cv[k][i] = was[q][i]; }); }; }          // (what was there before: her ankles and shoes)
  if (id === "princess") Object.assign(g.slack, { "skirt>shoe": -8, "skirt>foot": -8, "skirt>calf": 0 });          // (floor length: seated, her shoes peep out in front of the back of the skirt)
  const p = g.paint; g.paint = ctx => { p(ctx); PAINT[id](ctx); };
  // a costume never shows her underwear, not for a frame as she sits down: whatever peeps out is the shadowed fold of her skirt
  const fin = g.final, C = RAMPS[o.cloth]; g.final = ctx => { fin(ctx); const U = RAMPS[ctx.under]; for (let i = 0; i < ctx.n; i++) if (ctx.img[i] && ctx.cv.ly[i] > 64 && U.includes(ctx.img[i])) ctx.img[i] = C[2]; };
  if (id === "cat") { const q = g.postStamps; g.postStamps = ctx => { q(ctx); for (const f of ["torso", "breast-1", "breast1", "neck"]) dab(ctx, f, (x, y, sd) => sd >= 0 && y >= 46 && y < 49 && Math.abs(x) < 1.3 ? ["cl_gold", y < 47 ? 2 : y < 48 ? 0 : -2] : null); }; }          // the little bell
} }); };

// ---------------------------------------------------------------- the five costumes
dress("witch", { label: "Friendly witch", rev: 2, cloth: "cl_night", neck: "round", sleeves: "long", cuffs: "cl_pumpkin", belt: "cl_pumpkin",
  print: (x, y) => { if (y > 108) return ["cl_violet", md(x, 4) < 2 ? 1 : 0]; if (y > 106 && md(x, 4) < 2) return ["cl_violet", 0]; const k = md(x + 5 * md(Math.floor(y / 9), 2), 10), j = md(y, 9); return (j === 4 && k > 1 && k < 5) || (k === 3 && j > 2 && j < 6) ? ["cl_gold", 1] : 0; },
  skirt: { kind: "gathered", hem: 114, flare: 11.5, folds: 4.0 }, shoes: ["maryjane", "black"], back: { back_neck: "high", belt_bow: "big" } });
dress("cat", { label: "Black cat", rev: 2, cloth: "cl_night", print: null, neck: "collar", sleeves: "long", cuffs: "cl_white", gloves: true, neckBow: "cl_red",
  belt: "cl_red", skirt: { kind: "gathered", hem: 112, flare: 10.0, folds: 3.5 }, shoes: ["maryjane", "black"], back: { back_neck: "high", belt_bow: "big" } });
dress("cowgirl", { label: "Cowgirl", rev: 2, cloth: "cl_suede", top: "cl_white", neck: "collar", sleeves: "long", cuffs: "cl_red", neckBow: "cl_red", buttons: [52, 56, 60],
  print: (x, y) => y > 105 ? (md(x, 2) ? -2 : 1) : y === 104 ? ["cl_gold", 0] : 0,
  belt: "cl_saddle", skirt: { kind: "gathered", hem: 111, flare: 7.0, folds: 3.0 }, shoes: ["flats", "brown"], back: { back_neck: "high" } });
dress("bee", { label: "Bumblebee", rev: 2, cloth: "cl_gold", print: (x, y) => md(Math.floor(y / 6), 2) ? ["cl_night", 0] : 0, neck: "round", sleeves: "short",
  belt: "cl_night", skirt: { kind: "gathered", hem: 109, flare: 13.0, folds: 4.0 }, shoes: ["maryjane", "black"], back: { back_neck: "high" } });
dress("princess", { label: "Storybook princess", rev: 2, cloth: "cl_powder", neck: "round", sleeves: "puff", pearls: true, gloves: true,
  print: (x, y) => { if (y > 142.5) return ["cl_gold", 0]; if (y < 64) return 0; const k = md(x + 4 * md(Math.floor(y / 8), 2), 8), j = md(y, 8); return k === 3 && j === 3 ? ["cl_gold", 1] : 0; },
  belt: "cl_gold", skirt: { kind: "gathered", hem: 146, flare: 7.0, folds: 3.0 }, shoes: ["maryjane", "white"], back: { back_neck: "high", belt_bow: "big" } });
root.JuneCostumes = { IDS: ["witch", "cat", "cowgirl", "bee", "princess"] };
})(typeof window !== "undefined" ? window : globalThis);
