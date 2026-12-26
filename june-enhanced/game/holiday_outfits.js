// June (Enhanced): one outfit for every holiday and special day (23 Dec). Christmas has the Santa and velvet dresses (clothes.js),
// Halloween its costumes (costumes.js); these are the other twelve. Everyday-modest, in the clothes.js outfit format, plus what she
// wears in her hair: forms of their own on her head bone. Loads after costumes.js (page and worker). When she wears them: holidays.js.
"use strict";
(function (root) {
const JB = root.JuneBody, JC = root.JuneClothes;
if (!JB || !JC) return;
const { CX, HY, RAMPS, Ell, Cap, Clip, Union, clip } = JB, O = JC.OUTFITS;
JB.addRamps({
  cl_champ: ["#4a3416", "#7c5c2a", "#a88444", "#cca866", "#e6c98c", "#f6e2b4", "#fffbe8"],
  cl_ink: ["#08070c", "#111018", "#1b1924", "#282532", "#383444", "#504a5e", "#777088"],
  cl_frost: ["#142a40", "#1e4260", "#2c6084", "#4684a8", "#6ca6c4", "#9cc8dc", "#d0e8f2"],
  cl_wool: ["#5c564c", "#8c8474", "#b8b09e", "#d8d0be", "#ece6d8", "#f8f4ea", "#fffefa"],
  cl_blush: ["#6a3c48", "#985c6a", "#c48896", "#e4aeb8", "#f4ccd2", "#fbe2e4", "#fff4f4"],
  cl_heart: ["#480a1c", "#700f2a", "#9c1a3c", "#c42a50", "#dc4a6c", "#ec7c94", "#f8b4c0"],
  cl_kelly: ["#06260e", "#0c3f18", "#146026", "#1f8236", "#3aa04e", "#68bc74", "#a4dca8"],
  cl_sun: ["#523808", "#866010", "#b88a1c", "#e0b230", "#f4ce50", "#fce080", "#fff2b8"],
  cl_sky: ["#123650", "#1c5678", "#2c7ca4", "#4aa0c4", "#74bedc", "#a4d8ec", "#d6f0f8"],
  cl_lilac: ["#3a2850", "#5c4478", "#826aa0", "#a68ec0", "#c4b0da", "#dccdec", "#f2eaf9"],
  cl_leaf: ["#16301a", "#264c2a", "#3c6e40", "#58925a", "#7cb07a", "#a6cea0", "#d2e8cc"],
  cl_straw: ["#4e3814", "#7c5c28", "#a88444", "#ccaa64", "#e2c686", "#f2dead", "#fcf2d6"],
  cl_poppy: ["#4a0c08", "#74140c", "#a02014", "#cc3420", "#e4563a", "#f28468", "#fabca8"],
  cl_deep: ["#0a1024", "#101a3a", "#182858", "#24387a", "#38509a", "#5c74b8", "#94a6d6"],
  cl_ivory: ["#6e5c4a", "#9c8870", "#c6b498", "#e2d4bc", "#f2e8d6", "#fbf6ea", "#ffffff"],
  cl_net: ["#4a3a30", "#6a5446", "#84705e", "#9c8874", "#b29f8a", "#c8b8a4", "#efe6d8"],          // her veil where her dark hair shows through it
  cl_olive: ["#1c2010", "#2e341a", "#444c28", "#5e683a", "#7a8450", "#9ca470", "#c4ca9e"],
  cl_cran: ["#2c0814", "#460e20", "#661830", "#862642", "#a23c56", "#bc6276", "#dc9ca8"],
  cl_rust: ["#48180a", "#742a10", "#a0441c", "#c8622c", "#e08444", "#f0aa70", "#fad4ac"],
}, { cl_champ: "#2e1e0a", cl_ink: "#040306", cl_frost: "#0a1a2a", cl_wool: "#38332a", cl_blush: "#46222c", cl_heart: "#300612", cl_kelly: "#041a08", cl_sun: "#362406", cl_sky: "#0a2234",
  cl_lilac: "#261838", cl_leaf: "#0e200f", cl_straw: "#342408", cl_poppy: "#300604", cl_deep: "#060a18", cl_ivory: "#463a2c", cl_net: "#463a2c", cl_olive: "#10140a", cl_cran: "#1c040c", cl_rust: "#2e0e04" });

const md = (a, b) => ((a % b) + b) % b, LAST = JB.FORMS.length - 1, X0 = Math.trunc(CX);
// ---------------------------------------------------------------- pictures woven into the cloth. Letters name colours: { a: [ramp, tone] }
const HEART = [".aa.aa.", "aaaaaaa", "aaaaaaa", ".aaaaa.", "..aaa..", "...a..."], HEARTLET = ["a.a", "aaa", ".a."];
const FLAKE = ["..a.a..", "a.aaa.a", ".a.a.a.", "aaaaaaa", ".a.a.a.", "a.aaa.a", "..a.a.."];
const TULIP = ["a.a.a", "aaaaa", "aaaaa", ".aaa.", "..g..", "g.g.g", "ggggg", "..g.."];
const LEAF = ["...a...", ".a.a.a.", "aaaaaaa", ".aaaaa.", "aaaaaaa", "..aaa..", "...s...", "...s..."];
const at = (bm, x, y) => (y >= 0 && y < bm.length && bm[y][x]) || ".";
// The skirt is woven in the round: phi = the way round her from the front middle (-pi..pi), so a row of pictures goes on past her
// sides without smearing, and meets itself with no seam. A print gets (x, y, exact x, side); hw = the skirt's half width at that height
const PENCIL = [[64, 70, 76, 82, 88, 96, 104, 116], [11.8, 14.6, 16.6, 18.2, 18.2, 17.0, 15.6, 14.2]];
const halfW = (sk, y) => { if (sk.hw) return JB.interp(y, sk.hw[0], sk.hw[1]); if (sk.kind === "pencil") return JB.interp(y, PENCIL[0], PENCIL[1]); const t = clip((y - 64) / (sk.hem - 64), 0, 1); return 11.5 * 1.12 + t * sk.flare + 3 * t * t * (sk.flare / 9.5); };
const phiAt = (sk, y, X, side) => { const u = clip((X - CX) / (halfW(sk, y) * 1.02), -1, 1), a = Math.asin(u); return side < 0 ? (u < 0 ? -Math.PI : Math.PI) - a : a; };
// stitches from the front (or back) middle: a plain pixel grid over the part that faces you, so pictures stay crisp, then on round her
// side by the way round; stretched a touch there so that a whole or half step of `g` lands on the side seam, where front and back meet
const FACE = 0.7, FA = Math.asin(FACE);
const across = (sk, y, X, side, g) => { const dx = X - CX, hw = halfW(sk, y) * 1.02, u = Math.abs(dx) / hw; if (u <= FACE) return dx;
  const e = Math.max(1, Math.round((FACE + Math.PI / 2 - FA) * hw / (g / 2))) * g / 2, k = (e - FACE * hw) / (Math.PI / 2 - FA); return Math.sign(dx) * (FACE * hw + (Math.asin(Math.min(1, u)) - FA) * k); };
const cloth = (sk, g, f) => (x, y, X, side) => f(X === undefined ? x - X0 : Math.floor(across(sk, y, X, side, g)), y, X, side);          // a print written from her middle
// one row of pictures all the way round: one every `gap` stitches, its top at y0; the colours take turns (half = start half a step on)
const ring = (sk, bm, gap, y0, cols, half) => cloth(sk, gap, (x, y) => { if (y < y0 || y >= y0 + bm.length) return 0; const w = bm[0].length, X = x + (w >> 1) + (half ? gap >> 1 : 0), k = Math.floor(X / gap), c = at(bm, md(X, gap), y - y0);
  return c === "." ? 0 : cols[md(k, cols.length)][c] || 0; });
const all = fs => (x, y, X, side) => { for (const f of fs) { const r = f(x, y, X, side); if (r) return r; } return 0; };
const pick = (x, y, n) => { let h = Math.imul(x + 311, 374761393) ^ Math.imul(y + 97, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return md((h ^ (h >>> 16)) >>> 3, n); };          // the same stitch gets the same answer every frame
// a flat cut-out (felt, paper) pinned in her hair: top left corner at (x0, y0)
function Flat(bm, x0, y0, z, d = 1.2) { const W = bm[0].length, ok = (x, y) => at(bm, Math.floor(x - CX - x0), Math.floor(y - y0)) === "a";
  return { in2: ok, ev: (x, y) => ok(x, y) ? [z - d, z + d] : null, nrm: (x, y) => { const u = (x - CX - x0) / W - .5, v = (y - y0) / bm.length - .5; return [u * .9, v * .9, Math.sqrt(1 - .81 * (u * u + v * v))]; }, box: [CX + x0, y0, z - d, CX + x0 + W, y0 + bm.length, z + d], zc: z }; }

// ---------------------------------------------------------------- on her head: written in the head's own coordinates (hairline y 11-14, top of her hair y 6)
const down = f => ({ ray: f.ray ? (A, B) => { const r = f.ray([A[0], A[1] - HY, A[2]], B); return r && [r[0], r[1], r[2] + HY, r[3]]; } : undefined,
  ev: (x, y) => f.ev(x, y - HY), in2: (x, y) => f.in2(x, y - HY), nrm: (x, y) => f.nrm(x, y - HY),
  box: [f.box[0], f.box[1] + HY, f.box[2], f.box[3], f.box[4] + HY, f.box[5]], zc: f.zc, off: [0, HY] });
const above = (f, y1) => { const c = Clip(f, (x, y) => y < y1, f.box[1], y1); return { ev: (x, y) => y < y1 ? f.ev(x, y) : null, in2: (x, y) => y < y1 && f.in2(x, y), nrm: f.nrm, box: c.box, zc: f.zc }; };
const head = (name, mat, shape) => ({ name, mat, bone: "head", shape: down(shape), after: LAST, prio: -1 });
// a soft-cornered box: a pillbox hat, the crown of a bonnet
function Box(x0, y0, rx, ry, zc, rz, p) {
  const q = (x, y) => Math.pow(Math.abs((x - CX - x0) / rx), p) + Math.pow(Math.abs((y - y0) / ry), p), ok = (x, y) => q(x, y) < 1, nz = x => Math.sqrt(clip(1 - Math.pow((x - CX - x0) / rx, 2), 0.04, 1));
  return { in2: ok, ev: (x, y) => ok(x, y) ? [zc - rz * nz(x), zc + rz * nz(x)] : null, nrm: (x, y) => { const u = clip((x - CX - x0) / rx, -1, 1) * 0.9, v = Math.pow(clip((y - y0) / ry, -1, 1), 3) * 0.8, l = Math.sqrt(u * u + v * v + nz(x) * nz(x)); return [u / l, v / l, nz(x) / l]; },
    box: [CX + x0 - rx, y0 - ry, zc - rz, CX + x0 + rx, y0 + ry, zc + rz], zc };
}
// a band over the top of her hair from ear to ear: h = how wide the ribbon is
function Alice(h, r = 13.4, drop = 3) {
  const cy = 18, ry = 14.2, z = 3, ok = (x, y) => { const u = (x - CX) / r, v = (y - cy) / ry, a = u * u + v * v, U = (x - CX) / (r - h), V = (y - cy) / (ry - h); return y < cy - drop && a < 1 && U * U + V * V >= 1; };
  return { in2: ok, ev: (x, y) => ok(x, y) ? [z + 5 - h, z + 6.5] : null, nrm: (x, y) => { const u = clip((x - CX) / r, -1, 1), v = clip((y - cy) / ry, -1, 1) * 0.6; return [u * 0.8, v, Math.sqrt(clip(1 - u * u * 0.64 - v * v, 0.1, 1))]; }, box: [CX - r, cy - ry, z - 1.5, CX + r, cy - drop, z + 6.5], zc: z };
}
const ball = (name, mat, x, y, r, z = 10) => head(name, mat, Ell(CX + x, y, r, r, 1.0, z, r));
const bowKnot = (name, mat, x, y, s = 1, z = 10) => [head(name, mat, Union([Cap(CX + x, y, CX + x - 4.6 * s, y - 1.4 * s, 0.9 * s, 2.5 * s, z, 1), Cap(CX + x, y, CX + x + 4.6 * s, y - 1.4 * s, 0.9 * s, 2.5 * s, z, 1)])), head(name + "k", mat, Ell(CX + x, y, 1.4 * s, 1.5 * s, 1, z + 1.5, 1.6))];
const flower = (x, y, petals, eye, r = 1.9, z = 10) => [head("petal", petals, Union([0, 1, 2, 3, 4].map(k => { const a = k * Math.PI * 0.4 - Math.PI / 2; return Ell(CX + x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.86, r * 0.86, 1, z, 1.4); }))), head("eye", eye, Ell(CX + x, y, r * 0.62, r * 0.62, 1, z + 1.5, 1))];
const WEAR = {
  nye: () => [head("hband", "cl_ink", Alice(2.6)), head("plume", "cl_champ", Union([Cap(CX - 10.5, 8, CX - 13, 0, 1.6, 3.6, 6, 0.5), Cap(CX - 13, 0, CX - 11.6, -6, 3.6, 3.4, 6, 0.5), Cap(CX - 11.6, -6, CX - 6.6, -9.6, 3.2, 1.0, 6, 0.5)])), ball("jewel", "cl_frost", -10, 9.4, 2.0, 11)],
  newyear: () => [head("hband", "cl_frost", Alice(4.0)), ...[-1, 1].map(s => head("muff", "cl_wool", Ell(CX + s * 12.6, 19.5, 3.6, 4.6, 1, 4, 5)))],
  valentine: () => [head("hheart", "cl_heart", Flat([".aa...aa.", "aaaa.aaaa", "aaaaaaaaa", "aaaaaaaaa", ".aaaaaaa.", "..aaaaa..", "...aaa...", "....a...."], 4, 5, 11))],
  patrick: () => [head("tam", "cl_kelly", Union([Ell(CX + 2.5, 4.2, 15.0, 5.0, 1.0, 0, 13)])), head("tamband", "cl_kelly", above(Ell(CX, 9.2, 13.0, 3.0, 1.0, 1, 13.4), 11.4)), ball("pom", "cl_sun", 3, -1.4, 2.5, 2)],
  april: () => [head("spring", "cl_leaf", Union([Cap(CX + 4, 7, CX + 7, 2, 0.8, 0.8, 3, 1), Cap(CX + 7, 2, CX + 4.5, -2.5, 0.8, 0.8, 3, 1), Cap(CX + 4.5, -2.5, CX + 7.4, -7, 0.8, 0.8, 3, 1)])), ...flower(7.6, -9.6, "cl_wool", "cl_sun", 3.0, 4), ...bowKnot("hbow", "cl_heart", -8.5, 9, 0.85)],
  easter: () => [head("bonnet", "cl_straw", above(Box(0, 5.4, 11.6, 7.4, -1, 11.6, 2.8), 9.4)), head("bbrim", "cl_straw", Union([Ell(CX, 9.4, 17, 2.5, 1.0, 0.5, 16.5), Cap(CX - 13, 9.8, CX - 20.6, 13.4, 2.4, 1.3, 0.5, 5), Cap(CX + 13, 9.8, CX + 20.6, 13.4, 2.4, 1.3, 0.5, 5)])), ...flower(-8.6, 4.6, "cl_blush", "cl_sun", 2.4, 12), ...flower(-2.6, 6.0, "cl_wool", "cl_sun", 1.9, 14), ...flower(-14, 7.0, "cl_sun", "cl_rust", 1.8, 9)],
  memorial: () => [head("hband", "cl_deep", Alice(2.2))],
  birthday: () => [head("cone", "cl_sky", above(Cap(CX - 2, 9, CX - 5, -10, 7.4, 0.9, 2, 1), 8.6)), ball("pom", "cl_sun", -5.2, -11, 2.5, 2)],
  july4: () => [head("hband", "cl_red", Alice(4.4)), ...bowKnot("hbow", "cl_red", 0, 5.2, 1.05, 9)],
  anniversary: () => [head("veil", "cl_ivory", Union([Cap(CX, 17.5, CX, 33, 11.6, 17.0, -13, 0.45)])), head("hband", "cl_ivory", Alice(1.8)), ...flower(-6.8, 7.2, "cl_ivory", "cl_blush", 1.7), ...flower(0, 5.2, "cl_blush", "cl_sun", 1.8), ...flower(6.8, 7.2, "cl_ivory", "cl_blush", 1.7)],
  veterans: () => [head("pill", "cl_olive", Box(1.5, 4.6, 10.4, 4.6, -1, 10.4, 4))],
  thanksgiving: () => [head("hleaf", "cl_rust", Flat(["....aa....", "....aa....", "aa.aaaa.aa", "aaaaaaaaaa", ".aaaaaaaa.", "aaaaaaaaaa", "..aaaaaa..", "....aa...."], -15, 1, 10.5)), head("hberry", "cl_heart", Union([Ell(CX - 10.4, 10.6, 1.5, 1.5, 1, 12, 1.5), Ell(CX - 7.6, 10.4, 1.4, 1.4, 1, 12, 1.4)]))],
};

// ---------------------------------------------------------------- small paint jobs, by the piece's own coordinates: fn(x from her middle, y, side) -> [ramp, tone shift] or null
function dab(ctx, name, fn, only) {
  const { cv, img, NAME, n } = ctx;
  for (let i = 0; i < n; i++) { if (NAME[i] !== name || !img[i]) continue; const h = JB.IN_RAMP[img[i]]; if (!h || (only && !h.some(q => only.includes(q[0])))) continue;
    const r = fn(cv.lx[i] - CX, cv.ly[i], cv.side[i]); if (r) { const R = RAMPS[r[0]]; img[i] = R[clip(h[0][1] + (r[1] || 0), 1, R.length - 1)]; } }
}
const TOP = ["torso", "breast-1", "breast1"], tops = (ctx, fn, only) => { for (const f of TOP) dab(ctx, f, fn, only); };
const legs = (ctx, fn) => { for (const s of [-1, 1]) for (const f of ["thigh", "calf", "foot"]) dab(ctx, f + s, (x, y, sd) => y > 98 ? fn(x, y, sd, s) : null, ["skin"]); };          // (stockings: only below the skirt)
const arms = (ctx, from, to, r) => { for (const s of [-1, 1]) for (const f of ["upperarm", "forearm", "hand"]) dab(ctx, f + s, (x, y) => y >= from && y < to ? r : null); };
// a small picture pinned to her front: top left corner at (x0, y0)
const pin = (ctx, bm, x0, y0, cols, names = TOP) => { for (const f of names) dab(ctx, f, (x, y, sd) => { if (sd < 0) return null; const c = at(bm, Math.floor(x) - x0, Math.floor(y) - y0); return c === "." ? null : cols[c]; }); };
const flatten = (ctx, name, ramp, tone) => { for (let i = 0; i < ctx.n; i++) if (ctx.NAME[i] === name && ctx.img[i]) ctx.img[i] = RAMPS[ramp][tone]; };
// a strap from the corner of a bib up over her shoulder; behind, straight down to her waist
const strap = (d, y, sd, top = 51, x0 = 5.9) => { const c = sd < 0 ? 6.4 : Math.min(9.4, x0 + Math.max(0, top - y) * 0.36); return (sd < 0 || y <= top) && Math.abs(d - c) < 1.5; };
const PAINT = {
  nye(ctx) { arms(ctx, 57, 200, ["cl_ink", 0]); dab(ctx, "plume", (x, y) => Math.abs(x + (y > -3 ? 12.6 : 9.6 - (y + 3) * -.2)) < .6 ? ["cl_champ", -2] : md(Math.floor(y * 1.0 + Math.abs(x + 12)), 3) === 0 ? ["cl_champ", -1] : null); },
  newyear(ctx) {
    const yoke = (x, y) => { const X = Math.floor(x), Y = Math.floor(y); if (Y === 47 || Y === 53) return ["cl_frost", -1]; if (Y < 48 || Y > 52) return null;
      return at(["..a..", ".aaa.", "aa.aa", ".aaa.", "..a.."], md(X, 6), Y - 48) === "a" ? ["cl_frost", -1] : Y === 50 && md(X, 6) === 5 ? ["cl_poppy", -1] : null; };
    tops(ctx, yoke, ["cl_wool"]); for (const s of [-1, 1]) { dab(ctx, "upperarm" + s, yoke, ["cl_wool"]); dab(ctx, "forearm" + s, (x, y) => y > 74 && y < 76 ? ["cl_frost", -1] : y > 77 && y < 81.5 ? ["cl_frost", 0] : null, ["cl_wool"]); }
    legs(ctx, (x, y) => ["cl_wool", md(Math.floor(x), 2) ? 0 : -1]);
    dab(ctx, "hband", x => md(Math.floor(x), 4) < 2 ? ["cl_wool", 0] : null);
  },
  valentine(ctx) { dab(ctx, "hheart", (x, y) => ["cl_heart", x > 5 && x < 7 && y > 6 && y < 8 ? 2 : -1]); legs(ctx, (x, y) => y > 143 && y < 147 ? ["cl_wool", 1] : null); },
  patrick(ctx) {
    // the bib, and straps that widen out from its corners, go over her shoulders under her hair and come down her back
    const g = (x, y, sd) => { const d = Math.abs(x); return y > 61.6 || y < 40 ? null : (y > 51 && d < 7.2) || strap(d, y, sd) ? ["cl_kelly", (y > 51 ? d > 6.3 || y < 52 : false) ? -2 : -1] : null; };
    tops(ctx, g, ["cl_wool", "cl_white"]); pin(ctx, ["aa.aa", "aaaaa", ".aaa.", "aaaaa", "aa.aa", "..a.."], -3, 54, { a: ["cl_sun", 1] });
    legs(ctx, (x, y) => y > 122 ? (y < 125 ? ["cl_sun", 0] : ["cl_kelly", 0]) : null);
    dab(ctx, "tam", (x, y) => md(Math.floor(x), 6) === 0 || Math.floor(y) === 4 ? ["cl_sun", 0] : null);
  },
  april(ctx) {
    legs(ctx, (x, y, sd, s) => y < 116 ? null : s < 0 ? ["cl_poppy", 0] : md(Math.floor(y), 6) < 3 ? ["cl_sun", 0] : ["cl_wool", 0]);
    dab(ctx, "shoe-1", () => ["cl_sky", 1]); dab(ctx, "shoe1", () => ["cl_poppy", 1]);
    [[-1, 48, "cl_poppy"], [0, 53, "cl_sky"], [-2, 58, "cl_kelly"]].forEach(([x, y, r]) => pin(ctx, ["aaa", "aaa"], x - 1, y, { a: [r, 0] }));          // (three buttons that don't match, sewn on crooked)
  },
  easter(ctx) { dab(ctx, "bonnet", (x, y) => y > 4.6 ? ["cl_lilac", -1] : md(Math.floor(x) + Math.floor(y), 3) === 0 ? ["cl_straw", -1] : null); dab(ctx, "bbrim", x => md(Math.floor(x), 3) === 0 ? ["cl_straw", -1] : null); },
  memorial(ctx) { tops(ctx, (x, y, sd) => sd >= 0 && y > 43.5 && Math.pow((Math.abs(x) - 3.8) / 4.2, 2) + Math.pow((y - 43.5) / 3.4, 2) < 1 && Math.abs(x) > .4 ? ["cl_deep", 0] : null);
    pin(ctx, [".aa.", "abba", "abba", ".aa.", "..g.", ".gg."], 5, 48, { a: ["cl_poppy", -1], b: ["cl_ink", -2], g: ["cl_kelly", -1] }); },
  birthday(ctx) { dab(ctx, "cone", (x, y) => { const k = md(Math.floor((y - x * .45) / 3), 3); return k === 0 ? ["cl_sun", 0] : k === 1 ? ["cl_heart", 1] : null; });
    legs(ctx, (x, y) => y > 143 ? ["cl_wool", y < 145 ? 1 : 0] : null); },
  july4(ctx) { dab(ctx, "hband", (x, y) => md(Math.floor(x), 4) === 0 && md(Math.floor(y), 3) === 0 ? ["cl_wool", 1] : null); },
  anniversary(ctx) {
    // the veil is netting: lit softly, with a scalloped edge and a scatter of little dots
    dab(ctx, "veil", (x, y, sd) => sd < 0 && y > 9 && y < 45 - 2 * Math.abs(Math.sin(x * .55)) ? ["cl_net", md(Math.floor(x), 5) === 1 && md(Math.floor(y), 5) === 1 ? 2 : 0] : Math.floor(y) > 48 && md(Math.floor(x), 4) < 2 ? ["cl_ivory", -2] : md(Math.floor(x), 5) === 1 && md(Math.floor(y), 5) === 1 ? ["cl_ivory", -2] : null);
    const net = (x, y) => md(Math.floor(x) + Math.floor(y), 3) === 0 ? ["cl_ivory", -1] : null; for (let i = 0; i < ctx.n; i++) if (ctx.NAME[i] === "veil" && RAMPS.cl_net.slice(0, 3).includes(ctx.img[i])) ctx.img[i] = RAMPS.cl_net[3]; for (const s of [-1, 1]) for (const f of ["upperarm", "forearm"]) dab(ctx, f + s, net, ["cl_ivory"]); },
  veterans(ctx) {
    dab(ctx, "skirt", (x, y) => y < 73.5 ? (y > 72 ? ["cl_olive", -3] : ["cl_olive", y > 70.5 ? 1 : 0]) : null);          // the jacket's peplum over her hips
    const lap = (x, y, sd) => sd >= 0 && y > 40 && y < 53 ? (Math.abs(x) < (53 - y) * 0.42 ? ["cl_wool", 0] : Math.abs(x) < (53 - y) * 0.42 + 1.2 ? ["cl_olive", -2] : null) : null; tops(ctx, lap);
    pin(ctx, ["rwb", "rwb"], 5, 49, { r: ["cl_poppy", 0], w: ["cl_wool", 1], b: ["cl_deep", 1] });
    for (const y of [54, 58]) pin(ctx, ["ab"], -1, y, { a: ["cl_sun", 1], b: ["cl_sun", 0] });
    dab(ctx, "pill", (x, y) => y > 6.4 ? ["cl_olive", -2] : null);
  },
  thanksgiving(ctx) {
    // a short apron with a rounded end, so her skirt shows on both sides
    dab(ctx, "skirt", (x, y) => { const d = Math.abs(x), w = 8.2 + (y - 64) * 0.05, e = 96 - Math.max(0, d - 3) * Math.max(0, d - 3) * 0.24; return d < w && y < e ? (y > e - 1.6 ? ["cl_white", -1] : null) : ["cl_cran", 0]; }, ["cl_white"]);
    // the apron's straps go over her shoulders and down her back (not round her neck)
    for (const f of TOP) dab(ctx, f, (x, y, sd) => { const d = Math.abs(x); if (y > 62 || y < 40 || (sd >= 0 && y > 48.8)) return null; return strap(d, y, sd, 49.5, 5.0) ? ["cl_white", 0] : ["cl_cran", 0]; }, ["cl_white", "cl_cran"]);
    pin(ctx, ["...g..", ".aabaa", "aabaab", "aabaab", ".abaa."], -3, 51, { a: ["cl_rust", 0], b: ["cl_rust", -2], g: ["cl_leaf", -2] }); dab(ctx, "hleaf", (x, y) => { const u = Math.floor(x) + 10, v = Math.floor(y); return (u === 0 && v > 2) || (v > 3 && v < 7 && Math.abs(u) === 7 - v) ? ["cl_rust", -2] : null; }); },
};

const dress = (id, o) => { O[id] = Object.assign(o, { holiday: true, extend(g) {
  g.forms = g.forms.concat(WEAR[id.slice(4)]());
  Object.assign(g.slack, { "hband>fringe": 4, "hband>hair_back": 6, "hbow>hband": 4, "hbow>fringe": 4, "hbowk>hbow": 4, "bbrim>fringe": 2, "bbrim>bonnet": 1, "bonnet>fringe": 3, "tam>fringe": 2, "tamband>fringe": 3, "petal>bbrim": 4, "petal>bonnet": 4, "petal>hband": 4, "eye>petal": 4, "hheart>hband": 4, "jewel>hband": 4, "pill>fringe": 3, "cone>fringe": 3, "muff>hband": 3, "muff>locks": 5 });
  if (id === "hol_thanksgiving") Object.assign(g.slack, { "forearm>skirt": 16, "hand>skirt": 16 });          // (her arms rest on the wide skirt, not inside it)
  const p = g.paint; g.paint = ctx => { p(ctx); PAINT[id.slice(4)](ctx); };
  // like the costumes: never a glimpse of her underwear; whatever peeps out is the shadowed fold of her skirt
  const fin = g.final, C = RAMPS[o.cloth]; g.final = ctx => { fin(ctx); const U = RAMPS[ctx.under]; for (let i = 0; i < ctx.n; i++) if (ctx.img[i] && ctx.cv.ly[i] > 64 && U.includes(ctx.img[i])) ctx.img[i] = C[2]; };
} }); };

// ---------------------------------------------------------------- the twelve
const SK = {};
SK.memorial = { kind: "gathered", hem: 119, flare: 5.5, folds: 1.5, hw: [[64, 72, 84, 119], [12.9, 16.8, 19.0, 21.5]], hemFn: u => 119 - 0.8 * u * u };          /* knife pleats all the way round */
SK.nye = { kind: "pencil", hem: 118 };
SK.thanksgiving = { kind: "gathered", hem: 119, flare: 9.0, folds: 3.0, cling: true, hw: [[64, 70, 76, 82, 90, 100, 110, 119], [12.6, 15.0, 16.9, 18.0, 18.4, 19.4, 21.6, 24.4]] };          /* slim: follows her waist and hips, then a soft flip at the hem */
SK.anniversary = { kind: "gathered", hem: 132, flare: 12.0, folds: 4.5, cling: true, hw: [[64, 70, 76, 82, 90, 100, 108, 116, 124, 132], [12.9, 15.4, 17.4, 18.7, 18.8, 18.4, 18.8, 21.0, 25.0, 29.5]] }          /* close over her hips, opening out below the knee */;
SK.july4 = { kind: "gathered", hem: 111, flare: 12.5, folds: 4.0, hemFn: u => { const k = Math.abs(md(Math.asin(clip(u, -1, 1)) / (2 * Math.PI) * 17 + .5, 1) - .5) * 2; return 115 - 7 * k; } }          /* every red stripe ends in a point, like a pinwheel */;
SK.birthday = { kind: "gathered", hem: 112, flare: 14.5, folds: 4.0, cling: true, hw: [[64, 79, 80.5, 95, 96.5, 112], [12.9, 20.0, 17.0, 25.0, 21.5, 30.5]], hemFn: u => 112 - 0.8 * u * u }          /* three tiers, each standing out over the next */;
SK.easter = { kind: "gathered", hem: 115, flare: 11.0, folds: 3.5 };
SK.april = { kind: "gathered", hem: 111, flare: 10.5, folds: 4.0 };
SK.patrick = { kind: "gathered", hem: 109, flare: 8.0, folds: 6.0 };
SK.valentine = { kind: "gathered", hem: 112, flare: 12.0, folds: 4.0 };
SK.newyear = { kind: "gathered", hem: 114, flare: 8.0, folds: 5.0 };
const flick = cloth(SK.nye, 2, (x, y) => { const k = pick(x, y, 23); return k === 0 ? 2 : k < 3 ? 1 : k === 5 ? -1 : 0; });          // sequins
dress("hol_nye", { label: "Gold sequin party dress", cloth: "cl_champ", print: flick, neck: "sweetheart", sleeves: "none", pearls: true, belt: "cl_ink",
  skirt: SK.nye, shoes: ["maryjane", "black"], back: { back_neck: "square", belt_bow: "big" } });
dress("hol_newyear", { label: "Snowflake sweater and skirt", cloth: "cl_frost", top: "cl_wool", topPrint: null, print: all([ring(SK.newyear, FLAKE, 10, 99, [{ a: ["cl_wool", 0] }]), (x, y) => y === 96 || y === 108 ? ["cl_wool", 0] : 0]),
  neck: "round", sleeves: "long", belt: "cl_frost", skirt: SK.newyear, shoes: ["flats", "red"], back: { back_neck: "high" } });
dress("hol_valentine", { label: "Valentine heart dress", cloth: "cl_blush", top: "cl_heart", topPrint: null, print: all([(x, y) => y > 108 ? ["cl_wool", md(x, 4) < 2 ? 1 : -1] : 0, ring(SK.valentine, HEART, 11, 98, [{ a: ["cl_heart", 0] }]),
  ring(SK.valentine, HEARTLET, 10, 69, [{ a: ["cl_heart", 1] }]), ring(SK.valentine, HEARTLET, 10, 78, [{ a: ["cl_heart", 1] }], true), ring(SK.valentine, HEARTLET, 10, 87, [{ a: ["cl_heart", 1] }])]),
  neck: "sweetheart", sleeves: "puff", belt: "cl_heart", skirt: SK.valentine, shoes: ["maryjane", "red"], back: { back_neck: "high", belt_bow: "big" } });
dress("hol_patrick", { label: "Shamrock plaid jumper", cloth: "cl_kelly", top: "cl_wool", topPrint: null, print: cloth(SK.patrick, 9, (x, y) => { const a = md(x + 4, 9), b = md(y, 9); return a === 0 || b === 1 ? ["cl_sun", 0] : a === 4 || b === 5 ? ["cl_wool", -2] : a > 6 || b > 6 ? -1 : 0; }),
  neck: "collar", sleeves: "long", cuffs: "cl_kelly", belt: "cl_kelly", skirt: SK.patrick, shoes: ["maryjane", "black"], back: { back_neck: "high" } });
const odd = (x, y) => x < X0 ? (md(y, 6) < 2 && md(x + 3 * md(Math.floor(y / 6), 2), 6) < 2 ? ["cl_poppy", 1] : ["cl_sun", 0]) : md(x - X0, 6) < 3 ? ["cl_sky", 0] : ["cl_wool", 0];
const DOTS = [0, 1, 2, 3, 4, 5, 6].map(k => ring(SK.april, ["aa", "aa"], 7, 67 + 6 * k, [{ a: ["cl_poppy", 1] }], k % 2));
dress("hol_april", { label: "All-mixed-up dress", cloth: "cl_sun", print: (x, y, X, side) => { if (y < 64 || X === undefined) return odd(x, y); const f = phiAt(SK.april, y, X, side); if (x >= X0) return md(Math.floor(Math.abs(f) / Math.PI * 14), 2) ? ["cl_wool", 0] : ["cl_sky", 0]; for (const d of DOTS) { const r = d(x, y, X, side); if (r) return r; } return 0; }, neck: "round", sleeves: "short", belt: "cl_kelly", skirt: SK.april, shoes: ["maryjane", "white"], back: { back_neck: "high", belt_bow: "big" } });
dress("hol_easter", { label: "Easter tulip dress and bonnet", cloth: "cl_lilac", print: ring(SK.easter, TULIP, 8, 102, [{ a: ["cl_blush", 0], g: ["cl_leaf", 0] }, { a: ["cl_sun", 1], g: ["cl_leaf", 0] }, { a: ["cl_wool", 1], g: ["cl_leaf", 0] }]),
  neck: "square", sleeves: "puff", gloves: true, belt: "cl_leaf", skirt: SK.easter, shoes: ["maryjane", "white"], back: { back_neck: "square", belt_bow: "big" } });
dress("hol_memorial", { label: "White dress with a poppy", cloth: "cl_wool", print: (x, y, X, side) => { if (y === 113 || y === 115) return ["cl_deep", 0]; if (X === undefined || y < 66) return 0; const N = 30, w = 2 * Math.PI * halfW(SK.memorial, y) / N, q = md(phiAt(SK.memorial, y, X, side) / (2 * Math.PI) * N, 1) * w; return q < 1 ? -2 : q < 2 ? 1 : 0; }, neck: "collar", sleeves: "short", buttons: false,
  belt: "cl_deep", skirt: SK.memorial, shoes: ["flats", "white"], back: { back_neck: "high" } });
const SPRINK = ["cl_heart", "cl_sky", "cl_sun", "cl_kelly"], sprinkle = (x, y) => { const X = Math.floor(x / 4), Y = Math.floor(y / 3), k = pick(X, Y, 31); return k < 14 && md(x, 4) === k % 4 && md(y, 3) === k % 3 ? [SPRINK[k % 4], 0] : 0; };
const icing = cloth(SK.birthday, 6, (x, y) => { const q = y - 64, t = md(q, 16), drip = 7 + [2, 3, 2, 0, -1, 0][md(x + 3 * Math.floor(q / 16), 6)]; return q < 0 || t < drip ? sprinkle(x + 60, y) || ["cl_blush", -1] : t === drip ? ["cl_wool", -2] : t === 15 ? ["cl_wool", -1] : 0; });
dress("hol_birthday", { label: "Birthday cake dress", cloth: "cl_wool", top: "cl_blush", topPrint: (x, y) => sprinkle(x, y) || -1, print: icing, neck: "round", sleeves: "puff", pearls: true,
  belt: "cl_sun", skirt: SK.birthday, shoes: ["maryjane", "pink"], back: { back_neck: "high", belt_bow: "big" } });
// the stripes are cut like gores: they widen toward the hem
const gores = (x, y, X, side) => md(Math.floor(phiAt(SK.july4, y, X === undefined ? x : X, side) / (2 * Math.PI) * 34 + .5), 2) ? 0 : ["cl_red", 0];
dress("hol_july4", { label: "Stars and stripes dress", cloth: "cl_wool", top: "cl_deep", topPrint: (x, y) => { const c = at([".a.", "aaa", ".a."], md(x + 4 * md(Math.floor(y / 6), 2), 8), md(y, 6)); return c === "a" ? ["cl_wool", 1] : 0; }, print: gores,
  neck: "square", sleeves: "none", belt: "cl_deep", skirt: SK.july4, shoes: ["flats", "red"], back: { back_neck: "square", belt_bow: "big" } });
const lace = cloth(SK.anniversary, 8, (x, y) => { const a = md(x + 4, 8), b = md(y, 8), d = Math.abs(a - 4) + Math.abs(b - 4); if (y > 125) return md(x, 4) === 0 || y === 126 ? -2 : 1; return d === 4 ? -1 : d === 0 ? 1 : 0; });
dress("hol_anniversary", { label: "Her wedding dress, made over", cloth: "cl_ivory", print: lace, neck: "yoke", sleeves: "long", pearls: true, belt: "cl_blush",
  skirt: SK.anniversary, shoes: ["maryjane", "white"], back: { back_neck: "high", back_buttons: [44, 47, 50, 53, 56, 59], button_col: "cl_white", belt_bow: "big" } });
dress("hol_veterans", { label: "Olive suit with a ribbon pin", cloth: "cl_olive", print: null, neck: "collar", sleeves: "long", belt: "cl_olive", skirt: { kind: "pencil", hem: 118 }, shoes: ["maryjane", "brown"], back: { back_neck: "high", vent: true } });
dress("hol_thanksgiving", { label: "Cranberry dress and pumpkin apron", cloth: "cl_cran", print: ring(SK.thanksgiving, LEAF, 9, 107, [{ a: ["cl_rust", 1], s: ["cl_rust", -1] }, { a: ["cl_sun", 0], s: ["cl_rust", -1] }, { a: ["cl_olive", 1], s: ["cl_olive", -1] }]),
  neck: "round", sleeves: "long", apron: "bib", straps: true, belt: "cl_cran", skirt: SK.thanksgiving, shoes: ["maryjane", "brown"], back: { back_neck: "high", apron_bow: "big" } });
root.JuneHolidayOutfits = { IDS: Object.keys(WEAR).map(k => "hol_" + k) };
})(typeof window !== "undefined" ? window : globalThis);
