// June (Enhanced) phase 7: props, the objects she holds and uses.
// A prop is a "smart object" (The Sims idea): a small JSON form that says what it is, what it's made of
// (simple 3D shapes in inches + colour ramps from the 1950s palette), where her hands go, how it sits in
// her hand, which moves use it and where it lives. The game builds the shapes, poses them every frame
// from her solved hands, and the body renderer draws them in the same pixel-art style as her body
// (lit by the same light, snapped to the ramp, outlined). Her hand is drawn over the handle where she grips it.
//
// Hold styles (prop field hold.style), all worked out from her hands each frame:
//   fist    a handle through her closed hand. The prop's +y axis ("away from her hand, toward its working
//           end") follows her hand, optionally eased toward a direction in her own frame (hold.point, a
//           little wrist give, never more than 70 degrees) or aimed at something (hold.aim: "other_hand",
//           "floor", a prop's anchor, a direction)
//   upright it stays level (cup on a saucer, bowl, bouquet held upright, box): only its height and place
//           follow the hand(s); it turns with her body
//   two hands (move hold "both"): an upright prop sits between her hands; a fist prop runs from her
//           right hand through her left (the broom), sliding through her hands to keep its end on the floor
// A move says when each prop is held or set down (move.props, see below), so a prop can be picked up off
// the floor, handed over or put on the counter. Changes blend over a short time so nothing jumps.
"use strict";
(function (root) {
const JB = root.JuneBody;
if (!JB) return;
const { CX, mapp, mdir, minv, mmul, Ell, Cap, nrm, clip, RAMPS, LINES } = JB;
const JM = () => root.JuneMotion;
const IN = 2.5;                                 // px per inch (motion.js PX_PER_IN)
const AXR = 13.6 + (1.12 - 1) * 6;              // body.js arm x (build hip 1.12)

// ------------------------------------------------------------------ prop colour ramps (dark -> light; index 0 is shadow only)
const PR = {
  pr_wood:    ["#3a2214", "#5c3a20", "#7e552e", "#a07442", "#c0945c", "#dab37a"],
  pr_wood_dk: ["#24140c", "#3c2214", "#56321e", "#70452a", "#8c5c3a", "#a8754c"],
  pr_straw:   ["#4a3a16", "#6c5622", "#907634", "#b4984c", "#d2b86a", "#eAd490"],
  pr_cream:   ["#5a544c", "#86807a", "#aea89e", "#cfcabe", "#e9e5da", "#f9f7ef"],
  pr_jade:    ["#2a463a", "#456a58", "#628c76", "#84ae96", "#a8cab4", "#cce4d2"],
  pr_batter:  ["#6a5630", "#957c46", "#bba062", "#d8bf82", "#ecdba6", "#f8eecc"],
  pr_coffee:  ["#160c08", "#2c1a10", "#46291a", "#603a24"],
  pr_alu:     ["#383c44", "#5a606a", "#828892", "#aab0b8", "#cfd3d8", "#eef0f2"],
  pr_feather: ["#1c1818", "#2c2524", "#3f3533", "#564a46", "#72645d", "#94867c"],
  pr_red:     ["#480c14", "#701a24", "#982834", "#be3a44", "#dc5c64", "#ee8a8e"],
  pr_pink:    ["#6a2840", "#94405c", "#bc5e7c", "#da82a0", "#eeaac2", "#f8cede"],
  pr_leaf:    ["#1c3216", "#2c4c22", "#406832", "#588644", "#78a45e"],
  pr_tissue:  ["#686460", "#98928c", "#c2bcb4", "#e0dbd2", "#f5f2ea"],
  pr_wrap:    ["#34483a", "#527060", "#76967e", "#9cbaa2", "#c2dac6"],
  pr_gold:    ["#463210", "#74561a", "#a07e2c", "#c6a444", "#e4c66a", "#f6e2a2"],
  pr_silver:  ["#2a3038", "#4a5464", "#76828f", "#a8b2bc", "#d6dde4", "#f6f9fc"],
  pr_gold_hi: ["#4a3000", "#7c5400", "#b88400", "#e8b400", "#ffdc30", "#fff4a0"],
  pr_glass:   ["#583848", "#865e6e", "#b08898", "#d4b0bc", "#eed4dc", "#fbecf0"],
  pr_vinyl:   ["#08080a", "#141418", "#22222a", "#34343e", "#4c4c58"],
  pr_sleeve:  ["#103840", "#1c565e", "#2a767e", "#44969c", "#68b4b8", "#98d0d0"],
  pr_navy:    ["#121830", "#1e284a", "#303c66", "#465486", "#6474a4"],
  pr_yarn:    ["#283850", "#3c5272", "#567092", "#7692b2", "#9ab4ce", "#c2d6e6"],
  pr_linen:   ["#787060", "#a69c88", "#ccc4ae", "#e6e0ce", "#f6f2e6"],
  pr_ticking: ["#38485a", "#526a82", "#6a86a0", "#7ea0bc", "#94b4cc", "#b4cadc"],      // the striped cloth she sews (rooms_m2.py CLOTH)
  pr_wash:    ["#5a6478", "#8a94a6", "#b2bac8", "#d2d8e0", "#e8ecf0", "#f8fafb"],      // the wash (recoloured per piece when it's drawn: WASH_TINT in stage.js)
  // the bites she feeds you on dates (22 Dec)
  pr_yolk:    ["#7a4c08", "#aa7412", "#d69a20", "#f2bc34", "#fbd65c", "#feea9a"],
  pr_meat:    ["#2e120a", "#4c2012", "#6e321c", "#8e4a2a", "#ac663e", "#c8875a"],
  pr_fry:     ["#6e4410", "#96641a", "#c08a2a", "#e0ae44", "#f2cb6a", "#fbe49c"],
  pr_corn:    ["#8c6c34", "#b8965a", "#dcc088", "#f2e0b0", "#fcf2d4", "#fffbee"],
  pr_vanilla: ["#7a6040", "#a88c62", "#d2b88c", "#ecd8b0", "#f9ecd0", "#fff9ea"],
  // Christmas (22 Dec)
  pr_xgreen:  ["#0c2418", "#184a30", "#226a40", "#30844e", "#4ea068", "#7cc08e"],
  pr_xred:    ["#4a0a12", "#7c141e", "#ac2230", "#cc343e", "#e25a5e", "#f29092"],
  pr_snow:    ["#5c7488", "#90a8ba", "#bcd0de", "#dcebf4", "#f0f8fc", "#ffffff"],
  pr_photo:   ["#3a3430", "#6a625a", "#9a9288", "#c4bcb0", "#e4ded2", "#f8f4ea"],
  pr_dish:    ["#2a4660", "#3e6080", "#5a80a0", "#7ea0bc", "#a6c0d6", "#cadcea"],
};
const PR_LINES = {};
for (const k in PR) PR_LINES[k] = k === "pr_vinyl" ? "#000000" : k === "pr_coffee" ? "#0a0604" : shade(PR[k][0], 0.6);
function shade(c, k) { const v = [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * k)); return "#" + v.map(x => x.toString(16).padStart(2, "0")).join(""); }
JB.addRamps(PR, PR_LINES);
// plain-word names she (and the prop form) can use for a ramp
const MATERIALS = { wood: "pr_wood", dark_wood: "pr_wood_dk", straw: "pr_straw", cream_china: "pr_cream", jadeite: "pr_jade", batter: "pr_batter",
  coffee: "pr_coffee", aluminium: "pr_alu", feathers: "pr_feather", red: "pr_red", pink: "pr_pink", leaves: "pr_leaf", tissue_paper: "pr_tissue", florist_paper: "pr_wrap",
  gold: "pr_gold", silver: "pr_silver", bright_gold: "pr_gold_hi", pink_glass: "pr_glass", vinyl: "pr_vinyl", teal_card: "pr_sleeve", navy_cloth: "pr_navy", blue_yarn: "pr_yarn", linen: "pr_linen", blue_cotton: "pr_dish" };
const matOf = m => PR[m] ? m : MATERIALS[m] || null;

// ------------------------------------------------------------------ shapes (in px, the part's own frame)
// box: a flat-faced block; its sides read through a bevelled 2D normal (the renderer's normals are 2D + facing)
function Box(w, h, d, bevel, taper) {
  // taper: the top's width as a share of the bottom's (a broom head, a lampshade); 1 = a plain block
  const hw = w / 2, hh = h / 2, hd = d / 2, b = bevel || 0.9, tp = taper === undefined ? 1 : taper;
  const half = y => hw * (tp + (1 - tp) * clip((y + hh) / h, 0, 1));
  const edge = (u, half) => { const e = half - Math.abs(u); return e >= b ? 0 : Math.sign(u) * (1 - e / b) * 0.92; };
  return {
    ev(x, y) { return Math.abs(x) <= half(y) && Math.abs(y) <= hh ? [-hd, hd] : null; },
    in2(x, y) { return Math.abs(x) <= half(y) && Math.abs(y) <= hh; },
    nrm(x, y) { const nx = edge(x, half(y)), ny = edge(y, hh); return nrm(nx * 0.9, ny * 0.9); },
    box: [-hw, -hh, -hd, hw, hh, hd], zc: 0,
  };
}
// half an ellipsoid below y = 0 (a bowl's body; the open top is covered by its contents disc)
function HalfEll(rx, ry, rz) {
  const E = Ell(0, 0, rx, ry, 1, 0, rz);
  return { ev: (x, y) => y >= 0 ? E.ev(x, y) : null, in2: (x, y) => y >= 0 && E.in2(x, y), nrm: E.nrm, box: [-rx, 0, -rz, rx, ry, rz], zc: 0 };
}
const v3 = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: a => Math.hypot(a[0], a[1], a[2]), norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
};
// matrix (12, row-major 3x4) whose columns are the world directions of local x, y, z, placed at p
const frameM = (x, y, z, p) => [x[0], y[0], z[0], p[0], x[1], y[1], z[1], p[1], x[2], y[2], z[2], p[2]];
// an orthonormal frame with y along dir and z as close as possible to hint
function frameY(dir, hint) {
  const y = v3.norm(dir); let z = v3.sub(hint, v3.mul(y, v3.dot(hint, y)));
  if (v3.len(z) < 1e-4) z = Math.abs(y[2]) < 0.9 ? v3.sub([0, 0, 1], v3.mul(y, y[2])) : v3.sub([1, 0, 0], v3.mul(y, y[0]));
  z = v3.norm(z); return [v3.cross(y, z), y, z];
}
function rotDeg(rx, ry, rz) {       // part rotation, degrees about x then y then z
  const { rotX, rotY, rotZ } = JB._m;
  return mmul(rotZ(rz || 0), mmul(rotY(ry || 0), rotX(rx || 0)));
}
const P = a => a ? a.map(v => v * IN) : [0, 0, 0];

// ------------------------------------------------------------------ building a prop from its form
// part fields (inches, degrees): shape rod|cone|ball|ellipsoid|disc|bowl|box|ring, at/from/to, r/r2/size/thick,
// rot [x,y,z], mat (a material word or ramp), tex (a surface pattern), fill (a bowl's contents material)
const SHAPES = ["rod", "cone", "ball", "ellipsoid", "disc", "bowl", "box", "ring", "plume"];
function buildParts(def) {
  const out = [];
  def.parts.forEach((pt, k) => {
    const mat = matOf(pt.mat); if (!mat) throw new Error("unknown material '" + pt.mat + "'");
    const R = pt.rot ? rotDeg(pt.rot[0], pt.rot[1], pt.rot[2]) : [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
    const name = "prop:" + def.id + ":" + (pt.name || pt.shape + k);
    const push = (shape, Mp, extra) => out.push(Object.assign({ name, mat, shape, Mp, tex: pt.tex || null, line: pt.line !== false, part: pt }, extra || {}));
    if (pt.shape === "rod" || pt.shape === "cone") {
      const a = P(pt.from), b = P(pt.to), d = v3.sub(b, a), L = v3.len(d);
      const [x, y, z] = frameY(d, [0, 0, 1]);
      const r = (pt.r || 0.25) * IN, r2 = (pt.r2 !== undefined ? pt.r2 : pt.r || 0.25) * IN;
      push(Cap(0, 0, 0, L, r, r2, 0, pt.flat || 1), frameM(x, y, z, a), { len: L });
    } else if (pt.shape === "ball" || pt.shape === "ellipsoid") {
      const s = pt.shape === "ball" ? [pt.r, pt.r, pt.r] : pt.size, at = P(pt.at);
      push(Ell(0, 0, s[0] * IN, s[1] * IN, 1, 0, s[2] * IN), mmul([1, 0, 0, at[0], 0, 1, 0, at[1], 0, 0, 1, at[2]], R));
    } else if (pt.shape === "disc") {
      const at = P(pt.at), r = pt.r * IN, t = (pt.thick || 0.2) * IN / 2;
      push(Ell(0, 0, r, t, 0.4, 0, r), mmul([1, 0, 0, at[0], 0, 1, 0, at[1], 0, 0, 1, at[2]], R));
    } else if (pt.shape === "bowl") {
      const at = P(pt.at), r = pt.r * IN, dp = pt.depth * IN, T = mmul([1, 0, 0, at[0], 0, 1, 0, at[1], 0, 0, 1, at[2]], R);
      push(HalfEll(r, dp, r), T);
      if (pt.fill) { const fm = matOf(pt.fill); out.push({ name: name + "_fill", mat: fm, shape: Ell(0, 0, r * 0.9, 0.5, 0.25, 0, r * 0.9), Mp: mmul(T, [1, 0, 0, 0, 0, 1, 0, (pt.fillDown || 0.3) * IN, 0, 0, 1, 0]), tex: pt.fillTex || null, line: true, part: pt }); }
    } else if (pt.shape === "box") {
      const at = P(pt.at), s = pt.size;
      push(Box(s[0] * IN, s[1] * IN, s[2] * IN, 0.9, pt.taper), mmul([1, 0, 0, at[0], 0, 1, 0, at[1], 0, 0, 1, at[2]], R));
    } else if (pt.shape === "ring") {        // a hoop: short rods round a circle (lies in its x-z plane before rot)
      const at = P(pt.at), r = pt.r * IN, tr = (pt.thick || 0.2) * IN, N = 18, T = mmul([1, 0, 0, at[0], 0, 1, 0, at[1], 0, 0, 1, at[2]], R);
      for (let i = 0; i < N; i++) {
        const a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2, p0 = [Math.cos(a0) * r, 0, Math.sin(a0) * r], p1 = [Math.cos(a1) * r, 0, Math.sin(a1) * r];
        const d = v3.sub(p1, p0), [x, y, z] = frameY(d, [0, 1, 0]);
        push(Cap(0, 0, 0, v3.len(d), tr, tr, 0, 1), mmul(T, frameM(x, y, z, p0)));
      }
    } else if (pt.shape === "plume") {      // a tuft of feathers or bristles: count tapered strands fanned out from "at"
      // (length in, spread = the outer strands' angle from the axis in degrees, r = strand width at its widest)
      // strands lie on rings round the axis (+y before rot), long in the middle and shorter, droopier at the edge
      const at = P(pt.at), T = mmul([1, 0, 0, at[0], 0, 1, 0, at[1], 0, 0, 1, at[2]], R), n = Math.max(3, Math.min(24, pt.count || 12));
      const L0 = (pt.length || 6) * IN, sp = (pt.spread || 35) * Math.PI / 180, rw = (pt.r || 0.8) * IN;
      for (let i = 0; i < n; i++) {
        const ring = i === 0 ? 0 : i < 1 + Math.ceil((n - 1) * 0.4) ? 0.55 : 1, az = i * 2.39996 + (pt.twist || 0);   // golden-angle spacing
        const a = sp * ring + (i % 3 - 1) * 0.06, len = L0 * (1 - 0.22 * ring) * (0.92 + 0.08 * Math.sin(i * 7.1));
        const d = [Math.sin(a) * Math.cos(az), Math.cos(a), Math.sin(a) * Math.sin(az)], [x, y, z] = frameY(d, [0, 0, 1]);
        // a strand: thin at its root, widest two thirds out, a rounded tip (two capsules end to end)
        const m = len * 0.62;
        push(Cap(0, 0, 0, m, rw * 0.3, rw, 0, pt.flat || 0.7), mmul(T, frameM(x, y, z, [0, 0, 0])), { len: m });
        push(Cap(0, 0, 0, len - m, rw, rw * 0.45, 0, pt.flat || 0.7), mmul(T, frameM(x, y, z, v3.mul(d, m))), { len: len - m });
      }
    } else throw new Error("unknown shape '" + pt.shape + "' (use " + SHAPES.join(", ") + ")");
  });
  return out;
}

// ------------------------------------------------------------------ surface patterns (tone shifts in a part's own px coords)
const TEX = {
  bristles: (x, y) => (Math.floor(x + 40) % 2 ? -1 : 0),
  band: (x, y, pt) => (Math.abs(y - (pt.bandAt || 0) * IN) < 0.9 ? -2 : 0),
  feathers: (x, y) => ((Math.floor(x * 0.8 + y * 0.45 + 40) % 3) === 0 ? -1 : (Math.floor(y + 40) % 4 === 0 ? 1 : 0)),
  grain: (x, y) => (Math.floor(y * 0.5 + Math.sin(x) * 0.8 + 40) % 3 === 0 ? -1 : 0),
  ticking: (x) => { const k = ((Math.round(x) % 6) + 6) % 6; return k === 1 ? -1 : k === 2 ? 2 : 0; },
  folds: (x, y) => { const v = Math.sin(x * 0.55 + Math.sin(y * 0.35) * 1.6); return v > 0.82 ? -2 : v < -0.9 ? 1 : 0; },
  yarn: (x, y) => ((Math.floor(x * 0.7 - y * 0.7 + 40) % 2) ? -1 : 0),
  gingham: (x, y) => { const a = Math.floor(x / 1.6 + 40) % 2, b = Math.floor(y / 1.6 + 40) % 2; return a && b ? -2 : a || b ? -1 : 0; },
  ribbon: (x, y) => (Math.abs(x) < 1.0 || Math.abs(y) < 1.0 ? ["pr_gold", 0] : 0),
  xwrap_g: (x, y) => (Math.abs(x) < 1.6 ? ["pr_gold", 1] : Math.abs(y) < 1.3 ? ["pr_gold", 0] : (Math.floor(x + 41) % 4 === 0 && Math.floor(y + 41) % 4 === 0) ? 2 : 0),          // Christmas paper and ribbon
  xwrap_r: (x, y) => (Math.abs(x) < 1.6 ? ["pr_cream", 1] : Math.abs(y) < 1.3 ? ["pr_cream", 0] : (Math.floor(x + 41) % 4 === 0 && Math.floor(y + 41) % 4 === 0) ? 2 : 0),
  xglobe: (x, y) => { const X = Math.round(x), Y = Math.round(y); return Y > 3 ? ["pr_snow", 1] : Y > -4 && Math.abs(X) <= (Y + 5) * 0.42 ? ["pr_xgreen", 0] : (X * 7 + Y * 5 + 700) % 13 === 0 ? ["pr_snow", 2] : 0; },
  xroses: (x, y) => { const X = ((Math.round(x) % 6) + 6) % 6, Y = Math.round(y); return Math.abs(Y) <= 1 && X < 2 ? ["pr_red", Y < 0 ? 1 : 0] : Y === 1 && (X === 2 || X === 5) ? ["pr_leaf", 1] : 0; },
  xwedding: (x, y) => {          // the two of them on their wedding day, in black and white
    const G = ["...........", "..hhh..www.", ".hhhhhwwwww", ".hffffwfffw", "..fff.wfffw", "..fff.wfffw", "..ddd.wwwww", ".ddwdd.www.", ".dddddwwwww", ".dddddwwwww", ".dddddwwwww", ".ddddwwwwww", ".ddddwwwwww", "..dddwwwwww", "..ddwwwwwww"];
    const c = (G[Math.round(y) + 7] || "")[Math.round(x) + 5]; return ["pr_photo", c === "h" ? -5 : c === "d" ? -4 : c === "f" ? 0 : c === "w" ? 3 : -2]; },
  label: (x, y) => (Math.hypot(x, y) < 2.4 ? ["pr_red", 0] : Math.hypot(x, y) < 0.7 ? -3 : (Math.floor(Math.hypot(x, y) * 1.3) % 2 ? -1 : 0)),
  grooves: (x, y) => (Math.floor(Math.hypot(x, y) * 1.4) % 2 ? -1 : 0),
  sleeve_art: (x, y) => (Math.hypot(x - 2, y + 2) < 6 && Math.hypot(x - 2, y + 2) > 4.6 ? ["pr_gold", 0] : y > 9 && Math.abs(x) < 9 ? -1 : 0),
  title: (x, y) => (Math.abs(y + 3) < 1.1 && Math.abs(x) < 5 ? ["pr_gold", 0] : 0),
  pages: (x, y) => (Math.floor(y + 40) % 2 ? -1 : 0),
  stitch: (x, y) => { const d = Math.hypot(x, y); return d < 5 && ((Math.floor(x + 40) * 3 + Math.floor(y + 40) * 5) % 7 === 0) ? ["pr_red", 0] : d < 5 && ((Math.floor(x + 40) * 5 + Math.floor(y + 40)) % 11 === 0) ? ["pr_leaf", 1] : 0; },
  petals: (x, y) => ((Math.floor(x * 1.3 + 40) + Math.floor(y * 1.3 + 40)) % 3 === 0 ? -1 : 0),
  // round 3: the back of a playing card (white edge, red back with a lighter diamond), as in the approved rummy art
  card_back: (x, y) => (Math.abs(x) > 3.0 || Math.abs(y) > 4.5 ? ["pr_cream", 1] : Math.abs(x) * 1.3 + Math.abs(y) < 1.8 ? 2 : 0),
};

// ------------------------------------------------------------------ the starter set (smart objects)
// sizes in inches. grips: where her hands go, in the prop's own frame (origin = the main grip).
// uses: the moves that use it. home: where it's kept when she isn't using it.
const CATALOG = [
  { id: "broom", label: "Broom", kind: "housework", size: "42 in long (a kitchen broom)", weight: "light", home: "kitchen closet",
    hold: { style: "fist", both: true, slide: [-14, 6], floor: "touch", face: "front" },
    grips: { main: [0, 0, 0], other: [0, -10, 0] },
    parts: [{ name: "handle", shape: "rod", from: [0, 1.0, 0], to: [0, 29, 0], r: 0.5, mat: "wood" },
      { name: "binding", shape: "box", at: [0, 30, 0], size: [3.4, 2.2, 1.6], taper: 0.75, mat: "red" },
      { name: "head", shape: "box", at: [0, 35.6, 0], size: [9.5, 9.2, 1.4], taper: 0.4, mat: "straw", tex: "bristles" }],
    uses: ["sweep"] },
  { id: "duster", label: "Feather duster", kind: "housework", size: "20 in", weight: "very light, feathers sway", home: "kitchen closet",
    hold: { style: "fist", point: [-0.55, -1, 0.25], wrist: 1 },
    // a turned wooden handle with a knob, a brass collar, and a full plume of black ostrich feathers
    parts: [{ name: "handle", shape: "rod", from: [0, -1.4, 0], to: [0, 8.6, 0], r: 0.33, mat: "dark_wood" },
      { name: "knob", shape: "ball", at: [0, -1.6, 0], r: 0.5, mat: "dark_wood" },
      { name: "collar", shape: "rod", from: [0, 8.2, 0], to: [0, 9.6, 0], r: 0.5, r2: 0.62, mat: "gold" },
      { name: "plume", shape: "plume", at: [0, 9.4, 0], length: 8, spread: 44, count: 19, r: 1.05, mat: "feathers", tex: "feathers" }],
    uses: ["dust"] },
  { id: "mixing_bowl", label: "Mixing bowl (jadeite)", kind: "kitchen", size: "8 in across", weight: "heavy when full", home: "kitchen counter",
    hold: { style: "upright", offset: { in: 3.4, down: 0.6, forward: 0.6 } },
    hold2: { style: "upright", both: true, fit: "sides", offset: { up: 1.0 } },
    anchor: [0, 0.4, 0],
    parts: [{ name: "bowl", shape: "bowl", at: [0, 0, 0], r: 4, depth: 3.4, mat: "jadeite", fill: "batter" },
      { name: "foot", shape: "disc", at: [0, 3.3, 0], r: 1.8, thick: 0.35, mat: "jadeite" }],
    uses: ["stir_bowl", "hold_item_both", "put_down"] },
  { id: "wooden_spoon", label: "Wooden spoon", kind: "kitchen", size: "12 in", weight: "light", home: "kitchen drawer",
    hold: { style: "fist", aim: "mixing_bowl", aimDown: 0.6, tip: 9.3, slide: [-6, 2] },
    parts: [{ name: "handle", shape: "rod", from: [0, -2.5, 0], to: [0, 8, 0], r: 0.28, r2: 0.32, mat: "wood" },
      { name: "scoop", shape: "ellipsoid", at: [0, 9.3, 0], size: [0.9, 1.4, 0.4], mat: "wood" }],
    uses: ["stir_bowl", "stir_pot"] },
  { id: "saucepan", label: "Saucepan", kind: "kitchen", size: "7 in across", weight: "medium", home: "on the stove",
    anchor: [0, 0.4, 0],
    parts: [{ name: "pan", shape: "box", at: [0, 1.6, 0], size: [7, 3.2, 7], mat: "aluminium" },
      { name: "soup", shape: "disc", at: [0, 0.1, 0], r: 3.2, thick: 0.2, mat: "batter" },
      { name: "pan_handle", shape: "rod", from: [3.5, 0.3, 0], to: [9.5, -0.6, 0], r: 0.4, mat: "dark_wood" }],
    uses: ["stir_pot"] },
  { id: "dishcloth", label: "Dishcloth", kind: "kitchen", size: "12 in square, bunched", weight: "light", home: "by the sink",
    hold: { style: "upright", offset: { down: 1.4, forward: 0.4 } },
    parts: [{ name: "cloth", shape: "ellipsoid", at: [0, 0, 0], size: [2.4, 0.9, 2.0], mat: "blue_cotton", tex: "gingham" }],
    uses: ["wipe_counter"] },
  { id: "wash_bundle", label: "Piece of wash, bunched up", kind: "housework", size: "about 11 in across", weight: "damp", home: "the wash basket",
    hold: { style: "upright", both: true, offset: { up: 0.6, forward: 0.4 } },
    parts: [{ name: "cloth", shape: "ellipsoid", at: [0, 0, 0], size: [5.2, 2.5, 2.6], mat: "pr_wash", tex: "folds" },
      { name: "fold", shape: "ellipsoid", at: [-1.4, -1.5, 0.6], size: [2.9, 1.4, 1.9], rot: [0, 0, 14], mat: "pr_wash", tex: "folds" },
      { name: "corner", shape: "box", at: [2.4, 3.2, 1.2], size: [3.2, 4.6, 0.7], rot: [0, 0, -8], taper: 1.5, mat: "pr_wash", tex: "folds" }],
    uses: ["wash_take", "wash_drop", "wash_clip", "wash_unpin"] },
  { id: "sewing_cloth", label: "The cloth she's sewing", kind: "sewing", size: "14 x 4 in showing", weight: "light", home: "the sewing table", rest: { tilt: -28 }, wrists: true,      // soft cloth lying on the table: her wrists rest on it too
    parts: [{ name: "cloth", shape: "box", at: [0, 0, 0], size: [22, 5.4, 0.3], mat: "pr_ticking", tex: "ticking", lies: true }],
    uses: ["sew_guide"] },
  { id: "embroidery_hoop", label: "Embroidery hoop", kind: "sewing", size: "8 in across", weight: "light", home: "sewing basket",
    hold: { style: "upright", fit: "edge", wrap: 0.35, offset: { up: 0.8, forward: 0.6 }, tilt: 55 },
    parts: [{ name: "fabric", shape: "disc", at: [0, 0, 0], r: 3.8, thick: 0.12, mat: "linen", tex: "stitch" },
      { name: "hoop", shape: "ring", at: [0, 0, 0], r: 3.9, thick: 0.22, mat: "wood" }],
    uses: ["sew"] },
  { id: "needle_thread", label: "Needle and thread", kind: "sewing", size: "2 in", weight: "tiny", home: "sewing basket",
    hold: { style: "fist", point: [0, -1, 0.2], wrist: 0.8 },
    parts: [{ name: "thread", shape: "rod", from: [0, -0.2, 0], to: [0, 2.2, 0], r: 0.12, mat: "red" }],
    uses: ["sew"] },
  { id: "knitting_needle", label: "Knitting needle", kind: "sewing", size: "12 in", weight: "light", home: "knitting bag",
    hold: { style: "fist", aim: "other_hand", aimUp: 1.2, tip: 6.5, slide: [-1, 3] },
    parts: [{ name: "needle", shape: "rod", from: [0, -1.5, 0], to: [0, 9, 0], r: 0.16, r2: 0.12, mat: "aluminium" },
      { name: "knob", shape: "ball", at: [0, -1.6, 0], r: 0.28, mat: "red" }],
    uses: ["knit"] },
  { id: "knitting", label: "Knitting in progress", kind: "sewing", size: "6 in", weight: "light", home: "knitting bag",
    hold: { style: "upright", offset: { down: 1.3, forward: 0.5 }, tilt: 25 },
    parts: [{ name: "knit", shape: "box", at: [0, 0, 0], size: [5.0, 3.2, 0.6], mat: "blue_yarn", tex: "yarn" }],
    uses: ["knit"] },
  { id: "yarn_ball", label: "Ball of yarn", kind: "sewing", size: "3.5 in", weight: "light", home: "knitting bag",
    parts: [{ name: "ball", shape: "ball", at: [0, -1.7, 0], r: 1.7, mat: "blue_yarn", tex: "yarn" }],
    uses: ["knit"] },
  { id: "bouquet", label: "Bouquet of roses", kind: "gift", size: "14 in", weight: "light", home: "a vase on the table",
    hold: { style: "upright", offset: { in: 0.4, up: 0.6, forward: 0.8 }, tilt: -12 },
    hold2: { style: "upright", both: true, offset: { up: 0.6, forward: 1 }, tilt: -8 },
    parts: [{ name: "wrap", shape: "cone", from: [0, 8.5, 0], to: [0, -0.8, 0], r: 0.6, r2: 2.3, mat: "florist_paper", flat: 0.8 },
      { name: "leaves", shape: "ellipsoid", at: [0, -1.6, -0.3], size: [3.0, 1.4, 2.0], mat: "leaves" },
      { name: "rose1", shape: "ball", at: [-1.3, -2.5, 0.4], r: 1.1, mat: "red", tex: "petals" },
      { name: "rose2", shape: "ball", at: [1.3, -2.7, 0.2], r: 1.1, mat: "red", tex: "petals" },
      { name: "rose3", shape: "ball", at: [0, -3.6, -0.3], r: 1.05, mat: "red", tex: "petals" },
      { name: "rose4", shape: "ball", at: [0, -2.2, 1.2], r: 1.0, mat: "pink", tex: "petals" }],
    uses: ["flowers", "hand_over", "show_item", "hold_item", "hold_item_both", "take_up", "put_back", "carry_toward", "carry_away", "carry_left", "carry_right"] },
  { id: "chocolate_box", label: "Box of chocolates", kind: "gift", size: "10 x 6 x 1.5 in", weight: "light", home: "the coffee table",
    hold: { style: "upright", both: true, fit: "sides", offset: { up: 0.4, forward: 0.2 } },
    hold1: { style: "upright", fit: "edge", offset: { up: 0.6, forward: 0.3 } }, rest: { tilt: -12 },
    parts: [{ name: "box", shape: "box", at: [0, 0, 0], size: [9.5, 6, 1.5], rot: [60, 0, 0], mat: "red", tex: "ribbon" }],
    uses: ["chocolates", "hand_over", "show_item", "hold_item", "hold_item_both", "put_down", "pick_up", "take_up", "put_back", "carry_toward", "carry_away", "carry_left", "carry_right"] },
  { id: "coffee_cup", label: "Cup of coffee on a saucer", kind: "kitchen", size: "cup 3 in, saucer 5.5 in", weight: "light, careful", home: "kitchen cupboard",
    hold: { style: "upright", offset: { up: 1.8, forward: 0.3, in: 0.6 } },
    hold2: { style: "upright", both: true, offset: { up: 1.8, forward: 0.6 } },
    anchor: [0, -1.3, 0],
    parts: [{ name: "saucer", shape: "disc", at: [0, 0, 0], r: 2.7, thick: 0.3, mat: "cream_china" },
      { name: "cup", shape: "bowl", at: [0, -2.6, 0], r: 1.5, depth: 2.5, mat: "cream_china", fill: "coffee", fillDown: 0.35 },
      { name: "cup_handle", shape: "ring", at: [1.75, -1.6, 0], r: 0.55, thick: 0.14, rot: [90, 0, 0], mat: "cream_china" }],
    uses: ["hand_over", "show_item", "hold_item", "hold_item_both", "put_down", "pick_up", "take_up", "put_back", "carry_toward", "carry_away", "carry_left", "carry_right"] },
  // round 3 (strip rummy): her hand of cards, fanned, held low in both hands with the backs toward him
  { id: "playing_cards", label: "Hand of playing cards", kind: "leisure", size: "a fan of 7 cards, 6 in across", weight: "light", home: "the card drawer in the living room",
    hold: { style: "upright", both: true, offset: { up: 0.4, forward: 0.4 } },
    parts: [{ name: "card1", shape: "box", at: [-1.0, -1.73, 0.0], size: [3.2, 4.4, 0.05], rot: [0, 0, -30], mat: "red", tex: "card_back" },
      { name: "card2", shape: "box", at: [-0.52, -1.93, 0.06], size: [3.2, 4.4, 0.05], rot: [0, 0, -15], mat: "red", tex: "card_back" },
      { name: "card3", shape: "box", at: [0.0, -2.0, 0.12], size: [3.2, 4.4, 0.05], rot: [0, 0, 0], mat: "red", tex: "card_back" },
      { name: "card4", shape: "box", at: [0.52, -1.93, 0.18], size: [3.2, 4.4, 0.05], rot: [0, 0, 15], mat: "red", tex: "card_back" },
      { name: "card5", shape: "box", at: [1.0, -1.73, 0.24], size: [3.2, 4.4, 0.05], rot: [0, 0, 30], mat: "red", tex: "card_back" }],
    uses: ["rummy_cards"] },
  { id: "record", label: "Long-playing record (in its sleeve)", kind: "gift", size: "12.4 in square", weight: "light", home: "by the radio", rest: { tilt: -72 },
    hold: { style: "upright", fit: "edge", offset: { up: 0.5, forward: 0.2 } },
    hold2: { style: "upright", both: true, fit: "sides", offset: { up: 3, forward: 0.1 } },
    parts: [{ name: "sleeve", shape: "box", at: [0, 0, 0], size: [12.4, 12.4, 0.2], mat: "teal_card", tex: "sleeve_art" }],
    uses: ["hand_over", "show_item", "hold_item", "put_down", "pick_up", "take_up_one", "put_back_one", "carry_toward_one", "carry_away_one", "carry_left_one", "carry_right_one"] },
  { id: "hairbrush", label: "Hairbrush", kind: "vanity", size: "8 in", weight: "light", home: "her vanity",
    hold: { style: "fist", point: [0.35, -1, 0.1], wrist: 1 },
    parts: [{ name: "handle", shape: "rod", from: [0, -1.2, 0], to: [0, 3.2, 0], r: 0.3, r2: 0.4, mat: "silver" },
      { name: "back", shape: "ellipsoid", at: [0, 5.2, 0], size: [1.15, 2.2, 0.5], mat: "silver" }],
    uses: ["brush_hair"] },
  { id: "perfume", label: "Bottle of perfume", kind: "gift", size: "3 in tall", weight: "light", home: "her dresser",
    hold: { style: "upright", offset: { up: 2.2, forward: 0.6, in: 0.3 } },
    hold2: { style: "upright", both: true, offset: { up: 2.2, forward: 0.8 } },
    parts: [{ name: "bottle", shape: "ellipsoid", at: [0, 0, 0], size: [1.15, 1.1, 0.75], mat: "pink_glass" },
      { name: "neck", shape: "rod", from: [0, -1.0, 0], to: [0, -1.5, 0], r: 0.3, mat: "gold" },
      { name: "stopper", shape: "ball", at: [0, -1.9, 0], r: 0.45, mat: "gold" }],
    uses: ["hand_over", "show_item", "hold_item", "hold_item_both", "put_down", "pick_up", "take_up_one", "put_back_one", "carry_toward_one", "carry_away_one", "carry_left_one", "carry_right_one"] },
  { id: "book", label: "Book", kind: "leisure", size: "8 x 5.5 x 1 in", weight: "light", home: "the living-room shelf", rest: { tilt: -72 },
    hold: { style: "upright", fit: "edge", offset: { up: 0.8, forward: 0.3 } },
    hold2: { style: "upright", both: true, fit: "sides", offset: { up: 1.5, forward: 0.2 }, tilt: 20 },
    parts: [{ name: "cover", shape: "box", at: [0, 0, 0], size: [5.6, 8, 1.0], mat: "navy_cloth", tex: "title" },
      { name: "pages", shape: "box", at: [0.25, 0, 0], size: [5.3, 7.6, 0.8], mat: "cream_china", tex: "pages" }],
    uses: ["hand_over", "show_item", "hold_item", "hold_item_both", "put_down", "pick_up"] },
  // ---- Christmas (22 Dec): the two presents under the tree, and what can be inside hers
  { id: "gift_green", label: "Christmas present in green paper", kind: "gift", size: "6 in square", weight: "light", home: "under the tree",
    hold: { style: "upright", both: true, fit: "sides", offset: { up: 0.6, forward: 0.2 } },
    hold1: { style: "upright", fit: "edge", offset: { up: 0.8, forward: 0.3 } },
    parts: [{ name: "box", shape: "box", at: [0, 0, 0], size: [6.2, 5.6, 5], rot: [14, 0, 0], mat: "pr_xgreen", tex: "xwrap_g" },
      { name: "bow1", shape: "ellipsoid", at: [-1.3, -3.6, 0.6], size: [1.25, 0.85, 0.8], rot: [0, 0, 18], mat: "gold" }, { name: "bow2", shape: "ellipsoid", at: [1.3, -3.6, 0.6], size: [1.25, 0.85, 0.8], rot: [0, 0, -18], mat: "gold" },
      { name: "knot", shape: "ball", at: [0, -3.3, 1.0], r: 0.62, mat: "gold" }],
    uses: ["hand_over", "shake_present", "hold_item_both", "show_item", "take_up", "put_back", "carry_toward", "carry_away", "carry_left", "carry_right"] },
  { id: "gift_red", label: "Christmas present in red paper", kind: "gift", size: "6 in square", weight: "light", home: "under the tree",
    hold: { style: "upright", both: true, fit: "sides", offset: { up: 0.6, forward: 0.2 } },
    hold1: { style: "upright", fit: "edge", offset: { up: 0.8, forward: 0.3 } },
    parts: [{ name: "box", shape: "box", at: [0, 0, 0], size: [6.2, 5.6, 5], rot: [14, 0, 0], mat: "pr_xred", tex: "xwrap_r" },
      { name: "bow1", shape: "ellipsoid", at: [-1.3, -3.6, 0.6], size: [1.25, 0.85, 0.8], rot: [0, 0, 18], mat: "cream_china" }, { name: "bow2", shape: "ellipsoid", at: [1.3, -3.6, 0.6], size: [1.25, 0.85, 0.8], rot: [0, 0, -18], mat: "cream_china" },
      { name: "knot", shape: "ball", at: [0, -3.3, 1.0], r: 0.62, mat: "cream_china" }],
    uses: ["hand_over", "shake_present", "hold_item_both", "show_item", "take_up", "put_back", "carry_toward", "carry_away", "carry_left", "carry_right"] },
  { id: "snow_globe", label: "Snow globe", kind: "gift", size: "5 in tall", weight: "light, careful", home: "the console radio",
    hold: { style: "upright", both: true, fit: "sides", offset: { up: 1.2, forward: 0.2 } },
    hold1: { style: "upright", fit: "edge", offset: { up: 1.4, forward: 0.3 } },
    parts: [{ name: "base", shape: "box", at: [0, 2.0, 0], size: [4.2, 1.5, 3.4], taper: 0.85, mat: "dark_wood" },
      { name: "glass", shape: "ball", at: [0, -0.9, 0], r: 2.5, mat: "pr_dish", tex: "xglobe" }],
    uses: ["hand_over", "shake_present", "hold_item_both", "show_item", "take_up", "put_back", "carry_toward", "carry_away", "carry_left", "carry_right"] },
  { id: "music_box", label: "Music box", kind: "gift", size: "5 x 3 in", weight: "light", home: "the console radio",
    hold: { style: "upright", both: true, fit: "sides", offset: { up: 1.0, forward: 0.2 } },
    hold1: { style: "upright", fit: "edge", offset: { up: 1.2, forward: 0.3 } },
    parts: [{ name: "box", shape: "box", at: [0, 0.9, 0], size: [5.4, 2.6, 3.6], mat: "cream_china", tex: "xroses" },
      { name: "lid", shape: "box", at: [0, -2.0, -1.5], size: [5.4, 3.4, 0.4], mat: "pink" },
      { name: "dancer", shape: "ellipsoid", at: [0, -1.7, 1.6], size: [1.0, 1.5, 0.8], mat: "pr_snow" }],
    uses: ["hand_over", "shake_present", "hold_item_both", "show_item", "take_up", "put_back", "carry_toward", "carry_away", "carry_left", "carry_right"] },
  { id: "photo_frame", label: "Framed wedding photograph", kind: "gift", size: "6 x 7 in", weight: "light", home: "the console radio",
    hold: { style: "upright", both: true, fit: "sides", offset: { up: 1.4, forward: 0.2 } },
    hold1: { style: "upright", fit: "edge", offset: { up: 1.4, forward: 0.3 } },
    parts: [{ name: "frame", shape: "box", at: [0, 0, 0], size: [6.2, 7.6, 0.7], mat: "gold" },
      { name: "photo", shape: "box", at: [0, 0, 0.35], size: [4.8, 6.2, 0.3], mat: "pr_photo", tex: "xwedding" }],
    uses: ["hand_over", "shake_present", "hold_item_both", "show_item", "take_up", "put_back", "carry_toward", "carry_away", "carry_left", "carry_right"] },
  // ---- the bites she feeds you on dates (22 Dec). Drawn a third bigger than life, or they'd be two pixels
  { id: "deviled_egg", label: "Deviled egg", kind: "food", size: "half an egg", weight: "tiny", home: "the picnic basket",
    hold: { style: "upright", offset: { up: 1.1, forward: 0.9 }, tilt: 60 },
    parts: [{ name: "white", shape: "ellipsoid", at: [0, 0, 0], size: [2.0, 1.0, 1.6], mat: "cream_china" },
      { name: "yolk", shape: "ellipsoid", at: [0, -0.7, 0.1], size: [1.15, 0.7, 0.95], mat: "pr_yolk" }],
    uses: [] },
  { id: "french_fry", label: "French fry", kind: "food", size: "4 in", weight: "tiny", home: "her plate at the diner",
    hold: { style: "fist", point: [0.1, -1, 0.35], wrist: 1 },
    parts: [{ name: "fry", shape: "box", at: [0, 2.0, 0], size: [0.9, 4.6, 0.9], mat: "pr_fry" }], uses: [] },
  { id: "popcorn", label: "A few pieces of popcorn", kind: "food", size: "2 in", weight: "tiny", home: "the popcorn box",
    hold: { style: "upright", offset: { up: 1.2, forward: 0.8 } },
    parts: [{ name: "pop1", shape: "ball", at: [-0.7, 0, 0.2], r: 0.8, mat: "pr_corn" }, { name: "pop2", shape: "ball", at: [0.7, -0.1, 0.1], r: 0.8, mat: "pr_corn" },
      { name: "pop3", shape: "ball", at: [0, -1.0, 0], r: 0.8, mat: "pr_corn" }, { name: "butter", shape: "ball", at: [0.1, -0.2, 0.75], r: 0.45, mat: "pr_yolk" }], uses: [] },
  { id: "bite_fork", label: "Fork with a bite of meat", kind: "food", size: "7 in", weight: "light", home: "her plate",
    hold: { style: "fist", point: [0.1, -1, 0.45], wrist: 2 },
    parts: [{ name: "handle", shape: "rod", from: [0, -1.8, 0], to: [0, 4.4, 0], r: 0.24, mat: "silver" }, { name: "tines", shape: "box", at: [0, 5.0, 0], size: [1.1, 1.6, 0.3], mat: "silver" },
      { name: "bite", shape: "ellipsoid", at: [0, 6.3, 0.1], size: [1.35, 1.05, 1.0], mat: "pr_meat" }], uses: [] },
  { id: "empty_fork", label: "Fork", kind: "food", size: "7 in", weight: "light", home: "her plate",
    hold: { style: "fist", point: [0.1, -1, 0.45], wrist: 2 },
    parts: [{ name: "handle", shape: "rod", from: [0, -1.8, 0], to: [0, 4.4, 0], r: 0.24, mat: "silver" }, { name: "tines", shape: "box", at: [0, 5.4, 0], size: [1.1, 2.4, 0.3], mat: "silver" }], uses: [] },
  { id: "ice_cream_spoon", label: "Long spoon of ice cream", kind: "food", size: "8 in", weight: "light", home: "the soda glass",
    hold: { style: "fist", point: [0.1, -1, 0.45], wrist: 2 },
    parts: [{ name: "handle", shape: "rod", from: [0, -1.8, 0], to: [0, 5.4, 0], r: 0.22, mat: "silver" }, { name: "bowl", shape: "ellipsoid", at: [0, 6.3, 0], size: [1.0, 1.2, 0.4], mat: "silver" },
      { name: "scoop", shape: "ellipsoid", at: [0, 6.6, 0.4], size: [1.35, 1.2, 1.1], mat: "pr_vanilla" }], uses: [] },
  { id: "empty_spoon", label: "Long spoon", kind: "food", size: "8 in", weight: "light", home: "the soda glass",
    hold: { style: "fist", point: [0.1, -1, 0.45], wrist: 2 },
    parts: [{ name: "handle", shape: "rod", from: [0, -1.8, 0], to: [0, 5.4, 0], r: 0.22, mat: "silver" }, { name: "bowl", shape: "ellipsoid", at: [0, 6.3, 0], size: [1.0, 1.4, 0.4], mat: "silver" }], uses: [] },
];
const BY_ID = {}; for (const d of CATALOG) BY_ID[d.id] = d;
// ------------------------------------------------------------------ things she WEARS (phase 8, 19 Dec: her charm bracelet)
// Not held: fixed to a bone in her rest frame (body.js coords) and carried by it every frame. Not in CATALOG (no holds/uses).
// The bracelet rings her LEFT wrist: forearm capsule (CX+AX+1.6, 64) r 3.0 -> (CX+AX+3.2, 82) r 2.2, so at y 80 the wrist is ~2.3 px round.
const WORN = (() => {
  const AX = AXR, c = [CX + AX + 1.6 + 1.6 * (80 - 64) / 18, 80, 0], axis = v3.norm([1.6, 18, 0]);
  const [x, y, z] = frameY(axis, [0, 0, 1]);
  return { bracelet: { bone: "forearmL", rest: frameM(x, y, z, c) } };
})();
BY_ID.bracelet = { id: "bracelet", label: "Charm bracelet", kind: "worn", size: "wrist", weight: "light", home: "her left wrist",
  parts: [{ name: "band", shape: "ring", at: [0, 0, 0], r: 1.1, thick: 0.26, mat: "bright_gold" },      // bright gold (person 19 Dec: the first gold read as skin)
    { name: "charm1", shape: "ball", at: [0.35, 0.45, 0.95], r: 0.3, mat: "bright_gold" },
    { name: "charm2", shape: "ball", at: [-0.5, 0.5, 0.85], r: 0.26, mat: "red" }] };
const BUILT = {};
function built(id) { const d = BY_ID[id] || (root.JuneProps && root.JuneProps.mine && root.JuneProps.mine[id]); if (!d) return null; if (!BUILT[id]) BUILT[id] = buildParts(d); return BUILT[id]; }

// ------------------------------------------------------------------ fitting her hands to a prop's edges (round 1b)
// Is a point (prop coords, px) inside the prop? Each part's own shape answers in its local coords.
function solidAt(id, p) {
  for (const b of built(id) || []) { const q = mapp(minv(b.Mp), p[0], p[1], p[2]), e = b.shape.ev(q[0], q[1]); if (e && q[2] >= e[0] - 0.3 && q[2] <= e[1] + 0.3) return true; }
  return false;
}
// the prop's edge along its x axis (her left-right) at height y (px): side -1 = the edge toward her right
function edgeX(id, y, z, side) {
  // any depth counts (the hand wraps round the edge wherever it is), within an inch and a half above or below the grip (flat things)
  const span = []; for (let dz = -4; dz <= 4; dz += 0.25) for (const dy of [-1.5, -1, -0.5, 0, 0.5, 1, 1.5]) span.push([y + dy * IN, dz * IN]);
  let best = null;
  for (let x = 0; Math.abs(x) < 40 * IN; x += side * 0.25) if (span.some(q => solidAt(id, [x, q[0], q[1]]))) best = x;
  return best;
}
// hold.fit: "edge" = one hand holds it by its side edge, fingers wrapped round (about 0.55 in over it);
// "sides" = both hands flat against its left and right sides. The prop's offset "in" (one hand) or the hands'
// spread (both, for moves to place her hands: fitInfo(...).spread) is worked out from its real shape.
const FIT = {};
function heldLocal(H) {                       // where the hand (or the hands' midpoint) sits in prop coords, px
  const o = H.offset || {}, oy = (o.down || 0) - (o.up || 0), oz = (o.forward || 0) - (o.back || 0);
  const t = (H.tilt || 0) * Math.PI / 180, c = Math.cos(t), sn = Math.sin(t);
  const y2 = [0, c, -sn], z2 = [0, sn, c], h = [0, -oy * IN, -oz * IN];
  return [0, v3.dot(h, y2), v3.dot(h, z2)];
}
function fitHold(def, S) {
  const H = (S === "both" ? def.hold2 : def.hold1) || def.hold || { style: "upright" };
  if (H.style !== "upright" || !H.fit) return H;
  const k = def.id + ":" + S + ":" + JSON.stringify(H);
  if (FIT[k]) return FIT[k];
  const hl = heldLocal(H), out = Object.assign({}, H, { offset: Object.assign({}, H.offset) });
  if (H.fit === "edge" && S !== "both") {
    const side = S === "R" ? -1 : 1, x = edgeX(def.id, hl[1], hl[2], side);
    if (x !== null) out.offset.in = +(Math.abs(x) / IN - (H.wrap !== undefined ? H.wrap : 0.55)).toFixed(2);
  }
  if (H.fit === "sides" && S === "both") {
    const a = edgeX(def.id, hl[1], hl[2], -1), b = edgeX(def.id, hl[1], hl[2], 1);
    if (a !== null && b !== null) { out.spread = +(((b - a) / 2) / IN + 0.4).toFixed(2); out.offset.right = +(((a + b) / 2) / IN).toFixed(2); }
  }
  return (FIT[k] = out);
}
// a move's hand places can use the held prop's size: "{6 - spread}" in a place is replaced by the number
// (spread = how far each palm sits from the middle, inches, for the prop she holds in both hands;
//  top = how high the prop stands when it lies on the floor)
// top = how high it stands when it lies on the floor (inches), for a hand reaching down to pick it up
function fitInfo(id) {
  const def = BY_ID[id] || (root.JuneProps.mine || {})[id]; if (!def) return null;
  const H = fitHold(def, "both"), M = JB.fk({}), Pm = restPose(def, "floor", M, M.root), Pf = Pm.slice(); for (let k = 4; k < 8; k++) Pf[k] = -Pf[k];
  const top = (JM().FLOOR + lowestY(def, Pf)) / IN;
  return { spread: H.spread !== undefined ? H.spread : 1.5, top: +top.toFixed(2) };
}
function fitMove(move, item) {
  if (!move || !move.props || !JSON.stringify([move.keys || [], move.props]).includes("{")) return move;
  const both = move.props.find(e => e.hold === "both" || (e.steps || []).some(s => s.hold === "both")) || move.props[0];
  const id = both.id === "$item" ? item : both.id, info = id && fitInfo(id);
  if (!info) return move;
  const sub = v => typeof v !== "string" ? v : v.replace(/\{([^}]*)\}/g, (m, ex) => {
    const e = ex.replace(/spread/g, "(" + info.spread + ")").replace(/top/g, "(" + info.top + ")");
    if (!/^[\d\s.+\-*/()]+$/.test(e)) return m;
    return String(+Function("return (" + e + ")")().toFixed(2));
  });
  const fixKey = k => { const o = {}; for (const f in k) o[f] = f === "tight" && k[f] ? fixKey(k[f]) : sub(k[f]); return o; };
  // round 1c: a prop's own place can be sized too ("floor, out {spread + 5} in": a big thing lies clear of her knees)
  const props = move.props.map(e => e.steps ? Object.assign({}, e, { steps: e.steps.map(st => st.at ? Object.assign({}, st, { at: sub(st.at) }) : st) }) : e);
  return Object.assign({}, move, { keys: (move.keys || []).map(fixKey), props, fitted: id });
}

// ------------------------------------------------------------------ posing a prop from her hands
const gripPt = (M, S) => { const s = S === "R" ? -1 : 1; return mapp(M["hand" + S], CX + s * (AXR + 3.4), 87.2, 0.5); };
// her own frame directions (x = screen right at rest, y down, z toward you)
const herDir = (M, d) => v3.norm(mdir(M.root, d[0], d[1], d[2]));
function offsetIn(M, S, o) {                  // { in, out, up, down, forward, back } in inches, in her own frame
  if (!o) return [0, 0, 0];
  const s = S === "R" ? -1 : S === "L" ? 1 : 0;
  const x = ((o.out || 0) - (o.in || 0)) * s + ((o.left || 0) - (o.right || 0)), y = (o.down || 0) - (o.up || 0), z = (o.forward || 0) - (o.back || 0);
  return mdir(M.root, x * IN, y * IN, z * IN);
}
function rotTo(a, b, maxDeg) {               // rotate direction a toward b by at most maxDeg
  const an = v3.norm(a), bn = v3.norm(b), c = clip(v3.dot(an, bn), -1, 1), ang = Math.acos(c), lim = maxDeg * Math.PI / 180;
  if (ang <= lim || ang < 1e-6) return bn;
  const t = lim / ang, s = Math.sin(ang);
  return v3.norm(v3.add(v3.mul(an, Math.sin((1 - t) * ang) / s), v3.mul(bn, Math.sin(t * ang) / s)));
}
// the world pose of one prop held in hand S ("R", "L", or "both") for skeleton M
function heldPose(def, S, M, ctx) {
  ctx = ctx || {};
  // hold1 / hold2: how it sits in one hand or in both, when that differs from its usual hold
  const H = fitHold(def, S), fwd = herDir(M, [0, 0, 1]), up = herDir(M, [0, -1, 0]);
  if (H.style === "fist") {
    const main = S === "both" ? "R" : S, g = gripPt(M, main), s = main === "R" ? -1 : 1;
    let dir;
    if (S === "both") dir = v3.sub(g, gripPt(M, "L"));                       // along the handle: upper (left) hand -> lower (right) hand -> head
    else if (ctx.aim || H.aim) {
      let tp = null; const aim = ctx.aim || H.aim;
      if (aim === "other_hand") tp = v3.add(gripPt(M, main === "R" ? "L" : "R"), mdir(M.root, 0, -(H.aimUp || 0) * IN, 0));
      else if (aim === "floor") tp = [g[0], JM().FLOOR, g[2]];
      else if (ctx.anchors && ctx.anchors[aim]) tp = v3.add(ctx.anchors[aim], [0, (H.aimDown || 0) * IN, 0]);
      dir = tp ? v3.sub(tp, g) : mdir(M["hand" + main], 0, 0, 1);
      // hold.tip: the working end (prop y, inches) goes to the target; her hand slides along the handle
      if (tp && H.tip !== undefined) { const D = v3.len(v3.sub(tp, g)), sl = clip(D - H.tip * IN, (H.slide || [-4, 4])[0] * IN, (H.slide || [-4, 4])[1] * IN); ctx._slide = sl; }
    } else {
      // the hand's own axis (a fist hanging at rest holds a handle pointing forward), with some wrist give
      // (hold.wrist 0-1, up to 70 degrees) toward the direction the prop "wants" to point (hold.point, her frame)
      dir = mdir(M["hand" + main], (H.inward || 0) * -s, 0, 1);
      if (ctx.point || H.point) dir = rotTo(dir, herDir(M, ctx.point || H.point), 70 * (H.wrist !== undefined ? H.wrist : 0.5));
    }
    const hint = fwd;
    const [x, y, z] = frameY(dir, hint);
    let Pm = frameM(x, y, z, ctx._slide ? v3.add(g, v3.mul(y, ctx._slide)) : g); ctx._slide = 0;
    if (S === "both" && H.floor === "touch") {          // slide through her hands so the head rests on the floor
      const low = lowestY(def, Pm), FL = JM().FLOOR, dy = FL - low;
      // ctx.slideAt: the plan's smoothed slide for this frame (raw per-frame slides jitter as the lowest corner of the
      // head changes, which made the broom wiggle in her hands); ctx.slideOut gets the raw one
      if (y[1] > 0.15) { let sl = clip(dy / y[1], (H.slide || [-10, 10])[0] * IN, (H.slide || [-10, 10])[1] * IN); if (ctx.slideOut) ctx.slideOut.v = sl; if (ctx.slideAt !== undefined) sl = ctx.slideAt; Pm = frameM(x, y, z, v3.add(g, v3.mul(y, sl))); }
    }
    return Pm;
  }
  // upright: level, turned with her body (tilt: degrees tipped toward you about her left-right axis)
  let p;
  if (S === "both") p = v3.add(v3.lerp(gripPt(M, "R"), gripPt(M, "L"), 0.5), offsetIn(M, null, H.offset));
  else p = v3.add(gripPt(M, S), offsetIn(M, S, H.offset));
  let y = v3.mul(up, -1), z = fwd;
  if (H.tilt) { const t = H.tilt * Math.PI / 180, c = Math.cos(t), s = Math.sin(t); const y2 = v3.norm(v3.add(v3.mul(y, c), v3.mul(z, -s))), z2 = v3.norm(v3.add(v3.mul(z, c), v3.mul(y, s))); y = y2; z = z2; }
  const x = v3.cross(y, z);
  return frameM(x, y, z, p);
}
function lowestY(def, Pm) {
  let lo = -1e9;
  const see = w => { if (w[1] > lo) lo = w[1]; };
  for (const pt of def.parts) {
    if (pt.shape === "box") { const [a, b, c] = pt.size.map(v => v / 2), at = pt.at; for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) see(mapp(Pm, (at[0] + sx * a) * IN, (at[1] + sy * b) * IN, (at[2] + sz * c) * IN)); continue; }
    if (pt.shape === "bowl") { see(mapp(Pm, pt.at[0] * IN, (pt.at[1] + pt.depth) * IN, pt.at[2] * IN)); continue; }
    if (pt.shape === "plume") { for (const b of built(def.id) || buildParts(def)) if (b.part === pt) { const e = mmul(Pm, b.Mp); for (const q of [0, b.len]) { const w = mapp(e, 0, q, 0); see([w[0], w[1] + (pt.r || 0.8) * IN * 0.5, w[2]]); } } continue; }
    const r = pt.shape === "ellipsoid" ? pt.size[1] : (pt.r2 !== undefined ? Math.max(pt.r, pt.r2) : pt.r || 0) * (pt.flat || 1);
    for (const q of [pt.from, pt.to, pt.at]) if (q) { const w = mapp(Pm, q[0] * IN, q[1] * IN, q[2] * IN); see([w[0], w[1] + r * IN * (pt.shape === "ball" || pt.shape === "ellipsoid" ? 1 : 0.3), w[2]]); }
  }
  return lo;
}
// a resting prop: at a place (motion.js place words), level, turned with her at that moment
function restPose(def, spec, M, start, s) {
  const J = JM(), g = J.parsePlace(spec, s || -1);
  const pt = g ? goal(g, M, start) : gripPt(M, "R");
  const fwd = herDir(M, [0, 0, 1]);
  let [x, y, z] = frameY([0, 1, 0], fwd);
  // def.rest.tilt: how it lies when set down (a book or a record lies flat: -90 = face up)
  if (def.rest && def.rest.tilt) { const t = def.rest.tilt * Math.PI / 180, c = Math.cos(t), sn = Math.sin(t); const y2 = v3.norm(v3.add(v3.mul(y, c), v3.mul(z, -sn))), z2 = v3.norm(v3.add(v3.mul(z, c), v3.mul(y, sn))); y = y2; z = z2; x = v3.cross(y, z); }
  // its bottom sits on the place (the lowest point of the prop is lifted to the place's height)
  // on the floor it sits right on it (the room's floor place is a little above, for hands)
  const at = /^floor/.test(String(spec)) ? [pt[0], J.FLOOR, pt[2]] : pt;
  const Pm = frameM(x, y, z, at), low = lowestY(def, Pm);
  return frameM(x, y, z, v3.add(at, [0, at[1] - low, 0]));
}
function goal(g, M, start) {
  // motion.js goalPoint, reached through parsePlace's output kinds
  const R3 = mdir;
  if (g.kind === "body" && g.bone === "thighs") { const a = mapp(M.thighR, CX - 4, g.p[1], g.p[2]), b = mapp(M.thighL, CX + 4, g.p[1], g.p[2]); return v3.add(v3.add(v3.lerp(a, b, 0.5), R3(M.root, g.p[0] - CX, 0, 0)), R3(M.root, g.off[0], g.off[1], g.off[2])); }
  if (g.kind === "body") return v3.add(mapp(M[g.bone], g.p[0], g.p[1], g.p[2]), R3(M.root, g.off[0], g.off[1], g.off[2]));
  if (g.kind === "root") return v3.add(mapp(M.root, g.p[0], g.p[1], g.p[2]), R3(M.root, g.off[0], g.off[1], g.off[2]));
  if (g.kind === "world") { const p = start ? mapp(start, g.p[0], g.p[1], g.p[2]) : g.p; return v3.add(p, R3(M.root, g.off[0], g.off[1], g.off[2])); }
  return g.p;
}

// ------------------------------------------------------------------ quaternions for smooth hand-offs
function m2q(Mx) {
  const m00 = Mx[0], m01 = Mx[1], m02 = Mx[2], m10 = Mx[4], m11 = Mx[5], m12 = Mx[6], m20 = Mx[8], m21 = Mx[9], m22 = Mx[10], tr = m00 + m11 + m22;
  let q;
  if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; q = [0.25 * s, (m21 - m12) / s, (m02 - m20) / s, (m10 - m01) / s]; }
  else if (m00 > m11 && m00 > m22) { const s = Math.sqrt(1 + m00 - m11 - m22) * 2; q = [(m21 - m12) / s, 0.25 * s, (m01 + m10) / s, (m02 + m20) / s]; }
  else if (m11 > m22) { const s = Math.sqrt(1 + m11 - m00 - m22) * 2; q = [(m02 - m20) / s, (m01 + m10) / s, 0.25 * s, (m12 + m21) / s]; }
  else { const s = Math.sqrt(1 + m22 - m00 - m11) * 2; q = [(m10 - m01) / s, (m02 + m20) / s, (m12 + m21) / s, 0.25 * s]; }
  return q;
}
function q2m(q, p) {
  const [w, x, y, z] = q;
  return [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y), p[0], 2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x), p[1], 2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y), p[2]];
}
function blendM(A, B, t) {
  let qa = m2q(A), qb = m2q(B); let d = qa[0] * qb[0] + qa[1] * qb[1] + qa[2] * qb[2] + qa[3] * qb[3];
  if (d < 0) { qb = qb.map(v => -v); d = -d; }
  let q;
  if (d > 0.9995) q = qa.map((v, i) => v + (qb[i] - v) * t);
  else { const th = Math.acos(d), s = Math.sin(th); q = qa.map((v, i) => (v * Math.sin((1 - t) * th) + qb[i] * Math.sin(t * th)) / s); }
  const l = Math.hypot(...q); q = q.map(v => v / l);
  return q2m(q, [A[3] + (B[3] - A[3]) * t, A[7] + (B[7] - A[7]) * t, A[11] + (B[11] - A[11]) * t]);
}
const ease = u => u * u * (3 - 2 * u);
const GRAB = 0.6, IDENT = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];

// ------------------------------------------------------------------ a move's props over time
// move.props = [{ id, steps: [{ t, hold: "right"|"left"|"both" } | { t, at: "<place>" } | { t, drop: true } | { t, hide: true }] }]
// id "$item" = whatever she's holding (Baker opts.item). A prop without steps is held in the move's default hand.
// "drop": she lets go and it stays where it is (set down on the counter). "at": it rests at a place.
const BLEND = 0.25;
function timeline(move, item) {
  if (move && move.props && item) move = fitMove(move, item);
  const list = (move && move.props) || [];
  return list.map(e => {
    const id = e.id === "$item" ? item : e.id;
    if (!id || !BY_ID[id] && !(root.JuneProps.mine && root.JuneProps.mine[id])) return null;
    const steps = (e.steps || [{ t: 0, hold: e.hold || "right" }]).slice().sort((a, b) => a.t - b.t);
    return { id, steps, key: e.key || id, aim: e.aim || null };
  }).filter(Boolean);
}
const HANDS = { right: "R", left: "L", both: "both" };
// poses for every frame: Baker frames -> [{ id, M (world 3x4) | null }] per frame
function plan(move, frames, Ms, opt) {
  opt = opt || {};
  // opt.yaw: the preview's Turn slider spins her whole body about her root. Props are planned in her unturned frame
  // (room places like the stove sit where they should) and then turned with her, frame by frame
  const TL = timeline(move, opt.item), fps = opt.fps || 20, start = JB.fk({}).root;
  let Tf = null;
  if (opt.yaw) {
    // she turns about the vertical line through her root's local point (CX, 0, 0)
    const R = JB.fk({ root: { yaw: opt.yaw } }).root;
    Tf = Ms.map(M => { const p = mapp(M.root, CX, 0, 0), T = R.slice(); const q = mdir(R, p[0], p[1], p[2]); T[3] = p[0] - q[0]; T[7] = p[1] - q[1]; T[11] = p[2] - q[2]; return T; });
    Ms = Ms.map((M, i) => { const Ti = minv(Tf[i]), o = {}; for (const k in M) o[k] = Array.isArray(M[k]) && M[k].length === 12 ? mmul(Ti, M[k]) : M[k]; return o; });
  }
  const out = frames.map(() => []);
  // pass order: props other props aim at (a spoon aims at the bowl) go first
  const aims = tl => !!(tl.aim || ((BY_ID[tl.id] || {}).hold || {}).aim);
  const order = TL.slice().sort((a, b) => aims(a) - aims(b));
  const anchors = frames.map(() => ({}));
  for (const tl of order) {
    const def = BY_ID[tl.id] || root.JuneProps.mine[tl.id];
    let prevState = null, from = null, fromT = 0, last = null, frozen = null, grab = null, prevKind = null;
    const stepAt = t => { let st = null; for (const s of tl.steps) if (s.t <= t + 1e-6) st = s; return st; };
    // a prop slid through both hands to touch the floor (broom): the slide is planned over the whole move and smoothed
    const SL = slidePlan(def, tl, frames, Ms, fps, stepAt, move.loop);
    for (let i = 0; i < frames.length; i++) {
      const t = frames[i].t !== undefined ? frames[i].t : i / fps, M = Ms[i];
      let st = null; for (const s of tl.steps) if (s.t <= t + 1e-6) st = s;
      if (!st) { out[i].push({ id: tl.id, M: null }); continue; }
      const sk = JSON.stringify(st);
      if (sk !== prevState) { from = last; fromT = t; grab = st.hold && prevKind === "rest" && last ? "new" : null; prevState = sk; prevKind = st.hold ? "hold" : st.hide ? "hide" : "rest"; frozen = null; }
      let Pm = null;
      if (st.hide) Pm = null;
      else if (st.hold) Pm = heldPose(def, HANDS[st.hold], M, { anchors: anchors[i], aim: tl.aim, slideAt: SL ? SL[i] : undefined, point: st.point });
      // picking something up (round 1b): her hand closes on it where it lies, and from then on it moves with her hand
      // (fixed to the hand, so it never drifts toward it); over GRAB seconds it settles into her usual grip
      if (Pm && grab) {
        if (grab === "new") grab = mmul(minv(Pm), last);
        const u = (t - fromT) / GRAB;
        if (u < 1) { Pm = mmul(Pm, blendM(grab, IDENT, ease(u))); from = null; } else grab = null;
      }
      else if (st.at) {
        // a room place is read with her body as it is when her hand comes to take the thing (the next hold step), so the
        // hand's goal (the same place words) and where the thing lies agree even though she has knelt or leant by then
        let Mr = M; const nx = tl.steps.find(s2 => s2.t > st.t && s2.hold);
        if (nx && !/^(lap|thigh|knee)/.test(st.at)) { const k = frames.findIndex(f => (f.t !== undefined ? f.t : 0) >= nx.t - 1e-6); if (k >= 0) Mr = Ms[k]; }
        if (!frozen || /^(lap|thigh|knee)/.test(st.at)) frozen = restPose(def, st.at, Mr, start, st.side === "left" ? 1 : -1); Pm = frozen;
      }
      else if (st.drop) { if (!frozen) frozen = last; Pm = frozen; }
      if (st.hold && st.blend && t - fromT < st.blend) {          // a step can turn the thing in her hand (point, over blend seconds): both ends of the turn go along with her hand, so it never leaves it
        const p = tl.steps[tl.steps.indexOf(st) - 1]; if (p && p.hold === st.hold) Pm = blendM(heldPose(def, HANDS[p.hold], M, { anchors: anchors[i], aim: tl.aim, point: p.point }), Pm, ease((t - fromT) / st.blend)); from = null;
      }
      if (Pm && from && t - fromT < BLEND && !st.snap) Pm = blendM(from, Pm, ease((t - fromT) / BLEND));
      if (Pm) { last = Pm; const a = def.anchor || [0, 0, 0]; anchors[i][tl.id] = mapp(Pm, a[0] * IN, a[1] * IN, a[2] * IN); }
      out[i].push({ id: tl.id, M: Pm });
    }
  }
  for (const id of opt.wear || []) { const W = WORN[id]; if (W) for (let i = 0; i < frames.length; i++) if (Ms[i][W.bone]) out[i].push({ id, M: mmul(Ms[i][W.bone], W.rest) }); }
  if (Tf) out.forEach((list, i) => { for (const e of list) if (e.M) e.M = mmul(Tf[i], e.M); });
  return out;
}

// raw slide per frame, then a gaussian over time (wraps on loops); where the smoothed slide would push the head
// into the floor by more than 0.3 px it gives way to the raw one (and the blend is smoothed again)
function slidePlan(def, tl, frames, Ms, fps, stepAt, loop) {
  const H = def.hold2 || def.hold || {};
  if (H.style !== "fist" || H.floor !== "touch") return null;
  const n = frames.length, raw = new Array(n).fill(null);
  for (let i = 0; i < n; i++) {
    const t = frames[i].t !== undefined ? frames[i].t : i / fps, st = stepAt(t);
    if (!st || HANDS[st.hold] !== "both") continue;
    const o = {}; heldPose(def, "both", Ms[i], { slideOut: o }); if (o.v !== undefined) raw[i] = o.v;
  }
  if (raw.every(v => v === null)) return null;
  const smooth = (a, sg) => a.map((v, i) => { if (v === null) return null; let s = 0, w = 0;
    for (let d = -Math.ceil(sg * 2.5); d <= Math.ceil(sg * 2.5); d++) { let j = i + d; if (loop) j = (j + n) % n; if (j < 0 || j >= n || a[j] === null) continue; const k = Math.exp(-d * d / (2 * sg * sg)); s += a[j] * k; w += k; }
    return s / w; });
  let sm = smooth(raw, 4);
  sm = sm.map((v, i) => v === null ? null : Math.min(v, raw[i] + 0.3));
  return smooth(sm, 1.5).map((v, i) => v === null ? undefined : Math.min(v, raw[i] + 0.5));
}

// forms + compositor for one frame: [{ id, M }]
function frameProps(list) {
  const forms = [];
  for (const { id, M } of list) {
    if (!M) continue;
    for (const p of built(id) || []) forms.push({ name: p.name, mat: p.mat, shape: p.shape, M: mmul(M, p.Mp), tex: p.tex, line: p.line, part: p.part, lies: !!(p.part && p.part.lies) });
  }
  if (!forms.length) return null;
  return { forms, composite: ctx => composite(ctx, forms) };
}
// the props on their own canvas: lit like her body (same light, ambient, gamma), snapped to their ramps,
// patterned, then laid over her finished picture wherever they are nearer than her (or her outline)
const ARM_PART = /arm|hand|sleeve|cuff|glove/i;
function composite(ctx, forms) {
  const { cv, img, NAME, w, h, n, ox, oy } = ctx;
  const pc = { w, h, owner: new Int16Array(n).fill(-1), z: new Float64Array(n), lx: new Float64Array(n), ly: new Float64Array(n),
    side: new Int8Array(n), nx: new Float64Array(n), ny: new Float64Array(n), nz: new Float64Array(n) };
  forms.forEach((f, j) => JB.rasterForm(pc, f, f.M, f.M, ox, oy, () => 0, { idx: j }));
  const L = JB.LIGHT, col = new Array(n).fill(null), tone = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const k = pc.owner[i]; if (k < 0) continue;
    const f = forms[k], R = RAMPS[f.mat], nr = R.length;
    const lam = clip(pc.nx[i] * L[0] + pc.ny[i] * L[1] + pc.nz[i] * L[2], 0, 1), t = Math.pow(clip(0.10 + 0.9 * lam, 0, 1), 1.25);
    let tn = clip(Math.round(1 + t * (nr - 2)), 1, nr - 1), RR = R;
    if (f.tex && TEX[f.tex]) {
      const d = TEX[f.tex](pc.lx[i], pc.ly[i], f.part || {});
      if (Array.isArray(d)) { RR = RAMPS[d[0]]; tn = clip(Math.round(tn * (RR.length - 1) / (nr - 1)) + d[1], 1, RR.length - 1); }
      else if (d) tn = clip(tn + d, 1, nr - 1);
    }
    tone[i] = tn; col[i] = RR[tn];
  }
  // her depth at each pixel; her outline pixels count as her (at the depth of the body pixel beside them)
  const bz = new Float64Array(n).fill(-Infinity);
  for (let i = 0; i < n; i++) if (cv.owner[i] >= 0) bz[i] = cv.z[i];
  for (let i = 0; i < n; i++) {
    if (cv.owner[i] >= 0 || !img[i]) continue;
    const x = i % w, y = (i - x) / w;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue; const j = yy * w + xx; if (cv.owner[j] >= 0 && cv.z[j] > bz[i]) bz[i] = cv.z[j]; }
  }
  const front = new Uint8Array(n);
  for (let i = 0; i < n; i++) if (pc.owner[i] >= 0 && (forms[pc.owner[i]].lies || pc.z[i] >= bz[i] - 0.25)) front[i] = 1;
  // cloth lying on a table she works at: over her dress and lap, always under her arms (they rest on top of it)
  if (forms.some(f => f.lies)) for (let i = 0; i < n; i++) {
    if (!front[i] || !forms[pc.owner[i]].lies) continue;
    if (cv.owner[i] >= 0) { if (ARM_PART.test(NAME[i] || "")) front[i] = 0; continue; }
    if (!img[i]) continue;
    const x = i % w; if ((x > 0 && ARM_PART.test(NAME[i - 1] || "")) || (x < w - 1 && ARM_PART.test(NAME[i + 1] || "")) || ARM_PART.test(NAME[i - w] || "") || ARM_PART.test(NAME[i + w] || "")) front[i] = 0;
  }
  // edge lines on the prop: next to another part at a different depth, next to her where she is nearer
  // (her fist over the handle) or where the prop passes in front of her
  const line = new Uint8Array(n), outside = [];
  for (let i = 0; i < n; i++) {
    if (!front[i]) continue;
    const f = forms[pc.owner[i]];
    const x = i % w, y = (i - x) / w;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
      const j = yy * w + xx;
      if (front[j]) { if (f.line !== false && pc.owner[j] !== pc.owner[i] && forms[pc.owner[j]].name !== f.name && pc.z[i] - pc.z[j] > 1.2) { line[i] = 1; break; } continue; }
      if (img[j] && bz[j] > -Infinity) { if (f.line !== false && Math.abs(pc.z[i] - bz[j]) > 1.0) { line[i] = 1; break; } continue; }
      if (!img[j]) outside.push([j, i]);
    }
  }
  for (let i = 0; i < n; i++) if (front[i]) { const f = forms[pc.owner[i]]; img[i] = line[i] ? (LINES[f.mat] || RAMPS[f.mat][0]) : col[i]; NAME[i] = f.name; }
  // the prop's own outline on the empty background, like hers
  for (const [j, i] of outside) if (!img[j]) img[j] = LINES[forms[pc.owner[i]].mat] || "#2a1a20";
}

// ------------------------------------------------------------------ checks
// 1. through her body: each prop part as a capsule/sphere vs her body capsules (not the hand(s) holding it)
function partCaps(def, Pm) {
  const caps = [];
  for (const pt of def.parts) {
    if (pt.from) { caps.push([mapp(Pm, ...P(pt.from)), mapp(Pm, ...P(pt.to)), Math.max(pt.r || 0.25, pt.r2 || 0) * IN * (pt.flat || 1) * 0.8, pt.name]); continue; }
    if (!pt.at) continue;
    const R = pt.rot ? rotDeg(pt.rot[0], pt.rot[1], pt.rot[2]) : [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
    const T = mmul(Pm, mmul([1, 0, 0, pt.at[0] * IN, 0, 1, 0, pt.at[1] * IN, 0, 0, 1, pt.at[2] * IN], R)), L = q => mapp(T, q[0] * IN, q[1] * IN, q[2] * IN);
    if (pt.shape === "box" || pt.shape === "disc") {
      // round 1c: flat things (a record sleeve, a book, a tray) were one tiny ball at their middle, so a hand could pass
      // through them unseen. Now: strips across the two widest sides, each as thick as the thinnest side.
      const disc = pt.shape === "disc", s = disc ? [pt.r * 2, pt.thick || 0.2, pt.r * 2] : pt.size;
      const ax = [0, 1, 2].sort((a, b) => s[a] - s[b]), k = ax[0], v = ax[1], u = ax[2], rr = Math.max(s[k] / 2, 0.15);
      const tp = pt.taper === undefined ? 1 : pt.taper, nv = Math.max(1, Math.ceil(s[v] / 1.0));
      for (let j = 0; j < nv; j++) {
        const vv = -s[v] / 2 + s[v] * (j + 0.5) / nv;
        let hu = disc ? Math.sqrt(Math.max(0, (s[u] / 2) ** 2 - vv * vv)) : s[u] / 2; hu = Math.max(0, hu - rr);
        const ends = [-hu, hu].map(uu => { const q = [0, 0, 0]; q[u] = uu; q[v] = vv;
          if (!disc && tp !== 1) q[0] *= 1 + (tp - 1) * (q[1] / s[1] + 0.5); return q; });   // a tapered block narrows toward its top
        caps.push([L(ends[0]), L(ends[1]), rr * IN, pt.name]);
      }
    } else if (pt.shape === "ring") {
      const N = 12; for (let i = 0; i < N; i++) { const a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2;
        caps.push([L([Math.cos(a0) * pt.r, 0, Math.sin(a0) * pt.r]), L([Math.cos(a1) * pt.r, 0, Math.sin(a1) * pt.r]), (pt.thick || 0.2) * IN, pt.name]); }
    } else {
      const r = (pt.r || (pt.size ? Math.min(...pt.size) : 1)) * IN * 0.8; caps.push([L([0, 0, 0]), L([0, 0, 0]), r, pt.name]);
    }
  }
  return caps;
}
function bodyHits(def, Pm, M, holders, freeOk) {
  const { COLLIDERS, segDist } = JB._m, hits = [];
  // the hand holding a prop (and its forearm) may touch it; a free hand may not go through it (round 1b),
  // unless freeOk (she's reaching for it or just letting go, or it's a resting thing she works on)
  const skip = new Set(); for (const S of holders) { skip.add("hand" + S); skip.add("forearm" + S); }
  if (freeOk) { skip.add("handR"); skip.add("handL"); }
  if (freeOk === "near") { skip.add("forearmR"); skip.add("forearmL"); }   // setting it down / taking it: her wrists touch it too
  for (const [b, a, c, r, id] of COLLIDERS) {
    if (skip.has(b)) continue;
    const A = mapp(M[b], a[0], a[1], a[2]), C = mapp(M[b], c[0], c[1], c[2]);
    for (const [p, q, rr, nm] of partCaps(def, Pm)) { const pen = r + rr - segDist(A, C, p, q); if (pen > (b === "head" ? 2.0 : 1.0)) hits.push({ part: nm, body: id || b, depth: +pen.toFixed(1) }); }
  }
  return hits;
}
const PART_WORD = { upperarmR: "right upper arm", upperarmL: "left upper arm", forearmR: "right forearm", forearmL: "left forearm", handR: "right hand", handL: "left hand",
  thighR: "right thigh", thighL: "left thigh", shinR: "right shin", shinL: "left shin", footR: "right foot", footL: "left foot", chest: "chest", pelvis: "hips", head: "head", bustR: "bust", bustL: "bust" };
// a whole move: through her body, through the floor, out of the picture
function checkMove(move, frames, Ms, opt) {
  const poses = plan(move, frames, Ms, opt), issues = [], FL = JM().FLOOR, fps = (opt && opt.fps) || 20;
  const TL = timeline(move, opt && opt.item);
  const seen = {};
  poses.forEach((list, i) => {
    const t = frames[i].t !== undefined ? frames[i].t : i / fps;
    for (const { id, M: Pm } of list) {
      if (!Pm) continue;
      const def = BY_ID[id] || root.JuneProps.mine[id], tl = TL.find(x => x.id === id);
      let st = null; for (const s of tl.steps) if (s.t <= t + 1e-6) st = s;
      const holders = st && st.hold ? (st.hold === "both" ? ["R", "L"] : [HANDS[st.hold]]) : [];
      // free hands: fine within 0.35 s of picking it up or letting go, and on props she works on where they stand
      // (a pan on the stove she stirs, a yarn ball by her knitting) or that another prop aims at
      const near = tl.steps.some(s2 => Math.abs(s2.t - t) < 0.35 && s2.t > 0), aimed = TL.some(x => x.aim === id || ((BY_ID[x.id] || {}).hold || {}).aim === id) || (def.hold || {}).aim === "other_hand";
      const freeOk = near || def.wrists ? "near" : aimed || (st && st.at && !/^floor/.test(st.at));
      // a resting prop in her lap is allowed to touch her thighs
      const hits = bodyHits(def, Pm, Ms[i], holders, freeOk).filter(h => !(st && st.at && /^(lap|thigh|knee)/.test(st.at) && /^(thigh|pelvis)/.test(h.body)));
      for (const hh of hits) { const k = id + hh.body; if (!seen[k]) { seen[k] = 1; issues.push({ t: +t.toFixed(2), text: `the ${def.label.toLowerCase()} (${hh.part}) goes ${hh.depth} px into her ${PART_WORD[hh.body] || hh.body} at ${t.toFixed(2)} s` }); } }
      const low = lowestY(def, Pm); if (low > FL + 1.5 && !seen[id + "floor"]) { seen[id + "floor"] = 1; issues.push({ t: +t.toFixed(2), text: `the ${def.label.toLowerCase()} sinks ${(low - FL).toFixed(1)} px into the floor at ${t.toFixed(2)} s` }); }
    }
  });
  return { ok: issues.length === 0, issues, text: issues.length ? issues.map(x => x.text).join("; ") : "props: all checks passed" };
}
// 2. a new prop's form (phase 7 round 2 uses this for the ones she makes up)
const PERIOD_WORDS = /\b(smart ?phone|cell ?phone|mobile|laptop|computer|tablet|ipad|iphone|screen|digital|led|usb|plastic bottle|microwave|vape|e-?cig|headphones|earbuds|remote control|credit card|selfie)\b/i;
function checkForm(def) {
  const issues = [];
  if (!def || !Array.isArray(def.parts) || !def.parts.length) return { ok: false, issues: ["it has no parts"] };
  if (def.parts.length > 12) issues.push("too many parts (12 at most)");
  if (PERIOD_WORDS.test([def.label, def.id, def.size, def.kind].join(" "))) issues.push("it doesn't belong in a 1956 home");
  let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const pt of def.parts) {
    if (SHAPES.indexOf(pt.shape) < 0) issues.push(`unknown shape "${pt.shape}"`);
    if (!matOf(pt.mat)) issues.push(`"${pt.mat}" isn't one of her materials`);
    if (pt.fill && !matOf(pt.fill)) issues.push(`"${pt.fill}" isn't one of her materials`);
    const r = Math.max(pt.r || 0, pt.r2 || 0), sz = pt.size ? pt.size.map(v => v / 2) : pt.shape === "disc" ? [pt.r, (pt.thick || 0.2) / 2, pt.r] : pt.shape === "plume" ? [(pt.length || 6) * 0.6, (pt.length || 6), (pt.length || 6) * 0.6] : [r, r, r];
    if (pt.shape === "plume" && (pt.count || 12) > 24) issues.push("a plume has 24 strands at most");
    for (const q of [pt.from, pt.to, pt.at]) if (q) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], q[k] - sz[k]); hi[k] = Math.max(hi[k], q[k] + sz[k]); }
  }
  const ext = hi.map((v, k) => v - lo[k]), biggest = Math.max(...ext);
  // she's 61 in tall; something she carries about in one hand stays under 30 in, two hands 60 in (a broom)
  const lim = def.hold && def.hold.both ? 60 : 30;
  if (biggest > lim) issues.push(`it's ${biggest.toFixed(0)} in across, too big for her to hold (${lim} in at most)`);
  if (biggest < 0.8) issues.push("it's too small to see");
  return { ok: issues.length === 0, issues, size: ext.map(v => +v.toFixed(1)) };
}

root.JuneProps = { tipOf: (M, p) => mapp(M, p[0] * IN, p[1] * IN, p[2] * IN), composite, CATALOG, BY_ID, WORN, MATERIALS, PR, TEX, SHAPES, mine: {}, built, buildParts, plan, frameProps, checkMove, checkForm, heldPose, gripPt, timeline, fitMove, fitInfo, fitHold, _: { blendM, frameY, Box, lowestY, bodyHits, BUILT } };
})(typeof window !== "undefined" ? window : globalThis);
