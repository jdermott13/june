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
  pr_feather: ["#38302c", "#564c46", "#786c64", "#9a8e84", "#bcb2a8", "#dcd4cc"],
  pr_red:     ["#480c14", "#701a24", "#982834", "#be3a44", "#dc5c64", "#ee8a8e"],
  pr_pink:    ["#6a2840", "#94405c", "#bc5e7c", "#da82a0", "#eeaac2", "#f8cede"],
  pr_leaf:    ["#1c3216", "#2c4c22", "#406832", "#588644", "#78a45e"],
  pr_tissue:  ["#686460", "#98928c", "#c2bcb4", "#e0dbd2", "#f5f2ea"],
  pr_wrap:    ["#34483a", "#527060", "#76967e", "#9cbaa2", "#c2dac6"],
  pr_gold:    ["#463210", "#74561a", "#a07e2c", "#c6a444", "#e4c66a", "#f6e2a2"],
  pr_glass:   ["#583848", "#865e6e", "#b08898", "#d4b0bc", "#eed4dc", "#fbecf0"],
  pr_vinyl:   ["#08080a", "#141418", "#22222a", "#34343e", "#4c4c58"],
  pr_sleeve:  ["#103840", "#1c565e", "#2a767e", "#44969c", "#68b4b8", "#98d0d0"],
  pr_navy:    ["#121830", "#1e284a", "#303c66", "#465486", "#6474a4"],
  pr_yarn:    ["#283850", "#3c5272", "#567092", "#7692b2", "#9ab4ce", "#c2d6e6"],
  pr_linen:   ["#787060", "#a69c88", "#ccc4ae", "#e6e0ce", "#f6f2e6"],
  pr_dish:    ["#2a4660", "#3e6080", "#5a80a0", "#7ea0bc", "#a6c0d6", "#cadcea"],
};
const PR_LINES = {};
for (const k in PR) PR_LINES[k] = k === "pr_vinyl" ? "#000000" : k === "pr_coffee" ? "#0a0604" : shade(PR[k][0], 0.6);
function shade(c, k) { const v = [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * k)); return "#" + v.map(x => x.toString(16).padStart(2, "0")).join(""); }
JB.addRamps(PR, PR_LINES);
// plain-word names she (and the prop form) can use for a ramp
const MATERIALS = { wood: "pr_wood", dark_wood: "pr_wood_dk", straw: "pr_straw", cream_china: "pr_cream", jadeite: "pr_jade", batter: "pr_batter",
  coffee: "pr_coffee", aluminium: "pr_alu", feathers: "pr_feather", red: "pr_red", pink: "pr_pink", leaves: "pr_leaf", tissue_paper: "pr_tissue", florist_paper: "pr_wrap",
  gold: "pr_gold", pink_glass: "pr_glass", vinyl: "pr_vinyl", teal_card: "pr_sleeve", navy_cloth: "pr_navy", blue_yarn: "pr_yarn", linen: "pr_linen", blue_cotton: "pr_dish" };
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
const SHAPES = ["rod", "cone", "ball", "ellipsoid", "disc", "bowl", "box", "ring"];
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
  yarn: (x, y) => ((Math.floor(x * 0.7 - y * 0.7 + 40) % 2) ? -1 : 0),
  gingham: (x, y) => { const a = Math.floor(x / 1.6 + 40) % 2, b = Math.floor(y / 1.6 + 40) % 2; return a && b ? -2 : a || b ? -1 : 0; },
  ribbon: (x, y) => (Math.abs(x) < 1.0 || Math.abs(y) < 1.0 ? ["pr_gold", 0] : 0),
  label: (x, y) => (Math.hypot(x, y) < 2.4 ? ["pr_red", 0] : Math.hypot(x, y) < 0.7 ? -3 : (Math.floor(Math.hypot(x, y) * 1.3) % 2 ? -1 : 0)),
  grooves: (x, y) => (Math.floor(Math.hypot(x, y) * 1.4) % 2 ? -1 : 0),
  sleeve_art: (x, y) => (Math.hypot(x - 2, y + 2) < 6 && Math.hypot(x - 2, y + 2) > 4.6 ? ["pr_gold", 0] : y > 9 && Math.abs(x) < 9 ? -1 : 0),
  title: (x, y) => (Math.abs(y + 3) < 1.1 && Math.abs(x) < 5 ? ["pr_gold", 0] : 0),
  pages: (x, y) => (Math.floor(y + 40) % 2 ? -1 : 0),
  stitch: (x, y) => { const d = Math.hypot(x, y); return d < 5 && ((Math.floor(x + 40) * 3 + Math.floor(y + 40) * 5) % 7 === 0) ? ["pr_red", 0] : d < 5 && ((Math.floor(x + 40) * 5 + Math.floor(y + 40)) % 11 === 0) ? ["pr_leaf", 1] : 0; },
  petals: (x, y) => ((Math.floor(x * 1.3 + 40) + Math.floor(y * 1.3 + 40)) % 3 === 0 ? -1 : 0),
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
    parts: [{ name: "handle", shape: "rod", from: [0, -1.5, 0], to: [0, 9, 0], r: 0.35, mat: "dark_wood" },
      { name: "feathers", shape: "ellipsoid", at: [0, 14, 0], size: [2.6, 5.2, 2.2], mat: "feathers", tex: "feathers" }],
    uses: ["dust"] },
  { id: "mixing_bowl", label: "Mixing bowl (jadeite)", kind: "kitchen", size: "8 in across", weight: "heavy when full", home: "kitchen counter",
    hold: { style: "upright", offset: { in: 3.4, down: 0.6, forward: 0.6 } },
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
  { id: "embroidery_hoop", label: "Embroidery hoop", kind: "sewing", size: "8 in across", weight: "light", home: "sewing basket",
    hold: { style: "upright", offset: { in: 3.2, up: 0.8, forward: 0.6 }, tilt: 55 },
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
    uses: ["flowers", "hand_over", "show_item", "hold_item", "hold_item_both"] },
  { id: "chocolate_box", label: "Box of chocolates", kind: "gift", size: "10 x 6 x 1.5 in", weight: "light", home: "the coffee table",
    hold: { style: "upright", both: true, offset: { up: 0.4, forward: 0.8 } },
    hold1: { style: "upright", offset: { in: 3.6, up: 0.6, forward: 1.0 } }, rest: { tilt: -12 },
    parts: [{ name: "box", shape: "box", at: [0, 0, 0], size: [9.5, 6, 1.5], rot: [60, 0, 0], mat: "red", tex: "ribbon" }],
    uses: ["chocolates", "hand_over", "show_item", "hold_item", "hold_item_both", "put_down", "pick_up"] },
  { id: "coffee_cup", label: "Cup of coffee on a saucer", kind: "kitchen", size: "cup 3 in, saucer 5.5 in", weight: "light, careful", home: "kitchen cupboard",
    hold: { style: "upright", offset: { up: 1.8, forward: 0.3, in: 0.6 } },
    hold2: { style: "upright", both: true, offset: { up: 1.8, forward: 0.6 } },
    anchor: [0, -1.3, 0],
    parts: [{ name: "saucer", shape: "disc", at: [0, 0, 0], r: 2.7, thick: 0.3, mat: "cream_china" },
      { name: "cup", shape: "bowl", at: [0, -2.6, 0], r: 1.5, depth: 2.5, mat: "cream_china", fill: "coffee", fillDown: 0.35 },
      { name: "cup_handle", shape: "ring", at: [1.75, -1.6, 0], r: 0.55, thick: 0.14, rot: [90, 0, 0], mat: "cream_china" }],
    uses: ["hand_over", "show_item", "hold_item", "hold_item_both", "put_down", "pick_up"] },
  { id: "record", label: "Long-playing record (in its sleeve)", kind: "gift", size: "12.4 in square", weight: "light", home: "by the radio", rest: { tilt: -72 },
    hold: { style: "upright", offset: { in: 5.9, up: 0.5, forward: 0.8 } },
    hold2: { style: "upright", both: true, offset: { up: 3, forward: 1 } },
    parts: [{ name: "sleeve", shape: "box", at: [0, 0, 0], size: [12.4, 12.4, 0.2], mat: "teal_card", tex: "sleeve_art" }],
    uses: ["hand_over", "show_item", "hold_item", "put_down", "pick_up"] },
  { id: "perfume", label: "Bottle of perfume", kind: "gift", size: "3 in tall", weight: "light", home: "her dresser",
    hold: { style: "upright", offset: { up: 2.2, forward: 0.6, in: 0.3 } },
    hold2: { style: "upright", both: true, offset: { up: 2.2, forward: 0.8 } },
    parts: [{ name: "bottle", shape: "ellipsoid", at: [0, 0, 0], size: [1.15, 1.1, 0.75], mat: "pink_glass" },
      { name: "neck", shape: "rod", from: [0, -1.0, 0], to: [0, -1.5, 0], r: 0.3, mat: "gold" },
      { name: "stopper", shape: "ball", at: [0, -1.9, 0], r: 0.45, mat: "gold" }],
    uses: ["hand_over", "show_item", "hold_item", "hold_item_both", "put_down", "pick_up"] },
  { id: "book", label: "Book", kind: "leisure", size: "8 x 5.5 x 1 in", weight: "light", home: "the living-room shelf", rest: { tilt: -72 },
    hold: { style: "upright", offset: { in: 2.4, up: 0.8, forward: 0.8 } },
    hold2: { style: "upright", both: true, offset: { up: 1.5, forward: 1 }, tilt: 20 },
    parts: [{ name: "cover", shape: "box", at: [0, 0, 0], size: [5.6, 8, 1.0], mat: "navy_cloth", tex: "title" },
      { name: "pages", shape: "box", at: [0.25, 0, 0], size: [5.3, 7.6, 0.8], mat: "cream_china", tex: "pages" }],
    uses: ["hand_over", "show_item", "hold_item", "hold_item_both", "put_down", "pick_up"] },
];
const BY_ID = {}; for (const d of CATALOG) BY_ID[d.id] = d;
const BUILT = {};
function built(id) { const d = BY_ID[id] || (root.JuneProps && root.JuneProps.mine && root.JuneProps.mine[id]); if (!d) return null; if (!BUILT[id]) BUILT[id] = buildParts(d); return BUILT[id]; }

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
  const H = (S === "both" ? def.hold2 : def.hold1) || def.hold || { style: "upright" }, fwd = herDir(M, [0, 0, 1]), up = herDir(M, [0, -1, 0]);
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
      if (H.point) dir = rotTo(dir, herDir(M, H.point), 70 * (H.wrist !== undefined ? H.wrist : 0.5));
    }
    const hint = fwd;
    const [x, y, z] = frameY(dir, hint);
    let Pm = frameM(x, y, z, ctx._slide ? v3.add(g, v3.mul(y, ctx._slide)) : g); ctx._slide = 0;
    if (S === "both" && H.floor === "touch") {          // slide through her hands so the head rests on the floor
      const low = lowestY(def, Pm), FL = JM().FLOOR, dy = FL - low;
      if (y[1] > 0.15) { const sl = clip(dy / y[1], (H.slide || [-10, 10])[0] * IN, (H.slide || [-10, 10])[1] * IN); Pm = frameM(x, y, z, v3.add(g, v3.mul(y, sl))); }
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

// ------------------------------------------------------------------ a move's props over time
// move.props = [{ id, steps: [{ t, hold: "right"|"left"|"both" } | { t, at: "<place>" } | { t, drop: true } | { t, hide: true }] }]
// id "$item" = whatever she's holding (Baker opts.item). A prop without steps is held in the move's default hand.
// "drop": she lets go and it stays where it is (set down on the counter). "at": it rests at a place.
const BLEND = 0.25;
function timeline(move, item) {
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
  const TL = timeline(move, opt.item), fps = opt.fps || 20, start = JB.fk({}).root;
  const out = frames.map(() => []);
  // pass order: props other props aim at (a spoon aims at the bowl) go first
  const aims = tl => !!(tl.aim || ((BY_ID[tl.id] || {}).hold || {}).aim);
  const order = TL.slice().sort((a, b) => aims(a) - aims(b));
  const anchors = frames.map(() => ({}));
  for (const tl of order) {
    const def = BY_ID[tl.id] || root.JuneProps.mine[tl.id];
    let prevState = null, from = null, fromT = 0, last = null, frozen = null;
    for (let i = 0; i < frames.length; i++) {
      const t = frames[i].t !== undefined ? frames[i].t : i / fps, M = Ms[i];
      let st = null; for (const s of tl.steps) if (s.t <= t + 1e-6) st = s;
      if (!st) { out[i].push({ id: tl.id, M: null }); continue; }
      const sk = JSON.stringify(st);
      if (sk !== prevState) { from = last; fromT = t; prevState = sk; frozen = null; }
      let Pm = null;
      if (st.hide) Pm = null;
      else if (st.hold) Pm = heldPose(def, HANDS[st.hold], M, { anchors: anchors[i], aim: tl.aim });
      else if (st.at) { if (!frozen || /^(lap|thigh|knee)/.test(st.at)) frozen = restPose(def, st.at, M, start, st.side === "left" ? 1 : -1); Pm = frozen; }
      else if (st.drop) { if (!frozen) frozen = last; Pm = frozen; }
      if (Pm && from && t - fromT < BLEND && !st.snap) Pm = blendM(from, Pm, ease((t - fromT) / BLEND));
      if (Pm) { last = Pm; const a = def.anchor || [0, 0, 0]; anchors[i][tl.id] = mapp(Pm, a[0] * IN, a[1] * IN, a[2] * IN); }
      out[i].push({ id: tl.id, M: Pm });
    }
  }
  return out;
}

// forms + paint for one frame: [{ id, M }]
function frameProps(list) {
  const forms = [];
  for (const { id, M } of list) {
    if (!M) continue;
    for (const p of built(id) || []) forms.push({ name: p.name, mat: p.mat, shape: p.shape, M: mmul(M, p.Mp), tex: p.tex, line: p.line, part: p.part });
  }
  if (!forms.length) return null;
  return { forms, paint: ctx => paint(ctx, forms) };
}
function paint(ctx, forms) {
  const { cv, img, tone, mat, NAME, w, h, n, ox, oy, parts } = ctx;
  const byName = {}; for (const f of forms) byName[f.name] = f;
  const isProp = i => NAME[i] && NAME[i].startsWith("prop:");
  // surface patterns: cv.lx/ly of a prop pixel are its part's own coordinates
  for (let i = 0; i < n; i++) {
    if (!isProp(i)) continue;
    const f = parts[cv.owner[i]]; if (!f || !f.tex || !TEX[f.tex]) continue;
    const d = TEX[f.tex](cv.lx[i], cv.ly[i], f.part || {});
    if (!d) continue;
    if (Array.isArray(d)) { const R = RAMPS[d[0]]; img[i] = R[clip(Math.round(tone[i] * (R.length - 1) / (RAMPS[mat[i]].length - 1)) + d[1], 1, R.length - 1)]; }
    else img[i] = RAMPS[mat[i]][clip(tone[i] + d, 1, RAMPS[mat[i]].length - 1)];
  }
  // edges: a prop part gets its line where it meets anything at a different depth (in front of her body,
  // in front of another part of itself, or tucked behind her hand where she grips it)
  const edge = [];
  for (let i = 0; i < n; i++) {
    if (!isProp(i)) continue;
    const f = parts[cv.owner[i]]; if (f && f.line === false) continue;
    const x = i % w, y = (i - x) / w;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
      const j = yy * w + xx; if (cv.owner[j] < 0 || NAME[j] === NAME[i]) continue;
      const other = NAME[j], same = other.split(":")[1] === NAME[i].split(":")[1] && isProp(j);
      const dz = cv.z[i] - cv.z[j];
      if (same ? dz > 1.2 : Math.abs(dz) > 1.0) { edge.push(i); break; }
    }
  }
  for (const i of edge) img[i] = LINES[mat[i]] || RAMPS[mat[i]][0];
}

// ------------------------------------------------------------------ checks
// 1. through her body: each prop part as a capsule/sphere vs her body capsules (not the hand(s) holding it)
function partCaps(def, Pm) {
  const caps = [];
  for (const pt of def.parts) {
    if (pt.from) caps.push([mapp(Pm, ...P(pt.from)), mapp(Pm, ...P(pt.to)), Math.max(pt.r || 0.25, pt.r2 || 0) * IN * (pt.flat || 1) * 0.8, pt.name]);
    else if (pt.shape === "box") { const s = pt.size, a = pt.at; const c = mapp(Pm, ...P(a)); caps.push([c, c, Math.min(s[0], s[1], s[2]) / 2 * IN, pt.name]); }
    else if (pt.at) { const c = mapp(Pm, ...P(pt.at)), r = (pt.r || (pt.size ? Math.min(...pt.size) : 1)) * IN * 0.8; caps.push([c, c, pt.shape === "disc" || pt.shape === "ring" ? (pt.thick || 0.3) * IN : r, pt.name]); }
  }
  return caps;
}
function bodyHits(def, Pm, M, holders) {
  const { COLLIDERS, segDist } = JB._m, hits = [];
  // her hands may touch any prop (holding, steadying, stirring); the forearm holding it may rest against it
  const skip = new Set(["handR", "handL"]); for (const S of holders) skip.add("forearm" + S);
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
      // a resting prop in her lap is allowed to touch her thighs
      const hits = bodyHits(def, Pm, Ms[i], holders).filter(h => !(st && st.at && /^(lap|thigh|knee)/.test(st.at) && /^(thigh|pelvis)/.test(h.body)));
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
    const r = Math.max(pt.r || 0, pt.r2 || 0), sz = pt.size ? pt.size.map(v => v / 2) : pt.shape === "disc" ? [pt.r, (pt.thick || 0.2) / 2, pt.r] : [r, r, r];
    for (const q of [pt.from, pt.to, pt.at]) if (q) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], q[k] - sz[k]); hi[k] = Math.max(hi[k], q[k] + sz[k]); }
  }
  const ext = hi.map((v, k) => v - lo[k]), biggest = Math.max(...ext);
  // she's 61 in tall; something she carries about in one hand stays under 30 in, two hands 60 in (a broom)
  const lim = def.hold && def.hold.both ? 60 : 30;
  if (biggest > lim) issues.push(`it's ${biggest.toFixed(0)} in across, too big for her to hold (${lim} in at most)`);
  if (biggest < 0.8) issues.push("it's too small to see");
  return { ok: issues.length === 0, issues, size: ext.map(v => +v.toFixed(1)) };
}

root.JuneProps = { CATALOG, BY_ID, MATERIALS, PR, TEX, SHAPES, mine: {}, built, buildParts, plan, frameProps, checkMove, checkForm, heldPose, gripPt, timeline, _: { blendM, frameY, Box, lowestY, bodyHits } };
})(typeof window !== "undefined" ? window : globalThis);
