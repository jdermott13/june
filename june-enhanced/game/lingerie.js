// June (Enhanced) phase 5 round 2: her lingerie sets, stockings + garter belts, the chemise and the robe on the 3D body.
// Ported from the locked 2D designs (june-art/src/june_lingerie.py, LOCKED 8 Dec; white stockings + robe hang from
// june_v4.py, 12 Dec). Shapes are the locked ones in her rest body coordinates, so they follow every bone.
//
//   Layer({ set, hose })   her underwear layer: set = black | red | ivory | blue | emerald (null = her plain cottons),
//                          hose = A (black stockings, black lace garter belt) | B (white) | null
//   merge(a, b)            joins two garb hook sets (the underwear layer, then a dress / chemise / robe on top)
//   OUTFITS chemise / robe registered into JuneClothes: see-through cloth (the cloth sim from round 1) over her body.
//
// Content rules (same as the main game): the cups always cover the bust apex and the briefs the groin, with opaque
// cloth; sheer panels and lace holes never sit there. body.js checks this every frame (garb.cover + its core zones)
// and repaints any miss with the set's own colour.
"use strict";
(function (root) {
const JB = root.JuneBody, JC = root.JuneClothes;
if (!JB) return;
const { CX, RAMPS, LINES, clip } = JB;
const SKR = RAMPS.skin, SKS = new Set(SKR);

// ------------------------------------------------------------------ colours (june_lingerie.RAMPS / ACCENT / NUDE)
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const pyRound = v => { const f = Math.floor(v); return Math.abs(v - f - 0.5) < 1e-9 ? (f % 2 === 0 ? f : f + 1) : Math.round(v); };
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return "#" + [0, 1, 2].map(i => pyRound(A[i] * (1 - t) + B[i] * t).toString(16).padStart(2, "0")).join(""); };
const LG = {
  black: ["#08060a", "#110d14", "#1c1620", "#28202e", "#382e40", "#4c4058", "#665a74"],
  red: ["#3a040c", "#5e0a16", "#860f22", "#ac1c30", "#cc3044", "#e2525e", "#f2848a"],
  ivory: ["#4a4a58", "#74768a", "#9ea2b6", "#c4c8d8", "#e0e2ec", "#f0f2f8", "#fcfdff"],
  blue: ["#14204a", "#1e3270", "#2c4a96", "#4066b6", "#5c86cc", "#84a8de", "#b2cbee"],
  emerald: ["#04201a", "#08342a", "#0e4c3c", "#186650", "#268266", "#3ca07e", "#64be9c"],
  lilac: ["#2c1c40", "#463064", "#644a8a", "#8468ac", "#a48ac8", "#c2aede", "#dccef0"],
};
const ACCENT = {
  pinkbow: ["#5c1a2c", "#8c2a44", "#b8405e", "#d8607c", "#ec8aa0", "#f6b0c0", "#fcd4de"],
  gold: ["#3c2c08", "#64480e", "#8c6818", "#b48a28", "#d4aa44", "#e8c86e", "#f6e4a4"],
};
const NUDE = ["#4a2a22", "#74463a", "#9c6656", "#bc8670", "#d4a48c", "#e6bea8", "#f2d6c4"];
{
  const R = {}, L = {};
  for (const k in LG) {
    R["under_lg_" + k] = LG[k]; L["under_lg_" + k] = "#1a1218";
    R["under_lg_" + k + "_sheer"] = LG[k].map((c, i) => mix(SKR[i], c, 0.45)); L["under_lg_" + k + "_sheer"] = LINES.skin;
    R["cl_lg_" + k] = LG[k]; L["cl_lg_" + k] = "#1a1218";                         // the same colours worn as a chemise / robe
  }
  for (const k in ACCENT) { R["under_acc_" + k] = ACCENT[k]; L["under_acc_" + k] = "#1a1218"; }
  // june_lingerie ACCENT white = june_front's white ramp's first tone twice, then light greys
  R.under_acc_white = ["#c8bcb8", "#c8bcb8", "#d8d4d6", "#e8e4e6", "#f2f0f0", "#faf8f8", "#ffffff"]; L.under_acc_white = "#1a1218";
  R.under_lg_nude = NUDE; L.under_lg_nude = "#1a1218";
  R.under_lg_nude_sheer = NUDE.map((c, i) => mix(SKR[i], c, 0.40)); L.under_lg_nude_sheer = LINES.skin;
  R.under_lg_black_hose = LG.black.map((c, i) => mix(SKR[i], c, 0.62)); L.under_lg_black_hose = "#1a1218";
  R.under_lg_white_hose = ["#9a9490", "#b8b2ae", "#d2ccc8", "#e4dfdb", "#f0ece8", "#f8f5f2", "#fefcfa"].map((c, i) => mix(SKR[i], c, 0.52)); L.under_lg_white_hose = LINES.skin;
  JB.addRamps(R, L);
}
// ------------------------------------------------------------------ the locked designs (june_lingerie.SETS, CHOSEN)
const SETS = {
  black: { name: "Midnight lace", shop: "Black lace set", ramp: "black", bra: "plunge", briefs: "tanga", trim: ["lace", "bow"] },
  red: { name: "Cherry satin", shop: "Red satin set", ramp: "red", bra: "longline", briefs: "highcut", back: "strappy", trim: ["boning"] },
  ivory: { name: "Bridal ivory", shop: "White bridal set", ramp: "ivory", bra: "mesh", briefs: "highcut", sheer_sides: true, back: "tanga", trim: ["lace"] },
  blue: { name: "Blue polka dot", shop: "Blue polka-dot set", ramp: "blue", bra: "triangle", briefs: "string", back: "tanga", trim: ["dots", "hipbows"] },
  emerald: { name: "Emerald velvet", shop: "Green velvet set", ramp: "emerald", bra: "halter", briefs: "highcut", back: "tanga", trim: ["gold"] },
};
const ORDER = ["black", "red", "ivory", "blue", "emerald"];
const GARTER = {
  A: { label: "Black stockings (garter belt)", belt: "black", hose: "under_lg_black_hose", welt: "black", bows: false },
  B: { label: "White stockings (garter belt)", belt: "ivory", hose: "under_lg_white_hose", welt: "ivory", bows: true },
};

// rest-coordinate geometry (june_lingerie: BX, RX, RY, BY, NIPPLE)
const BX = JB.NIP[1].x - CX, BU = Math.pow(BX / 6, 2), RX = 6.3 * BU, RY = 5.9 * BU, BY = 51.5;
const NIPPLE = [[CX - (BX + 0.6), 52.6], [CX + (BX + 0.6), 52.6]];
const uv = (x, y) => { const s = x > CX ? 1 : -1; return [s, (x - (CX + s * BX)) / RX, (y - BY) / RY]; };
const strapT = (x, y, top = 37.0, bottom = 51.0, off = 2.4, w = 1.0) => { const sx = CX + (x > CX ? 1 : -1) * (BX + off + (45.5 - y) * 0.14); return Math.abs(x - sx) < w && top < y && y < bottom; };
const scallop = (x, k = 3.0) => 0.5 + 0.5 * Math.cos((x - CX) * 2 * Math.PI / k);
const halterX = y => y > 36.0 ? 2.6 + Math.max(0.0, 48.0 - y) * 0.16 : 4.5 + (36.0 - y) * 0.05;
const legLine = (d, rise = 95.0, slope = 0.62) => rise - slope * Math.max(0.0, d - 2.0);
const seatCurve = JB.seatCurve;
const NO = () => false;

function braShape(style) {
  let cup, torso, sheer = NO;
  if (style === "plunge") {
    cup = (x, y) => { const [s, u, v] = uv(x, y); if (strapT(x, y, 37, 51, 2.0)) return true; return v > -0.42 - 0.20 * (s * u) + 0.9 * Math.max(0.0, -s * u - 0.55); };
    torso = (x, y) => { const d = Math.abs(x - CX); return (56.6 < y && y < 59.4 && d < 13.5) || (d < 0.9 && 56.0 < y && y < 59.4) || strapT(x, y, 37, 51, 2.0); };
  } else if (style === "longline") {
    cup = (x, y) => { const [s, u, v] = uv(x, y); return strapT(x, y, 37, 51, 2.6, 1.2) || v > -0.30 - 0.12 * (s * u) - 0.10 * (1 - Math.abs(s * u + 0.2)); };
    torso = (x, y) => { const d = Math.abs(x - CX); return (49.5 < y && y < 63.5 && d < 15.0) || strapT(x, y, 37, 51, 2.6, 1.2); };
  } else if (style === "mesh") {
    cup = (x, y) => { const [s, u, v] = uv(x, y); const edge = -0.62 - 0.22 * (s * u) - 0.06 * scallop(x, 2.6); return v > edge || strapT(x, y, 37, 51, 2.2, 0.7); };
    torso = (x, y) => { const d = Math.abs(x - CX); return (56.0 < y && y < 60.4 && d < 13.5) || (d < 1.0 && 52.0 < y && y < 60.4) || strapT(x, y, 37, 51, 2.2, 0.7); };
    // sheer above and outside a lace panel that stays opaque round each nipple point
    // (3D: the opaque panel also keeps 4 px round the rig's own apex points, which it checks every frame)
    sheer = (x, y) => y < 55.0 && Math.min(...NIPPLE.map(([nx, ny]) => Math.hypot(x - nx, (y - ny) * 1.2))) > 4.2 && !JB.NIP.some(p => Math.hypot(x - p.x, y - p.y) < 4.0);
  } else if (style === "triangle") {
    cup = (x, y) => { const s = x > CX ? 1 : -1, apex = CX + s * (BX + 1.2), half = (y - 42.5) * 0.62; return (Math.abs(x - apex) < half && y > 42.5) || strapT(x, y, 36.0, 44.0, 1.2, 0.6); };
    torso = (x, y) => { const d = Math.abs(x - CX); return (57.0 < y && y < 58.8 && d < 13.5) || strapT(x, y, 36.0, 44.0, 1.2, 0.6); };
  } else if (style === "halter") {
    const neck = (x, y) => { const d = Math.abs(x - CX); return 31.0 < y && y < 50.0 && Math.abs(d - halterX(y)) < 0.85; };
    cup = (x, y) => { const [s, u, v] = uv(x, y); return v > -0.40 + 0.12 * (s * u) || neck(x, y); };
    torso = (x, y) => { const d = Math.abs(x - CX); return (56.0 < y && y < 59.6 && d < 13.5) || neck(x, y) || (d < 1.2 && 50.0 < y && y < 59.6); };
  } else throw new Error("bra " + style);
  return { cup, torso, sheer };
}
function briefsShape(style) {
  let torso;
  if (style === "tanga") torso = (x, y) => { const d = Math.abs(x - CX), top = 74.5 + 0.10 * d; return (top < y && y < legLine(d, 93.0, 1.45)) || (Math.abs(y - (top + 0.6)) < 0.8 && d < 16); };
  else if (style === "highcut") torso = (x, y) => { const d = Math.abs(x - CX), top = 66.0 - 0.06 * d; return top < y && y < legLine(d, 93.5, 1.75); };
  else if (style === "string") torso = (x, y) => { const d = Math.abs(x - CX); return (75.0 + 0.05 * d < y && y < legLine(d, 93.0, 1.9)) || (Math.abs(y - (75.4 - 0.08 * d)) < 0.55 && d > 4.0); };
  else throw new Error("briefs " + style);
  return { torso, thigh: NO, sheer: NO };
}
const SEAT_TOP = { tanga: 74.5, highcut: 66.5, string: 74.8 };
function backShapes(rec, noBra) {
  const bra = rec.bra, br = rec.briefs, cut = rec.back || br;
  const strap = (x, y) => { const d = Math.abs(x - CX), sx = 8.6 + (55.0 - y) * 0.10; if (bra === "halter") return false;
    if (bra === "triangle") return Math.abs(d - sx) < 0.6 && 39.0 < y && y < 56.0; const w = bra === "longline" ? 1.4 : 1.0; return Math.abs(d - sx) < w && 39.0 < y && y < 56.0; };
  const band = (x, y) => { const d = Math.abs(x - CX);
    if (bra === "longline") return 51.5 < y && y < 63.5 && d < 15.0;
    if (bra === "triangle") return 56.6 < y && y < 58.6 && d < 13.6;
    if (bra === "halter") return (54.6 < y && y < 59.4 && d < 13.6) || (Math.abs(d - 2.0) < 0.9 && 32.0 < y && y < 36.0);
    return 54.6 < y && y < 59.4 && d < 13.6; };
  const seatTop = x => SEAT_TOP[br] + 0.05 * Math.abs(x - CX);
  const seatCover = (x, y) => { const d = Math.abs(x - CX), top = seatTop(x);
    if (cut !== br && y < top + 1.6) return true;
    if (cut === "tanga" && (br === "tanga" || br === "string")) return y < 74.5 + 1.8 || d < 6.2 - (y - 74.0) * 0.30;
    if (cut === "tanga") return y > 74.0 ? d < 6.2 - (y - 74.0) * 0.30 : d < 6.2 + (74.0 - y) * 0.9;
    if (cut === "strappy") { if (br !== "strappy") return y > 74.0 ? d < 7.0 - (y - 74.0) * 0.18 : d < 7.0 + (74.0 - y) * 1.2; return y < 74.6 || d < 7.0 - (y - 74.0) * 0.18; }
    return true; };
  const torso = (x, y) => { let hip = false; if (br === "string") hip = Math.abs(y - (75.4 - 0.08 * Math.abs(x - CX))) < 0.55;
    return (!noBra && (strap(x, y) || band(x, y))) || hip || (seatTop(x) < y && y < seatCurve(x) && seatCover(x, y)); };
  const seat = (x, y) => y > seatTop(x) && seatCover(x, y);
  return { torso, seat };
}
// sheer / lace holes never sit over the bust apex or the groin
// (3D: also kept 3.5 px clear of the body's own apex points, which the rig's no-nipple check uses; 1 lace hole moved vs the 2D)
const safe = (lx, ly) => !NIPPLE.some(([nx, ny]) => Math.hypot(lx - nx, ly - ny) < 3.5) && !JB.NIP.some(p => Math.hypot(lx - p.x, ly - p.y) < 3.6) && !(Math.abs(lx - CX) < 4.5 && ly > 74.0);
const pmod = (a, b) => ((a % b) + b) % b;
function lace(lx, ly) {          // little open rosettes on a half-drop 5 px grid
  const i = Math.floor(lx), j = Math.floor(ly), a = pmod(i, 5), b = pmod(j + 2 * pmod(Math.floor(i / 5), 2), 5);
  if (((a === 1 || a === 3) && b === 2 || a === 2 && (b === 1 || b === 3)) && safe(lx, ly)) return "hole";
  return a === 2 && b === 2 ? 1 : 0;
}
const dotAt = (lx, ly) => { const i = Math.floor(lx), j = Math.floor(ly); return pmod(j, 5) === 0 && pmod(i + 3 * pmod(Math.floor(j / 5), 2), 6) === 0; };

// ------------------------------------------------------------------ painting onto the drawn body (june_lingerie._paint)
const vx = (cv, i) => cv.side[i] < 0 ? 2 * CX - cv.lx[i] : cv.lx[i];
// pieces: base form name -> test(X, Y, side). Returns the pixels painted.
function paintPieces(ctx, mat, pieces, opt) {
  opt = opt || {};
  const { cv, img, tone, BASE, n, w } = ctx, R = RAMPS[mat], RS = RAMPS[mat + "_sheer"] || R, done = [];
  for (let i = 0; i < n; i++) {
    const b = BASE[i]; if (!b) continue; const pc = pieces[b]; if (!pc) continue;
    const X = vx(cv, i), Y = cv.ly[i]; if (!pc(X, Y, cv.side[i])) continue;
    let t = Math.trunc(tone[i]) + (opt.shift || 0), RR = R;
    if (opt.pattern) { const q = opt.pattern(X, Y); if (q === "hole") RR = RS; else t += q; }
    img[i] = RR[clip(Math.trunc(t), 1, 6)]; done.push(i);
  }
  if (opt.seam !== false) {                    // a darker stitch where cloth meets bare skin (vertical neighbours)
    const snap = img.slice();
    for (const i of done) { const c = snap[i], k = R.indexOf(c); if (k < 0) continue;
      if ((i + w < n && SKS.has(snap[i + w])) || (i - w >= 0 && SKS.has(snap[i - w]))) img[i] = R[Math.max(1, k - 1)]; }
  }
  return done;
}
// screen pixel whose rest coords are nearest (lx0, ly0) on these parts, on one side (front 1 / back -1)
function at(ctx, lx0, ly0, parts, sideWant) {
  const { cv, BASE, n } = ctx; let best = -1, bd = 1e9;
  for (let i = 0; i < n; i++) {
    const b = BASE[i]; if (!b || parts.indexOf(b) < 0) continue; if ((cv.side[i] < 0 ? -1 : 1) !== sideWant) continue;
    const d = Math.pow(vx(cv, i) - lx0, 2) + Math.pow(cv.ly[i] - ly0, 2); if (d < bd) { bd = d; best = i; }
  }
  return bd < 1.5 ? best : -1;
}

// her underwear layer: the set (or her plain cottons) + stockings. Returns garb hooks for body.js.
// round 3 (scenes only): bra: false = her bra is off (the undress beats, strip rummy's last hand): nothing is painted or
// expected on her bust, but body.js still checks the apex zones every frame (only opaque cloth or her arm may cover them).
// push: her briefs eased a little down her hips (strip rummy's last hand): the waistband sits at PUSH_TOP, always above
// the core zone body.js checks (MIN_COVER starts at y 77-78).
const PUSH_TOP = 75.0, PUSH_SLOPE = 0.06;
const pushTop = x => PUSH_TOP + PUSH_SLOPE * Math.abs(x - CX);
function Layer(spec) {
  spec = spec || {};
  this.set = SETS[spec.set] ? spec.set : null; this.hose = GARTER[spec.hose] ? spec.hose : null;
  this.rec = this.set ? SETS[this.set] : null;
  this.bra = spec.bra !== false; this.push = !!spec.push;
}
Layer.prototype.ramp = function () { return this.rec ? "under_lg_" + this.rec.ramp : null; };
const HIP_REACH = 5, SIDE_FREE = 12.0, WELT_SIT = 8.0, WELT_CURVE = 3.0;    // |x - CX| past which the seated leg-opening cut leaves a set's own shape alone
Layer.prototype.garb = function () {
  const rec = this.rec, hose = this.hose, g = {}, braOn = this.bra, pushed = this.push;
  if (!rec && (!braOn || pushed)) {        // round 3: her plain cottons with the bra off and/or the briefs pushed down
    const UP = JB.UNDER_PIECES, mat = "under_blush";
    const torso = (x, y, s) => UP.torso(x, y, s) && (braOn || y > 60.5) && !(pushed && s > 0 && y < pushTop(x));
    g.under = mat;
    g.cover = { breast: braOn ? UP.breast : NO, torso, seat: UP.seat, thigh: UP.thigh };
    g.underPaint = ctx => {
      paintPieces(ctx, mat, { breast: braOn ? (x, y, s) => s > 0 && UP.breast(x, y, s) : NO, torso, seat: UP.seat, thigh: UP.thigh });
      if (JB.lapFinish) JB.lapFinish(ctx.cv, ctx.img, ctx.BASE, ctx.n, ctx.w, RAMPS[mat]);
    };
  }
  if (rec) {
    const mat = "under_lg_" + rec.ramp, sh = mat + "_sheer", tr = rec.trim, pat = tr.indexOf("lace") >= 0 ? lace : null;
    const B0 = braShape(rec.bra), B = braOn ? B0 : { cup: NO, torso: NO, sheer: NO }, K = briefsShape(rec.briefs), BK = backShapes(rec, !braOn);
    const ksheer = rec.sheer_sides ? (x, y) => Math.abs(x - CX) > 5.0 && y > 68.0 && safe(x, y) : K.sheer;
    const opaqueCup = (x, y) => B.cup(x, y) && !B.sheer(x, y);
    // seated (person 14 Dec, "Lower"): the leg openings also follow her thighs (body.js seatedCut), and the slivers of
    // her hips' back that show at her sides when she sits facing you take the front cut (JB.asFront)
    const lowRise = rec.briefs === "tanga" || rec.briefs === "string", cut = x => !JB.seatedCut || (lowRise && Math.abs(x - CX) > SIDE_FREE) ? Infinity : JB.seatedCut(x),   // (person 14 Dec) past her hip bones a set keeps its own sides (low-rise tanga/string sides reach her hip sides)
          front = (x, y, s) => JB.asFront ? JB.asFront(x, y, s) : s > 0;
    const briefs = (x, y) => K.torso(x, y) && y < cut(x) && !(pushed && y < pushTop(x));
    const frontTorso = (x, y) => B.torso(x, y) || (briefs(x, y) && !ksheer(x, y));
    g.under = mat;
    // what the content check expects covered by this set (opaque or sheer; the core zones are checked separately)
    g.cover = {
      breast: (x, y, s) => s > 0 && B.cup(x, y),
      torso: (x, y, s) => front(x, y, s) ? (B.torso(x, y) && y > 44) || briefs(x, y) : BK.torso(x, y) && y > 44,      // (straps up by her face aren't checked: her chin can cover them)
      seat: (x, y) => BK.seat(x, y), thigh: NO,
    };
    g.underPaint = ctx => {
      const R = RAMPS[mat];
      
      paintPieces(ctx, mat, {
        breast: (x, y, s) => s > 0 && opaqueCup(x, y),
        torso: (x, y, s) => front(x, y, s) ? frontTorso(x, y) : BK.torso(x, y),
        seat: (x, y, s) => s < 0 ? BK.seat(x, y) : BK.seat(x, y),
        neck: (x, y, s) => s > 0 && B.torso(x, y),
        // (person 14 Dec) seated, the tops of her thighs form her hip sides: low-cut briefs' sides carry on over them
        thigh: (x, y, s) => s > 0 && JB.lapK && JB.lapK(x) > 0.3 && briefs(x, y) && !ksheer(x, y),
      }, { pattern: pat });
      paintPieces(ctx, sh, { breast: (x, y, s) => s > 0 && B.cup(x, y) && B.sheer(x, y), torso: (x, y, s) => front(x, y, s) && briefs(x, y) && ksheer(x, y), thigh: (x, y, s) => s > 0 && JB.lapK && JB.lapK(x) > 0.3 && briefs(x, y) && ksheer(x, y) }, { seam: false });
      if (tr.indexOf("dots") >= 0) { const W = RAMPS.under_acc_white;
        for (let i = 0; i < ctx.n; i++) { const c = ctx.img[i], k = c ? R.indexOf(c) : -1; if (k >= 0 && dotAt(vx(ctx.cv, i), ctx.cv.ly[i])) ctx.img[i] = W[Math.min(6, Math.max(3, k + 1))]; } }
      details(ctx, rec, braOn, pushed);
      // (seated) the leg-hole smoothing treats the whole set as one cloth: its main ramp and its sheer panels/lace holes (trim like bows and dots stays as drawn)
      if (JB.lapFinish) { const parts = [R, RAMPS[sh]].filter(Boolean), RR = [].concat(...parts); RR.ramps = parts;
        JB.lapFinish(ctx.cv, ctx.img, ctx.BASE, ctx.n, ctx.w, RR); }
      // (person 14 Dec) seated, her hips spread past where a tanga's side band ends: the band carries on to her hip's edge
      if (rec.briefs === "tanga" && JB.lapK && JB.lapK(CX - 10) > 0.3) hipReach(ctx, [].concat(R, RAMPS[sh] || []));
    };
  }
  if (hose) {
    const G = GARTER[hose], belt = "under_lg_" + G.belt, WELT = [100.5, 103.5];
    const thighCx = x => CX + (x > CX ? 1 : -1) * 7.2;
    const susp = (x, y) => Math.abs(x - thighCx(x)) < 0.7 && 68.0 < y && y < WELT[0] + 0.5;
    const band = (x, y) => 64.5 < y && y < 69.5 + 0.04 * Math.abs(x - CX);
    g.paint = ctx => {
      // (person 14 Dec) seated, the stocking tops sit further down her thighs, so the bare tops of her thighs show
      // above them and the garter straps run a visible way up her lap to the belt (WELT_SIT px further down per thigh)
      const k = x => JB.lapK ? JB.lapK(x) : 0, curve = x => WELT_CURVE * Math.min(1, Math.pow((x - thighCx(x)) / 7.0, 2)),      // the ring round her thigh dips toward its sides
        W0 = x => WELT[0] + (WELT_SIT + curve(x)) * k(x), W1 = x => WELT[1] + (WELT_SIT + curve(x)) * k(x);
      const susp = (x, y) => k(x) < 0.3 && Math.abs(x - thighCx(x)) < 0.7 && 68.0 < y && y < W0(x) + 0.5;      // (seated: drawn on screen below)
      const gp = ctx._garter = ctx._garter || new Set(), add = l => { for (const i of l) gp.add(i); };
      const pre = ctx.img.slice();
      add(paintPieces(ctx, G.hose, { thigh: (x, y) => y > W1(x), calf: (x, y) => y > WELT[1], foot: (x, y) => y > WELT[1] }, { seam: false }));
      add(paintPieces(ctx, "under_lg_" + G.welt, { thigh: (x, y) => W0(x) < y && y <= W1(x) }, { pattern: lace }));
      add(paintPieces(ctx, belt, { torso: (x, y) => band(x, y) || susp(x, y), thigh: susp, seat: susp }));
      add(paintPieces(ctx, belt, { torso: (x, y) => (64.5 < y && y < 65.5) || (68.5 + 0.04 * Math.abs(x - CX) < y && y < 69.5 + 0.04 * Math.abs(x - CX)) },
        { shift: G.belt === "ivory" ? -2 : 2, seam: false }));
      if (G.bows) { const Bw = RAMPS.under_acc_pinkbow, { cv, BASE, img } = ctx;
        for (let i = 0; i < ctx.n; i++) if (BASE[i] === "thigh" && cv.side[i] >= 0 && img[i]) { const lx = cv.lx[i], ly = cv.ly[i];
          if (Math.abs(ly - W0(lx) - 0.5) < 0.6 && Math.abs(lx - thighCx(lx)) < 1.2) img[i] = Bw[4]; } }
      // (person 14 Dec "the garters don't attach") seated, each strap is one straight taut line on screen from the belt's lower
      // edge down to the front of its stocking top, where a small clip holds it; it runs over her briefs and lap, under her
      // arms and hands. (Painted per body part it broke into pieces: her lap and thigh tops project differently.)
      const { cv, BASE, img, tone, w, n } = ctx, BR = RAMPS[belt], h = n / w, onBody = i => /^(torso|thigh|seat)/.test(BASE[i] || "");
      // (person 14 Dec) legs crossed, the top thigh is seen along its length: a stocking top at one distance down the thigh
      // met its outer side near her knee, so the stocking stopped part way across. On that thigh the stocking top is a line
      // straight across the thigh on screen (square to the thigh's own direction), through the front of the welt
      const cs0 = JB.crossSide ? JB.crossSide() : 0;
      // (person 14 Dec "skin gaps") the same for the thigh underneath, so the two stocking tops meet without bare slivers
      for (const cs of cs0 ? [cs0, -cs0] : []) {
        const skinC = new Set(RAMPS.skin.concat([LINES.skin]));
        const mine = i => BASE[i] === "thigh" && (cv.lx[i] - CX) * cs > 0;
        // (person 14 Dec "skin gaps") her hip/seat and lap pixels on that side that show inside the thigh's outline, still bare skin
        const near = i => (BASE[i] === "seat" || BASE[i] === "torso") && (cv.lx[i] - CX) * cs > 0 && RAMPS.skin.indexOf(img[i]) >= 0;
        // the thigh's direction on screen per unit down its length, from the pixels along its middle
        let S = 0, Sy = 0, Sx = 0, Sly = 0, Slly = 0, Sxly = 0, Syly = 0, ax = 0, ay = 0, an = 0;
        for (let i = 0; i < n; i++) { if (!mine(i) || cv.side[i] <= 0 || Math.abs(cv.lx[i] - thighCx(cv.lx[i])) > 2) continue;
          const x = i % w, y = Math.floor(i / w), l = cv.ly[i]; S++; Sx += x; Sy += y; Sly += l; Slly += l * l; Sxly += x * l; Syly += y * l;
          if (Math.abs(l - W0(cv.lx[i])) < 0.8) { ax += x; ay += y; an++; } }
        const varL = Slly / S - (Sly / S) ** 2;
        if (S > 20 && an && varL > 1) {
          const vx_ = (Sxly / S - Sx / S * Sly / S) / varL, vy_ = (Syly / S - Sy / S * Sly / S) / varL, vv = vx_ * vx_ + vy_ * vy_;
          ax /= an; ay /= an; const Hr = RAMPS[G.hose], Wr = RAMPS["under_lg_" + G.welt], band = WELT[1] - WELT[0];
          for (let i = 0; i < n; i++) { const m = mine(i); if (!m && !near(i)) continue;
            const t = ((i % w - ax) * vx_ + (Math.floor(i / w) - ay) * vy_) / vv, tn = clip(Math.trunc(tone[i]), 1, 6);
            if (!m && t <= band + 1) continue;          // (hip/lap pixels only well past the stocking top)
            if (t > band) { img[i] = Hr[tn]; gp.add(i); } else if (t > 0) { img[i] = Wr[tn]; gp.add(i); } else if (gp.has(i)) { img[i] = pre[i]; gp.delete(i); } }
        }
      }
      let lastStrap = null;
      for (const sd of [1, -1]) {
        const tx = CX + sd * 7.2; if (k(tx) < 0.3) continue;
        let ay = -1, axs = [], by = -1, bx = -1;
        for (let i = 0; i < n; i++) { if (BASE[i] !== "thigh" || cv.side[i] < 0) continue; const lx = cv.lx[i], ly = cv.ly[i];
          if ((lx - CX) * sd <= 0 || Math.abs(lx - thighCx(lx)) > 1.0 || !(W0(lx) < ly && ly <= W1(lx))) continue;
          const y = Math.floor(i / w); if (ay < 0 || y < ay) { ay = y; axs = [i % w]; } else if (y === ay) axs.push(i % w); }
        if (ay < 0) continue;
        const ax = Math.round(axs.reduce((a, b) => a + b, 0) / axs.length);
        for (let i = 0; i < n; i++) { if (BASE[i] !== "torso" || cv.side[i] <= 0) continue; const lx = cv.lx[i], ly = cv.ly[i];
          if ((lx - CX) * sd <= 0 || Math.abs(lx - thighCx(lx)) > 1.5 || !band(lx, ly)) continue; const y = Math.floor(i / w); if (y > by) { by = y; bx = i % w; } }
        if (by < 0) {        // (person 14 Dec) her arm hides the belt above this thigh: the strap still starts at the belt's lower edge
          for (let i = 0; i < n; i++) { if (BASE[i] !== "torso" || cv.side[i] <= 0 || (cv.lx[i] - CX) * sd <= 0 || !band(cv.lx[i], cv.ly[i])) continue; by = Math.max(by, Math.floor(i / w)); }
          if (by < 0 && lastStrap) by = lastStrap.by;
          bx = lastStrap ? ax - sd * Math.abs(lastStrap.ax - lastStrap.bx) : ax - sd * 5; }
        lastStrap = { ax, bx, by };
        if (by < 0 || by >= ay - 1) continue;
        for (let y = by + 1; y < ay; y++) { const x = Math.round(bx + (ax - bx) * (y - by) / (ay - by)), i = y * w + x; if (!onBody(i)) continue;
          img[i] = BR[clip(Math.trunc(tone[i]) - 1, 1, 6)]; gp.add(i); }
        { const M = G.bows ? RAMPS.under_acc_pinkbow : RAMPS.under_acc_white;      // the clip (or, on the white stockings, the little bow) where it attaches
          for (const x of [ax - 1, ax, ax + 1]) { const i = (G.bows ? ay : ay - 1) * w + x; if (onBody(i)) { img[i] = M[G.bows ? (x === ax ? 4 : 3) : (x === ax ? 3 : 1)]; gp.add(i); } } }
      }
    };
  }
  return g;
};
// seated tanga: a row whose side band stops just short of her silhouette (skin only between, no arm or hand) is filled out
// to the edge with the band's own colour; the silhouette's outline pixel stays
function hipReach(ctx, R) {
  const { img, BASE, cv, n, w } = ctx, h = n / w, isU = c => !!c && R.indexOf(c) >= 0, sk = RAMPS.skin, isS = c => !!c && (sk.indexOf(c) >= 0 || c === LINES.skin);
  const body = i => /^(torso|thigh|seat)/.test(BASE[i] || "");
  for (let y = 0; y < h; y++) for (const sd of [1, -1]) {
    let xs = sd > 0 ? 0 : w - 1; while (xs >= 0 && xs < w && !BASE[y * w + xs]) xs += sd; if (xs < 0 || xs >= w || !body(y * w + xs)) continue;
    let xu = xs, ok = true; for (; Math.abs(xu - xs) <= HIP_REACH; xu += sd) { const i = y * w + xu; if (isU(img[i])) break; if (!body(i) || !isS(img[i])) { ok = false; break; } }
    if (!ok || Math.abs(xu - xs) > HIP_REACH || !isU(img[y * w + xu]) || cv.ly[y * w + xu] > 80) continue;
    // (the silhouette's outline is drawn outside her pixels later, so her own edge pixel gets the band too)
    for (let x = img[y * w + xs] === LINES.skin ? xs + sd : xs; x !== xu; x += sd) img[y * w + x] = img[y * w + xu];
  }
}
// hand-placed small pixels: bows, gold rings, boning, the halter's nape bow (june_lingerie.details)
function details(ctx, rec, braOn = true, pushed = false) {
  const R = RAMPS["under_lg_" + rec.ramp], tr = rec.trim, img = ctx.img;
  const put = (i, c) => { if (i >= 0 && img[i] && !(pushed && SKS.has(img[i]))) img[i] = c; };      // (round 3: briefs pushed down: no trim left on bare skin)
  const has = t => tr.indexOf(t) >= 0;
  if (has("bow")) {
    const Bw = rec.ramp !== "ivory" ? RAMPS.under_acc_pinkbow : RAMPS.under_acc_white;
    const gy = rec.bra !== "plunge" ? 56.5 : 56.8;
    if (braOn) for (const [dx, dy, t] of [[-1, 0, 4], [1, 0, 4], [0, 0, 2], [-1, 1, 3], [1, 1, 3], [-2, -1, 5], [2, -1, 5]]) put(at(ctx, CX + dx, gy + dy, ["torso"], 1), Bw[t]);
    if (rec.briefs === "tanga") for (const [dx, dy, t] of [[-1, 0, 4], [1, 0, 4], [0, 0, 2], [-1, 1, 3], [1, 1, 3]]) put(at(ctx, CX + dx, 75.6 + dy, ["torso"], 1), Bw[t]);
  }
  if (has("gold")) {
    const Gd = RAMPS.under_acc_gold;
    if (braOn) for (const s of [-1, 1]) put(at(ctx, CX + s * 1.6, 53.5, ["torso", "breast"], 1), Gd[5]);
    for (const s of [-1, 1]) { put(at(ctx, CX + s * 15.0, 67.0, ["torso"], 1), Gd[5]); put(at(ctx, CX + s * 15.2, 68.0, ["torso"], 1), Gd[3]); }
  }
  if (has("boning") && braOn) for (const bx of [-9.0, -4.5, 4.5, 9.0]) for (let yy = 57; yy < 63; yy++) {
    const i = at(ctx, CX + bx, yy + 0.5, ["torso"], 1); if (i >= 0 && R.indexOf(img[i]) >= 0) img[i] = R[Math.max(1, R.indexOf(img[i]) - 1)];
  }
  if (has("hipbows")) { const W = RAMPS.under_acc_white;
    for (const sv of [1, -1]) for (const s_ of [-1, 1]) for (const [dx, dy, t] of [[0, 0, 4], [-1, -1, 6], [1, -1, 6], [-1, 1, 5], [1, 1, 5], [0, 2, 5], [1, 3, 5]]) put(at(ctx, CX + s_ * (13.0 + dx), 74.6 + dy, ["torso"], sv), W[t]); }
  if (rec.bra === "halter" && braOn)       // the tie at the nape: a little bow and two ends hanging below her hair
    for (const [dx, dy, t] of [[-1, 0, 4], [1, 0, 4], [0, 0, 2], [-2, -1, 5], [2, -1, 5], [-1, 1, 3], [1, 2, 3], [-1, 3, 3], [1, 4, 3]]) put(at(ctx, CX + dx, 45.0 + dy, ["torso", "neck"], -1), R[t]);
}

// ------------------------------------------------------------------ joining hook sets: a (underneath) then b (on top)
function merge(a, b) {
  if (!a) return b; if (!b) return a;
  const both = (k, order) => { const fa = a[k], fb = b[k]; if (!fa) return fb; if (!fb) return fa; return order === "ba" ? function () { fb.apply(null, arguments); fa.apply(null, arguments); } : function () { fa.apply(null, arguments); fb.apply(null, arguments); }; };
  const g = Object.assign({}, a, b);
  g.forms = (a.forms || []).concat(b.forms || []);
  g.slack = Object.assign({}, a.slack || {}, b.slack || {});
  g.slackBack = b.slackBack || a.slackBack || null;
  for (const k of ["mods", "paint", "postOutline", "postStamps", "final"]) g[k] = both(k);
  for (const k of ["under", "underPaint", "cover"]) if (a[k]) g[k] = a[k];
  g.smoothPre = a.smoothPre && b.smoothPre ? (...x) => a.smoothPre(...x).concat(b.smoothPre(...x)) : a.smoothPre || b.smoothPre;
  g.alpha = b.alpha || a.alpha;
  return g;
}

// ------------------------------------------------------------------ the chemise and the robe: see-through cloth (registered as outfits)
// Chemise (NEGLIGEE A): thin straps, lace over the bust, sheer to mid-thigh with a lace hem; the colour of her set.
// Robe (NEGLIGEE B, june_v4 robe_hang): short sheer black robe worn open, solid trim; hangs straight from under her
// arms to the widest point of her hips, then a little flare; closed behind her.
const HEM = 106.0;
const OPEN_W = y => 3.5 + Math.max(0.0, y - 48) * 0.16;
const SHEER_A = { sheer: 130, lace: 185, edge: 0 };        // opacity of the cloth where it hangs clear of her (room shows through)
function negOutfit(kind, colour) {
  const robe = kind === "robe";
  const o = {
    label: robe ? "Black sheer robe" : "Chemise (" + (colour === "lilac" ? "lilac" : SETS[colour] ? SETS[colour].name : colour) + ")",
    cloth: "cl_lg_" + colour, print: null, neck: null, sleeves: null, belt: null, shoes: null, sheer: true, kind,
    // a soft cloth: hugs her (chemise) / hangs off her (robe); the mesh never sits inside her body either way
    skirt: robe ? { kind: "gathered", top: 58.0, hem: HEM, folds: 2.5, flare: 3, flatHem: true, hw: [[58, 88, 92, 96, 100, 106], [13.6, 18.9, 19.6, 20.3, 20.8, 21.4]], open: OPEN_W }
      : { kind: "gathered", top: 60.0, hem: HEM, folds: 2.0, flare: 1, clear: 0.15, cling: true, flatHem: true, hw: [[58, 106], [8, 8]] },
    back: {},
  };
  o.extend = (g, h) => sheerHooks(o, g, h, robe, colour);
  return o;
}
// the painted part above the cloth (and the robe's sleeves): june_lingerie.negligee_painter covers()
function coversBodice(robe, base, lx, ly, side) {
  const front = side >= 0;
  if (robe) {
    if (base === "upperarm") return "sheer";
    if (base !== "torso" && base !== "breast") return null;
    if (front) {
      const d = Math.abs(lx - CX);
      if (base === "breast") { const [s, u] = uv(lx, ly); if (s * u < 0.30) return null; return s * u < 0.55 ? "edge" : "sheer"; }
      if (d < OPEN_W(ly)) return null;
      if (d < OPEN_W(ly) + 1.6) return "edge";
      if (ly < 44) return null;
    }
    return "sheer";
  }
  const strap = Math.abs(Math.abs(lx - CX) - (BX + 2.0 + (45.5 - ly) * 0.14)) < 0.6 && 37 < ly && ly < 47;
  if ((base === "torso" || base === "breast") && strap) return "edge";
  if (base !== "torso" && base !== "breast") return null;
  if (front) {
    if (base === "breast") { const [s, u, v] = uv(lx, ly); return v < -0.45 - 0.15 * s * u ? null : "lace"; }
    if (ly < 47.5) return null;
  } else if (ly < 47.0) return null;
  return "sheer";
}
// on the cloth itself (rest coords of the cloth point): the robe's trim down its open front and along the hem,
// the chemise's lace hem
function coversCloth(o, robe, X, Y, side) {
  const hm = JC.hemAt(o, X, Y, side < 0);
  if (robe) { if (Y > hm - 1.6) return "edge"; if (side >= 0 && Math.abs(X - CX) < o.skirt.open(Y) + 1.6) return "edge"; return "sheer"; }
  return Y > hm - 2.0 ? "lace" : "sheer";
}
const LACE_ROWS = 3;
const LIMBS = new Set(["upperarm", "forearm", "hand"]), TRUNK = new Set(["torso", "seat", "thigh", "breast"]);
// stockings / garter belt seen through the cloth: a blend, registered as a palette colour of the same kind
// (opaque belt stays opaque cloth for the content check; sheer stockings stay sheer)
function tinted(c, over, k) {
  const m = mix(c, over, k); if (JB.IN_RAMP[m]) return m;
  const e = JB.IN_RAMP[c], src = e ? e[0][0] : "", sheer = /_sheer$|_hose$/.test(src) || !e;
  const key = "under_mx_" + m.slice(1) + (sheer ? "_sheer" : "");
  JB.addRamps({ [key]: [m] }, { [key]: e && LINES[src] ? LINES[src] : "#1a1218" });
  return m;
}
// the robe's soft vertical folds behind her, below her hips (june_v4: every 5 px)
const fold = (X, Y, side) => side < 0 && Y > 89 && pmod(Math.floor(X) - Math.floor(CX), 5) === 2;
const shade = (c, k) => { const e = JB.IN_RAMP[c]; if (e && RAMPS[e[0][0]].length > 2) { const [r, i] = e[0]; return RAMPS[r][Math.max(1, i - 1)]; }     // a palette colour: one tone darker
  return "#" + hex(c).map(v => Math.trunc(v * k).toString(16).padStart(2, "0")).join(""); };
const ROBE_PANELS = false;
function sheerHooks(o, g, h, robe, colour) {
  const R = RAMPS[o.cloth], RS = RAMPS["under_lg_" + colour + "_sheer"];
  const isSet = c => { if (!c) return null; const e = JB.IN_RAMP[c]; if (!e) return null; for (const [k, i] of e) if (/^under_lg_/.test(k) && !/_sheer$/.test(k) && k !== "under_lg_" + colour) return [k, i]; return null; };
  let alpha = null;
  g.slackBack = null;
  g.paint = null;                          // the cloth pixels are already its own colour (body.js tones them)
  g.nmod = null;
  g.final = ctx => {
    const { cv, img, tone, BASE, NAME, n } = ctx, S = h.getSheer(), gp = ctx._garter || new Set(), lin = h.getLining();
    alpha = new Uint8Array(n);
    // (person 14 Dec: hem breaking up over her knees) the cloth's screen bottom per column: the fallback below may only
    // cover her body ABOVE it, so its rest-shape hem can't scatter lace bits over knees the cloth doesn't reach
    const w = ctx.w, bot = new Int32Array(w).fill(-1);
    for (let i = 0; i < n; i++) if ((S && S.m[i]) || NAME[i] === "skirt") { const x = i % w, y = (i / w) | 0; if (y > bot[x]) bot[x] = y; }
    const bot2 = Int32Array.from(bot, (v, x) => Math.max(v, x > 0 ? Math.min(v + 1, bot[x - 1]) : -1, x < w - 1 ? Math.min(v + 1, bot[x + 1]) : -1));
    const bunch = new Set(), bunchOrig = new Map();
    // (person 19 Dec: the robe flowing down her sides when she bends over didn't look right) leaning over, the loose robe
    // falls away from her as cloth, like the approved june_v4 bend art: over her body it reads as cloth (about 60%, her
    // set showing faintly), and where it hangs free it is no longer barely-there gauze
    const Mc = ctx.M && (ctx.M.chest || ctx.M.spine), bent = robe && Mc ? clip((0.9 - Mc[5]) / 0.2, 0, 1) : 0, robePx = new Uint8Array(n);
    const skF = robe && h.self.skirt && h.self.skirt.flipNow > 0.85;
    const flipOrig = new Map();          // (skF) what each body pixel the robe painted over looked like
    for (let i = 0; i < n; i++) {
      const c = img[i]; if (!c) continue;
      const t = clip(Math.trunc(tone[i]), 1, 6), b = BASE[i];
      let kind = null, lx = 0, ly = 0;
      if (NAME[i] === "skirt") {                                             // the cloth on its own, hanging clear of her
        if (bent > 0.5) robePx[i] = 1;
        const X = vx(cv, i), Y = cv.ly[i];
        kind = coversCloth(o, robe, X, Y, cv.side[i]);
        if (kind === "lace" && bot2[i % w] - ((i / w) | 0) > LACE_ROWS) kind = "sheer";
        if (kind === "edge") { img[i] = R[Math.min(6, t + 1)]; continue; }
        if (robe) { const f = fold(X, Y, cv.side[i]); img[i] = bent > 0.5 ? R[f ? 2 : 3] : R[f ? 4 : 6]; alpha[i] = Math.round((f ? 150 : 120) + bent * (f ? 75 : 105)); continue; }   // june_v4 robe_hang
        const q = kind === "lace" ? lace(vx(cv, i), cv.ly[i]) : 0;
        img[i] = R[clip(t + (q === "hole" ? 0 : q) - (lin && lin[i] ? 1 : 0), 1, 6)];
        alpha[i] = q === "hole" ? SHEER_A.sheer : SHEER_A[kind];
        continue;
      }
      if (!b) continue;
      if ((cv.ly[i] < o.skirt.top + 0.5 && (b === "torso" || b === "breast")) || (robe && b === "upperarm")) { lx = vx(cv, i); ly = cv.ly[i]; kind = coversBodice(robe, b, lx, ly, cv.side[i]); }
      // her arms and hands are drawn over the cloth unless they're clearly behind it (like the dresses: hand>skirt 6)
      // (person 14 Dec: seat/knees/body poking through the chemise) her body under the cloth is always behind it, even where
      // the cloth mesh sits a little inside her (it hugs her rest shape) or doesn't reach that far (her seat from behind, knees)
      else if (S && S.m[i] && (LIMBS.has(b) ? cv.z[i] < S.z[i] - 6 : true)) { kind = coversCloth(o, robe, S.x[i], S.y[i], S.s[i]); lx = S.x[i]; ly = S.y[i];
        // review fix (the person: the slip "looks like it isn't even there" rolled up / flipped up): sheer cloth wound into
        // a band, or folded over double, is no longer see-through; it reads as gathered cloth with soft ripples
        const sk = h.self.skirt;
        if (kind !== "edge" && ((sk.bandY !== null && sk.bandY !== undefined && ly > sk.bandY) || (sk.flipNow > 0.85 && cv.side[i] < 0 && ly > o.skirt.top + 6 && (!robe || Math.abs(lx - CX) < 6.5)))) kind = "bunch"; }
      if (!kind && TRUNK.has(b) && ((i / w) | 0) <= bot2[i % w]) { const X = vx(cv, i), Y = cv.ly[i], bk = cv.side[i] < 0;
        if (Y >= o.skirt.top && Y <= JC.hemAt(o, X, Y, bk) && (!robe || bk || Math.abs(X - CX) > o.skirt.open(Y) + 1.6)) { kind = coversCloth(o, robe, X, Y, cv.side[i]); lx = X; ly = Y; } }
      if (!kind) continue;
      if (bent > 0.5) robePx[i] = 1;
      if (skF) flipOrig.set(i, c);
      // (person 20 Dec: the robe's flipped-up look) flipped up, what still hangs over her hips is the robe's side panels:
      // solid dark cloth like the approved bend_counter_up art, not a grey wash
      if (ROBE_PANELS && skF && (kind === "sheer" || kind === "lace") && cv.side[i] < 0) { img[i] = tinted(c, R[clip(t, 2, 4)], 0.72); continue; }
      if (bent > 0.15 && (kind === "sheer" || kind === "lace")) { img[i] = tinted(c, R[clip(t + (fold(lx, ly, cv.side[i]) ? 0 : 1), 2, 5)], 0.62 * bent); continue; }
      if (kind === "bunch") { const rp = ((i / w) | 0) % 3; img[i] = robe ? R[clip(t + (rp === 0 ? 1 : 2), 1, 6)] : R[clip(t - 1 + (rp === 0 ? 2 : rp === 1 ? 0 : 1), 1, 6)]; bunchOrig.set(i, c); bunch.add(i); continue; }
      if (kind === "lace" && bot2[i % w] - ((i / w) | 0) > LACE_ROWS) kind = "sheer";   // the lace hem: its last rows on screen, not smeared over her knees
      if (gp.has(i) && kind !== "edge") {             // stockings + garter belt show THROUGH the cloth, tinted by it
        const q = kind === "lace" ? lace(lx, ly) : 0;
        if (q !== "hole") img[i] = tinted(c, R[t], kind === "lace" ? 0.5 : 0.38);
        continue;
      }
      if (kind === "edge") img[i] = R[Math.min(6, t + 1)];
      else if (kind === "lace") {
        const q = b !== "breast" || safe(lx, ly) ? lace(lx, ly) : 0;
        img[i] = q === "hole" && SKS.has(c) ? RS[t] : R[clip(t + (q !== "hole" ? q : 0), 1, 6)];
      } else if (SKS.has(c)) img[i] = RS[t];
      else { const hit = isSet(c); if (hit) { const r = RAMPS[hit[0]]; img[i] = r[Math.max(1, hit[1] - 1)]; } }
      if (robe && kind !== "edge" && fold(lx, ly, cv.side[i])) img[i] = shade(img[i], 0.86);       // the robe's folds run over her too
    }
    // the gathered band / fold gets its own edge line where it meets what's under it (so it reads even over a set of its colour)
    // bent over, from under her arms the loose robe falls in a straight line out to the widest point of her hips
    // (june_v4 v4.5), not in along her waist: fill the hollow at each side with the robe, edged with its outline
    if (bent > 0.5) { const h = (n / w) | 0, own = cv.owner, LC = JC.LINES ? JC.LINES[o.cloth] || R[0] : R[0];
      let y0 = h, y1 = -1; for (let i = 0; i < n; i++) if (robePx[i]) { const y = (i / w) | 0; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (y1 > y0 + 8) for (const sd of [-1, 1]) {
        const edge = y => { let e = -1; for (let x = 0; x < w; x++) { const i = y * w + x; if (img[i] && (robePx[i] || own[i] >= 0)) { if (e < 0 || (sd < 0 ? x < e : x > e)) e = x; } } return e; };
        const ys = [], es = []; for (let y = y0; y <= y0 + ((y1 - y0) * 0.6 | 0); y++) { ys.push(y); es.push(edge(y)); }
        // the widest point of her hips (lowest row of the first half where she is widest), and the robe's top row
        let kw = 0; for (let k = 0; k < es.length; k++) if (es[k] >= 0 && (sd < 0 ? es[k] <= es[kw] : es[k] >= es[kw])) kw = k;
        let kt = 0; while (kt < kw && es[kt] < 0) kt++;
        if (kw - kt < 4) continue;
        for (let k = kt + 1; k < kw; k++) { if (es[k] < 0) continue;
          const tx = Math.round(es[kt] + (es[kw] - es[kt]) * (k - kt) / (kw - kt)), y = ys[k];
          if (sd < 0 ? tx >= es[k] : tx <= es[k]) continue;
          for (let x = tx; sd < 0 ? x < es[k] : x > es[k]; x -= sd) { const i = y * w + x; if (img[i] && own[i] >= 0) continue;
            img[i] = x === tx ? LC : R[3]; alpha[i] = x === tx ? 230 : 215; } } } }
    // flipped up, the robe is bunched on her lower back: a band of gathered cloth (4 rows) across her back,
    // with soft fold lines, instead of a thin double line
    if (skF && bunch.size) {
      // the fold lies across her lower back: its main rows are where most of the bunched cloth is; stray bunched pixels
      // lower down (over her seat) go back to what was under them, her seat stays clear like the approved art
      const cnt = new Map(); for (const i of bunch) { const y = (i / w) | 0; cnt.set(y, (cnt.get(y) || 0) + 1); }
      let yc = -1, best = -1; for (const [y, k] of cnt) if (k > best || (k === best && y < yc)) { best = k; yc = y; }
      const top = yc - 2, bot = yc + 2;
      for (const i of [...bunch]) { const y = (i / w) | 0; if (y > bot) { img[i] = bunchOrig.get(i); bunch.delete(i); } }
      for (let y = top; y <= bot; y++) for (let x = 0; x < w; x++) { const i = y * w + x;
        if (!img[i] || !(bunch.has(i) || (NAME[i] === "torso" && cv.side[i] < 0))) continue;
        const r = (bot - y) % 3, t = clip(Math.trunc(tone[i]), 1, 6);
        img[i] = R[clip(t + (r === 1 ? 2 : 1), 1, 5)]; bunch.add(i); }
      // (person 21 Dec: blend the hanging sides into the band) where the band's ends meet the robe still hanging at her
      // sides, they are one piece of cloth: the side's top within the band's rows takes the band's ripples, the band's
      // bottom line stops where the side hangs from it, and the bare corner left between the band's end and the side
      // (the seat cleared below the band) is covered by the side's cloth for a couple of rows
      const isArmF = i => /arm|hand/.test(NAME[i] || ""), sideRobe = i => robePx[i] && !bunch.has(i) && !isArmF(i);
      for (let y = top; y <= bot; y++) for (let x = 0; x < w; x++) { const i = y * w + x;
        if (!img[i] || !sideRobe(i)) continue;
        let nearBand = false; for (let d = 1; d <= 3 && !nearBand; d++) for (const xx of [x - d, x + d]) if (xx >= 0 && xx < w && bunch.has(y * w + xx)) nearBand = true;
        if (!nearBand) continue;
        const r = (bot - y) % 3, t = clip(Math.trunc(tone[i]), 1, 6);
        img[i] = R[clip(t + (r === 1 ? 2 : 1), 1, 5)]; if (NAME[i] === "skirt") alpha[i] = 235; bunch.add(i); }
      const fill = [];
      for (let y = bot + 1; y <= bot + 2; y++) for (let x = 0; x < w; x++) { const i = y * w + x;
        if (!img[i] || robePx[i] || bunch.has(i) || isArmF(i) || cv.owner[i] < 0 || NAME[i] === "skirt") continue;
        let side = 0; for (let d = 1; d <= 2; d++) for (const xx of [x - d, x + d]) if (xx >= 0 && xx < w && sideRobe(y * w + xx)) side = 1;
        if (side && bunch.has(i - w * (y - bot))) fill.push(i); }
      for (const i of fill) img[i] = tinted(img[i], R[clip(Math.trunc(tone[i]), 2, 5)], 0.62 * Math.max(bent, 0.8));
      if (ROBE_PANELS) {      // (21 Dec, the person: the hand-drawn panels kept getting worse) off: the hanging robe's own sides stay
      // (person 21 Dec: the side panels didn't match each other or look attached to the gathered band) below the band
      // the simulated robe is cleared and the two side panels are drawn as mirror images, hanging from the band's ends
      // over the outside of her hips down to a level hem (june_v4 _neg_up / the approved bend_counter_up art)
      const own = cv.owner, LC = JC.LINES ? JC.LINES[o.cloth] || R[0] : R[0], h_ = (n / w) | 0;
      const isBody = i => own[i] >= 0 && NAME[i] !== "skirt" && !!img[i], TRK = new Set(["torso", "thigh", "hip", "pelvis"]);
      const isTrunk = i => isBody(i) && TRK.has(BASE[i]), isArm = i => own[i] >= 0 && /arm|hand/.test(NAME[i] || "");
      for (let i = (bot + 1) * w; i < n; i++) {
        if (flipOrig.has(i)) img[i] = flipOrig.get(i);
        else if (NAME[i] === "skirt" || (own[i] < 0 && img[i] && alpha[i])) { img[i] = null; alpha[i] = 0; } }
      // ...and the cleared cloth's own outline (an outline pixel with no part of her body beside it)
      for (let i = (bot + 1) * w; i < n; i++) { if (own[i] >= 0 || !img[i]) continue; const x = i % w;
        let nb = false; for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n && own[j] >= 0 && NAME[j] !== "skirt") nb = true;
        if (!nb) { img[i] = null; alpha[i] = 0; } }
      // her body's outline per row below the band, and the band's ends
      const eL = [], eR = []; for (let y = bot; y < h_; y++) { let a = -1, b = -1; for (let x = 0; x < w; x++) if (isTrunk(y * w + x)) { if (a < 0) a = x; b = x; } eL.push(a); eR.push(b); }
      if (eL[0] >= 0) {
        const cx2 = (eL[0] + eR[0]) / 2;
        let wMax = 0, kMax = 0; for (let k = 0; k < eL.length && k < 40; k++) if (eL[k] >= 0 && eR[k] - eL[k] > wMax) { wMax = eR[k] - eL[k]; kMax = k; }
        const L = Math.max(14, kMax + 12);                     // the hem: at the tops of her thighs, below the widest point of her hips
        // (person 21 Dec, 3 rounds) the part-4 shape (outer edge just outside her hips, a few px over them, level hem),
        // the robe's own 72% tint, the tops running up into the band (no seam: the band's bottom line only crosses her
        // seat and turns down into each panel's inner edge), and her arms in front at their full width
        const armExt = new Set(), armAt = i => isArm(i) || armExt.has(i);
        // her forearms were partly hidden behind the simulated robe; with that cleared, widen each arm row back to its
        // full width (5 px) over what was robe, toward her body, in the arm's own shade, with its outline at the end
        for (let y = top; y < h_; y++) for (const sd of [-1, 1]) {
          let a0 = -1, a1 = -1;
          for (let x = 0; x < w; x++) { const i = y * w + x; if (isArm(i) && (sd < 0 ? x < cx2 : x > cx2)) { if (a0 < 0) a0 = x; a1 = x; } }
          if (a0 < 0 || a1 - a0 + 1 >= 5) continue;
          const inner = sd < 0 ? a1 : a0, step = sd < 0 ? 1 : -1, shade = img[y * w + inner - step] && isArm(y * w + inner - step) ? img[y * w + inner - step] : img[y * w + inner];
          let need = 5 - (a1 - a0 + 1), x = inner + step;
          while (need > 0 && x >= 0 && x < w) { const i = y * w + x; if (!(NAME[i] === "skirt" || own[i] < 0)) break;      // only over what was robe cloth or empty, never over her body
            img[i] = shade; alpha[i] = 0; armExt.add(i); need--; x += step; } }
        for (let k = top - bot; k <= L && bot + k < h_; k++) { const y = bot + k;
          const hw = (k >= 0 && eL[k] >= 0) ? Math.max(cx2 - eL[k], eR[k] - cx2) : (() => { let a = -1, b = -1; for (let x = 0; x < w; x++) if (isTrunk(y * w + x)) { if (a < 0) a = x; b = x; } return a < 0 ? wMax / 2 : Math.max(cx2 - a, b - cx2); })();
          const kk = Math.max(0, k), out = Math.round(hw + 1 + kk * 0.08), inn = Math.round(hw - 4 - Math.min(2, kk * 0.15));
          for (const sd of [-1, 1]) for (let d = inn; d <= out; d++) {
            const x = Math.round(cx2 + sd * (d + 0.5) - 0.5); if (x < 0 || x >= w) continue; const i = y * w + x;
            if (armAt(i)) continue;                                   // her arms stay in front
            if (k < 0 && isBody(i) && bunch.has(i)) continue;         // the band itself is already drawn there
            const edgeLine = d === out || k === L || (k >= 0 && d === inn && isBody(i));
            const tone_ = clip(Math.trunc(tone[i] || 3), 2, 4);
            if (isBody(i)) img[i] = edgeLine ? LC : tinted(flipOrig.has(i) ? flipOrig.get(i) : img[i], R[tone_], 0.72);
            else { img[i] = edgeLine ? LC : R[(d - inn) % 3 === 1 ? 3 : 4]; alpha[i] = edgeLine ? 235 : 205; }
            bunch.add(i); } } } } }
    if (bunch.size) { const L = JC.LINES ? JC.LINES[o.cloth] : null, edge = robe ? R[1] : (L || R[1]), ed = [];
      for (const i of bunch) for (const j of [i - w, i + w]) if (j >= 0 && j < n && img[j] && !bunch.has(j) && ctx.cv.owner[j] >= 0 && !(skF && /arm|hand/.test(NAME[j] || "")) && !(skF && j === i + w && robePx[j])) { ed.push(i); break; }
      for (const i of ed) img[i] = robe ? edge : R[1]; }
  };
  g.alpha = ctx => {
    if (!alpha) return null;
    const { cv, img, w, n } = ctx, own = cv.owner;
    // the cloth's own outline where it hangs clear of her: a little see-through too
    let skirtIdx = -1; for (let i = 0; i < n && skirtIdx < 0; i++) if (ctx.NAME[i] === "skirt") skirtIdx = own[i];
    for (let i = 0; i < n; i++) { if (own[i] >= 0 || !img[i]) continue;
      let sk = 0, body = 0; for (const j of [i - 1, i + 1, i - w, i + w]) { if (j < 0 || j >= n || own[j] < 0) continue; if (own[j] === skirtIdx) sk++; else body++; }
      if (sk && !body) alpha[i] = 215; }
    // (person 14 Dec: black lines on her hips/knees under the slip) where the cloth sticks out past her by a single pixel,
    // its see-through outline and her own outline took turns row by row: a broken, ticky edge. Tuck those 1-px slivers
    // in so her outline is the edge there.
    const cOut = i => i >= 0 && i < n && own[i] < 0 && img[i];
    const isSk = i => i >= 0 && i < n && own[i] === skirtIdx, isBody = i => i >= 0 && i < n && own[i] >= 0 && own[i] !== skirtIdx;
    const tuck = [];
    for (let i = 0; i < n; i++) { if (!isSk(i)) continue;
      for (const d of [1, w]) for (const s of [d, -d]) if (cOut(i + s) && alpha[i + s] === 215 && isBody(i - s) && !cOut(i + 2 * s)) tuck.push([i, i + s]); }
    for (const [i, o2] of tuck) { img[i] = img[o2]; alpha[i] = 0; img[o2] = 0; alpha[o2] = 0; }
    return alpha;
  };
  // no shadowed modesty fold, no underwear-sliver fix for a see-through slip
  g.shadows = null; g.postStamps = null; g.postOutline = null;
  g.smoothPre = mask => [[mask("skirt"), 0.7]];           // her body keeps its own light under a see-through slip
  return g;
}
// register: "chemise" (lilac, with her plain cottons) + one per set colour (picked by resolveOutfit), "robe"
if (JC) {
  JC.OUTFITS.chemise = negOutfit("chemise", "lilac");
  for (const k of ORDER) { const o = negOutfit("chemise", SETS[k].ramp); o.hidden = true; JC.OUTFITS["chemise_" + k] = o; }
  JC.OUTFITS.robe = negOutfit("robe", "black");
}
// which registered outfit to wear: the chemise takes the colour of her set
function resolveOutfit(oid, spec) {
  if (oid === "chemise" && spec && SETS[spec.set]) return "chemise_" + spec.set;
  return oid;
}

root.JuneLingerie = { SETS, ORDER, GARTER, Layer, merge, resolveOutfit, braShape, briefsShape, backShapes, lace, safe, mix, NIPPLE };
})(typeof window !== "undefined" ? window : globalThis);
