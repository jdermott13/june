// June (Enhanced) phase 5: her clothes on the 3D body.
// Three kinds of garment piece (the plan's clothing section):
//   painted  - drawn onto her body forms in their own rest coordinates (underwear, stockings, gloves),
//              so it follows every bone exactly
//   fitted   - bodices, sleeves, collars, belts: painted the same way, plus the "one soft drape" over
//              the bust that the locked outfits use, and creases where the cloth bends
//   loose    - skirts: a cloth mesh (position based dynamics) skinned to her spine, pelvis and thighs,
//              with gravity, swing, collisions with her legs, the furniture and the floor, and grab
//              points her hands can hold
// The locked outfit recipes (june-art/src/june_outfits.py, june_back.py) are ported as they are:
// every test, print, fold and detail runs on the rest coordinates of what it is drawn on. For the
// skirt those are carried by the mesh, so standing still she looks like her locked outfit sprites.
// Content rules stay in body.js: the base underwear is painted under every outfit and the
// underwear / no-nipple checks run after the clothes in every frame.
"use strict";
(function (root) {
const JB = root.JuneBody;
if (!JB) return;
const { CX, HY, RAMPS, LINES, interp, rint, clip, mapp, mdir, minv } = JB;
const HIP = 1.12, BUST = 1.2;

// ------------------------------------------------------------------ colours (june_front / june_outfits, locked)
const CLOTH = {
  dress: ["#3a2030", "#6a3a4c", "#a65e72", "#cf8696", "#e8a8b4", "#f4c4cc", "#fbdde2"],
  apron: ["#4e4a44", "#7c776e", "#aaa49a", "#cdc8be", "#e6e2da", "#f4f1ea", "#fffdf8"],
  shoe_red: ["#3a0c10", "#6a1820", "#9a2a34", "#c4404a", "#dc6a70", "#ee9a9c", "#fac8c8"],
  shoe_white: ["#4a4440", "#78706a", "#a49c94", "#c8c0b8", "#e2dcd4", "#f2eee8", "#fdfbf7"],
  shoe_black: ["#0a090c", "#151318", "#211e26", "#2e2a34", "#403a48", "#5a5264", "#80788a"],
  cl_pink: ["#3a2030", "#6a3a4c", "#a65e72", "#cf8696", "#e8a8b4", "#f4c4cc", "#fbdde2"],
  cl_white: ["#4e4a44", "#7c776e", "#aaa49a", "#cdc8be", "#e6e2da", "#f4f1ea", "#fffdf8"],
  cl_butter: ["#4a3a18", "#7a6430", "#a8904c", "#d0b868", "#ecd68a", "#f8e8a8", "#fdf4cc"],
  cl_mint: ["#1e4a40", "#2e6e5e", "#4c9482", "#74b8a4", "#98d2c0", "#b8e4d6", "#d8f2ea"],
  cl_cherry: ["#3a0c12", "#6a1620", "#9a2430", "#c23c44", "#dc6464", "#ec9490", "#f8c4bc"],
  cl_navy: ["#0c1020", "#141c34", "#1e2a4a", "#2c3c64", "#40547e", "#5c7098", "#8296b6"],
  cl_turq: ["#0e3434", "#1a5252", "#2a7272", "#3e9494", "#5ab4b4", "#86cccc", "#b4e2e0"],
  cl_rose: ["#46202e", "#6e3446", "#985064", "#bc6e82", "#d690a0", "#e8b2be", "#f6d4da"],
  cl_powder: ["#1e2c44", "#34486a", "#52688e", "#7890b2", "#a0b6d0", "#c2d4e4", "#e2ecf4"],
  cl_pearl: ["#6e6a70", "#a29ea4", "#cecad0", "#e6e2e8", "#f4f2f6", "#fcfbfd", "#ffffff"],
  cl_nylon: ["#4a2a24", "#6c4236", "#8e5c4c", "#ae7862", "#c49078", "#d6aa92", "#e8c6b0"],
  shoe_pink: ["#4a1c2a", "#7a3046", "#a84c64", "#cc6e84", "#e494a6", "#f2b8c4", "#fcdce2"],
  // clothes from the shop (22 Dec)
  cl_red: ["#3a0a12", "#5c0e18", "#86141f", "#a81e2a", "#c62c36", "#da464e", "#ec7074"],
  cl_green: ["#0c2018", "#143426", "#1e4c38", "#2c664c", "#428064", "#62a084", "#94c4ac"],
  cl_camel: ["#3c2614", "#64421f", "#8e6434", "#b48650", "#cea46c", "#e2c292", "#f2dfbe"],
  cl_brass: ["#6e4a13", "#c8942d", "#f4d469"],          // the Santa belt's buckle (a cloth ramp, so the content check knows it covers)
  cl_char: ["#121118", "#201e28", "#302d3a", "#423e4e", "#575264", "#726c80", "#968fa4"],
};
const CLOTH_LINES = { shoe_red: "#1e0e0c", shoe_white: "#1e0e0c", shoe_black: "#1e0e0c", dress: "#3a1c26", apron: "#2e2a26",
  cl_pink: "#3a1c26", cl_white: "#2e2a26", cl_butter: "#3a2a10", cl_mint: "#14302a", cl_cherry: "#2a0a0e", cl_navy: "#080a14",
  cl_turq: "#0a2626", cl_rose: "#34161f", cl_powder: "#141e30", cl_red: "#2a080c", cl_green: "#0a1a12", cl_camel: "#2e1c0e", cl_char: "#0e0c14", cl_brass: "#2e1c0c", cl_nylon: "#3a2220", cl_pearl: "#4a464c", shoe_pink: "#1e0e0c" };
JB.addRamps(CLOTH, CLOTH_LINES);

// ------------------------------------------------------------------ prints (screen pixel of the locked sprite -> tone offset or [ramp, offset])
const P = {
  floral: (x, y) => (y % 5 === 0 && (x + 3 * (Math.floor(y / 5) % 2)) % 6 === 0) ? 2 : 0,
  rosebud: (x, y) => { if ((x + 3 * (Math.floor(y / 6) % 2)) % 6 === 0) { if (y % 6 === 1) return 2; if (y % 6 === 2) return -2; } return 0; },
  dots: (x, y) => (y % 6 === 0 && (x + 3 * (Math.floor(y / 6) % 2)) % 6 === 0) ? ["cl_white", 0] : 0,
  stripes: (x, y) => (x % 4 === 1) ? 2 : 0,
  plaid: (x, y) => { const a = x % 8, b = y % 8; if (a === 1 || b === 1) return ["cl_red", 0]; if (a === 5 || b === 5) return ["cl_white", -1]; return a < 3 && b < 3 ? -1 : 0; },
  sprig: (x, y) => { const k = (x + 4 * (Math.floor(y / 7) % 2)) % 8, j = y % 7; return j === 2 && k === 2 ? ["cl_red", 1] : (j === 3 && (k === 1 || k === 3)) || (j === 1 && k === 2) ? ["cl_white", 0] : 0; },
  gingham: colour => (x, y) => { const a = Math.floor(x / 2) % 2 === 0, b = Math.floor(y / 2) % 2 === 0; if (a && b) return 0; if (a || b) return [colour, 2]; return ["cl_white", 0]; },
};
const pmod = (a, b) => ((a % b) + b) % b;
for (const k of ["floral", "rosebud", "dots", "stripes", "plaid", "sprig"]) { const f = P[k]; P[k] = (x, y) => f(pmod(x, 1e6), pmod(y, 1e6)); }
{ const g = P.gingham; P.gingham = c => { const f = g(c); return (x, y) => f(pmod(x, 1e6), pmod(y, 1e6)); }; }

// ------------------------------------------------------------------ the outfits (locked picks: june_outfits.CHOSEN + june_back.CHOSEN_OUTFITS)
//  skirt: kind gathered|pencil|shirt, top/hem rows, flare, folds   neck: front neckline   back: back details
const OUTFITS = {
  housedress: { label: "Floral house dress", rev: 2, cloth: "cl_pink", print: P.floral, neck: "round", sleeves: "short", apron: "half", ruffle: true,
    belt: "cl_pink", skirt: { kind: "gathered", hem: 112, flare: 9.5, folds: 3.5 }, shoes: ["maryjane", "white"],
    back: { back_neck: "high", apron_bow: "big" } },
  gingham: { label: "Cherry gingham dress", rev: 2, cloth: "cl_cherry", print: P.gingham("cl_cherry"), neck: "square", sleeves: "cap",
    belt: "cl_white", skirt: { kind: "gathered", hem: 113, flare: 10.0, folds: 3.5 }, shoes: ["maryjane", "white"],
    back: { back_neck: "square", back_buttons: [53, 57, 61], button_col: "cl_white" } },
  sunday_navy: { label: "Navy Sunday dress", rev: 2, cloth: "cl_navy", print: null, neck: "collar", sleeves: "short", gloves: true, buttons: true,
    belt: "cl_white", skirt: { kind: "gathered", hem: 114, flare: 11.0, folds: 4.0 }, shoes: ["maryjane", "white"],
    back: { back_neck: "high", belt_bow: "big", back_buttons: [44, 47, 50, 53, 56, 59], button_col: "cloth" } },
  sunday_turquoise: { label: "Turquoise Sunday dress", cloth: "cl_turq", print: null, neck: "sweetheart", sleeves: "cap", gloves: true, pearls: true,
    belt: "cl_turq", skirt: { kind: "pencil", hem: 115 }, shoes: ["maryjane", "white"],
    back: { back_neck: "vback", vent: true, zipper: true } },
  nightgown: { label: "Powder blue nightgown", cloth: "cl_powder", print: P.floral, neck: "lowyoke", sleeves: "puff", cleavage: true, bow: true, bow_y: 49,
    belt: null, skirt: { kind: "gathered", hem: 101, flare: 2.0, folds: 2.5, top: 58.0, cone: 0, straight: true }, shoes: ["slippers", "pink"],
    back: { back_neck: "lowscoop", scoop_bow: true } },
  nightshirt: { label: "Nightshirt", cloth: "cl_powder", print: null, stripes: true, neck: "vopen", sleeves: "rolled", cleavage: true,
    buttons: [57, 62, 67, 72, 77], belt: null, skirt: { kind: "shirt", hem: 106, curve: 10.0, top: 58.0, split: 83.0 }, shoes: ["slippers", "pink"],
    back: { back_neck: "high", yoke: true, back_rise: 13.0, rise_flat: true } },
  // ---- bought in the shop (shop.js, 22 Dec): everyday clothes. top / topPrint = the bodice in another cloth than the skirt;
  // pants: { hem, waist } = capri pants painted on her legs instead of a skirt (the skirt spec below is then never drawn)
  shirtwaist: { label: "Mint shirtwaist dress", rev: 2, cloth: "cl_mint", print: P.stripes, neck: "collar", sleeves: "short", buttons: [48, 53, 58, 70, 77, 84, 91, 98, 105],
    belt: "cl_white", skirt: { kind: "gathered", hem: 113, flare: 10.0, folds: 3.5 }, shoes: ["maryjane", "white"], back: { back_neck: "high" } },
  sundress: { label: "Butter yellow sundress", rev: 2, cloth: "cl_butter", print: P.sprig, neck: "square", sleeves: "cap",
    belt: "cl_white", skirt: { kind: "gathered", hem: 112, flare: 10.5, folds: 3.5 }, shoes: ["flats", "white"], back: { back_neck: "square", belt_bow: "big" } },
  blouse: { label: "Blouse and plaid skirt", rev: 2, cloth: "cl_camel", print: P.plaid, top: "cl_white", neck: "collar", sleeves: "short", buttons: [49, 54, 59], neckBow: "cl_red",
    belt: "cl_red", skirt: { kind: "gathered", hem: 112, flare: 9.0, folds: 4.0 }, shoes: ["maryjane", "black"], back: { back_neck: "high" } },
  swing: { label: "Red polka-dot swing dress", rev: 3, seal: true, cloth: "cl_red", print: P.dots, neck: "sweetheart", sleeves: "cap", pearls: true,
    belt: "cl_white", skirt: { kind: "gathered", hem: 113, flare: 14.0, folds: 5.0 }, shoes: ["maryjane", "red"], back: { back_neck: "high", belt_bow: "big" } },
  // (22 Dec, second look: buttoned and belted with a white collar and ribbon, the way sweaters were worn in 1956. rev = stage.js draws it afresh)
  capris: { label: "Cardigan and capri pants", rev: 2, cloth: "cl_char", print: null, top: "cl_powder", neck: "collar", sleeves: "long", buttons: [48, 53, 58, 69, 74, 79, 84], neckBow: "cl_red",
    belt: "cl_white", pants: { hem: 131, waist: 88 }, skirt: { kind: "pencil", hem: 100 }, shoes: ["flats", "red"], back: { back_neck: "high" } },
  christmas: { label: "Green velvet Christmas dress", rev: 3, seal: true, cloth: "cl_green", print: null, neck: "collar", sleeves: "long", cuffs: "cl_white",
    belt: "cl_red", skirt: { kind: "gathered", hem: 114, flare: 11.5, folds: 4.0 }, shoes: ["maryjane", "black"], back: { back_neck: "high", belt_bow: "big" } },
  // (22 Dec, Christmas) red velvet with white fur: fur = the trim (neckline, wrists, hem, boot tops), hat = the Santa hat, boots = tall black boots
  santa: { label: "Santa dress", rev: 3, cloth: "cl_red", print: null, neck: "round", sleeves: "long", fur: true, hat: true, boots: { top: 122 }, buckle: true,
    belt: "cl_char", skirt: { kind: "gathered", hem: 113, flare: 11.5, folds: 3.5 }, shoes: ["boots", "black"], back: { back_neck: "high" } },
};

// ------------------------------------------------------------------ skirt shape (june_outfits.skirt_geom / _hem / _skirt), rest coords
function skirtGeom(o, X, Y) {
  const sk = o.skirt, top = sk.top !== undefined ? sk.top : 64.0, hem = sk.hem;
  const t = clip((Y - top) / (hem - top), 0, 1);
  let hw, folds;
  if (sk.hw) { hw = interp(Y, sk.hw[0], sk.hw[1]); folds = sk.folds || 2.0; }       // (round 2) a width table: chemise, robe
  else if (sk.kind === "shirt") { hw = interp(Y, [58, 64, 72, 80, 88, 96, 106], [13.4, 13.0, 15.6, 18.7, 19.0, 18.7, 18.2]); folds = 2.0; }
  else if (sk.kind === "pencil") { hw = interp(Y, [64, 70, 76, 82, 88, 96, 104, 116], [11.8, 14.6, 16.6, 18.2, 18.2, 17.0, 15.6, 14.2]); folds = 2.0; }
  else if (top >= 63) { hw = 11.5 * HIP + t * sk.flare + 3 * t * t * (sk.flare / 9.5); folds = sk.folds; }
  else {
    const T = [58, 64, 72, 80, 88, 96], V = [13.0, 12.2, 15.4, 18.4, 18.4, 17.6];
    const hips = sk.straight ? interp(Math.min(Y, 86), T, V) : interp(Y, T, V);
    hw = Math.max(hips + 0.8, 12.6 + t * (sk.flare + (sk.cone !== undefined ? sk.cone : 8)));
    folds = sk.folds;
  }
  const u = (X - CX) / Math.max(hw, 1);
  return { t, u, hw, ph: Math.PI * folds * u, top, folds };
}
function hemAt(o, X, Y, back) {
  const sk = o.skirt, B = o.back || {};
  if (back && B.back_rise) {
    const h0 = hemAt(o, X, Y, false);
    if (B.rise_flat) return h0 - B.back_rise;
    const r = B.rise_w ? B.back_rise * Math.sqrt(clip(1 - Math.pow(Math.abs(X - CX) / B.rise_w, B.rise_e || 2), 0, 1))
      : B.back_rise * clip(1 - Math.pow(Math.abs(X - CX) / 13.0, 2), 0, 1);
    return h0 - r;
  }
  if (sk.flatHem) return sk.hem;                                                  // (round 2) chemise / robe: a straight hem
  const g = skirtGeom(o, X, Y);
  if (sk.hemFn) return sk.hemFn(g.u);                                             // (holiday outfits) a hem of its own: points, a flat edge
  if (sk.kind === "pencil") return sk.hem - 0.6 * g.u * g.u;
  if (sk.kind === "shirt") return sk.hem - sk.curve * Math.pow(Math.abs(g.u), 2.5);
  return sk.hem + 1.4 * Math.cos(g.ph) - 0.8 * g.u * g.u;
}
const isPencil = o => o.skirt.kind === "pencil" || o.skirt.kind === "shirt";
// inside test (the side edges come from the mesh itself)
function skirtIn(o, X, Y, back) {
  const sk = o.skirt, top = sk.top !== undefined ? sk.top : 64.0;
  if (!(Y > top) || !(Y < hemAt(o, X, Y, back))) return false;
  if (sk.split && !back && Math.abs(X - CX) < (Y - sk.split) * 0.5) return false;
  if (sk.open && !back && Math.abs(X - CX) < sk.open(Y)) return false;          // (round 2) worn open down the front: the robe
  return true;
}
// the locked skirt's light (its normals are a drawn fold pattern, not geometry)
function skirtNormal(o, X, Y) {
  const g = skirtGeom(o, X, Y), pen = isPencil(o);
  const amp = pen ? 0.05 + 0.08 * g.t : 0.12 + 0.5 * g.t;
  const nx = clip(0.75 * g.u + amp * Math.sin(g.ph), -0.97, 0.97);
  const ny = (pen ? 0.02 : 0.04) + (pen ? 0.05 : 0.12) * g.t;
  return [nx, ny, Math.sqrt(clip(1 - nx * nx - ny * ny, 0.03, 1))];
}
// the side edge of the locked skirt (where the mesh's side seam goes)
function skirtEdge(o, Y) {
  const g = skirtGeom(o, CX + 1, Y);
  if (isPencil(o)) return g.hw;
  return g.hw * (1 + 0.025 * Math.cos(Math.PI * g.folds) * g.t);
}

// ------------------------------------------------------------------ garment masks (june_outfits._neck_ok etc.), rest coords of the locked sprite
function neckOk(o, x, y) {
  const d = Math.abs(x - CX), n = o.neck;
  // her shoulder tops (under her hair at rest): the dress covers them right up, so a straight-on or seated view never shows a bare shoulder or strap
  if (d > 8.6 && n !== "lowyoke") return true;
  if (n === "round" || n === "collar") return y > 43.5 || (y > 40.5 && d > 7.5);
  if (n === "square") return d < 7.5 ? y > 45.5 : y > 40.0;
  if (n === "sweetheart") { if (d < 1.2) return y > 47.0; return d < 8.5 ? y > 44.0 + 1.2 * Math.cos(Math.min(d, 8.5) / 8.5 * Math.PI * 0.9) : y > 41.0; }
  if (n === "vshirt") return d < 5.5 ? y > 40.5 + Math.max(0, 5.5 - d) * 1.25 : y > 40.0;
  if (n === "lowyoke") return d < 8.5 ? y > 41.0 + 9.5 * Math.max(0, 1 - Math.pow(d / 8.5, 2)) : y > 40.0;
  if (n === "vopen") return d < 8.0 ? y > 40.5 + 12.5 * Math.max(0, 1 - Math.pow(d / 8.0, 1.3)) : y > 40.0;
  if (n === "scoop") return d < 8.0 ? y > 41.0 + 5.0 * Math.max(0, 1 - Math.pow(d / 8.0, 2)) : y > 40.5;
  if (n === "yoke") return y > 42.0 - 2.5 * Math.min(1, Math.max(0, d - 3.5) / 3.5);
  return true;
}
function backNeckOk(o, x, y) {
  const d = Math.abs(x - CX), n = (o.back || {}).back_neck || "high";
  if (n === "square") return d < 7.5 ? y > 50.5 : y > 40.0;
  if (n === "vback") return y > 41.0 + 14.0 * Math.max(0, 1 - d / 8.5);
  if (n === "lowscoop") return y > 40.0 + 17.0 * Math.max(0, 1 - Math.pow(d / 11.0, 2));
  return y > 40.5;
}
function sleeveOk(o, y, base) {
  const s = o.sleeves;
  if (base === "upperarm") return { short: y < 54, cap: y < 48.5, long: true, puff: y < 53, rolled: y < 55, flutter: y < 50.5 }[s];
  if (base === "forearm") return s === "long" && y < 81.5;
  return false;
}
const OFF_Y = 46.2, OFF_Y_BOTH = 48.6, OFF_SLEEVE = [50.5, 58], STRAP_END = 0.65, OFF_Y_STRAP = 51.5;      // (both: down far enough that the top of her bra shows, like the approved after_B)               // round 2: off-the-shoulder edge (just over the top of her bra) and the slid-down sleeve
function collarT(x, y) { const d = Math.abs(x - CX); return 43.5 <= y && Math.pow((d - 3.8) / 4.2, 2) + Math.pow((y - 43.5) / 3.4, 2) < 1 && d > 0.4; }
function apronT(o, base, x, y) {
  const d = Math.abs(x - CX);
  if (o.apron === "half") {
    if (base === "torso") return d < 7.5 - (68 - y) * 0.05 && y > 61;
    if (base === "skirt") return d < 8.5 + (y - 64) * 0.08 && y < 104;
  }
  if (o.apron === "bib") {
    if (base === "torso" || base === "breast") {
      const bib = d < 6.0 && y > 46.5, halter = 37.5 < y && y <= 47 && Math.abs(d - (6.0 - (47 - y) * 0.42)) < 0.9;
      return bib || (halter && !o.straps);          // (straps: over her shoulders instead, holiday_outfits.js)
    }
    if (base === "skirt") return d < 10.0 + (y - 64) * 0.12 && y < 106;
  }
  return false;
}

// ------------------------------------------------------------------ shoes: forms of their own on her feet (june_front._shoe, june_outfits._slipper)
function ShoeShape(style, s) {
  const slip = style === "slippers", fx = CX + s * 4.9, fy = slip ? 150.6 : 150.5;
  const rx = slip ? 3.8 : 3.45, ry = slip ? 3.2 : 3.1, ex = slip ? 2.2 : 2.6;
  const top = slip ? 147.6 : style === "flats" ? 149.9 : style === "boots" ? 145.5 : 149.2, zc = 2.5, rz = 5.0;
  const inn = (x, y) => {
    const u = (x - fx) / rx, v = (y - fy) / ry;
    if (!(Math.pow(Math.abs(u), ex) + Math.pow(Math.abs(v), ex) < 1 && y < fy + 2.6)) return false;
    if (style === "pumps") return y > 147.8 + 1.8 * clip(1 - Math.abs(x - fx) / 2.4, 0, 1);
    return y > top;
  };
  const nzOf = (x, y) => { const u = (x - fx) / rx, v = (y - fy) / ry; return Math.sqrt(clip(1 - u * u - v * v, 0.05, 1)); };
  return {
    ev(x, y) { if (!inn(x, y)) return null; const d = rz * nzOf(x, y); return [zc - d, zc + d]; },
    in2: inn,
    nrm(x, y) { const u = (x - fx) / rx, v = (y - fy) / ry; return [u, v, nzOf(x, y)]; },
    box: [fx - rx, top - 0.5, zc - rz, fx + rx, fy + 2.6, zc + rz], zc,
  };
}

// ------------------------------------------------------------------ the Santa dress: a fur-trimmed hat, fur wrists, fur boot tops
// a soft ball of cloth or fur (rounded box in depth): u, v, w = half sizes
function Puff(cx, cy, rx, ry, zc, rz, p) {
  const q = p || 2, k = (x, y) => Math.pow(Math.abs((x - cx) / rx), q) + Math.pow(Math.abs((y - cy) / ry), q);
  const nz = (x, y) => Math.sqrt(clip(1 - k(x, y), 0.05, 1));
  return {
    in2: (x, y) => k(x, y) < 1,
    ev(x, y) { if (!(k(x, y) < 1)) return null; const d = rz * nz(x, y); return [zc - d, zc + d]; },
    nrm(x, y) { return [clip((x - cx) / rx, -1, 1) * 0.9, clip((y - cy) / ry, -1, 1) * 0.9, nz(x, y)]; },
    box: [cx - rx, cy - ry, zc - rz, cx + rx, cy + ry, zc + rz], zc,
  };
}
// the crown: a soft cone that stands up from the brim, folds over and hangs to her left with the pompom at its end
function HatCrown() {
  const path = [[0, 8.5, 12.0], [0.4, 4.2, 10.6], [3.0, 0.8, 7.6], [7.2, -1.2, 5.6], [11.6, -0.4, 4.4], [15.0, 3.0, 3.4], [16.8, 7.4, 2.7]];
  const near = (x, y) => { let best = null;
    for (let i = 0; i + 1 < path.length; i++) { const a = path[i], b = path[i + 1], ax = CX + a[0], dx = b[0] - a[0], dy = b[1] - a[1];
      const t = clip(((x - ax) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy), 0, 1), r = a[2] + (b[2] - a[2]) * t, ex = x - ax - t * dx, ey = y - a[1] - t * dy, k = Math.hypot(ex, ey) / r;
      if (!best || k < best[0]) best = [k, ex / r, ey / r, r, i + t]; }
    return best; };
  return {
    in2: (x, y) => y < 10 && near(x, y)[0] < 1,
    ev(x, y) { if (!this.in2(x, y)) return null; const b = near(x, y), d = b[3] * Math.sqrt(1 - b[0] * b[0]), z = b[4] > 2 ? 1.5 : -3; return [z - d, z + d]; },
    nrm(x, y) { const b = near(x, y); return [b[1] * 0.95, b[2] * 0.95, Math.sqrt(clip(1 - b[0] * b[0], 0.05, 1))]; },
    box: [CX - 12.5, -9, -15.5, CX + 20, 11, 10], zc: -3,
  };
}
function santaForms(o) {
  const at = (name) => { let k = -1; JB.FORMS.forEach((f, i) => { if (f.name === name) k = i; }); return k; }, out = [];
  if (o.hat) {
    const top = at("fringe"), H = sh => JB.Off(sh, 0, HY);
    out.push({ name: "hat", mat: o.cloth, bone: "head", shape: H(HatCrown()), after: top, prio: -1 });
    out.push({ name: "furhat", mat: "cl_white", bone: "head", shape: H(Puff(CX, 9.8, 14.7, 3.4, -3.0, 15.2, 2.6)), after: top, prio: -1 });
    out.push({ name: "furball", mat: "cl_white", bone: "head", shape: H(Puff(CX + 17.4, 11.2, 3.9, 3.9, 2.5, 3.9)), after: top, prio: -1 });
  }
  for (const s of [-1, 1]) {
    const S = s < 0 ? "R" : "L", ax = 13.6 + (HIP - 1) * 6 + 2.9;
    if (o.fur) out.push({ name: "furcuff" + s, mat: "cl_white", bone: "forearm" + S, shape: Puff(CX + s * ax, 80.2, 3.9, 2.9, 1, 3.7, 2.5), after: at("forearm" + s), prio: -1 });
    if (o.boots) out.push({ name: "furboot" + s, mat: "cl_white", bone: "shin" + S, shape: Puff(CX + s * 5.45, o.boots.top, 5.7, 2.9, 0, 5.6, 2.5), after: at("foot" + s), prio: -1 });
  }
  return out;
}

// ------------------------------------------------------------------ the skirt mesh
const NA = 48;                                // points around (the side seams sit on points NA/4 and 3NA/4)
const BODY_FORMS = JB.FORMS.filter(f => /^(torso|thigh|seat|calf|breast)/.test(f.name));
function bodyRadius(y, dx, dz) {               // how far the rest body reaches from her centre line along (dx, dz)
  let r = 0;
  for (let q = 0; q <= 34; q += 0.25) {
    const x = CX + q * dx, z = q * dz;
    for (const f of BODY_FORMS) {
      const e = f.shape.ev(x, y); if (!e) continue;
      if (z >= e[0] - 0.01 && z <= e[1] + 0.01) { r = q; break; }
    }
  }
  return r;
}
const MESH_CACHE = {};
function buildMesh(oid) {
  if (MESH_CACHE[oid]) return MESH_CACHE[oid];
  const o = OUTFITS[oid], sk = o.skirt, top = sk.top !== undefined ? sk.top : 64.0;
  let hemMax = -1e9; for (let x = CX - 25; x <= CX + 25; x += 0.25) hemMax = Math.max(hemMax, hemAt(o, x, sk.hem, false));
  const y0 = top - 1.0, y1 = hemMax + 1.6, NV = Math.ceil((y1 - y0) / 2) + 1, dy = (y1 - y0) / (NV - 1);
  const N = NA * NV, rest = new Float64Array(N * 3), side = new Int8Array(N), tt = new Float64Array(N), phi = new Float64Array(N);
  const p = o.skirt.kind === "pencil" ? 3.2 : 2.6;          // a boxy cross-section clears her thighs
  const R = new Float64Array(N), restC = new Float64Array(N * 3);
  const keep = o.skirt.kind === "gathered" ? 0.8 : 0.3;       // seated: cloth settles onto her legs (a little fullness stays)
  for (let j = 0; j < NV; j++) {
    const y = y0 + j * dy, E = skirtEdge(o, y) * 1.0 + 0.0;
    for (let i = 0; i < NA; i++) {
      const f = 2 * Math.PI * i / NA, sn = Math.sin(f), cs = Math.cos(f);
      const S = Math.sign(sn) * Math.pow(Math.abs(sn), 2 / p), C = Math.sign(cs) * Math.pow(Math.abs(cs), 2 / p);
      const dfz = cs >= 0 ? 0.62 : 0.72;                    // front / back depth as a share of the width
      let x = E * S, z = E * dfz * C;
      // clear her body by 1 px along this direction (rest pose)
      const L = Math.hypot(x, z), dx = L > 1e-9 ? x / L : sn, dz = L > 1e-9 ? z / L : cs;
      const rb = bodyRadius(y, dx, dz) + (sk.clear !== undefined ? sk.clear : 1.0);      // (round 2: a slip hugs closer)
      let r = Math.max(L, rb);
      if (j > 0) {                                          // cloth falls from the widest point above (never clings inward); not at the side seams
        const k = (j - 1) * NA + i, rp = R[k], Ep = skirtEdge(o, y - dy), rf = rp * E / Math.max(Ep, 1e-6);
        if (rf > r && !sk.cling) r = Math.max(r + (rf - r) * cs * cs, rb);      // (a clinging slip follows her instead)
      }
      R[j * NA + i] = r;
      const v = j * NA + i;
      rest[v * 3] = CX + r * dx; rest[v * 3 + 1] = y; rest[v * 3 + 2] = r * dz;
      const rc = rb > 2.5 ? Math.min(r, rb + keep) : r * 0.6;
      restC[v * 3] = CX + rc * dx; restC[v * 3 + 1] = y; restC[v * 3 + 2] = rc * dz;
      side[v] = cs > 1e-9 ? 1 : cs < -1e-9 ? -1 : 0; phi[v] = f;
      tt[v] = clip((y - top) / (hemMax - top), 0, 1);
    }
  }
  const tris = [];
  for (let j = 0; j < NV - 1; j++) for (let i = 0; i < NA; i++) {
    const a = j * NA + i, b = j * NA + (i + 1) % NA, c = (j + 1) * NA + i, d = (j + 1) * NA + (i + 1) % NA;
    tris.push(a, b, c, b, d, c);
  }
  // edges for the distance constraints: around, down, and diagonal (shear)
  const edges = [];
  for (let j = 0; j < NV; j++) for (let i = 0; i < NA; i++) {
    const a = j * NA + i, b = j * NA + (i + 1) % NA; edges.push(a, b);
    if (j < NV - 1) { edges.push(a, a + NA); edges.push(a, (j + 1) * NA + (i + 1) % NA); edges.push(b, a + NA); }
    if (j < NV - 2) edges.push(a, a + 2 * NA);               // bending (skip one)
  }
  const elen = new Float64Array(edges.length / 2);
  for (let e = 0; e < elen.length; e++) { const a = edges[2 * e] * 3, b = edges[2 * e + 1] * 3; elen[e] = Math.hypot(rest[a] - rest[b], rest[a + 1] - rest[b + 1], rest[a + 2] - rest[b + 2]); }
  // skin weights: top rows ride the chest/spine, the middle the pelvis, the lower front and sides the thighs
  const W = [], legW = new Float64Array(N);
  for (let v = 0; v < N; v++) {
    const y = rest[v * 3 + 1], f = phi[v], w = {};
    const upper = top < 61 ? [["chest", clip((62 - y) / 4, 0, 1)]] : [];
    let rem = 1;
    for (const [b, k] of upper) { if (k > 0) { w[b] = k; rem -= k; } }
    const sp = rem * clip((72 - y) / 6, 0, 1); if (sp > 0) { w.spine = (w.spine || 0) + sp; rem -= sp; }
    const leg = rem * 0.85 * (0.72 + 0.28 * Math.cos(f)) * clip((y - 80) / 20, 0, 1);
    if (leg > 0) {
      const sx = clip(Math.sin(f) * 2.5, -1, 1), wl = 0.5 + 0.5 * sx;
      if (wl > 0) w.thighL = leg * wl; if (wl < 1) w.thighR = leg * (1 - wl); rem -= leg;
    }
    w.pelvis = (w.pelvis || 0) + rem;
    W.push(Object.entries(w).filter(e => e[1] > 1e-6)); legW[v] = (w.thighL || 0) + (w.thighR || 0);
  }
  const m = { oid, o, NV, N, top, hemMax, rest, restC, side, tt, phi, tris, edges, elen, W, legW, y0, dy };
  m.n0 = normals(m, rest);
  MESH_CACHE[oid] = m;
  return m;
}
// outward vertex normals of the mesh at positions X
function normals(m, X) {
  const n = new Float64Array(m.N * 3), NV = m.NV;
  for (let j = 0; j < NV; j++) for (let i = 0; i < NA; i++) {
    const v = j * NA + i, a = j * NA + (i + 1) % NA, b = j * NA + (i + NA - 1) % NA;
    const c = Math.min(j + 1, NV - 1) * NA + i, d = Math.max(j - 1, 0) * NA + i;
    const tx = X[a * 3] - X[b * 3], ty = X[a * 3 + 1] - X[b * 3 + 1], tz = X[a * 3 + 2] - X[b * 3 + 2];      // around (to her left)
    const ux = X[c * 3] - X[d * 3], uy = X[c * 3 + 1] - X[d * 3 + 1], uz = X[c * 3 + 2] - X[d * 3 + 2];      // down
    // outward = down x around (front centre: down (0,1,0) x around (1,0,0) = (0,0,-1)) -> flip
    let nx = -(uy * tz - uz * ty), ny = -(uz * tx - ux * tz), nz = -(ux * ty - uy * tx);
    const L = Math.hypot(nx, ny, nz) || 1; n[v * 3] = nx / L; n[v * 3 + 1] = ny / L; n[v * 3 + 2] = nz / L;
  }
  return n;
}

// ------------------------------------------------------------------ cloth simulation (position based dynamics, Muller et al. 2007)
const GRAV = 900;                              // px / s^2 (her 150 px ~ 1.63 m)
let LAP = 2.5;                                 // extra room round a raised thigh (px)
let HANG = 0.1;                                // seated pencil skirt: share of its spare length that hangs past its seated hem
let SHORT = 0.8;                               // seated pencil skirt: hem this far along her lap, so it rests just above her knees (from about 0.83 it slips over them)
let STEADY = 0.3;                              // share of a sub-pixel change drawn at once (the rest catches up over the next frames)
function Skirt(oid) {
  this.m = buildMesh(oid); this.x = null; this.xp = null; this.pins = {}; this.contacts = [];
}
Skirt.prototype.target = function (M) {
  const m = this.m, T = new Float64Array(m.N * 3), R = m.rest, RC = m.restC, full = m.o.skirt.kind !== "pencil" && this.rollUp > 0.01;
  // round 2: a full skirt rolled up to her waist (opts.roll 0..1, the counter sit) uses the pencil skirt's roll, thicker
  const roll = m.o.skirt.kind === "pencil" ? Math.max(this.roll || 0, (this.rollUp || 0) * (m.o.skirt.hem - m.top - HIKE_WAIST - ROLL_BAND)) : full ? this.rollUp * (m.o.skirt.hem - m.top - HIKE_WAIST - ROLL_BAND) : 0;
  if (!this.kc) this.kc = new Float64Array(m.N);
  if (!this.rolledW) this.rolledW = new Float64Array(m.N); else this.rolledW.fill(0);
  this.bandY = roll > 0.05 ? Math.max(m.top + 2, m.o.skirt.hem - roll - ROLL_BAND) : null;      // rest rows above which the cloth is wound into the band (lingerie.js: a sheer slip bunched up reads as cloth)
  for (let v = 0; v < m.N; v++) {
    let x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, Wv = m.W[v];
    // once the bones it rides tip far over (her thighs when she sits or kneels), the flare no longer stands out:
    // the cloth settles onto her legs instead of being carried round rigidly
    for (const [b, w] of m.W[v]) { const Mb = M[b]; rx += w * Mb[1]; ry += w * Mb[5]; rz += w * Mb[9]; }
    const kc = clip((Math.hypot(rx, 1 - ry, rz) - 0.3) / 0.35, 0, 1); this.kc[v] = kc;
    let px = R[v * 3] + kc * (RC[v * 3] - R[v * 3]), py = R[v * 3 + 1], pz = R[v * 3 + 2] + kc * (RC[v * 3 + 2] - R[v * 3 + 2]);
    // a tight skirt rolled up: the cloth below the roll is wound up into a band at the new hem; each point
    // sits where its column is at that height (round her thighs), a little proud of it (the roll's thickness)
    if (roll > 0.05) {
      const hem = m.o.skirt.hem, nh = hem - roll, yA = Math.max(m.top + 2, nh - ROLL_BAND);
      if (py > yA) {
        if (full) this.rolledW[v] = 1;
        const ny = yA + (py - yA) * (nh - yA) / Math.max(1, hem + 2 - yA), i = v % NA, rr = clip((ny - m.y0) / m.dy, 0, m.NV - 1), j0 = Math.floor(rr), j1 = Math.min(m.NV - 1, j0 + 1), f = rr - j0;
        const a0 = (j0 * NA + i) * 3, a1 = (j1 * NA + i) * 3, cx = R[a0] + (R[a1] - R[a0]) * f, cz = R[a0 + 2] + (R[a1 + 2] - R[a0 + 2]) * f;
        const ox = cx - CX, rl = Math.hypot(ox, cz) || 1, bulge = (full ? 1.4 : 0.5) + (full ? 1.3 : 0.7) * clip((py - nh + 2) / 4, 0, 1);
        px = cx + ox / rl * bulge; pz = cz + cz / rl * bulge; py = ny;
        // review fix: the band rides the bones of the spot it is rolled up to (her hips), not the bones of the hem
        // it came from (her thighs): seated, the old way dropped the band onto her lap and left a gap at the hips
        if (full) { const Wb = {}; for (const [b, w] of m.W[j0 * NA + i]) Wb[b] = (Wb[b] || 0) + w * (1 - f); for (const [b, w] of m.W[j1 * NA + i]) Wb[b] = (Wb[b] || 0) + w * f; Wv = Object.entries(Wb); this.kc[v] = 0; }
      }
    }
    for (const [b, w] of Wv) { const q = mapp(M[b], px, py, pz); x += w * q[0]; y += w * q[1]; z += w * q[2]; }
    T[v * 3] = x; T[v * 3 + 1] = y; T[v * 3 + 2] = z;
  }
  this.lapDrape(T, M);
  return T;
};
// seated: skinning folds the cloth up in the crease of her hips, so the front ends short of her knees.
// Real cloth keeps its length: lay each column along its skinned path (over her lap), then past the
// end of her thigh let the rest hang straight down over her knees.
Skirt.prototype.lapDrape = function (T, M) {
  const m = this.m, R = m.rest, RC = m.restC, NV = m.NV, kc = this.kc;
  const kneeOf = S => { const L = LEGCAPS.find(c => c.bone === "thigh" + S); return { K: mapp(M["thigh" + S], L.b[0], L.b[1], L.b[2]), r: L.rb }; };
  const KL = kneeOf("L"), KR = kneeOf("R");
  const P = new Float64Array(NV * 3), S = new Float64Array(NV);
  for (let i = 0; i < NA; i++) {
    let kmax = 0; for (let j = 0; j < NV; j++) kmax = Math.max(kmax, kc[j * NA + i]);
    const front = clip(Math.cos(m.phi[i]) * 1.5 + 0.75, 0, 1), ke = kmax * front;
    if (ke < 0.01) continue;
    // its skinned path and the cloth's own length down the column
    let tot = 0;
    for (let j = 0; j < NV; j++) {
      const v = j * NA + i; P[j * 3] = T[v * 3]; P[j * 3 + 1] = T[v * 3 + 1]; P[j * 3 + 2] = T[v * 3 + 2];
      if (j) { const a = (j - 1) * NA + i, k = kc[v];
        const lr = Math.hypot(R[v * 3] - R[a * 3] + k * (RC[v * 3] - R[v * 3] - RC[a * 3] + R[a * 3]), R[v * 3 + 1] - R[a * 3 + 1], R[v * 3 + 2] - R[a * 3 + 2] + k * (RC[v * 3 + 2] - R[v * 3 + 2] - RC[a * 3 + 2] + R[a * 3 + 2]));
        tot += lr; } S[j] = tot;
    }
    // the path: the skinned points, then on to the front of her knee, then straight down
    const pts = []; for (let j = 0; j < NV; j++) pts.push([P[j * 3], P[j * 3 + 1], P[j * 3 + 2]]);
    const last = pts[NV - 1], sn = Math.sin(m.phi[i]), kn = sn > 0.2 ? KL : sn < -0.2 ? KR : null;
    const K = kn ? kn.K : [(KL.K[0] + KR.K[0]) / 2, (KL.K[1] + KR.K[1]) / 2, (KL.K[2] + KR.K[2]) / 2], kr = kn ? kn.r : KL.r;
    const zk = K[2] + kr + 1.2;
    if (last[2] < zk) {                            // carry on along her thigh to the front of her knee
      const dx = K[0] - (KL.K[0] + KR.K[0]) / 2 * 0, ax = M.thighL[1], ay = M.thighL[5], az = M.thighL[9];
      const s = az > 0.2 ? (zk - last[2]) / az : 0;
      if (s > 0) pts.push([last[0] + ax * s * (kn ? 1 : 0), last[1] + ay * s, zk]);
    }
    // past the front of her knee the rest hangs straight down; a pencil skirt is too tight to hang free, so its
    // spare length bunches over her lap instead (the hem ends near her knees)
    let Lk = 0; for (let q = 1; q < pts.length; q++) Lk += Math.hypot(pts[q][0] - pts[q - 1][0], pts[q][1] - pts[q - 1][1], pts[q][2] - pts[q - 1][2]);
    if (m.o.skirt.kind === "pencil") { const keep = Lk * (Math.abs(sn) > 0.2 ? SHORT : SHORT + 0.08); for (let j = 1; j < NV; j++) if (S[j] > keep) S[j] = keep + (S[j] - keep) * HANG; }
    const e = pts[pts.length - 1]; pts.push([e[0], e[1] + 200, e[2]]);
    // walk the path at the cloth's own lengths
    let seg = 0, acc = 0, segL = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1], pts[1][2] - pts[0][2]);
    for (let j = 1; j < NV; j++) {
      while (seg < pts.length - 2 && acc + segL < S[j]) { acc += segL; seg++; const A = pts[seg], B = pts[seg + 1]; segL = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]); }
      const A = pts[seg], B = pts[seg + 1], u = segL > 1e-9 ? clip((S[j] - acc) / segL, 0, 1e3) : 0;
      const q = [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u, A[2] + (B[2] - A[2]) * u];
      const v = j * NA + i, w = ke * clip(m.tt[v] * 3, 0, 1);
      T[v * 3] += (q[0] - T[v * 3]) * w; T[v * 3 + 1] += (q[1] - T[v * 3 + 1]) * w; T[v * 3 + 2] += (q[2] - T[v * 3 + 2]) * w;
    }
  }
};
Skirt.prototype.reset = function (M) { this.roll = 0; this.dev = new Float64Array(this.m.N); this.T = this.target(M); this.x = Float64Array.from(this.T); this.xp = Float64Array.from(this.T); this.xs = Float64Array.from(this.T); this.ns = null; this.M = M; };
// colliders in world space: her legs (capsules) and hips/seat (ellipsoids in the pelvis frame), with each point's rest clearance
const LEGCAPS = [];
for (const [S, s] of [["R", -1], ["L", 1]]) {
  LEGCAPS.push({ bone: "thigh" + S, a: [CX + s * 7.6 * HIP, 86, 0], b: [CX + s * 5.4, 113.5, 0], ra: 8.4 * HIP, rb: 4.4 * 1.08 },
    { bone: "shin" + S, a: [CX + s * 5.4, 116, 0], b: [CX + s * 5.5, 123.5, 0], ra: 4.5 * 1.08, rb: 4.5 * 1.08 },
    { bone: "shin" + S, a: [CX + s * 5.5, 123.5, 0], b: [CX + s * 4.4, 146, 0], ra: 4.5 * 1.08, rb: 2.3 },
    { bone: "hip" + S, a: [CX + s * 8.6 * HIP, 84, 0], b: [CX + s * 7.0, 100, 0], ra: 9.4 * HIP, rb: 7.6 });   // her outer hip (helper bone)
}
function capPush(p, A, B, ra, rb, minD) {     // push p out of a tapered capsule to at least minD from its skin
  const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], L2 = dx * dx + dy * dy + dz * dz;
  const t = clip(((p[0] - A[0]) * dx + (p[1] - A[1]) * dy + (p[2] - A[2]) * dz) / L2, 0, 1);
  const cx = A[0] + t * dx, cy = A[1] + t * dy, cz = A[2] + t * dz, r = ra + (rb - ra) * t;
  let ex = p[0] - cx, ey = p[1] - cy, ez = p[2] - cz; const d = Math.hypot(ex, ey, ez);
  const want = r + minD;
  if (d >= want) return d - r;
  if (d < 1e-6) { ex = 0; ey = 0; ez = 1; } else { ex /= d; ey /= d; ez /= d; }
  p[0] = cx + ex * want; p[1] = cy + ey * want; p[2] = cz + ez * want;
  return d - r;
}
// a raised thigh (sitting, crossing her legs): cloth caught under it goes over the top instead (her lap holds it)
function capPushTop(p, A, B, ra, rb, minD, ref) {     // ref: where the cloth wants to be (decides which side, steady from frame to frame)
  const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], L2 = dx * dx + dy * dy + dz * dz;
  const t = clip(((p[0] - A[0]) * dx + (p[1] - A[1]) * dy + (p[2] - A[2]) * dz) / L2, 0, 1);
  const cx = A[0] + t * dx, cy = A[1] + t * dy, cz = A[2] + t * dz, r = ra + (rb - ra) * t, want = r + minD;
  const ex = p[0] - cx, ey = p[1] - cy, ez = p[2] - cz, d = Math.hypot(ex, ey, ez);
  if (d >= want) return false;
  const L = Math.sqrt(L2), ax = dx / L, ay = dy / L, az = dz / L;
  let ux = -ay * -1 * 0, uy = -1, uz = 0; const k = uy * ay; ux = -k * ax; uy = uy - k * ay; uz = -k * az;   // world up, square to the thigh
  const ul = Math.hypot(ux, uy, uz); if (ul < 0.3) return false; ux /= ul; uy /= ul; uz /= ul;
  // sideways from the thigh (across it, square to both): only cloth over the thigh's width goes on top
  const sx = ay * uz - az * uy, sy = az * ux - ax * uz, sz = ax * uy - ay * ux, side = ex * sx + ey * sy + ez * sz;
  if (Math.abs(side) > r * 0.75 || ex * ux + ey * uy + ez * uz > 0) return false;
  if (ref) {                                          // only when its own spot lies over the thigh too (else the cloth hangs past it)
    const rx = ref[0] - cx, ry = ref[1] - cy, rz = ref[2] - cz;
    if (rx * ux + ry * uy + rz * uz < -0.6 * r || t > 0.96) return false;
  }
  const h = Math.sqrt(Math.max(want * want - side * side, 0));
  p[0] = cx + sx * side + ux * h; p[1] = cy + sy * side + uy * h; p[2] = cz + sz * side + uz * h;
  return true;
}
function capDist(p, A, B, ra, rb) {
  const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], L2 = dx * dx + dy * dy + dz * dz;
  const t = clip(((p[0] - A[0]) * dx + (p[1] - A[1]) * dy + (p[2] - A[2]) * dz) / L2, 0, 1);
  return Math.hypot(p[0] - (A[0] + t * dx), p[1] - (A[1] + t * dy), p[2] - (A[2] + t * dz)) - (ra + (rb - ra) * t);
}
Skirt.prototype.restClear = function () {     // how close each point sits to each leg at rest (never pushed further than that)
  if (this.m.clear) return this.m.clear;
  const m = this.m, c = new Float64Array(m.N * LEGCAPS.length);
  for (let v = 0; v < m.N; v++) for (let k = 0; k < LEGCAPS.length; k++) {
    const L = LEGCAPS[k]; c[v * LEGCAPS.length + k] = Math.min(1.6, capDist([m.rest[v * 3], m.rest[v * 3 + 1], m.rest[v * 3 + 2]], L.a, L.b, L.ra, L.rb));
  }
  return (m.clear = c);
};
// one step: dt seconds, M = bone matrices of this frame, opts.boxes = room boxes [x0,x1,y0,y1,z0,z1], opts.floor
Skirt.prototype.step = function (dt, M, opts) {
  opts = opts || {};
  this.rollUp = clip(opts.roll || 0, 0, 1);
  if (this.m.o.skirt.kind === "pencil" && opts.flip) this.rollUp = Math.max(this.rollUp, clip(opts.flip, 0, 1));      // round 2: a tight skirt can't flip up: it rides up (rolled) instead
  const m = this.m, N = m.N, x = this.x, xp = this.xp;
  if (!x) { this.reset(M); return; }
  const T = this.target(M); this.T = T; this.M = M;
  const clear = this.restClear(), NC = LEGCAPS.length;
  // gravity beyond what the rest drape already holds: g - R g (R = the turn of the bones each point rides)
  // spinning (a twirl): the hem flies outward, w^2 r, round her pelvis axis
  const yaw = Math.atan2(M.pelvis[8], M.pelvis[0]);
  let om = this.yaw0 === undefined ? 0 : yaw - this.yaw0; while (om > Math.PI) om -= 2 * Math.PI; while (om < -Math.PI) om += 2 * Math.PI;
  om /= dt; this.yaw0 = yaw; this.om = (this.om || 0) * 0.6 + om * 0.4;
  const spin = Math.min(this.om * this.om, 400), pc = mapp(M.pelvis, CX, 90, -1);
  // her hands on the cloth: a grab pins the nearest points of the skirt (a small pinch, 3 points of a row) to her fingers;
  // the cloth below a pinch hangs from it (the rest drape lets go there)
  this.updateGrabs(M, opts);
  const pinned = Object.keys(this.pins).length > 0, freeW = new Float64Array(N);
  for (const S in this.held) { const v0 = this.held[S].pts[0], i0 = v0 % NA, j0 = Math.floor(v0 / NA);
    for (let v = 0; v < N; v++) { const i = v % NA, j = Math.floor(v / NA); let di = Math.abs(i - i0); di = Math.min(di, NA - di);
      if (di <= 6 && j >= j0 - 2) freeW[v] = Math.max(freeW[v], (1 - di / 7) * clip((j - j0 + 3) / 3, 0, 1)); } }
  if (this.gather) for (let v = 0; v < N; v++) {   // gathered up in front: the whole front hangs from her hands
    const j = Math.floor(v / NA), f = Math.cos(m.phi[v % NA]);
    if (f > -0.1 && j >= this.gather.j - 2) freeW[v] = Math.max(freeW[v], clip(f * 3 + 0.3, 0, 1) * clip((j - this.gather.j + 3) / 3, 0, 1));
  }
  const damp = Math.pow(0.02, dt);              // velocity kept per step (air drag + fabric friction)
  const h2 = dt * dt;
  for (let v = 0; v < N; v++) {
    const t = m.tt[v], k = v * 3;
    if (t <= 0) { xp[k] = T[k]; xp[k + 1] = T[k + 1]; xp[k + 2] = T[k + 2]; x[k] = T[k]; x[k + 1] = T[k + 1]; x[k + 2] = T[k + 2]; continue; }
    const vx = (x[k] - xp[k]) * damp, vy = (x[k + 1] - xp[k + 1]) * damp, vz = (x[k + 2] - xp[k + 2]) * damp;
    xp[k] = x[k]; xp[k + 1] = x[k + 1]; xp[k + 2] = x[k + 2];
    let rx = 0, ry = 0, rz = 0; for (const [b, w] of m.W[v]) { const Mb = M[b]; rx += w * Mb[1]; ry += w * Mb[5]; rz += w * Mb[9]; }
    const dev = Math.min(1, Math.hypot(rx, 1 - ry, rz));
    // the part lying on her lap (riding her thighs once they lift) is held there by the thighs under it
    const sup = m.legW[v] / 0.85 * clip((dev - 0.3) / 0.4, 0, 1);
    const gx = 0, gy = GRAV * Math.max(Math.min(1, 1.5 * dev) * (1 - 0.8 * sup), freeW[v]), gz = 0;
    this.dev[v] = dev;
    const gw = Math.sqrt(t);
    x[k] += vx + gx * gw * h2; x[k + 1] += vy + gy * gw * h2; x[k + 2] += vz + gz * gw * h2;
    if (spin > 1) { const ex = x[k] - pc[0], ez = x[k + 2] - pc[2], r = Math.hypot(ex, ez) || 1, f = Math.min(spin * r * t * t, 6000) * h2; x[k] += ex / r * f; x[k + 2] += ez / r * f; }
    // the rest drape pulls it home (stiff at the waist, loose at the hem); once the bones it rides
    // tip over (her thighs when she sits), the drape no longer holds and gravity takes over
    const a = 1 - Math.pow(1 - Math.max((0.55 * Math.pow(1 - t, 2) + 0.05) * Math.max(0.08, 1 - 1.3 * dev * Math.sqrt(t)) * (1 - 0.9 * freeW[v]), 0.45 * sup), dt * 60);
    x[k] += (T[k] - x[k]) * a; x[k + 1] += (T[k + 1] - x[k + 1]) * a; x[k + 2] += (T[k + 2] - x[k + 2]) * a;
  }
  const E = m.edges, EL = m.elen, p = [0, 0, 0];
  // a raised thigh (sitting, kneeling) is fuller than its capsule along the top and outside: give it room
  const bdev = b => { const B = M[b]; return clip((Math.hypot(B[1], 1 - B[5], B[9]) - 0.3) / 0.35, 0, 1); };
  const CAPS = LEGCAPS.map(L => { const ex = /^(thigh|hip)/.test(L.bone) ? LAP * bdev(L.bone) : 0;
    return [mapp(M[L.bone], L.a[0], L.a[1], L.a[2]), mapp(M[L.bone], L.b[0], L.b[1], L.b[2]), L.ra + ex, L.rb + ex * 0.5, /^thigh/.test(L.bone) ? bdev(L.bone) : 0]; });
  for (let it = 0; it < 6; it++) {
    for (let e = 0; e < EL.length; e++) {
      const a = E[2 * e], b = E[2 * e + 1], ka = a * 3, kb = b * 3;
      const dx = x[kb] - x[ka], dy = x[kb + 1] - x[ka + 1], dz = x[kb + 2] - x[ka + 2], d = Math.hypot(dx, dy, dz) || 1e-9;
      let c = (d - EL[e]) / d; if (c < 0) c *= Math.min(m.tt[a], m.tt[b]) < WAIST_FIRM ? 1 : 0.3;   // cloth resists stretching more than bunching (but just under the waistband it is held smooth)
      const wa = m.tt[a] <= 0 || this.pins[a] ? 0 : 1, wb = m.tt[b] <= 0 || this.pins[b] ? 0 : 1, ws = wa + wb; if (!ws) continue;
      const s = c / ws;
      x[ka] += dx * s * wa; x[ka + 1] += dy * s * wa; x[ka + 2] += dz * s * wa;
      x[kb] -= dx * s * wb; x[kb + 1] -= dy * s * wb; x[kb + 2] -= dz * s * wb;
    }
    for (let v = 0; v < N; v++) {
      if (m.tt[v] <= 0) continue;
      const k = v * 3;
      if (this.pins[v]) { const q = this.pins[v]; x[k] = q[0]; x[k + 1] = q[1]; x[k + 2] = q[2]; continue; }
      p[0] = x[k]; p[1] = x[k + 1]; p[2] = x[k + 2];
      for (let c = 0; c < NC; c++) { const C = CAPS[c];
        if (C[4] > 0.5 && this.kc[v] > 0.3 && capPushTop(p, C[0], C[1], C[2], C[3], Math.max(clear[v * NC + c], 1), pinned ? null : [T[k], T[k + 1], T[k + 2]])) continue;
        capPush(p, C[0], C[1], C[2], C[3], clear[v * NC + c]); }
      // room: furniture boxes and the floor
      if (opts.boxes) for (const b of opts.boxes) {
        if (p[0] > b[0] && p[0] < b[1] && p[1] > b[2] && p[1] < b[3] && p[2] > b[4] && p[2] < b[5]) {
          const up = p[1] - b[2], cands = [[up, 1, b[2] - 0.3], [b[1] - p[0], 0, b[1] + 0.3], [p[0] - b[0], 0, b[0] - 0.3], [b[5] - p[2], 2, b[5] + 0.3]];
          cands.sort((u, w) => u[0] - w[0]); const [, ax, val] = cands[0]; p[ax] = val;
        }
      }
      if (opts.floor !== undefined && p[1] > opts.floor - 0.5) p[1] = opts.floor - 0.5;
      // never further from its skinned spot than the cloth could swing
      const t = m.tt[v], maxD = (1.5 + (16 + 14 * this.dev[v]) * t) * (pinned ? 3 : 1);
      const ex = p[0] - T[k], ey = p[1] - T[k + 1], ez = p[2] - T[k + 2], d = Math.hypot(ex, ey, ez);
      if (d > maxD) { const s = maxD / d; p[0] = T[k] + ex * s; p[1] = T[k + 1] + ey * s; p[2] = T[k + 2] + ez * s; }
      x[k] = p[0]; x[k + 1] = p[1]; x[k + 2] = p[2];
    }
  }
  // round 2: a full skirt rolled up stays rolled (the band doesn't sag down between her knees)
  if (this.rollUp > 0.01 && this.rolledW) for (let v = 0; v < N; v++) if (this.rolledW[v]) {
    const k = v * 3, a = this.rollUp; x[k] += (T[k] - x[k]) * a; x[k + 1] += (T[k + 1] - x[k + 1]) * a; x[k + 2] += (T[k + 2] - x[k + 2]) * a; }
};

const AXH = 13.6 + (HIP - 1) * 6;
const GRIP = { R: [CX - (AXH + 3.5), 88.5, 0.6], L: [CX + (AXH + 3.5), 88.5, 0.6] };
const HIKE_Y = 98;
const HIKE_WAIST = 4, ROLL_BAND = 6, BUNCH = 0.75;                          // at "Head over heels" a full skirt can go up to her waist (the hem a little under the waistband)
const LIFT_TIER = 3;                           // love tier for that (0 Lonely/Distant, 1 Content, 2 Smitten, 3 Head over heels)
// how high the cloth itself lets her lift it: full and shirt skirts gather up; a pencil skirt is too tight to go past mid-thigh
const liftOf = o => o.skirt.kind === "pencil" ? "thigh" : "waist";
const liftLimit = (oid, tier) => OUTFITS[oid] && !OUTFITS[oid].holiday && tier >= LIFT_TIER ? "waist" : "thigh";      // (a pencil skirt gets there by rolling up)                             // a live move may lift her skirt to mid-thigh at most (never to her briefs)
Skirt.prototype.grip = function (M, S) { const g = GRIP[S]; return mapp(M["hand" + S], g[0], g[1], g[2]); };
Skirt.prototype.updateGrabs = function (M, opts) {
  const m = this.m, x = this.x, want = opts.grab || {};
  this.held = this.held || {};
  for (const S of ["R", "L"]) {
    const g = this.grip(M, S);
    if (want[S] && !this.held[S]) {                // take hold: nearest cloth point within reach of her fingers
      let best = -1, bd = 7;
      for (let v = 0; v < m.N; v++) { if (m.tt[v] <= 0.05) continue; const d = Math.hypot(x[v * 3] - g[0], x[v * 3 + 1] - g[1], x[v * 3 + 2] - g[2]); if (d < bd) { bd = d; best = v; } }
      if (best >= 0) { const j = Math.floor(best / NA), i = best % NA; this.held[S] = { pts: [best, j * NA + (i + 1) % NA, j * NA + (i + NA - 1) % NA], off: [x[best * 3] - g[0], x[best * 3 + 1] - g[1], x[best * 3 + 2] - g[2]] }; }
    } else if (!want[S] && this.held[S]) { for (const v of this.held[S].pts) delete this.pins[v]; delete this.held[S]; }
    const h = this.held[S]; if (!h) continue;
    // the offset closes over a few frames (her fingers close on the cloth)
    h.off = h.off.map(c => c * 0.7);
    let q = [g[0] + h.off[0], g[1] + h.off[1], g[2] + h.off[2]];
    const hike = opts.allowHike ? "free" : opts.hike === "waist" && liftOf(m.o) === "waist" ? "waist" : "thigh";
    if (hike !== "free") {                         // content rule: in pelvis terms, no higher than mid-thigh (or her waist, when she's close enough to him)
      const Pi = minv(M.pelvis), l = mapp(Pi, q[0], q[1], q[2]);
      const lim = m.rest[h.pts[0] * 3 + 1] - (m.o.skirt.hem - (hike === "waist" ? m.top + HIKE_WAIST : HIKE_Y));      // the hem rises about as far as the pinch does
      if (l[1] < lim) { l[1] = lim; q = mapp(M.pelvis, l[0], l[1], l[2]); }
    }
    if (m.o.skirt.kind === "pencil") {             // a tight skirt only gives a little: the pinch stays near its own spot
      const v0 = h.pts[0] * 3, T = this.T || x, ex = q[0] - T[v0], ey = q[1] - T[v0 + 1], ez = q[2] - T[v0 + 2], d = Math.hypot(ex, ey, ez), cap = 4 + (hike === "free" ? 30 : 0);
      if (d > cap) q = [T[v0] + ex * cap / d, T[v0 + 1] + ey * cap / d, T[v0 + 2] + ez * cap / d];
    }
    h.q = q;
    h.pts.forEach((v, n) => { const k = v * 3; this.pins[v] = n === 0 ? q : [q[0] + (x[k] - x[h.pts[0] * 3]) * 0.5, q[1], q[2] + (x[k + 2] - x[h.pts[0] * 3 + 2]) * 0.5]; });
  }
  // a tight skirt can't be gathered: holding it at her sides she rolls it up instead, the hem following her hands
  // (no higher than mid-thigh, or close under her waist when she's close enough to him)
  if (m.o.skirt.kind === "pencil") {
    const hs = ["R", "L"].filter(S => this.held[S]); let want = 0;
    if (hs.length) {
      let yl = 0; for (const S of hs) { const g = this.grip(M, S); yl += mapp(minv(M.pelvis), g[0], g[1], g[2])[1]; } yl /= hs.length;
      const lim = opts.allowHike ? m.top + HIKE_WAIST + 6 : opts.hike === "waist" ? m.top + HIKE_WAIST + ROLL_BAND : HIKE_Y;
      want = clip(m.o.skirt.hem - Math.max(yl + 1.5, lim), 0, 80);
    }
    this.roll = (this.roll || 0) + (want - (this.roll || 0)) * (want > (this.roll || 0) ? 0.6 : 0.35);
  }
  // lifting right up (hike "waist", both hands): she gathers the front of the skirt between her hands
  if (this.gather) { for (const v of this.gather.pts) delete this.pins[v]; this.gather = null; }
  const HR = this.held.R, HL = this.held.L;
  if (opts.hike === "waist" && liftOf(m.o) === "waist" && HR && HL && HR.q && HL.q) {
    const vR = HR.pts[0], vL = HL.pts[0], j = m.NV - 2, iR = vR % NA, iL = vL % NA, pts = [];      // she gathers the hem itself up into her hands
    // columns from her right hand round the front to her left hand (front centre is column 0)
    const span = []; for (let i = iR; i !== iL; i = (i + 1) % NA) span.push(i); span.push(iL);
    if (span.length > NA / 2 + 4) { span.length = 0; for (let i = iR; i !== iL; i = (i + NA - 1) % NA) span.push(i); span.push(iL); }
    const lift = clip((M.pelvis[7] + 92 - (HR.q[1] + HL.q[1]) / 2) / 18, 0, 1);         // hands up at her waist: gathered in full
    const jm = Math.round(m.NV * 0.5);
    if (lift > 0.05) {
      for (let n = 1; n < span.length - 1; n++) {
        const v = j * NA + span[n], u = n / (span.length - 1), k = v * 3;
        const g = [HR.q[0] + (HL.q[0] - HR.q[0]) * u, HR.q[1] + (HL.q[1] - HR.q[1]) * u + 2 * Math.sin(Math.PI * u), HR.q[2] + (HL.q[2] - HR.q[2]) * u + 3 * Math.sin(Math.PI * u)];
        this.pins[v] = [x[k] + (g[0] - x[k]) * lift, x[k + 1] + (g[1] - x[k + 1]) * lift, x[k + 2] + (g[2] - x[k + 2]) * lift]; pts.push(v);
        // a long skirt doubles over below her hands: she bunches the middle of it up into her hands too, so the
        // fold rides up with the hem instead of hanging down over her thighs
        const vm = jm * NA + span[n], km = vm * 3, gm = [g[0], g[1] + 3, g[2] - 1.5];
        if (jm > 2 && jm < j - 2) { this.pins[vm] = [x[km] + (gm[0] - x[km]) * lift * BUNCH, x[km + 1] + (gm[1] - x[km + 1]) * lift * BUNCH, x[km + 2] + (gm[2] - x[km + 2]) * lift * BUNCH]; pts.push(vm); }
      }
      this.gather = { j, pts };
    }
  }
  // phase 8 round 2 (lead-up scenes): opts.flip 0..1 = the back of a full skirt flipped up over her hips, the way the
  // approved bend-over art has it: the back panel lies folded up over her seat and lower back, the sides hang down
  // over her hips like a curtain. The back columns are pinned (in pelvis terms) on a path up her back.
  if (this.flipPts) { for (const v of this.flipPts) delete this.pins[v]; this.flipPts = null; }
  const fl = clip(opts.flip || 0, 0, 1);
  this.flipNow = m.o.skirt.kind !== "pencil" ? fl : 0;
  if (fl > 0.01 && m.o.skirt.kind !== "pencil") {
    const R = m.rest, pts = [], top = m.top, span = m.hemMax - top;
    for (let v = 0; v < m.N; v++) {
      const i = v % NA, c = -Math.cos(m.phi[i]), t = m.tt[v];
      if (t < 0.12) continue;
      // (21 Dec) the robe: only the middle of the back folds up; its sides keep hanging the way they do when she bends over
      const wc = m.o.kind === "robe" ? clip((c - 0.72) * 4, 0, 1) : clip(c * 1.7 - 0.25, 0, 1); if (wc <= 0) continue;
      const k = v * 3, y = R[k + 1], ox = R[k] - CX, oz = R[k + 2], rl = Math.hypot(ox, oz) || 1;
      // folded over: a point t of the way down the skirt ends t of the way back up from the waist (a little shorter,
      // the fold takes some cloth), lying on the panel under it
      const yu = top + 7 - (y - top) * 0.13, th = 1.2 + 1.4 * t;      // (never above the waistband: pinned in pelvis terms, it would stand off a bent back)
      const j0 = clip(Math.round((Math.max(yu, top) - m.y0) / m.dy), 0, m.NV - 1), a = (j0 * NA + i) * 3;
      const bx = R[a] - CX, bz = R[a + 2], bl = Math.hypot(bx, bz) || 1;
      const lx = CX + bx + bx / bl * th, lz = bz + bz / bl * th;
      const q = mapp(M.pelvis, lx, yu, lz), w = fl * wc * clip(t * 2.2, 0, 1);
      if (w < 0.03) continue;
      this.pins[v] = [x[k] + (q[0] - x[k]) * w, x[k + 1] + (q[1] - x[k + 1]) * w, x[k + 2] + (q[2] - x[k + 2]) * w]; pts.push(v);
    }
    this.flipPts = pts;
  }
};

// inside test on the quarter-pixel sample grid (exact at the sample points, so the rest pose is unchanged)
function insideLUT(m) {
  if (m.lut) return m.lut;
  const o = m.o, x0 = 0, nx = 84 * 4, y0 = Math.floor(m.top) - 1, ny = Math.ceil(m.hemMax + 3 - y0) * 4;
  const L = [new Uint8Array(nx * ny), new Uint8Array(nx * ny)];
  for (let b = 0; b < 2; b++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) L[b][j * nx + i] = skirtIn(o, x0 + (i + 0.5) / 4, y0 + (j + 0.5) / 4, b === 1) ? 1 : 0;
  m.lut = { L, nx, ny, x0, y0 };
  return m.lut;
}
function lutIn(T, X, Y, back) {
  const i = Math.round((X - T.x0) * 4 - 0.5), j = Math.round((Y - T.y0) * 4 - 0.5);
  if (i < 0 || j < 0 || i >= T.nx || j >= T.ny) return false;
  return T.L[back ? 1 : 0][j * T.nx + i] === 1;
}
const BUF = {};

// ------------------------------------------------------------------ drawing the skirt mesh into the body canvas
const SS = 4, TOP_Y = 63, WAIST_BAND = 9, NSTEADY = 0.4, WAIST_FIRM = 0.2, BEND_TOP = 0.25, BACK_COVER = 5;
function rasterSkirt(sk, o, form, cv, idx, ox, oy, slack, out) {
  const Rp = sk.M.pelvis, isRest = [0, 1, 2, 4, 5, 6, 8, 9, 10].every((q, j) => Math.abs(Rp[q] - (j % 4 === 0 ? 1 : 0)) < 1e-12);
  const m = sk.m, X = sk.xs || sk.x, w = cv.w, h = cv.h, nr = normals(m, X), n1 = (sk.ns && sk.ns.length === m.N * 3) ? sk.ns : nr, n0 = m.n0, R0 = m.rest;
  const NS = SS * SS, LUT = insideLUT(m);
  const key = w + "x" + h; if (!BUF[key]) BUF[key] = { bz: new Float32Array(w * h * NS), bt: new Int32Array(w * h * NS) };
  const { bz, bt } = BUF[key];
  const T = m.tris, nt = T.length / 3;
  const sxy = new Float64Array(m.N * 2);
  let gx0 = w, gy0 = h, gx1 = -1, gy1 = -1;
  for (let v = 0; v < m.N; v++) { sxy[v * 2] = X[v * 3] + ox; sxy[v * 2 + 1] = X[v * 3 + 1] + oy; }
  for (let v = 0; v < m.N; v++) { const a = sxy[v * 2], b = sxy[v * 2 + 1]; if (a < gx0) gx0 = a; if (a > gx1) gx1 = a; if (b < gy0) gy0 = b; if (b > gy1) gy1 = b; }
  gx0 = Math.max(0, Math.floor(gx0)); gy0 = Math.max(0, Math.floor(gy0)); gx1 = Math.min(w - 1, Math.floor(gx1)); gy1 = Math.min(h - 1, Math.floor(gy1));
  for (let py = gy0; py <= gy1; py++) { const a = (py * w + gx0) * NS, b = (py * w + gx1 + 1) * NS; bz.fill(-Infinity, a, b); bt.fill(-1, a, b); }
  const bary = (t, px, py) => {
    const a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2];
    const ax = sxy[a * 2], ay = sxy[a * 2 + 1], bx = sxy[b * 2], by = sxy[b * 2 + 1], cx = sxy[c * 2], cy = sxy[c * 2 + 1];
    const den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(den) < 1e-12) return null;
    const l1 = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / den, l2 = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / den;
    return [l1, l2, 1 - l1 - l2, a, b, c];
  };
  const restSide = B => { const z = B[0] * R0[B[3] * 3 + 2] + B[1] * R0[B[4] * 3 + 2] + B[2] * R0[B[5] * 3 + 2]; return z >= 0 ? 1 : -1; };
  for (let t = 0; t < nt; t++) {
    const a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2];
    const ax = sxy[a * 2], ay = sxy[a * 2 + 1], bx = sxy[b * 2], by = sxy[b * 2 + 1], cx = sxy[c * 2], cy = sxy[c * 2 + 1];
    const den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(den) < 1e-12) continue;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(w - 1, Math.floor(Math.max(ax, bx, cx)));
    const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(h - 1, Math.floor(Math.max(ay, by, cy)));
    const za = X[a * 3 + 2], zb = X[b * 3 + 2], zc = X[c * 3 + 2];
    const rxa = R0[a * 3], rxb = R0[b * 3], rxc = R0[c * 3], rya = R0[a * 3 + 1], ryb = R0[b * 3 + 1], ryc = R0[c * 3 + 1], rza = R0[a * 3 + 2], rzb = R0[b * 3 + 2], rzc = R0[c * 3 + 2];
    for (let py = y0; py <= y1; py++) for (let j = 0; j < SS; j++) { const Y = py + (j + 0.5) / SS;
      for (let px = x0; px <= x1; px++) for (let i = 0; i < SS; i++) {
        const Xs = px + (i + 0.5) / SS;
        const l1 = ((by - cy) * (Xs - cx) + (cx - bx) * (Y - cy)) / den; if (l1 < -1e-9) continue;
        const l2 = ((cy - ay) * (Xs - cx) + (ax - cx) * (Y - cy)) / den; if (l2 < -1e-9) continue;
        const l3 = 1 - l1 - l2; if (l3 < -1e-9) continue;
        const z = l1 * za + l2 * zb + l3 * zc, q = (py * w + px) * NS + j * SS + i; if (z <= bz[q]) continue;
        const rx = l1 * rxa + l2 * rxb + l3 * rxc, ry = l1 * rya + l2 * ryb + l3 * ryc, back = l1 * rza + l2 * rzb + l3 * rzc < 0;
        if (!lutIn(LUT, back ? 2 * CX - rx : rx, ry, back)) continue;
        bz[q] = z; bt[q] = t;
      } }
  }
  const lining = out.lining;
  for (let py = gy0; py <= gy1; py++) for (let px = gx0; px <= gx1; px++) {
    const base = (py * w + px) * NS;
    let cnt = 0, best = -1, bzb = -Infinity;
    for (let s = 0; s < NS; s++) if (bt[base + s] >= 0) { cnt++; if (bz[base + s] > bzb) { bzb = bz[base + s]; best = bt[base + s]; } }
    if (cnt < 8) continue;
    // the pixel's own values at its centre, from the triangle that covers the centre (else the nearest one in front)
    let tri = best, B = null;
    for (let s of [5, 6, 9, 10]) { const tc = bt[base + s]; if (tc >= 0) { const Bc = bary(tc, px + 0.5, py + 0.5); if (Bc && Bc[0] > -1e-9 && Bc[1] > -1e-9 && Bc[2] > -1e-9) { tri = tc; B = Bc; break; } } }
    if (!B) B = bary(tri, px + 0.5, py + 0.5); if (!B) continue;
    const wz = B[0] * X[B[3] * 3 + 2] + B[1] * X[B[4] * 3 + 2] + B[2] * X[B[5] * 3 + 2];
    const k = py * w + px, cur = cv.owner[k];
    const sd = restSide(B);
    if (cur >= 0) { const sl = slack(cur, form, k); if (wz < cv.z[k] - sl) continue; }
    const rx = B[0] * R0[B[3] * 3] + B[1] * R0[B[4] * 3] + B[2] * R0[B[5] * 3], ry = B[0] * R0[B[3] * 3 + 1] + B[1] * R0[B[4] * 3 + 1] + B[2] * R0[B[5] * 3 + 1];
    const Xv = sd < 0 ? 2 * CX - rx : rx;
    // (round 2) see-through cloth: over her body it only leaves a note (where, how far out, which cloth point);
    // lingerie.js tints what's underneath. Clear of her body it's drawn as cloth.
    const SH = out.sheer;
    if (SH) { SH.m[k] = 1; SH.z[k] = wz; SH.x[k] = Xv; SH.y[k] = ry; SH.s[k] = sd; if (cur >= 0) continue; }
    // the locked light, turned with the cloth (rest geometric normal n0 -> current n1)
    const a0 = [0, 0, 0], a1 = [0, 0, 0];
    for (let d = 0; d < 3; d++) { a0[d] = B[0] * n0[B[3] * 3 + d] + B[1] * n0[B[4] * 3 + d] + B[2] * n0[B[5] * 3 + d]; a1[d] = B[0] * n1[B[3] * 3 + d] + B[1] * n1[B[4] * 3 + d] + B[2] * n1[B[5] * 3 + d]; }
    const L = skirtNormal(o, Xv, ry);
    let sh = sd < 0 ? [-L[0], L[1], -L[2]] : L;                    // the back half (rest local), mirrored like her back
    const l0 = Math.hypot(...a0) || 1, l1 = Math.hypot(...a1) || 1; for (let d = 0; d < 3; d++) { a0[d] /= l0; a1[d] /= l1; }
    // her pelvis turn first (so turning round keeps the locked light), then the cloth's own bend
    if (!isRest) { sh = mdir(Rp, sh[0], sh[1], sh[2]); const b0 = mdir(Rp, a0[0], a0[1], a0[2]);
      const same = Math.abs(b0[0] - a1[0]) + Math.abs(b0[1] - a1[1]) + Math.abs(b0[2] - a1[2]) < 1e-9;
      // near the waistband the cloth lies close on her body: only part of its own bend turns the light there
      // (small shifts of a tight cloth otherwise flip whole tone bands from one frame to the next)
      const tv = B[0] * m.tt[B[3]] + B[1] * m.tt[B[4]] + B[2] * m.tt[B[5]], wB = BEND_TOP + (1 - BEND_TOP) * clip(tv / 0.35, 0, 1);
      const a2 = [b0[0] + (a1[0] - b0[0]) * wB, b0[1] + (a1[1] - b0[1]) * wB, b0[2] + (a1[2] - b0[2]) * wB], l2 = Math.hypot(...a2) || 1;
      if (!same) sh = rotBetween(b0, [a2[0] / l2, a2[1] / l2, a2[2] / l2], sh); }
    // the waistband: the top rows turn with her waist (like the bodice just above), easing into the cloth's own
    // light further down, so the seam between bodice and skirt never shows a line while she bends or reaches
    if (!isRest && sk.M.spine && ry < TOP_Y + WAIST_BAND) {
      let tb = Math.max(0, (ry - TOP_Y) / WAIST_BAND); tb = tb * tb * (3 - 2 * tb);
      const Ls = sd < 0 ? [-L[0], L[1], -L[2]] : L, st = mdir(sk.M.spine, Ls[0], Ls[1], Ls[2]);
      const q = [st[0] * (1 - tb) + sh[0] * tb, st[1] * (1 - tb) + sh[1] * tb, st[2] * (1 - tb) + sh[2] * tb], ql = Math.hypot(...q) || 1;
      sh = [q[0] / ql, q[1] / ql, q[2] / ql];
    }
    let rz = 0; for (let q = 0; q < 3; q++) rz += B[q] * nr[B[q + 3] * 3 + 2];
    const inner = rz < 0;                                          // we see the inside of the cloth (the lining; from the cloth as it is now)
    if (inner) sh = [-sh[0], -sh[1], -sh[2]];
    cv.owner[k] = idx; cv.z[k] = wz; cv.lx[k] = rx; cv.ly[k] = ry; cv.side[k] = sd;
    cv.nx[k] = sh[0]; cv.ny[k] = sh[1]; cv.nz[k] = sh[2];
    if (lining) lining[k] = inner ? 1 : 0;
  }
}
function rotBetween(a, b, v) {                 // rotate v by the smallest rotation taking unit a to unit b
  const cx = a[1] * b[2] - a[2] * b[1], cy = a[2] * b[0] - a[0] * b[2], cz = a[0] * b[1] - a[1] * b[0], c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  if (c < -0.999) return [-v[0], v[1], -v[2]];
  const k = 1 / (1 + c);
  const r0 = [1 - (cy * cy + cz * cz) * k, -cz + cx * cy * k, cy + cx * cz * k], r1 = [cz + cx * cy * k, 1 - (cx * cx + cz * cz) * k, -cx + cy * cz * k], r2 = [-cy + cx * cz * k, cx + cy * cz * k, 1 - (cx * cx + cy * cy) * k];
  return [r0[0] * v[0] + r0[1] * v[1] + r0[2] * v[2], r1[0] * v[0] + r1[1] * v[1] + r1[2] * v[2], r2[0] * v[0] + r2[1] * v[1] + r2[2] * v[2]];
}

// ------------------------------------------------------------------ painting garment pieces onto the drawn body
// view coords: the locked sprite's pixel for this point (seen from behind: the locked back sprite's, mirrored)
const vx = (cv, i) => cv.side[i] < 0 ? 2 * CX - cv.lx[i] : cv.lx[i];
function paint(ctx, material, pieces, opt) {
  opt = opt || {};
  const { cv, img, tone, NAME, BASE, n } = ctx, Rm = RAMPS[material];
  for (let i = 0; i < n; i++) {
    const b = BASE[i]; if (!b) continue;
    const pc = pieces[b]; if (!pc) continue;
    const X = vx(cv, i), Y = cv.ly[i];
    if (!pc(X, Y, NAME[i], cv.side[i], i)) continue;
    let t = Math.trunc(Math.min(Math.max(tone[i], 1), Rm.length - 1)) + (opt.shift || 0) + (opt.shiftFn ? opt.shiftFn(Math.floor(X), Math.floor(Y)) : 0);
    let RR = Rm;
    if (opt.pattern) { const pv = opt.pattern(Math.floor(X), Math.floor(Y), X, cv.side[i]); if (Array.isArray(pv)) { RR = RAMPS[pv[0]]; t += pv[1]; } else t += pv; }
    if (ctx.lining && ctx.lining[i] && b === "skirt") t = Math.max(t - 1, 3);           // the inside: a shade darker, never black
    img[i] = RR[clip(Math.trunc(t), 1, RR.length - 1)];
  }
}
// a view of the drawn picture through the locked sprite's pixel grid (for hand-placed details)
function restView(ctx, sideWant, forms) {
  const { cv, img, BASE, n } = ctx, map = new Map();
  for (let i = 0; i < n; i++) {
    const b = BASE[i]; if (!b || forms.indexOf(b) < 0) continue;
    if ((cv.side[i] < 0 ? -1 : 1) !== sideWant) continue;
    const key = Math.floor(vx(cv, i)) * 1000 + Math.floor(cv.ly[i]);
    const l = map.get(key); if (l) l.push(i); else map.set(key, [i]);
  }
  return {
    get: (x, y) => { const l = map.get(x * 1000 + y); return l ? img[l[0]] : undefined; },
    has: (x, y) => map.has(x * 1000 + y),
    name: (x, y) => { const l = map.get(x * 1000 + y); return l ? ctx.NAME[l[0]] : ""; },
    set: (x, y, c) => { const l = map.get(x * 1000 + y); if (l) for (const i of l) img[i] = c; },
  };
}
const inR = (c, k) => !!c && RAMPS[k].indexOf(c) >= 0;

// ------------------------------------------------------------------ an outfit, worn: state + the render hooks
function Outfit(oid) {
  const o = OUTFITS[oid]; if (!o) throw new Error("no outfit " + oid);
  this.oid = oid; this.o = o; this.skirt = new Skirt(oid);
  this.state = { apron: o.apron ? "worn" : null };
  const shoeAfter = s => JB.FORMS.findIndex(f => f.name === "foot" + s);
  const neckIdx = JB.FORMS.findIndex(f => f.name === "neck");
  const st = o.shoes ? o.shoes[0] : null;
  this.skirtForm = { name: "skirt", mat: o.cloth, after: neckIdx, prio: -1 };
  this.shoeForms = !o.shoes ? [] : [-1, 1].map(s => ({ name: "shoe" + s, mat: "shoe_" + o.shoes[1], bone: s < 0 ? "footR" : "footL", shape: ShoeShape(st, s), after: shoeAfter(s), prio: -1 }));
  this.trimForms = o.fur ? santaForms(o) : [];
}
Outfit.prototype.reset = function (M) { this.skirt.reset(M); this.tail = null; };
// what gets drawn: the solver's points through a small steadying filter. Moves of a pixel or more pass straight
// through; sub-pixel shivering (the solver settling against her legs) is smoothed out, so edges don't flicker
Skirt.prototype.steady = function () {
  const x = this.x, N = this.m.N; if (!this.xs || this.xs.length !== x.length) { this.xs = Float64Array.from(x); return; }
  const xs = this.xs;
  for (let v = 0; v < N; v++) {
    const k = v * 3, dx = x[k] - xs[k], dy = x[k + 1] - xs[k + 1], dz = x[k + 2] - xs[k + 2], d = Math.hypot(dx, dy, dz);
    const a = this.pins[v] ? 1 : Math.min(1, STEADY + (d / 2.5) * (d / 2.5));
    xs[k] += dx * a; xs[k + 1] += dy * a; xs[k + 2] += dz * a;
  }
  // the light follows the cloth's slow folds, not every small ripple: the drawn normals ease toward the new ones
  const n = normals(this.m, xs);
  if (!this.ns || this.ns.length !== n.length) { this.ns = n; return; }
  const ns = this.ns;
  for (let v = 0; v < N; v++) { const k = v * 3;
    const qx = ns[k] + (n[k] - ns[k]) * NSTEADY, qy = ns[k + 1] + (n[k + 1] - ns[k + 1]) * NSTEADY, qz = ns[k + 2] + (n[k + 2] - ns[k + 2]) * NSTEADY, l = Math.hypot(qx, qy, qz) || 1;
    ns[k] = qx / l; ns[k + 1] = qy / l; ns[k + 2] = qz / l; }
};
Outfit.prototype.step = function (dt, M, opts) {
  this.skirt.step(dt, M, opts); this.skirt.steady(); if (this.o.scarfTail) tailStep(this, dt, M, opts && opts.left);
  // seated or kneeling in an everyday move: the shadowed fold of the skirt between her thighs hides her briefs
  const td = b => clip((Math.hypot(M[b][1], 1 - M[b][5], M[b][9]) - 0.3) / 0.35, 0, 1);
  this.modest = !(opts && (opts.allowHike || opts.hike === "waist" || opts.natural)) && Math.max(td("thighL"), td("thighR")) > 0.3;
};
Outfit.prototype.garb = function () {
  // a raised thigh is fuller than the cloth's collision capsule: let the lap cloth win a little more depth there
  const Mb = this.skirt.M, td = b => Mb && Mb[b] ? clip((Math.hypot(Mb[b][1], 1 - Mb[b][5], Mb[b][9]) - 0.3) / 0.35, 0, 1) : 0;
  const lapSl = 3 + 9 * Math.max(td("thighL"), td("thighR"));
  const self = this, o = this.o, sk = this.skirt, form = this.skirtForm, B = o.back || {};
  const top = o.skirt.top !== undefined ? o.skirt.top : 64.0, pen = isPencil(o), C = RAMPS[o.cloth];
  const pr = o.print || (o.stripes ? P.stripes : null), TC = o.top || o.cloth, tpr = o.top ? o.topPrint || null : pr, PT = o.pants;
  let lining = null, sheer = null;
  form.raster = (cv, idx, M, ox, oy, slack) => { const N = cv.w * cv.h; lining = new Uint8Array(N);
    sheer = o.sheer ? { m: new Uint8Array(N), z: new Float64Array(N), x: new Float64Array(N), y: new Float64Array(N), s: new Int8Array(N) } : null;
    rasterSkirt(sk, o, form, cv, idx, ox, oy, slack, { lining, sheer }); };
  const isFront = (cv, i) => cv.side[i] >= 0;
  const g = {
    forms: (o.pants ? [] : [form]).concat(this.state.shoes === "off" ? [] : this.shoeForms, this.trimForms),      // round 3: strip rummy takes her shoes off
    slack: { "skirt>torso": 3, "skirt>thigh": lapSl, "skirt>seat": lapSl, "skirt>calf": 3, "skirt>neck": 3, "forearm>skirt": 6, "hand>skirt": 6, "upperarm>skirt": 0, "breast>skirt": 0,
      "shoe>foot": 6, "shoe>calf": 6 },
    // seen from behind, a skirt nobody is holding always covers her seat and the backs of her thighs (the cloth
    // can trail her body by a few pixels as she moves; her briefs must never show through it)
    slackBack: Object.keys(sk.pins || {}).length ? null : { "skirt>thigh": lapSl + BACK_COVER, "skirt>seat": lapSl + BACK_COVER, "skirt>torso": 3 + BACK_COVER },
    // cloth over the bust: one soft drape (standing rule of the locked outfits)
    nmod: f => /^breast/.test(f.name) ? n => { const nx = n[0] * 0.6, ny = n[1] < 0 ? n[1] * 0.3 : n[1] * 0.8; return [nx, ny, Math.sqrt(clip(1 - nx * nx - ny * ny, 0, 1))]; } : null,
    mods(cv, mods, NAME, n) {
      for (let i = 0; i < n; i++) {
        if (o.fur && NAME[i].startsWith("fur")) { const u = Math.floor(cv.lx[i]), v = Math.floor(cv.ly[i]); mods[i] += 0.16 + FURRY[(u * 5 + v * 3 + 700) % 11]; continue; }
        if (NAME[i] === "hat") { const d = cv.lx[i] - CX; mods[i] += 0.05 + 0.09 * Math.sin(d * 0.75 + cv.ly[i] * 0.45); continue; }
        if (NAME[i] !== "skirt") continue;
        const X = vx(cv, i), Y = cv.ly[i], g = skirtGeom(o, X, Y);
        mods[i] += 0.06 + (pen ? 0.04 : 0.10) * Math.cos(g.ph) * (0.3 + g.t);
        if (!pen) {
          const hm = hemAt(o, X, Y, cv.side[i] < 0);
          if (Y > hm - 1.6 && Math.cos(g.ph) < 0.2) mods[i] -= 0.18;
          if (Y < top + 3) mods[i] -= 0.08;
        }
      }
    },
    smoothPre(mask, sel, n, cv) {
      const LY = cv.ly, sm = mask("skirt");
      const body = sel(["torso", "breast-1", "breast1"], i => LY[i] < 62);
      if (PT) {                                      // sturdy cotton twill: hips and seat read as one plain shape
        const hips = new Uint8Array(n);
        const low = sel(["torso", "seat-1", "seat1"], i => LY[i] >= 66), legs = sel(["thigh-1", "thigh1"], i => LY[i] < 100);
        for (let i = 0; i < n; i++) hips[i] = low[i] || legs[i] ? 1 : 0;
        return [[body, 1.8], [hips, 3.2]]; }
      if (o.skirt.kind === "shirt") { const m = new Uint8Array(n); for (let i = 0; i < n; i++) m[i] = body[i] || (sm[i] && LY[i] < 72) ? 1 : 0; return [[m, 1.8], [sm, 0.9]]; }
      return [[body, 1.8], [sm, 0.7]];
    },
    shadows(LY) {
      const ARMS = ["upperarm-1", "upperarm1", "forearm-1", "forearm1", "hand-1", "hand1"];
      return [[["torso"], ["breast-1", "breast1"], i => LY[i] > 51.5], [["torso"], ARMS, i => LY[i] > 50],
        [["upperarm-1", "upperarm1"], ["breast-1", "breast1"], null], [["thigh-1"], ["thigh1"], i => LY[i] > 92],
        [["breast-1"], ["breast1"], i => LY[i] > 49 && LY[i] < 54], [["face"], ["fringe", "locks"], null], [["hair_back", "locks"], ["face"], null],
        [["neck"], ["face"], null], [["hair_back"], ["rolls"], null], [["skirt"], ["forearm-1", "forearm1", "hand-1", "hand1"], null]];
    },
    paint(ctx) {
      ctx.lining = lining;
      const { cv } = ctx;
      const split = o.skirt.split;
      const frontGap = (x, y) => split ? Math.abs(x - CX) < (y - split) * 0.5 : false;
      // the bodice stops at the waist: below it the skirt is the dress (so a lifted skirt shows her briefs)
      // phase 8 round 2: state.shoulders "R" (the strap: off her right shoulder) / "both" (the after look): the bodice on that
      // side is rolled down to the top of her bra and the sleeve has slid down her upper arm (approved strap_A / after_B)
      // round 3: "slip" = off both shoulders at the strap's line (the first undress beat)
      const offS = self.state.shoulders, off = x => offS === "both" || offS === "slip" || (offS === "R" && x < CX + 2.5) || (offS === "L" && x > CX + 1.5);
      // review fix (the person: mid-slide the sleeve looked like a glitch with skin showing through): state.shouldersT 0..1
      // slides it. The bodice edge comes down from above her shoulder to its line, the sleeve slides down her arm as one band
      // (person 19 Dec, screenshot) the strap ("R") stops and stays partway: shoulder bare, the sleeve slid a little way
      // down her upper arm, the bodice edge just lowered on that side. Her other side stays as worn.
      const sT = offS ? (offS === "R" ? STRAP_END : 1) * clip(self.state.shouldersT === undefined || self.state.shouldersT === null ? 1 : self.state.shouldersT, 0, 1) : 1;
      // (person 20 Dec: the point of the strap is to show more) the strap side's neckline goes all the way down to the
      // bra-top line (as low as the no-nipple check allows, like after_B) while the shoulder/sleeve stop partway
      const lT = offS ? clip(self.state.shouldersT === undefined || self.state.shouldersT === null ? 1 : self.state.shouldersT, 0, 1) : 1;
      const offLine = x => (offS === "R" ? OFF_Y_STRAP : offS === "both" ? OFF_Y_BOTH : OFF_Y) + 0.9 * clip((Math.abs(x - CX) - 9) / 5, 0, 1) - (1 - lT) * 11 - (offS === "R" ? 0.75 * clip(x - (CX - 3.5), 0, 6) : 0);      // (R) rising diagonally across the cleft to meet the neckline on her other side
      const dropped = (x, y) => !off(x) || y > offLine(x);
      const S1 = { short: 54, cap: 48.5, puff: 53, rolled: 55, flutter: 50.5, long: 82 }[o.sleeves] || 48.5;
      const SL = [40 + (OFF_SLEEVE[0] - 40) * sT, S1 + (OFF_SLEEVE[1] - S1) * sT];
      const bodice0 = (x, y, nm, s) => y < (PT ? PT.waist : top + 1.5) && (s < 0 ? backNeckOk(o, x, y) && !(B.back_rise && y >= hemAt(o, x, y, true)) : neckOk(o, x, y) && !frontGap(x, y));
      const bodice = (x, y, nm, s) => bodice0(x, y, nm, s) && dropped(x, y);
      const sleeve = (x, y) => off(x) ? (y > SL[0] && y < SL[1]) : sleeveOk(o, y, "upperarm");
      const arms = { upperarm: sleeve, forearm: (x, y) => sleeveOk(o, y, "forearm") };
      paint(ctx, TC, { torso: bodice, breast: (x, y) => neckOk(o, x, y) && dropped(x, y), ...arms, ...(o.top ? {} : { skirt: () => true }) }, { pattern: tpr });
      if (o.top) paint(ctx, o.cloth, { skirt: () => true }, { pattern: pr });
      if (PT) {                                       // capri pants: hips, seat and legs down to the hem, with a darker turn-up
        const leg = (x, y) => y < PT.hem;
        paint(ctx, o.cloth, { torso: (x, y) => y >= PT.waist, seat: (x, y) => y >= PT.waist, thigh: leg, calf: leg });
        paint(ctx, o.cloth, { calf: (x, y) => y >= PT.hem - 1.6 && y < PT.hem }, { shift: 1 });
        paint(ctx, TC, { seat: (x, y) => y < PT.waist, thigh: (x, y) => y < PT.waist });                      // it comes down over her hips
        const ribs = (x, y) => y >= PT.waist - 2 && y < PT.waist; paint(ctx, TC, { torso: ribs, seat: ribs, thigh: ribs }, { shift: -1 });          // the cardigan's ribbed hem
      }
      if (o.cardigan) {                               // worn open over a plain shell
        const shell = (x, y, nm, s) => s >= 0 && y < (PT ? PT.waist - 5 : top) && neckOk(o, x, y) && Math.abs(x - CX) < 3.2 + clip((52 - y) * 0.16, 0, 1.4);
        const rib = (x, y, nm, s) => s >= 0 && !shell(x, y, nm, s) && y < (PT ? PT.waist : top) && neckOk(o, x, y) && Math.abs(x - CX) < 4.4 + clip((52 - y) * 0.16, 0, 1.4);
        paint(ctx, TC, { torso: rib, breast: rib }, { shift: -1 }); paint(ctx, o.cardigan, { torso: shell, breast: shell });
      }
      if (offS) {                                     // the rolled edge: a darker band along the top of the dropped cloth
        const roll = (x, y) => off(x) && y > offLine(x) && y < offLine(x) + 1.6;
        paint(ctx, o.cloth, { torso: (x, y, nm, s) => bodice0(x, y, nm, s) && roll(x, y), breast: (x, y) => neckOk(o, x, y) && roll(x, y),
          upperarm: (x, y) => off(x) && offS !== "R" && sT > 0.95 && y > SL[0] && y < SL[0] + 1.6 }, { shift: -1 });
      }
      if (o.sleeves === "puff") paint(ctx, o.cloth, { upperarm: (x, y) => 51.5 < y && y < 53 }, { shift: 1 });
      if (o.sleeves === "rolled") paint(ctx, o.cloth, { upperarm: (x, y) => 52.5 < y && y < 55 }, { shift: 1 });
      if (o.sleeves === "flutter") paint(ctx, o.cloth, { upperarm: (x, y) => 49 < y && y < 50.5 }, { shiftFn: (x) => x % 2 ? 2 : 1 });
      if (o.neck === "vshirt" || o.neck === "vopen") {
        const lap = (x, y, nm, s) => s >= 0 && neckOk(o, x, y) && !neckOk(o, x, y - 1.6) && y < 48;
        paint(ctx, o.cloth, { torso: lap, breast: lap }, { shift: 2 });
      }
      if (o.boots) paint(ctx, "shoe_" + o.shoes[1], { calf: (x, y) => y > o.boots.top - 1 || Math.abs(x - CX) > 40 /* seen edge on, the place on the leg can't be worked out: it's boot */, foot: () => true }, { shiftFn: (x, y) => y > 138 && y < 144 && (y % 3 === 0) ? -1 : 0 });
      if (o.fur) {                                      // white fur along the hem and the neckline
        const f = { shiftFn: (x, y) => FURTONE[(x * 5 + y * 3 + 700) % 11] };
        paint(ctx, "cl_white", { skirt: (x, y, nm, s) => y > hemAt(o, x, y, s < 0) - 6.4 + (Math.floor(x) * 7 % 5 < 2 ? 0.9 : 0) }, f);
        const nk = (x, y, nm, s) => s < 0 ? backNeckOk(o, x, y) && !backNeckOk(o, x, y - 3.4) : neckOk(o, x, y) && (!neckOk(o, x, y - 3.4) || (Math.abs(x - CX) > 8.6 && y < 43.5));
        paint(ctx, "cl_white", { torso: nk, breast: (x, y) => nk(x, y, "", 1), upperarm: (x, y) => false }, f);
      }
      if (o.sleeves === "long" && !o.fur) paint(ctx, o.cuffs || TC, { forearm: (x, y) => 79.5 < y && y < 81.5 }, { shift: o.cuffs ? 0 : -1 });
      if (o.apron && self.state.apron === "worn") {
        const inner = i => base => base === "skirt" && ctx.lining && ctx.lining[i];          // the apron is only on the outside of the skirt
        const ap = base => (x, y, nm, s, i) => s >= 0 && !inner(i)(base) && apronT(o, base, x, y) && (base !== "torso" || y < top + 1.5);      // (round 2: never on her briefs when the skirt is rolled up)
        paint(ctx, "cl_white", { torso: ap("torso"), breast: ap("breast"), skirt: ap("skirt") });
        if (o.ruffle) paint(ctx, "cl_white", { skirt: (x, y, nm, s, i) => s >= 0 && !(ctx.lining && ctx.lining[i]) && Math.abs(x - CX) < 8.5 + (y - 64) * 0.08 && 101 < y && y < 104 }, { shiftFn: x => x % 3 ? 1 : -1 });
      }
      if (o.belt) paint(ctx, o.belt, { torso: (x, y) => 61.5 < y && y < 64.5 }, { shift: o.belt !== o.cloth ? -1 : 0 });
      if (o.neck === "collar") paint(ctx, "cl_white", { torso: (x, y, nm, s) => s >= 0 && collarT(x, y) && dropped(x, y), breast: (x, y) => collarT(x, y) && dropped(x, y) }, { shift: 1 });      // (the collar goes down with the bodice on a slipped side)
      if (o.neck === "yoke") paint(ctx, o.cloth, { torso: (x, y, nm, s) => s >= 0 && 47 < y && y < 48.6, breast: (x, y) => 47 < y && y < 48.6 }, { shiftFn: x => x % 2 ? 2 : 1 });
      if (o.gloves && self.state.gloves !== "off") paint(ctx, "cl_white", { hand: () => true, forearm: (x, y) => y > 78.5 });
    },
    postOutline(ctx) {
      const { cv, img, w, n, NAME, BASE } = ctx, SK = RAMPS.skin, cloth = new Set(C.concat(RAMPS.cl_white, RAMPS[TC]));
      // neckline shadow: the skin row just above the cloth edge sits a tone darker
      const snap = img.slice();
      for (let i = 0; i + w < n; i++) { const c = snap[i]; if (!c || SK.indexOf(c) < 0) continue; const ly = Math.floor(cv.ly[i]); if (ly > 36 && ly < 50 && cloth.has(snap[i + w])) img[i] = SK[Math.max(1, SK.indexOf(c) - 1)]; }
      // seen from behind: apron ties across her back, shirt yoke, the raised hem's edge
      if (o.apron && self.state.apron === "worn") paint(ctx, "cl_white", { torso: (x, y, nm, s) => s < 0 && 61.5 < y && y < 64.5 });
      if (B.yoke) {
        for (let i = 0; i < n; i++) {
          if (NAME[i] !== "torso" || cv.side[i] >= 0) continue; const c = img[i], k = C.indexOf(c); if (k < 0) continue;
          const x = Math.floor(vx(cv, i)), y = Math.floor(cv.ly[i]), d = Math.abs(x + 0.5 - CX), ys = 46.0 + 0.012 * d * d;
          if (d < 12.5 && rint(ys) === y) img[i] = C[Math.max(1, k - 1)];
          else if (d < 12.5 && rint(ys) + 1 === y) img[i] = C[Math.min(6, k + 1)];
          else if (48 <= y && y <= 64 && Math.floor(d) === 3) img[i] = C[Math.max(1, k - (y < 58 ? 1 : 0))];
        }
      }
      if (B.back_rise) {
        const snap2 = img.slice(), LV = new Set(Object.values(LINES));
        for (let i = 0; i + w < n; i++) { const c = snap2[i], b = snap2[i + w]; if (cv.side[i] >= 0 || !c || C.indexOf(c) < 0) continue; if (b && C.indexOf(b) < 0 && !LV.has(b) && cv.ly[i] > 85) img[i] = LINES[o.cloth]; }
      }
      // bare bust in a low neckline: soft cleft shadow, lit tops (front only)
      if (o.cleavage) for (let i = 0; i < n; i++) {
        if (BASE[i] !== "breast" || cv.side[i] < 0) continue; const c = img[i], k = SK.indexOf(c); if (k < 0 || !(Math.floor(cv.ly[i]) > 44)) continue;
        const d = Math.abs(Math.floor(cv.lx[i]) + 0.5 - CX);
        img[i] = SK[d < 1 ? 2 : d < 2 ? 3 : Math.min(6, k + (Math.floor(cv.ly[i]) < 48 ? 1 : 0))];
      }
    },
    postStamps(ctx) { stampsFront(ctx, o); stampsBack(ctx, o, self); shoeDetails(ctx, o); },
    final(ctx) {
      trimSpecks(ctx, o);
      // a sliver of her underwear (1-2 px) caught between two bits of the dress (her bust pressed by her arms,
      // a fold) is the dress closing over it: paint it the dress shade just above
      // (round 2: a lingerie set's sheer/lace panels count as her underwear too)
      const US = RAMPS[ctx.under + "_sheer"] ? RAMPS[ctx.under].concat(RAMPS[ctx.under + "_sheer"]) : RAMPS[ctx.under];
      { const U = US, C = o.top ? RAMPS[o.cloth].concat(RAMPS[o.top], o.cardigan ? RAMPS[o.cardigan] : []) : o.fur ? RAMPS[o.cloth].concat(RAMPS[o.belt], RAMPS.cl_white, RAMPS.cl_brass) : o.seal ? RAMPS[o.cloth].concat(RAMPS[o.belt]) : RAMPS[o.cloth], img = ctx.img, w = ctx.w, n = ctx.n, isC = c => c && C.indexOf(c) >= 0, isU = c => c && U.indexOf(c) >= 0;
        const fix = [];
        for (let i = w; i < n - 2 * w; i++) { if (!isU(img[i]) || !isC(img[i - w])) continue;
          if (isC(img[i + w])) fix.push([i, img[i - w]]); else if (isU(img[i + w]) && isC(img[i + 2 * w])) { fix.push([i, img[i - w]]); fix.push([i + w, img[i + 2 * w]]); } }
        for (const [i, c] of fix) img[i] = c;
        // review fix: a small hole (up to 8 px) of underwear with dress all round it is the dress, not a window in it
        const seen = new Uint8Array(n);
        for (let i0 = 0; i0 < n; i0++) { if (seen[i0] || !isU(img[i0])) continue;
          const comp = [i0], rim = []; seen[i0] = 2; let ok = true;
          for (let q = 0; q < comp.length && ok; q++) { const i = comp[q], x = i % w;
            for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) { if (j < 0 || j >= n) { ok = false; break; }
              if (isU(img[j])) { if (!seen[j]) { seen[j] = 2; comp.push(j); if (comp.length > (o.fur || o.seal ? 16 : 8)) { ok = false; break; } } else if (seen[j] !== 2) { ok = false; break; } } else if (isC(img[j])) rim.push(img[j]); else { ok = false; break; } } }
          if (ok && rim.length) for (const i of comp) img[i] = rim[0];
          for (const i of comp) seen[i] = 1; } }
      if (o.belt) closeBelt(ctx, o, US);
      if (self.modest) { const U = US, C = RAMPS[o.cloth], cv = ctx.cv;
        for (let i = 0; i < ctx.n; i++) if (ctx.img[i] && U.indexOf(ctx.img[i]) >= 0 && cv.ly[i] > 64 && cv.side[i] >= 0) ctx.img[i] = C[2]; }
    },
  };
  // (round 2) an outfit may change its hooks (lingerie.js: the see-through chemise and robe)
  if (o.extend) o.extend(g, { self, getSheer: () => sheer, getLining: () => lining });
  return g;
};

// where the bodice, belt and skirt part a little (kneeling, bending over), a line of her underwear (or a dot of skin at its ends) shows
// along the belt: that gap is the dress. Only gaps of up to 16 px, at her waist, with nothing but the outfit's own colours all round them (print, apron and cuffs too)
const WAIST_NAMES = /^(torso|skirt|seat)/, OWN = new Map();
function outfitColours(o) {
  let S = OWN.get(o); if (S) return S;
  const names = new Set([o.cloth, o.top, o.belt, o.cuffs, o.neckBow, o.cardigan, (o.apron || o.gloves || o.buttons || o.neck === "collar" || o.fur) && "cl_white", o.buckle && "cl_brass"].filter(Boolean));
  for (const f of [o.print, o.topPrint]) if (typeof f === "function") for (let y = 50; y < 80; y++) for (let x = 0; x < 40; x++) { const r = f(x, y); if (Array.isArray(r)) names.add(r[0]); }
  S = new Set(); for (const k of names) for (const c of RAMPS[k] || []) S.add(c);
  OWN.set(o, S); return S;
}
function closeBelt(ctx, o, US) {
  const C = outfitColours(o), { img, w, n, cv, NAME } = ctx, waist = i => WAIST_NAMES.test(NAME[i] || "") && cv.ly[i] > 58 && cv.ly[i] < 70, gap = i => img[i] && (US.indexOf(img[i]) >= 0 || (inR(img[i], "skin") && waist(i))), seen = new Uint8Array(n);
  for (let i0 = w; i0 < n - w; i0++) {
    if (seen[i0] || !gap(i0)) continue;
    const comp = [i0], rim = []; seen[i0] = 1; let ok = true;
    for (let q = 0; q < comp.length; q++) {
      const i = comp[q]; if (!waist(i)) ok = false;
      for (const j of [i - w, i % w ? i - 1 : -1, i % w < w - 1 ? i + 1 : -1, i + w]) {
        if (j < 0 || j >= n) { ok = false; continue; }
        if (gap(j)) { if (!seen[j]) { seen[j] = 1; comp.push(j); } } else if (C.has(img[j])) rim.push(img[j]); else ok = false;
      }
    }
    if (ok && rim.length && comp.length <= 16) for (const i of comp) img[i] = rim[0];
  }
}

// fur: how much lighter or darker each tuft is
const FURRY = [0.10, -0.16, 0.02, 0.12, -0.06, 0.08, -0.22, 0.10, 0.0, 0.12, -0.12], FURTONE = [1, 0, 1, 2, 0, 1, -1, 2, 1, 1, 0];
// buttons, bow, pearls (june_outfits.details), on the locked sprite's pixel grid
const DETAIL_FORMS = ["torso", "breast", "neck", "skirt"];
const onUnder = (ctx, c) => { if (!c) return true; if (inR(c, "skin")) return true; for (const k of [ctx.under, ctx.under + "_sheer"]) if (RAMPS[k] && RAMPS[k].indexOf(c) >= 0) return true; return false; };
function stampsFront(ctx, o) {
  const V = restView(ctx, 1, DETAIL_FORMS), W_ = RAMPS.cl_white, PE = RAMPS.cl_pearl, cx = Math.trunc(CX);
  if (o.buttons) {
    const ys = Array.isArray(o.buttons) ? o.buttons : [49, 54, 59];
    for (const y of ys) {
      if (y >= hemAt(o, cx, y, false) - 1) continue;
      for (const x of [cx - 1, cx]) if (V.has(x, y) && !onUnder(ctx, V.get(x, y))) V.set(x, y, x === cx - 1 ? W_[5] : W_[4]);   // only on the cloth (review fix: not on her underwear once the shirt is rolled up)
    }
  }
  if (o.bow) {
    const c = RAMPS[o.cloth], by = o.bow_y || 42;
    for (const [x, y, t] of [[cx - 2, by, 5], [cx + 1, by, 4], [cx - 1, by + 1, 2], [cx, by + 1, 2], [cx - 2, by + 1, 4], [cx + 1, by + 1, 3]]) V.set(x, y, c[t]);
  }
  if (o.neckBow) { const c = RAMPS[o.neckBow]; for (const [x, y, t] of [[cx - 3, 44, 4], [cx + 2, 44, 3], [cx - 2, 44, 5], [cx + 1, 44, 4], [cx - 1, 44, 2], [cx, 44, 2], [cx - 3, 45, 3], [cx - 2, 45, 4], [cx + 1, 45, 3], [cx + 2, 45, 2], [cx - 1, 45, 2], [cx, 45, 2], [cx - 2, 46, 3], [cx + 1, 46, 3], [cx - 2, 47, 4], [cx + 1, 47, 3]]) V.set(x, y, c[t]); }
  if (o.buckle) { const G = RAMPS.cl_brass;          // a brass buckle on the black belt
    for (let y = 61; y < 65; y++) for (let x = cx - 3; x < cx + 3; x++) { const e = y === 61 || y === 64 || x === cx - 3 || x === cx + 2; if (V.has(x, y) && e) V.set(x, y, y === 61 || x === cx - 3 ? G[2] : G[1]); } }
  if (o.boots) { const VB = restView(ctx, 1, ["furboot", "calf"]), R = RAMPS.cl_red, by = Math.round(o.boots.top);          // a red ribbon bow on each fur top
    for (const s of [-1, 1]) { const bx = Math.trunc(CX + s * 5.4) - (s < 0 ? 1 : 0);
      for (const [x, y, t] of [[-3, -1, 4], [-2, -1, 5], [-3, 0, 3], [-2, 0, 4], [-1, 0, 4], [0, 0, 2], [1, 0, 4], [2, 0, 4], [3, 0, 3], [2, -1, 5], [3, -1, 4], [-3, 1, 2], [-2, 1, 3], [2, 1, 3], [3, 1, 2], [-1, 1, 4], [1, 1, 3], [-1, 2, 3], [1, 2, 3], [-2, 3, 3], [2, 3, 2]]) VB.set(bx + x, by + y, R[t]); } }
  if (o.pearls) for (let k = -7; k < 7; k++) { const x = cx + k, y = rint(41.6 + 0.045 * (k + 0.5) * (k + 0.5)); if (inR(V.get(x, y), "skin")) V.set(x, y, k % 2 === 0 ? PE[6] : PE[3]); }
}
function bowAt(V, cx, cy, R, big) {
  let loops, tails, outl;
  if (big) {
    loops = [[-4, -1, 4], [-3, -2, 5], [-2, -1, 4], [-3, -1, 3], [-4, 0, 3], [-3, 0, 2], [-2, 0, 3], [-3, 1, 2], [3, -1, 4], [2, -2, 5], [1, -1, 4], [2, -1, 3], [3, 0, 3], [2, 0, 2], [1, 0, 3], [2, 1, 2], [-1, -1, 5], [0, -1, 5], [-1, 0, 4], [0, 0, 4]];
    tails = [[-1, 1], [-1, 2], [-2, 3], [-2, 4], [-2, 5], [-3, 6], [-3, 7], [-3, 8], [-3, 9], [0, 1], [0, 2], [1, 3], [1, 4], [1, 5], [2, 6], [2, 7], [2, 8], [2, 9]];
    outl = [[-5, -1], [-5, 0], [-4, -2], [-3, -3], [-2, -2], [4, -1], [4, 0], [3, -2], [2, -3], [1, -2], [-4, 1], [-3, 2], [3, 1], [2, 2], [-1, -2], [0, -2]];
  } else {
    loops = [[-3, -1, 4], [-2, -1, 5], [-2, 0, 3], [-3, 0, 2], [2, -1, 4], [1, -1, 5], [1, 0, 3], [2, 0, 2], [-1, -1, 5], [0, -1, 5], [-1, 0, 4], [0, 0, 4]];
    tails = [[-1, 1], [-2, 2], [-2, 3], [0, 1], [1, 2], [1, 3]];
    outl = [[-4, -1], [-4, 0], [-3, -2], [-2, -2], [3, -1], [3, 0], [2, -2], [1, -2], [-3, 1], [2, 1]];
  }
  let line = null; for (const k in LINES) if (RAMPS[k] === R) line = LINES[k];
  if (!line) for (const k in RAMPS) if (RAMPS[k] === R && LINES[k]) line = LINES[k];
  line = line || "#2e2a26";
  for (const [dx, dy] of outl) if (V.has(cx + dx, cy + dy)) V.set(cx + dx, cy + dy, line);
  for (const [dx, dy, t] of loops) V.set(cx + dx, cy + dy, R[t]);
  tails.forEach(([dx, dy], i) => {
    V.set(cx + dx, cy + dy, R[i % 3 ? 4 : 3]);
    const sd = dx >= 0 ? 1 : -1, q = V.get(cx + dx + sd, cy + dy);
    if (q !== undefined && R.indexOf(q) < 0) V.set(cx + dx + sd, cy + dy, line);
  });
  for (const dx of big ? [-3, 2] : [-2, 1]) V.set(cx + dx, cy + (big ? 10 : 4), line);
}
// round 2 review: with the back of the skirt flipped up, the back waist (ties, bow) is drawn in screen space on top
// of the folded cloth, the skirt caught up under the apron strings / sash. Stamping it on the skirt's rest grid put the
// bow's tails on whatever bit of cloth had moved there and let the fold cut through the loops.
function waistScreenView(ctx, wy) {
  const { cv, img, BASE, w, n } = ctx, cx = Math.trunc(CX);
  let best = null, by = -1;
  for (let i = 0; i < n; i++) {
    if (BASE[i] !== "torso" || cv.side[i] >= 0 || !img[i]) continue;
    const x = Math.floor(vx(cv, i)), y = Math.floor(cv.ly[i]);
    if (x === cx && y <= wy && y > by) { by = y; best = i; }
  }
  if (best === null) return null;
  const sx = best % w, sy = Math.floor(best / w) + (wy - by), at = (x, y) => { const X = sx + x - cx, Y = sy + y - wy; return X >= 0 && X < w && Y >= 0 && Y * w + X < n ? Y * w + X : -1; };
  return {
    get: (x, y) => { const i = at(x, y); return i >= 0 && img[i] ? img[i] : undefined; },
    has: (x, y) => { const i = at(x, y); return i >= 0 && !!img[i]; },
    name: (x, y) => { const i = at(x, y); return i >= 0 ? ctx.NAME[i] : ""; },
    set: (x, y, c) => { const i = at(x, y); if (i >= 0 && img[i]) img[i] = c; },
    row: (y) => { const i = at(cx, y); return i < 0 ? -1 : Math.floor(i / w); },
  };
}
function stampsBack(ctx, o, self) {
  const B = o.back || {}, V = restView(ctx, -1, DETAIL_FORMS), cx = Math.trunc(CX), W_ = RAMPS.cl_white, C = RAMPS[o.cloth];
  const flipped = self && self.skirt && self.skirt.flipPts && (B.apron_bow && o.apron || B.belt_bow);
  const SV = flipped ? waistScreenView(ctx, 63) : null;
  if (SV) {
    // the ties / sash band runs across the fold too: cloth pixels on its rows, between her waist edges, take the band colour
    const R = B.apron_bow && o.apron ? W_ : (o.belt ? RAMPS[o.belt] : W_), { img, w, NAME } = ctx;
    const torsoX = []; for (let i = 0; i < ctx.n; i++) if (NAME[i] === "torso" && ctx.cv.side[i] < 0) torsoX.push(i % w);
    if (torsoX.length) {
      const x0 = Math.min.apply(null, torsoX) + 1, x1 = Math.max.apply(null, torsoX) - 1;
      for (const y of [62, 63, 64]) { const r = SV.row(y); if (r < 0) continue;
        for (let X = x0; X <= x1; X++) { const i = r * w + X, k = C.indexOf(img[i]); if (k >= 0 && NAME[i] === "skirt") img[i] = R[Math.min(6, Math.max(1, y === 64 ? k + 1 : k))]; } }
    }
  }
  if (B.apron_bow && o.apron) bowAt(SV || V, cx, 63, W_, B.apron_bow === "big");
  if (B.belt_bow) bowAt(SV || V, cx, 63, o.belt ? RAMPS[o.belt] : W_, B.belt_bow === "big");
  if (B.back_buttons) { const R = B.button_col === "cl_white" ? W_ : C; for (const y of B.back_buttons) { V.set(cx - 1, y, R[5]); V.set(cx, y, R === W_ ? R[3] : R[6]); } }
  if (B.zipper) {
    let top = 42; for (let y = 41; y < 70; y++) if (C.indexOf(V.get(cx, y)) >= 0) { top = y; break; }
    for (let y = top; y < 72; y++) if (C.indexOf(V.get(cx, y)) >= 0) V.set(cx, y, C[1]);
    V.set(cx, top, RAMPS.cl_pearl[3]); V.set(cx, top + 1, RAMPS.cl_pearl[2]);
  }
  if (B.vent) {
    const hem = Math.trunc(o.skirt.hem);
    for (let y = hem - 8; y < hem; y++) {
      if (C.indexOf(V.get(cx, y)) >= 0) V.set(cx, y, C[1]);
      const q = V.get(cx - 1, y), k = C.indexOf(q); if (k >= 0) V.set(cx - 1, y, C[k < 6 ? Math.max(1, k + 1) : 6]);
    }
  }
  if (B.scoop_bow) bowAt(V, cx, 58, C, false);
}
// shoe details (june_front.shoe_details, june_outfits.slipper_details, june_back.shoe_backs)
function shoeDetails(ctx, o) {
  const [style, colour] = o.shoes, R = RAMPS["shoe_" + colour], SK = RAMPS.skin;
  for (const sv of [1, -1]) {
    const V = restView(ctx, sv, ["shoe", "foot", "calf"]);
    for (const s of [-1, 1]) {
      const fx = Math.trunc(CX + s * 4.9) - (s < 0 ? 1 : 0);
      const bottom = x => { for (let y = 158; y > 140; y--) if (R.indexOf(V.get(x, y)) >= 0) return y; return null; };
      if (sv > 0) {
        if (style === "slippers") {
          for (let x = fx - 3; x < fx + 4; x++) for (let y = 146; y < 152; y++) if (R.indexOf(V.get(x, y)) >= 0) {
            V.set(x, y, (x + y) % 2 ? R[6] : R[5]); if (R.indexOf(V.get(x, y + 1)) >= 0) V.set(x, y + 1, R[5]); break;
          }
          for (let x = fx - 3; x < fx + 4; x++) { const y = bottom(x); if (y !== null) V.set(x, y, R[2]); }
        } else {
          if (style === "maryjane") {
            for (let x = fx - 3; x < fx + 4; x++) if (SK.indexOf(V.get(x, 147)) >= 0) V.set(x, 147, R[3]);
            const g = V.get(fx + 2 * s, 147); if (R.indexOf(g) >= 0) V.set(fx + 2 * s, 147, R[5]);
          } else if (style === "flats") { V.set(fx, 149, R[5]); V.set(fx - 1, 149, R[3]); V.set(fx + 1, 149, R[3]); }
          for (let x = fx - 3; x < fx + 4; x++) { const y = bottom(x); if (y !== null) V.set(x, y, R[1]); }
          if (R.indexOf(V.get(fx - 1, 151)) >= 0) V.set(fx - 1, 151, R[6]);
        }
      } else {
        for (let x = fx - 3; x < fx + 4; x++) { const y = bottom(x); if (y !== null) V.set(x, y, Math.abs(x - fx) <= 1 || style === "slippers" ? R[1] : R[2]); }
        if (style === "maryjane") for (const x of [fx - 3, fx - 2, fx + 2, fx + 3]) { const c = V.get(x, 147); if (SK.indexOf(c) >= 0 || inR(c, "cl_nylon")) V.set(x, 147, R[3]); }
      }
    }
  }
}
// trim lone tips off the hem corners (R-SPECK), on the screen picture
function trimSpecks(ctx, o) {
  const { img, w, h } = ctx; let changed = true;
  const nb = i => { const x = i % w, y = (i - x) / w; let c = 0; if (x + 1 < w && img[i + 1]) c++; if (x > 0 && img[i - 1]) c++; if (y + 1 < h && img[i + w]) c++; if (y > 0 && img[i - w]) c++; return c; };
  const LV = new Set(Object.values(LINES));
  while (changed) {
    changed = false;
    const lone = []; for (let i = 0; i < w * h; i++) if (img[i] && nb(i) <= 1) lone.push(i);
    for (const q of lone) {
      img[q] = null; changed = true;
      const x = q % w;
      for (const r of [x + 1 < w ? q + 1 : -1, x > 0 ? q - 1 : -1, q + w < w * h ? q + w : -1, q - w]) if (r >= 0 && img[r] && !LV.has(img[r])) img[r] = LINES[o.cloth];
    }
  }
}

// ------------------------------------------------------------------ her winter things (22 Dec): a camel wool coat, worn over the day's
// dress, with a red knit hat, scarf and mittens, dark wool stockings and boots with a fleece top. One outfit; the game puts it on
// her when she goes out in the cold (game.js "weather and seasons"). The hat and scarf are forms of their own on her head and neck.
JB.addRamps({ shoe_brown: ["#1c100c", "#321d15", "#4b2d20", "#663f2c", "#83553b", "#a07252", "#c09a78"], cl_fleece: ["#5c5040", "#8c7c64", "#b4a48a", "#d2c4ac", "#e8dcc8", "#f5ecdc", "#fffaf0"],
  cl_knit: ["#3a0a12", "#5e1019", "#8a1a24", "#b02a32", "#cc4046", "#de6260", "#f09488"] }, { shoe_brown: "#170b08", cl_fleece: "#3c3226", cl_knit: "#2a080c" });
OUTFITS.wintercoat = { label: "Camel winter coat", rev: 2, cloth: "cl_camel", print: null, neck: "high", sleeves: "long", gloves: true, belt: "cl_camel",
  skirt: { kind: "gathered", hem: 117, flare: 9.0, folds: 2.5 }, shoes: ["boots", "brown"], back: { back_neck: "high" }, extend: winterHooks, scarfTail: true };
const BRIM = [8, 13];                        // the hat's ribbed band (rows on her head)
function part(cx, cy, rx, ry, zc, rz, keep) {     // an egg shape, cut to the rows where keep(x, y)
  const ev = (x, y) => { const u = (x - cx) / rx, v = (y - cy) / ry, q = u * u + v * v; if (!(q < 1) || (keep && !keep(x, y))) return null; const d = rz * Math.sqrt(1 - q); return [zc - d, zc + d]; };
  return { ev, in2: (x, y) => !!ev(x, y), nrm(x, y) { const u = (x - cx) / rx, v = (y - cy) / ry; return [u, v, Math.sqrt(clip(1 - u * u - v * v, 0.03, 1))]; }, box: [cx - rx, cy - ry, zc - rz, cx + rx, cy + ry, zc + rz], zc };
}
// the scarf's hanging end is cloth of its own: a chain of points from the knot, pulled down by gravity, laid over her front and
// pushed off it by her chest, so it swings when she moves and hangs clear when she leans over. TAIL: points, length, half its width
const TAIL = { n: 9, len: 23, hw: 3, fringe: 3, at: [-4.8, 43.5] };
const TAIL_ON = JB.FORMS.filter(f => /^(torso|breast)/.test(f.name));
const xf = (M, p) => [M[0] * p[0] + M[1] * p[1] + M[2] * p[2] + M[3], M[4] * p[0] + M[5] * p[1] + M[6] * p[2] + M[7], M[8] * p[0] + M[9] * p[1] + M[10] * p[2] + M[11]];
const inv = M => { const R = [M[0], M[4], M[8], M[1], M[5], M[9], M[2], M[6], M[10]], t = [M[3], M[7], M[11]], d = k => -(R[k] * t[0] + R[k + 1] * t[1] + R[k + 2] * t[2]); return [R[0], R[1], R[2], d(0), R[3], R[4], R[5], d(3), R[6], R[7], R[8], d(6)]; };          // (her bones only turn and move)
function tailOff(p, B) {                          // out of her chest, to just above the coat
  for (const { f, M, I } of B) { const q = xf(I, p), e = f.shape.ev(q[0], q[1]); if (e && q[2] < e[1] + 1 && q[2] > e[0] - 3) { q[2] = e[1] + 1; const w = xf(M, q); p[0] = w[0]; p[1] = w[1]; p[2] = w[2]; } }
}
function tailStep(self, dt, M, left) {          // left: frames to go in a move that ends (it's hanging still by the last one, as the next move starts)
  const seg = TAIL.len / (TAIL.n - 1), B = TAIL_ON.map(f => ({ f, M: M[f.bone], I: inv(M[f.bone]) })), top = xf(M.chest, [CX + TAIL.at[0], TAIL.at[1], 9.5]), ax = [M.chest[0], M.chest[4], M.chest[8]];
  let T = self.tail; const fresh = !T;
  if (fresh) { T = self.tail = { p: [], q: [], ax, top }; for (let k = 0; k < TAIL.n; k++) { const a = [top[0], top[1] + k * seg, top[2] + 1]; T.p.push(a); T.q.push(a.slice()); } }
  const t0 = T.top, sub = 8, rounds = fresh ? 12 : 1; const h = (dt || 1 / 12) / sub;
  for (let r = 0; r < rounds * sub; r++) {
    const u = fresh ? 1 : (r + 1) / sub;
    for (let k = 1; k < TAIL.n; k++) { const p = T.p[k], q = T.q[k], d = Math.exp(-(fresh ? 9 : 3.2) * h); for (let i = 0; i < 3; i++) { const v = (p[i] - q[i]) * d; q[i] = p[i]; p[i] += v + (i === 1 ? GRAV * 0.55 * h * h : 0); } }
    for (let i = 0; i < 3; i++) T.p[0][i] = t0[i] + (top[i] - t0[i]) * u;
    for (let it = 0; it < 6; it++) {
      for (let k = 1; k < TAIL.n; k++) { const a = T.p[k - 1], b = T.p[k], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1, e = (l - seg) / l, wa = k === 1 ? 0 : 0.5, wb = k === 1 ? 1 : 0.5;
        a[0] += dx * e * wa; a[1] += dy * e * wa; a[2] += dz * e * wa; b[0] -= dx * e * wb; b[1] -= dy * e * wb; b[2] -= dz * e * wb; }
      for (let k = 1; k < TAIL.n; k++) tailOff(T.p[k], B);
    }
  }
  T.top = top; T.ax = ax; T.draw = T.p;
  if (left < 8) { const o = {}; tailStep(o, 0, M); const e = 1 - left / 8, u = e * e * (3 - 2 * e); T.draw = T.p.map((p, k) => p.map((v, i) => v + (o.tail.p[k][i] - v) * u)); }
}
function tailRaster(self, cv, idx, ox, oy, slack, form) {
  const T = self.tail; if (!T) return; const n = TAIL.n - 1, steps = TAIL.len * 5, ax = T.ax;
  for (let a = 0; a <= steps; a++) {
    const s = a / 5, g = Math.min(n - 1e-6, s / TAIL.len * n), k = Math.floor(g), f = g - k, A = T.draw[k], B = T.draw[k + 1], c = [0, 1, 2].map(i => A[i] + (B[i] - A[i]) * f), dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], l = Math.hypot(dx, dy, dz) || 1;
    // its width runs along her chest, square to the way it hangs; seen from the side it still has a little thickness
    const dot = (ax[0] * dx + ax[1] * dy + ax[2] * dz) / l; let w = [ax[0] - dx / l * dot, ax[1] - dy / l * dot, ax[2] - dz / l * dot]; const wl = Math.hypot(...w) || 1; w = w.map(v => v / wl);
    const sc = Math.max(1, 0.42 / Math.max(0.05, Math.hypot(w[0], w[1]))), nx = (w[1] * dz - w[2] * dy) / l, ny = (w[2] * dx - w[0] * dz) / l, nz = (w[0] * dy - w[1] * dx) / l, fl = nz < 0 ? -1 : 1;
    for (let b = -15; b <= 15; b++) {
      const v = b / 15 * TAIL.hw, px = Math.floor(c[0] + w[0] * v * sc + ox), py = Math.floor(c[1] + w[1] * v * sc + oy); if (px < 0 || py < 0 || px >= cv.w || py >= cv.h) continue;
      if (s > TAIL.len - TAIL.fringe && pmod(Math.floor(v + 0.5), 2)) continue;          // the fringe
      const z = c[2] + w[2] * v, i = py * cv.w + px, cur = cv.owner[i]; if (cur >= 0 && cur !== idx && z < cv.z[i] - slack(cur, form, i)) continue; if (cur === idx && z <= cv.z[i]) continue;
      cv.owner[i] = idx; cv.z[i] = z; cv.lx[i] = CX + v; cv.ly[i] = s; cv.side[i] = 1; cv.nx[i] = nx * fl * 0.8 + v * 0.08; cv.ny[i] = ny * fl * 0.6; cv.nz[i] = Math.max(0.4, nz * fl);
    }
  }
}
function winterHooks(g, H) {
  const last = JB.FORMS.length - 1, base = Object.assign({}, g), near = 7;
  const hat = [
    { name: "pompom", mat: "cl_fleece", bone: "head", after: last, prio: -1, shape: part(CX, -1.2, 4.4, 4.2, -1, 4.4) },
    { name: "hat", mat: "cl_knit", bone: "head", after: last, prio: -1, shape: part(CX, 15.5, 14.2, 13.6, -0.8, 13.6, (x, y) => y < BRIM[0] + 1 + 0.012 * (x - CX) * (x - CX)) },
    { name: "brim", mat: "cl_knit", bone: "head", after: last, prio: -1, shape: part(CX, 15.5, 15.0, 15.0, -0.8, 14.4, (x, y) => { const d = 0.012 * (x - CX) * (x - CX); return y >= BRIM[0] + d && y < BRIM[1] + d; }) },
  ];
  const scarf = { name: "scarf", mat: "cl_knit", bone: "neck", after: JB.FORMS.findIndex(f => f.name === "face") - 1, prio: -1, shape: part(CX, 40.5, 9.4, 4.6, 0.2, 8.6) };
  const tail = { name: "scarftail", mat: "cl_knit", bone: "chest", after: JB.FORMS.findIndex(f => f.name === "face") - 1, prio: -1 }; tail.raster = (cv, j, M, ox, oy, slack) => tailRaster(H.self, cv, j, ox, oy, slack, tail);
  g.forms = base.forms.concat(hat, [tail, scarf]);
  g.slack = Object.assign({}, base.slack, { "hat>hair_back": near, "hat>fringe": near, "hat>locks": near, "hat>rolls": near, "hat>face": near, "brim>hair_back": near, "brim>fringe": near, "brim>locks": near, "brim>rolls": near, "brim>face": near, "brim>hat": near,
    "scarf>torso": 6, "scarf>neck": 8, "scarf>breast": 2, "scarf>scarftail": 6, "scarftail>torso": 1, "scarftail>breast": 1, "scarftail>skirt": 2 });
  g.shadows = LY => base.shadows(LY).concat([[["face", "fringe", "locks", "hair_back"], ["brim"], null], [["hat"], ["brim", "pompom"], null], [["torso", "breast-1", "breast1", "skirt"], ["scarftail"], null], [["scarftail"], ["scarf", "forearm-1", "forearm1", "hand-1", "hand1"], null], [["torso"], ["scarf"], null], [["scarf"], ["face", "rolls"], null]]);
  g.mods = (cv, mods, NAME, n) => {
    base.mods(cv, mods, NAME, n);
    for (let i = 0; i < n; i++) {                  // the knit: ribs on the band and the cap, stripes along the scarf's folds
      const x = cv.lx[i] - CX, y = cv.ly[i];
      if (NAME[i] === "brim") mods[i] += pmod(Math.floor(x), 3) === 0 ? -0.24 : 0.05; else if (NAME[i] === "hat") mods[i] += pmod(Math.floor(x * (1 + (10 - y) * 0.05)), 4) === 0 ? -0.16 : 0;
      else if (NAME[i] === "scarftail") mods[i] += pmod(Math.floor(y), 3) === 0 ? -0.2 : 0.02;
      else if (NAME[i] === "scarf") mods[i] += pmod(Math.floor(y + 0.12 * x * x * 0.3), 3) === 0 ? -0.2 : 0.04; else if (NAME[i] === "pompom") mods[i] += (Math.floor(x) * 7 + Math.floor(y) * 5) % 4 === 0 ? -0.18 : 0.06;
    }
  };
  g.paint = ctx => {
    const outside = i => !(ctx.lining && ctx.lining[i]), legs = { thigh: () => true, calf: () => true, seat: () => true };
    paint(ctx, "cl_char", legs);
    base.paint(ctx);
    const front = f => (x, y, nm, s, i) => s >= 0 && outside(i) && f(x - CX, y);
    const lap = front((x, y) => x > 4.4 && x < 5.5 && y > 46);                     // the overlap, its edge a tone darker all the way down
    paint(ctx, "cl_camel", { torso: lap, breast: lap, skirt: lap }, { shift: -1 });
    const lapel = front((x, y) => { const e = 9.6 - (y - 44) * 0.42; return y > 43 && y < 55 && x > e - 1 && x < e + 0.3; });      // her coat's lapel, folded back under the scarf
    paint(ctx, "cl_camel", { torso: lapel, breast: lapel }, { shift: -2 });
    const pocket = front((x, y) => Math.abs(x) > 7.5 && Math.abs(x) < 13.5 && y > 76 && y < 79.5), under = front((x, y) => Math.abs(x) > 7.5 && Math.abs(x) < 13.5 && y >= 79.5 && y < 80.6);
    paint(ctx, "cl_camel", { skirt: pocket }, { shift: 1 }); paint(ctx, "cl_camel", { skirt: under }, { shift: -2 });
    paint(ctx, "cl_camel", { torso: (x, y) => 61.3 < y && y < 64.6 }, { shift: -1 });      // the belt
    const cuff = (x, y) => 74.5 < y && y < 78; paint(ctx, "cl_camel", { forearm: cuff }, { shift: -1 });
    paint(ctx, "cl_knit", { hand: () => true, forearm: (x, y) => y >= 78 }); paint(ctx, "cl_knit", { forearm: (x, y) => y >= 78 && y < 80 }, { shift: 1 });
    paint(ctx, "shoe_brown", { foot: () => true, calf: (x, y) => y > 136 }); paint(ctx, "cl_fleece", { calf: (x, y) => y > 132.5 && y <= 136 });
    for (let i = 0; i < ctx.n; i++) if (ctx.NAME[i] === "scarftail") {          // a cream stripe near its end, the fringe a tone darker
      const y = ctx.cv.ly[i] - (TAIL.len - TAIL.fringe), t = clip(ctx.tone[i] - (y > 0 ? 1 : 0), 1, 6); ctx.img[i] = RAMPS[y < -3 && y > -5.2 ? "cl_fleece" : "cl_knit"][t]; }
  };
  g.final = ctx => {                              // nothing under the coat ever shows: a stray seam pixel is coat, or stocking on her legs
    base.final(ctx);
    const U = RAMPS[ctx.under].concat(RAMPS[ctx.under + "_sheer"] || []);
    for (let i = 0; i < ctx.n; i++) if (ctx.img[i] && /^(torso|seat|thigh|skirt|calf)$/.test(ctx.BASE[i]) && U.indexOf(ctx.img[i]) >= 0) ctx.img[i] = /thigh|calf/.test(ctx.BASE[i]) ? RAMPS.cl_char[2] : RAMPS.cl_camel[2];
  };
  g.postStamps = ctx => {
    base.postStamps(ctx);
    const V = restView(ctx, 1, DETAIL_FORMS), B = RAMPS.cl_camel, cx = Math.trunc(CX);          // (horn buttons in the coat's own darkest tones)
    for (const y of [50, 56, 70, 77, 84]) for (const x of [cx - 1, cx + 7]) if (inR(V.get(x, y), "cl_camel") && inR(V.get(x + 1, y), "cl_camel")) { V.set(x, y, B[2]); V.set(x + 1, y, B[1]); V.set(x, y + 1, B[1]); V.set(x + 1, y + 1, B[0]); }
    for (const [x, y] of [[cx - 1, 62], [cx, 62], [cx + 1, 62], [cx - 1, 64], [cx, 64], [cx + 1, 64], [cx - 2, 62], [cx - 2, 63], [cx - 2, 64], [cx + 2, 63]]) if (inR(V.get(x, y), "cl_camel")) V.set(x, y, B[1]);
  };
}

root.JuneClothes = { isPencil, vx, setLap: v => { LAP = v; }, setHang: v => { HANG = v; }, setSteady: v => { STEADY = v; }, liftLimit, LIFT_TIER, OUTFITS, Outfit, buildMesh, skirtGeom, hemAt, skirtIn, skirtNormal, neckOk, backNeckOk, P, LEGCAPS, CLOTH };
})(typeof window !== "undefined" ? window : globalThis);
