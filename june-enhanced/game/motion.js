// June (Enhanced) phase 4: the motion solver and her base moves.
// A move is a short timed list of GOALS ("right hand to her hip", "step left 6 in", "look at him",
// "knees 35"), not joint angles. The solver turns each frame's goals into joint angles:
//   - arms and legs: exact two-bone IK (law of cosines + a swivel search that keeps the elbow/knee
//     natural and every joint inside its range), with a numeric polish when a limit bites
//   - spine: FABRIK (forward-and-backward reaching) over spine -> chest -> shoulder, with cone limits,
//     used when a hand needs more reach than the arm has
//   - head: look-at split between neck and head inside their ranges
//   - joint limits: the body's ROM table (natural range for everyday moves, hard range never crossed)
//   - self-collision: capsules; a limb that passes into her body is pushed out and re-solved
//   - balance: centre of mass over the feet (or a seat/bed/knees); the hips shift to fix it
//   - feet: planted feet never slide, sink or float; steps lift and land on an arc
// Between keys the engine adds ease in/out, arcs, a little anticipation and overshoot on big moves
// and follow-through (the body springs from phase 3). Every frame is checked and the report says
// in plain words what went wrong and when (the brain gets this text in phase 6).
"use strict";
(function (root) {
const JB = root.JuneBody;
if (!JB) return;
const { fk, LIMITS, BONE, CX, HY, NATURAL } = JB;
const { mapp, mdir, minv, localRot, segDist, COLLIDERS, ADJ } = JB._m;

// ------------------------------------------------------------------ units and her world
const PX_PER_IN = 2.5;                  // she is 61 in tall: crown (y 2) to sole (y 153)
const FLOOR = 153.2;                    // her soles at rest
const H_SEAT = 43, H_BED = 50, H_COUNTER = 59, H_TABLE = 68;     // furniture heights in her pixels (rooms.py, locked)
const WORLD = {
  floor: FLOOR, seat: FLOOR - H_SEAT, bed: FLOOR - H_BED, counter: FLOOR - H_COUNTER, table: FLOOR - H_TABLE,
  // stand-in blocks (x0, x1, y0, y1, z0, z1) in her start frame; the real room art comes from the game
  boxes: {
    seat: [[CX - 21, CX + 21, FLOOR - H_SEAT, FLOOR, -26, 7]],
    chair: [[CX - 16, CX + 16, FLOOR - H_SEAT, FLOOR, -24, 7], [CX - 16, CX + 16, FLOOR - H_SEAT - 44, FLOOR - H_SEAT, -26, -21]],
    couch: [[CX - 40, CX + 40, FLOOR - H_SEAT, FLOOR, -28, 7], [CX - 40, CX + 40, FLOOR - H_SEAT - 30, FLOOR - H_SEAT, -32, -22]],
    bed: [[CX - 104, CX + 92, FLOOR - H_BED, FLOOR, -40, 18]],
    counter: [[CX - 46, CX + 46, FLOOR - H_COUNTER, FLOOR, -50, -13]],
    stove: [[CX - 22, CX + 22, FLOOR - H_COUNTER, FLOOR, -50, -13], [CX - 12, CX + 12, FLOOR - H_COUNTER - 9, FLOOR - H_COUNTER, -28, -14]],
    shelf: [[CX - 30, CX + 30, FLOOR - 150, FLOOR - 146, -40, -18]],
  },
  player: { z: 24 },                     // he stands about 10 in in front of her, toward you
};
const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const vmul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const vlen = a => Math.hypot(a[0], a[1], a[2]);
const vnorm = a => { const l = vlen(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const vlerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const clip = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const D2R = Math.PI / 180;
const R3 = M => [M[0], M[1], M[2], M[4], M[5], M[6], M[8], M[9], M[10]];
const m3v = (R, v) => [R[0] * v[0] + R[1] * v[1] + R[2] * v[2], R[3] * v[0] + R[4] * v[1] + R[5] * v[2], R[6] * v[0] + R[7] * v[1] + R[8] * v[2]];
const m3m = (A, B) => { const o = new Array(9); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = A[r * 3] * B[c] + A[r * 3 + 1] * B[3 + c] + A[r * 3 + 2] * B[6 + c]; return o; };
function axisAngle(ax, ang) {          // Rodrigues, radians
  const [x, y, z] = vnorm(ax), c = Math.cos(ang), s = Math.sin(ang), t = 1 - c;
  return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c];
}
function alignRot(a, b) {              // smallest rotation taking direction a onto b
  const an = vnorm(a), bn = vnorm(b), ax = vcross(an, bn), s = vlen(ax), c = clip(vdot(an, bn), -1, 1);
  if (s < 1e-9) { if (c > 0) return [1, 0, 0, 0, 1, 0, 0, 0, 1]; const p = Math.abs(an[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]; return axisAngle(vcross(an, p), Math.PI); }
  return axisAngle(ax, Math.atan2(s, c));
}
const sideOf = n => /R$/.test(n) ? -1 : /L$/.test(n) ? 1 : 0;
const baseName = n => n.replace(/[RL]$/, "");
const lim = (name, key, mode) => {
  const L = LIMITS[baseName(name)]; if (!L || !L[key]) return [-1e9, 1e9];
  const k = mode === "natural" ? NATURAL : 1; return [L[key][0] * k, L[key][1] * k];
};
function clonePose(p) {
  const o = { root: Object.assign({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0 }, p && p.root), bones: {} };
  if (p && p.bones) for (const k in p.bones) o.bones[k] = Object.assign({}, p.bones[k]);
  return o;
}
const bget = (pose, b, k) => (pose.bones[b] && pose.bones[b][k]) || 0;
const bset = (pose, b, k, v) => { (pose.bones[b] = pose.bones[b] || {})[k] = v; };

// ------------------------------------------------------------------ her limbs
const AX = BONE.forearmL.pivot[0] - CX - 1.6;           // arm x offset used by the body (13.6 + hip term)
const LIMBS = {};
for (const [S, s] of [["R", -1], ["L", 1]]) {
  const a = BONE["upperarm" + S].pivot, b = BONE["forearm" + S].pivot, hc = [CX + s * (AX + 3.5), 86.0, 1];
  LIMBS["arm" + S] = { kind: "arm", s, S, parent: "clav" + S, upper: "upperarm" + S, mid: "forearm" + S, end: "hand" + S,
    a, b, u0: vsub(b, a), v0: vsub(hc, b), eff: hc, effBone: "hand" + S };
  const ha = BONE["thigh" + S].pivot, kb = BONE["shin" + S].pivot, an = BONE["foot" + S].pivot;
  LIMBS["leg" + S] = { kind: "leg", s, S, parent: "pelvis", upper: "thigh" + S, mid: "shin" + S, end: "foot" + S,
    a: ha, b: kb, u0: vsub(kb, ha), v0: vsub(an, kb), eff: an, effBone: "shin" + S };
}
const SOLE = s => ({ mid: [CX + s * 4.9, 153.2, 2.5], heel: [CX + s * 4.9, 152.6, -0.9], ball: [CX + s * 4.9, 152.6, 5.9] });

// R = Rx(a) Rz(b) Ry(c): the order upperarm/thigh use (body.js localRot)
function eulerXZY(R) {
  const b = Math.asin(clip(-R[1], -1, 1)), a = Math.atan2(R[7], R[4]), c = Math.atan2(R[2], R[0]);
  return [a / D2R, b / D2R, c / D2R];
}
const wrap180 = v => ((v + 540) % 360) - 180;
function upperAngles(name, R, mode) {   // rotation -> {flex, abd, twist} for upperarm/thigh; of the two Euler
  const s = sideOf(name), [a, b, c] = eulerXZY(R);   // solutions, the one that sits better inside her range
  const A = { flex: a, abd: -s * b, twist: -s * c };
  const B = { flex: wrap180(a + 180), abd: -s * wrap180(180 - b), twist: -s * wrap180(c + 180) };
  return limitCost(name, A, mode || "natural") <= limitCost(name, B, mode || "natural") ? A : B;
}
function midR(L, fm, tw) {
  const r = localRot(L.mid, L.kind === "arm" ? { flex: fm, twist: tw || 0 } : { flex: fm });
  return r ? R3(r) : [1, 0, 0, 0, 1, 0, 0, 0, 1];
}
function limitCost(name, a, mode) {
  let c = 0;
  for (const k of ["flex", "abd", "twist"]) {
    const [lo, hi] = lim(name, k, mode), [hlo, hhi] = lim(name, k, "hard"), v = a[k];
    if (v < lo) c += (lo - v) * (lo - v) * 0.04; if (v > hi) c += (v - hi) * (v - hi) * 0.04;
    if (v < hlo) c += (hlo - v) * (hlo - v); if (v > hhi) c += (v - hhi) * (v - hhi);
  }
  return c;
}

// two-bone IK: put the limb's end (hand centre / ankle) on `target` (world). pole = world direction the
// elbow/knee should point. Writes the angles into pose. Returns the miss in px.
function solveLimb(pose, L, target, opt) {
  opt = opt || {};
  const mode = opt.mode || "natural", M = fk(pose), Mp = M[L.parent], Mi = minv(Mp);
  const tl = mapp(Mi, target[0], target[1], target[2]), d = vsub(tl, L.a), dist = vlen(d);
  const tw = L.kind === "arm" ? bget(pose, L.mid, "twist") : 0;
  const [, fhi] = lim(L.mid, "flex", "hard"), [, fnat] = lim(L.mid, "flex", mode);
  const reach = fm => vlen(vadd(L.u0, m3v(midR(L, fm, tw), L.v0)));
  // |end| shrinks as the middle joint bends: bisection for the bend that gives the distance
  let lo = 0, hi = Math.min(fhi, fnat + 10);
  const maxR = reach(0) * 0.99999, minR = reach(hi);
  let fm;
  if (dist >= maxR) fm = 0; else if (dist <= minR) fm = hi;
  else { for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (reach(m) > dist) lo = m; else hi = m; } fm = (lo + hi) / 2; }
  const e = vadd(L.u0, m3v(midR(L, fm, tw), L.v0));
  const RA = alignRot(e, d), dn = vnorm(d);
  // pole in the parent's frame
  // pole: where the elbow/knee points; a nearly straight limb uses the straight pole (it only sets the twist)
  let pw = opt.pole || (L.kind === "arm" ? [0, 0.05, -1] : [0, 0, 1]);
  if (opt.poleBent) pw = vlerp(vnorm(pw), vnorm(opt.poleBent), clip(fm / 50, 0, 1));
  const Rpi = R3(Mi), pole = vnorm(m3v(Rpi, pw));
  const prev = opt.prev || null;
  const evalPhi = phi => {
    const R = m3m(axisAngle(dn, phi), RA), ang = upperAngles(L.upper, R, mode);
    // the bend happens in the bone's own y-z plane, so the elbow tip / kneecap points along its local -z / +z
    let cost = limitCost(L.upper, ang, mode) + (1 - vdot(m3v(R, L.kind === "arm" ? [0, 0, -1] : [0, 0, 1]), pole)) * (opt.poleW || 6);
    const base = cost;
    if (prev) cost += (Math.pow(ang.flex - prev.flex, 2) + Math.pow(ang.abd - prev.abd, 2) + Math.pow(ang.twist - prev.twist, 2)) * (opt.prevW || 0.0004);
    return { cost, ang, base };
  };
  let best = null, bphi = 0, free = null;
  for (let i = 0; i < 36; i++) { const phi = (i / 36) * 2 * Math.PI - Math.PI, r = evalPhi(phi); if (!best || r.cost < best.cost) { best = r; bphi = phi; } if (!free || r.base < free.base) free = r; }
  for (let step = 0.087; step > 0.002; step *= 0.5) for (const dphi of [-step, step]) { const r = evalPhi(bphi + dphi); if (r.cost < best.cost) { best = r; bphi += dphi; } }
  const keep = pose.bones[L.upper] || {};
  pose.bones[L.upper] = Object.assign({}, keep, best.ang);
  bset(pose, L.mid, "flex", fm);
  clampBones(pose, [L.upper, L.mid], "hard");
  let miss = endMiss(pose, L, target);
  if (miss > 0.6 && !opt.noPolish) {             // a limit bit: polish numerically inside the limits
    const PP = [[L.upper, "flex"], [L.upper, "abd"], [L.upper, "twist"], [L.mid, "flex"]];
    const fcost = p => { const m = endMiss(p, L, target); return m * m + limitCost(L.upper, p.bones[L.upper], mode) * 0.5; };
    // a goal past a joint's wrap-around (a hand straight up and a little inward is past abd 180) makes the
    // closed-form angles land on a clamped, wrong branch; so polish from a few starts and keep the best:
    // what we have, the arm's pose from the frame before, and (for arms) a straight-up arm
    const seeds = [null, { up: free.ang, mid: fm }];
    if (prev) seeds.push({ up: { flex: prev.flex || 0, abd: prev.abd || 0, twist: prev.twist || 0 }, mid: opt.prevMid });
    if (L.kind === "arm" && target[1] < mapp(M[L.upper], L.a[0], L.a[1], L.a[2])[1] - 26) seeds.push({ up: { flex: -10, abd: 165, twist: -40 }, mid: 10 });
    // (reaching the goal comes first; among answers that reach about as well, the more natural one wins)
    let bestP = null, bestC = Infinity, bestM = Infinity;
    for (const sd of seeds) {
      const p = clonePose(pose);
      if (sd) { p.bones[L.upper] = Object.assign({}, p.bones[L.upper], sd.up); if (sd.mid !== undefined) bset(p, L.mid, "flex", sd.mid); clampBones(p, [L.upper, L.mid], "hard"); }
      const cst = polish(p, PP, fcost, sd ? 40 : 24), ms = endMiss(p, L, target);
      if (ms < bestM - 0.5 || (ms < bestM + 0.5 && cst < bestC - 1e-6)) { bestC = cst; bestP = p; bestM = Math.min(bestM, ms); }
      if (!sd && ms <= 0.6) break;                 // the usual case: the first answer already reaches
    }
    pose.bones[L.upper] = bestP.bones[L.upper]; pose.bones[L.mid] = bestP.bones[L.mid];
    miss = endMiss(pose, L, target);
  }
  return miss;
}
function endPoint(pose, L, M) { M = M || fk(pose); return mapp(M[L.effBone], L.eff[0], L.eff[1], L.eff[2]); }
function endMiss(pose, L, target) { return vlen(vsub(endPoint(pose, L), target)); }
function clampBones(pose, names, mode) {
  const hits = [];
  for (const n of names) {
    const a = pose.bones[n]; if (!a) continue;
    for (const k of ["flex", "abd", "twist"]) {
      if (a[k] === undefined) continue;
      let [lo, hi] = lim(n, k, mode);
      if (baseName(n) === "thigh" && k === "flex" && bget(pose, "shin" + n.slice(-1), "flex") > 45) hi = Math.max(hi, 125 * (mode === "natural" ? NATURAL : 1));
      const v = clip(a[k], lo, hi); if (Math.abs(v - a[k]) > 1e-6) hits.push(n + "." + k); a[k] = v;
    }
  }
  return hits;
}
// projected numeric descent over a few joint angles (finite differences), staying inside the hard range
function polish(pose, params, f, iters) {
  let cur = f(pose), step = 4;
  for (let it = 0; it < iters && step > 0.05; it++) {
    const g = params.map(([b, k]) => {
      const v = bget(pose, b, k); bset(pose, b, k, v + 0.25); const up = f(pose); bset(pose, b, k, v); return (up - cur) / 0.25;
    });
    const gl = Math.hypot(...g) || 1; let improved = false;
    while (step > 0.05) {
      const old = params.map(([b, k]) => bget(pose, b, k));
      params.forEach(([b, k], i) => { const [lo, hi] = lim(b, k, "hard"); bset(pose, b, k, clip(old[i] - step * g[i] / gl, lo, hi)); });
      const nv = f(pose);
      if (nv < cur) { cur = nv; improved = true; step *= 1.3; break; }
      params.forEach(([b, k], i) => bset(pose, b, k, old[i])); step *= 0.5;
    }
    if (!improved) break;
  }
  return cur;
}

// ------------------------------------------------------------------ calibration (signs of the body's angle conventions, measured once)
const CAL = (() => {
  const fw = p => { const M = fk(p); return mdir(M.head, 0, 0, 1); };
  const tw = fw({ bones: { neck: { twist: 10 } } }), fl = fw({ bones: { neck: { flex: 10 } } });
  const cp = p => { const M = fk(p); return mapp(M.chest, CX, 40, 0); };
  const sab = cp({ bones: { spine: { abd: 5 } } }), stw = (() => { const M = fk({ bones: { spine: { twist: 10 } } }); return mdir(M.chest, 0, 0, 1); })();
  return { neckTwist: Math.sign(tw[0]), neckFlex: Math.sign(fl[1]), spineAbd: Math.sign(sab[0] - CX), spineTwist: Math.sign(stw[0]) };
})();

// ------------------------------------------------------------------ FABRIK: spine -> chest -> shoulder, reaching the shoulder toward a point
// joints p0 (spine pivot, fixed), p1 (chest pivot), p2 (shoulder); each bend limited to a cone
function fabrik(P, target, cones, iters) {
  const L = [vlen(vsub(P[1], P[0])), vlen(vsub(P[2], P[1]))], base = P[0].slice(), up0 = vnorm(vsub(P[1], P[0]));
  const conef = (dir, ref, maxDeg) => {              // keep dir within maxDeg of ref
    const c = vdot(dir, ref), a = Math.acos(clip(c, -1, 1)) / D2R; if (a <= maxDeg) return dir;
    const ax = vcross(ref, dir); if (vlen(ax) < 1e-9) return ref;
    return vnorm(m3v(axisAngle(ax, maxDeg * D2R), ref));
  };
  for (let it = 0; it < (iters || 12); it++) {
    // backward: end to target
    P[2] = target.slice();
    P[1] = vadd(P[2], vmul(vnorm(vsub(P[1], P[2])), L[1]));
    P[0] = vadd(P[1], vmul(vnorm(vsub(P[0], P[1])), L[0]));
    // forward: base fixed, cones applied
    P[0] = base.slice();
    let d0 = conef(vnorm(vsub(P[1], P[0])), up0, cones[0]); P[1] = vadd(P[0], vmul(d0, L[0]));
    let d1 = conef(vnorm(vsub(P[2], P[1])), d0, cones[1]); P[2] = vadd(P[1], vmul(d1, L[1]));
    if (vlen(vsub(P[2], target)) < 0.3) break;
  }
  return P;
}

// ------------------------------------------------------------------ places: on her body, at a height, in the room, on him
// [bone, x (signed by the hand's side for *_side places), y, z]; rest coordinates, carried by the bone
const BODY = {
  top_of_head: ["head", 0, 0, 2], back_of_head: ["head", 0, 14, -11], behind_head: ["head", 1, 15, -9], forehead: ["head", 0, 12, 10],
  cheek: ["head", 1, 26, 8], mouth: ["head", 0, 29, 11], chin: ["head", 0, 33, 8], ear: ["head", 1, 21, 2], nape: ["neck", 0, 33, -6],
  hair: ["head", 1, 12, 0], neck: ["neck", 0, 35, 5],
  shoulder: ["chest", 1, 42, 3], other_shoulder: ["chest", -1, 43, 5], chest: ["chest", 0, 47, 13], heart: ["chest", 1, 46, 13],
  bust: ["chest", 1, 55, 13], waist: ["spine", 1, 64, 1], belly: ["spine", 0, 70, 10], hip: ["pelvis", 1, 80, 0],
  front_hip: ["pelvis", 1, 85, 9], lap: ["thighs", 0, 95, 9], back: ["pelvis", 1, 78, -13], small_of_back: ["spine", 0, 70, -11],
  seat_side: ["pelvis", 1, 88, -4], thigh: ["thigh", 1, 100, 9], knee: ["shin", 1, 113, 6], other_knee: ["shin", -1, 113, 6],
};
const BODY_X = { top_of_head: 0, back_of_head: 0, forehead: 0, mouth: 0, chin: 0, nape: 0, neck: 0, chest: 0, belly: 0, lap: 0, small_of_back: 0,
  behind_head: 6, cheek: 7.5, ear: 10.5, hair: 9, shoulder: 13, other_shoulder: 9, heart: 4, bust: 6.5, waist: 11.5, hip: 18.5, front_hip: 12,
  back: 6, seat_side: 13, thigh: 7, knee: 5.4, other_knee: 5.4 };
// a few body places belong to a particular bone side (the hand's own side unless "other_")
const SIDE_BONE = { thigh: "thigh", knee: "shin", other_knee: "shin" };
// heights on her (rest y), used as "hip height", "chest height"...
const LEVELS = { foot: 146, ankle: 142, shin: 128, knee: 113, thigh: 100, hip: 84, waist: 64, belly: 70, chest: 50, bust: 52, shoulder: 44, chin: 33, mouth: 29, eye: 22, head: 12, above_head: 6, high: 2 };
// the room, in her start frame
const ROOM = {
  floor: [0, FLOOR - 3, 12], floor_front: [0, FLOOR - 3, 12], seat: [0, WORLD.seat - 3, 2], seat_beside: [26, WORLD.seat - 3, -6],
  counter: [0, WORLD.counter - 2, -16], counter_top: [0, WORLD.counter - 2, -18], stove: [0, WORLD.counter - 9, -19],
  table: [0, WORLD.table - 3, 22], shelf: [0, FLOOR - 149, -20], high_shelf: [0, FLOOR - 149, -20], bed: [0, WORLD.bed - 3, 0], pillow: [-70, WORLD.bed - 6, 0],
};
// him: he stands in front of her (toward you), taller than her
const PLAYER = { chest: [0, 30, WORLD.player.z], face: [0, -8, WORLD.player.z - 2], neck: [0, 8, WORLD.player.z - 3], shoulder: [14, 10, WORLD.player.z - 2],
  hand: [6, 78, WORLD.player.z - 6], waist: [10, 60, WORLD.player.z - 4], arm: [16, 40, WORLD.player.z - 2] };

// "hip height, out 4 in, forward 2 in" / "heart" / "player.chest" / {at, out, up, forward, ...}
function parsePlace(spec, s) {
  if (spec == null) return null;
  if (typeof spec === "string") {
    const parts = spec.split(",").map(x => x.trim()).filter(Boolean), off = {};
    for (const p of parts.slice(1)) {
      const m = p.match(/^(out|in|up|down|forward|back|left|right|toward\s+you|away)\s+(-?[\d.]+)\s*(in|px)?$/i);
      if (!m) throw new Error("can't read '" + p + "' (try 'out 4 in', 'up 2 in')");
      const k = m[1].toLowerCase().replace(/\s+/g, "_"), v = +m[2] * (m[3] === "px" ? 1 / PX_PER_IN : 1);
      off[k] = (off[k] || 0) + v;
    }
    spec = Object.assign({ at: parts[0] }, off);
  }
  const at = String(spec.at || "").toLowerCase().replace(/\s+/g, "_").replace(/_?(?:height|level)$/, (m) => m ? "#" : "");
  const o = [0, 0, 0], P = PX_PER_IN;
  // offsets in her own frame: x = her left, y down, z = her front. "out" = away from her middle on the hand's side
  o[0] += ((spec.out || 0) - (spec.in || 0)) * s * P + ((spec.left || 0) - (spec.right || 0)) * P;
  o[1] += ((spec.down || 0) - (spec.up || 0)) * P;
  o[2] += ((spec.forward || 0) - (spec.back || 0)) * P;
  const g = { off: o, raw: spec };
  let name = at.replace("#", "");
  if (/#$/.test(at) || LEVELS[name] !== undefined && /#$/.test(at)) {
    g.kind = "root"; g.p = [CX + s * 15, LEVELS[name], 8];
    if (LEVELS[name] === undefined) throw new Error("unknown height '" + name + "'");
    return g;
  }
  if (/^(player|him|his)[._]/.test(name)) {
    const k = name.replace(/^(player|him|his)[._]/, ""), side = /_(r|right)$/.test(k) ? -1 : /_(l|left)$/.test(k) ? 1 : s;
    const base = PLAYER[k.replace(/_(r|l|right|left)$/, "")]; if (!base) throw new Error("unknown place on him '" + k + "'");
    g.kind = "world"; g.p = [CX + base[0] * (base[0] ? side : 1), base[1], base[2]]; return g;
  }
  let own = s;
  const m = name.match(/^(.*?)_(r|l|right|left)$/); if (m && (BODY[m[1]] || ROOM[m[1]])) { name = m[1]; own = /^r/.test(m[2]) ? -1 : 1; }
  if (BODY[name]) {
    const [bone0, sx, y, z] = BODY[name], x = CX + (sx ? own * BODY_X[name] : 0) * (sx === -1 ? -1 : 1);
    let bone = bone0; if (SIDE_BONE[name]) bone = SIDE_BONE[name] + ((sx === -1 ? -own : own) < 0 ? "R" : "L");
    g.kind = "body"; g.bone = bone; g.p = [sx === -1 ? CX - own * BODY_X[name] : x, y, z]; return g;
  }
  if (ROOM[name]) { const r = ROOM[name]; g.kind = "world"; g.p = [CX + r[0], r[1], r[2]]; g.off[0] += (m ? own * 10 : s * 6); return g; }
  if (name === "rest" || name === "free" || name === "") return null;
  throw new Error("unknown place '" + spec.at + "'");
}
// a goal's point in the world for a given (partial) pose
function goalPoint(g, M, start) {
  const Rr = R3(M.root);
  if (g.kind === "body" && g.bone === "thighs") {       // her lap: between the tops of both thighs
    const a = mapp(M.thighR, CX - 4, g.p[1], g.p[2]), b = mapp(M.thighL, CX + 4, g.p[1], g.p[2]);
    return vadd(vadd(vlerp(a, b, 0.5), m3v(Rr, [g.p[0] - CX, 0, 0])), m3v(Rr, g.off));
  }
  if (g.kind === "body") return vadd(mapp(M[g.bone], g.p[0], g.p[1], g.p[2]), m3v(Rr, g.off));
  if (g.kind === "root") return vadd(mapp(M.root, g.p[0], g.p[1], g.p[2]), m3v(Rr, g.off));
  if (g.kind === "world") { const p = start ? mapp(start, g.p[0], g.p[1], g.p[2]) : g.p; return vadd(p, m3v(Rr, g.off)); }
  if (g.kind === "point") return g.p;
  return null;
}

// ------------------------------------------------------------------ named starting poses (preset goals)
// Each is a partial key: angles and goals merged under the key's own fields.
const PRESETS = {
  stand: {},
  stand_B: { right_hand: "belly, down 4.2 in, left 0.3 in, forward 0.6 in", left_hand: "belly, down 3.8 in, right 0.3 in, forward 1.2 in" },
  hands_behind: { right_hand: "small_of_back, down 2.5 in, back 0.5 in, left 0.6 in", left_hand: "small_of_back, down 2 in, back 0.8 in, right 0.6 in" },
  hands_on_hips: { right_hand: "hip, up 1 in, forward 0.5 in", left_hand: "hip, up 1 in, forward 0.5 in" },
  model_A: { left_hand: "hip, up 1 in, forward 0.5 in", right_hand: "behind_head", hips: { shift: 0.8 }, side_lean: -3, head_tilt: 6, right_foot: "planted", left_foot: "planted" },
  arms_crossed: { right_hand: "bust_l, down 2.2 in, forward 1.6 in, out 1.2 in", left_hand: "bust_r, down 3 in, forward 2.4 in, out 1.4 in", elbows: "out" },
  sit: { sit: "seat" },
  sit_lap: { sit: "seat", right_hand: "lap, left 0.4 in, forward 1.5 in", left_hand: "lap, right 0.4 in, forward 2.5 in, up 0.3 in" },
  kneel: { kneel: true },
  lie: { lie: "bed" },
};

// ------------------------------------------------------------------ the move format
// {name, says, seconds, loop?, start?: "stand"|"sit"|"kneel"|"lie", room?: ["seat"], travel?: [x,y,z] in (per loop, kept in place),
//  keys: [{t, pose?, face?, look?, head_tilt?, nod?, lean?, side_lean?, twist?, turn?, hips?: {down, shift, forward, tilt},
//          knees?, tiptoe?, sit?, kneel?, lie?, right_hand?, left_hand?, right_foot?, left_foot?, bones?: {name: {flex, abd, twist}},
//          ease?: "inout"|"linear"|"in"|"out"|"snappy", step_lift?}]}
// Hands: a place (see parsePlace) or "rest". Feet: "planted", "step <dir> N in", "home", "lift N in", "tiptoe", "point".
const HAND_KEYS = { right_hand: "R", left_hand: "L" }, FOOT_KEYS = { right_foot: "R", left_foot: "L" };

function easeFn(kind, big) {
  if (kind === "linear") return u => u;
  if (kind === "in") return u => u * u;
  if (kind === "out") return u => 1 - (1 - u) * (1 - u);
  if (kind === "hold") return u => (u < 1 ? 0 : 1);
  // smooth in/out; on big moves a touch of anticipation and overshoot ("back" easing, mild)
  if (big || kind === "snappy") {
    const c1 = kind === "snappy" ? 0.9 : 0.55, c2 = c1 * 1.525;
    return u => u < 0.5 ? (Math.pow(2 * u, 2) * ((c2 + 1) * 2 * u - c2)) / 2 : (Math.pow(2 * u - 2, 2) * ((c2 + 1) * (u * 2 - 2) + c2) + 2) / 2;
  }
  return u => u * u * (3 - 2 * u);
}

// ------------------------------------------------------------------ compile: goals -> a frame list
// Each frame: {t, pose, face, contacts, report:{clamped, collide, com, slide, floor, miss}}
let SMOOTH = 1.3;
let PREV_W = 0.0004, LAYER_PREV_W = 0.003;      // a gesture arm keeps its elbow where it was more firmly (no swivel drift while a hand is held at her face)                      // arm solver: pull toward the frame before                        // gaussian sigma in frames (20 fps)
function smoothFrames(frames, loop, sigma, only) {
  const n = frames.length; if (n < 4 || !(sigma > 0)) return false;
  const R = Math.ceil(sigma * 2.5), W = []; for (let d = -R; d <= R; d++) W.push(Math.exp(-d * d / (2 * sigma * sigma)));
  // walking: the shown body carries a travel offset that restarts every loop; smooth without it
  for (const f of frames) if (f.shown) { f.pose.root.x += f.shown[0]; f.pose.root.z += f.shown[2]; }
  const chans = [];
  if (!only) for (const k of ["x", "y", "z", "yaw", "pitch", "roll"]) chans.push([f => f.pose.root[k], (f, v) => { f.pose.root[k] = v; }]);
  const names = new Set(); for (const f of frames) for (const b in f.pose.bones) names.add(b);
  for (const b of names) if (!only || only.test(b)) for (const k of ["flex", "abd", "twist"]) chans.push([f => (f.pose.bones[b] || {})[k] || 0, (f, v) => { if (!f.pose.bones[b]) f.pose.bones[b] = {}; f.pose.bones[b][k] = v; }]);
  for (const [get, set] of chans) {
    const a = frames.map(get); if (a.every(v => Math.abs(v - a[0]) < 1e-9)) continue;
    const out = new Array(n);
    for (let i = 0; i < n; i++) {
      // ends of a one-shot move stay put (she starts and ends exactly on her poses)
      const r = loop ? R : Math.min(R, i, n - 1 - i);
      let sw = 0, sv = 0;
      for (let d = -r; d <= r; d++) { const j = loop ? ((i + d) % n + n) % n : i + d, w = W[d + R]; sw += w; sv += w * a[j]; }
      out[i] = sv / sw;
    }
    for (let i = 0; i < n; i++) set(frames[i], out[i]);
  }
  for (const f of frames) if (f.shown) { f.pose.root.x -= f.shown[0]; f.pose.root.z -= f.shown[2]; }
  return true;
}
// pushing a limb out of her body, spread over time: each frame's push also eases in over the frames before
// and out over the frames after (where a frame needs more, it gets its own full push)
function spreadPush(frames, ctx, loop) {
  const n = frames.length, D = [];
  for (const f of frames) { const r = f._redo, d = {}; D.push(d); if (!r) continue;
    // a composed move: the touches each frame allows (a hand at her cheek may touch her head) come from that frame
    // (base moves keep the phase 4-5 behaviour bit for bit)
    if (ctx.layers) ctx._handGoal = f.touch || {};
    const p = clonePose(f.pose); f.report.pushed = pushApart(p, ctx, r.sa, r.sb, r.w);
    for (const b in p.bones) for (const k of ["flex", "abd", "twist"]) { const v = ((p.bones[b] || {})[k] || 0) - ((f.pose.bones[b] || {})[k] || 0); if (Math.abs(v) > 1e-6) d[b + "." + k] = v; } }
  const keys = new Set(); for (const d of D) for (const q in d) keys.add(q);
  const R = 4, sg = 1.6;
  for (const q of keys) {
    const a = D.map(d => d[q] || 0), [b, k] = q.split(".");
    for (let i = 0; i < n; i++) {
      let best = a[i];
      for (let dd = -R; dd <= R; dd++) { const j = loop ? ((i + dd) % n + n) % n : i + dd; if (j < 0 || j >= n) continue;
        const v = a[j] * Math.exp(-dd * dd / (2 * sg * sg)); if (Math.abs(v) > Math.abs(best)) best = v; }
      if (best) bset(frames[i].pose, b, k, bget(frames[i].pose, b, k) + best);
    }
  }
}
function compile(move, opt) {
  opt = opt || {};
  // phase 7: hand places sized to the prop she holds ("{6 - spread}"; opt.item fills "$item")
  if (move.props && root.JuneProps) move = root.JuneProps.fitMove(move, opt.item || "coffee_cup");
  // (without props.js a sized place falls back to a small thing in her hands: spread 1.5 in, top 2 in)
  if (JSON.stringify(move.keys).includes("{")) move = JSON.parse(JSON.stringify(move).replace(/\{([\d\s.+\-*/()a-z]*)\}/g, (m, ex) => {
    const e = ex.replace(/spread/g, "1.5").replace(/top/g, "2"); return /^[\d\s.+\-*/()]+$/.test(e) ? String(+Function("return (" + e + ")")().toFixed(2)) : m; }));
  const fps = opt.fps || move.fps || 20, len = move.seconds, loop = !!move.loop, n = Math.max(2, Math.round(len * fps)) + (loop ? 0 : 1);
  // a key may carry "tight": { ... } overrides used when she wears a tight (pencil) skirt
  const OF = opt.outfit && root.JuneClothes && root.JuneClothes.OUTFITS[opt.outfit];
  const keys = normalizeKeys(move, OF && OF.skirt && OF.skirt.kind === "pencil" ? "tight" : null);
  const ctx = { move, keys, fps, start: fk({}).root, travel: move.travel ? move.travel.map(v => v * PX_PER_IN) : null, layers: prepLayers(move.layers) };
  const plan = planFeet(move, keys, ctx);
  // pass 1: solve every frame without the balance fix, record the fix each frame would want
  const frames = [];
  ctx._prevPose = null;
  for (let i = 0; i < n; i++) frames.push(solveFrame(ctx, plan, (i / fps), null));
  // balance: smooth the hip correction over time (so weight shifts BEFORE a foot lifts), then re-solve
  // (twice: the planted legs stay behind when the hips move, so the first fix falls a little short)
  let acc = frames.map(() => [0, 0, 0]);
  for (let pass = 0; pass < 3; pass++) {
    const raw = frames.map(f => f._fix || [0, 0, 0]);
    if (pass > 0 && raw.every(v => vlen(v) < 0.3)) break;
    const sm = smoothFix(raw, fps, loop);
    acc = acc.map((a, i) => vadd(a, sm[i]));
    ctx._prevPose = null;
    for (let i = 0; i < n; i++) frames[i] = solveFrame(ctx, plan, i / fps, acc[i]);
  }
  // smooth over time: every angle and the hips go through a short gaussian, so she glides through her key
  // poses instead of stopping dead at each one, and a one-frame snap (a solver flip) spreads over a few frames
  if (!opt.raw) {
    // then put her back on her feet and out of herself (planted feet stay where they were, limbs don't sink in);
    // those fixes can snap a limb on one frame, so smooth and fix again, a little gentler each round
    const sig = opt.smooth === undefined ? SMOOTH : opt.smooth;
    for (const k of [1, 0.75, 0.55]) {
      if (!smoothFrames(frames, loop, sig * k)) break;
      for (const f of frames) { const r = f._redo; if (!r) continue;
        if (r.wPost <= 0) { replantLegs(f.pose, f.feet, r.wKneel, r.wSit, r.tip, r.heels); floorGuard(f.pose, f.feet); } }
      spreadPush(frames, ctx, loop);
      for (const f of frames) { const r = f._redo; if (!r) continue;
        if (r.wPost <= 0) floorGuard(f.pose, f.feet);
        clampBones(f.pose, Object.keys(f.pose.bones), "hard"); }
    }
    // last touch: feet back exactly on their plants, and any limb still grazing her pushed clear
    for (const f of frames) { const r = f._redo; if (r && r.wPost <= 0) { reachFloor(f.pose, f.feet, r.wSit); replantLegs(f.pose, f.feet, r.wKneel, r.wSit, r.tip, r.heels); } }
    // a foot lifting off its plant (or setting down) can snap its knee on that frame: soften the swinging
    // leg only (planted legs stay exactly where the plant put them)
    for (const S of ["R", "L"]) {
      const free = frames.map(f => !(f.feet && f.feet[S] && f.feet[S].plant)), chans = [];
      for (const b of ["thigh" + S, "shin" + S, "foot" + S]) for (const k of ["flex", "abd", "twist"]) chans.push([b, k]);
      for (const [b, k] of chans) {
        const a = frames.map(f => bget(f.pose, b, k)), out = a.slice();
        for (let i = 0; i < n; i++) { if (!free[i]) continue;
          let sw = 0, sv = 0; for (let d = -2; d <= 2; d++) { const j = loop ? ((i + d) % n + n) % n : i + d; if (j < 0 || j >= n) continue; const w = Math.exp(-d * d / 2); sw += w; sv += w * a[j]; }
          out[i] = sv / sw; }
        for (let i = 0; i < n; i++) if (free[i] && Math.abs(out[i] - a[i]) > 1e-9) bset(frames[i].pose, b, k, out[i]);
      }
    }
    spreadPush(frames, ctx, loop); spreadPush(frames, ctx, loop);
    for (const f of frames) { const r = f._redo; if (!r) continue;
      if (r.wPost <= 0) floorGuard(f.pose, f.feet);
      clampBones(f.pose, Object.keys(f.pose.bones), "hard"); }
  }
  // the checks
  for (let i = 0; i < n; i++) checkFrame(frames, i, ctx, plan);
  const report = summarize(frames, move, fps);
  return { name: move.name, says: move.says, len, loop, fps, frames, report, canvas: move.canvas || (move.start === "lie" || keys.some(k => k.lie) ? "wide" : "tall"), room: move.room || [], move };
}

// Keys are sticky: whatever a key doesn't mention stays as the key before had it (a hand on her hip
// stays there until a later key moves it or says "rest"). A named pose resets her body to that pose.
// Foot steps are events and never carry over.
const EVENT = { t: 1, pose: 1, ease: 1, step_span: 1, step_lift: 1, right_foot: 1, left_foot: 1, _wrap: 1, _hold: 1, _st: 1 };
const RESET = { heels: 0, right_hand: "rest", left_hand: "rest", lean: 0, side_lean: 0, twist: 0, hips: {}, knees: 0, sit: null, kneel: false, lie: null, tiptoe: 0, head_tilt: 0, nod: 0, bones: {}, elbows: null };
function normalizeKeys(move, variant) {
  const out = [];
  let prev = {};
  for (let k0 of move.keys) {
    if (k0.tight) { const kk = Object.assign({}, k0, variant === "tight" ? k0.tight : {}); delete kk.tight; k0 = kk; }
    const carry = {}; for (const f in prev) if (!EVENT[f]) carry[f] = prev[f];
    let k = carry;
    if (k0.pose) {
      if (!PRESETS[k0.pose]) throw new Error("unknown pose '" + k0.pose + "'");
      k = Object.assign(k, RESET, PRESETS[k0.pose]);
    }
    k = Object.assign({}, k, k0);
    out.push(k); prev = k;
  }
  if (!out.length) throw new Error("a move needs at least one key");
  if (out[0].t > 0) out.unshift(Object.assign({}, out[0], { t: 0, right_foot: undefined, left_foot: undefined }));
  if (move.loop) { if (out[out.length - 1].t < move.seconds - 1e-6) { const f = Object.assign({}, out[0], { t: move.seconds, _wrap: true }); delete f.right_foot; delete f.left_foot; out.push(f); } }
  else if (out[out.length - 1].t < move.seconds - 1e-6) { const f = Object.assign({}, out[out.length - 1], { t: move.seconds, _hold: true }); delete f.right_foot; delete f.left_foot; out.push(f); }
  return out;
}

// key -> the target body state (root offsets, spine angles, base angles, goals); goals stay symbolic
function keyState(k, ctx) {
  const st = { root: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0 }, angles: {}, hands: {}, feet: {}, face: k.face, look: k.look, tilt: k.head_tilt || 0, nod: k.nod || 0,
    lean: k.lean || 0, side: k.side_lean || 0, twist: k.twist || 0, air: !!k.air, shake: k.shake || 0, press: k.press || null, sit: k.sit || null, kneel: !!k.kneel, lie: k.lie || null, knees: k.knees, tiptoe: k.tiptoe || 0, elbows: k.elbows || null, heels: k.heels || 0 };
  const P = PX_PER_IN, h = k.hips || {};
  st.root.yaw = k.turn || 0;
  const yawR = st.root.yaw * D2R, fwd = [Math.sin(yawR), 0, Math.cos(yawR)], left = [Math.cos(yawR), 0, -Math.sin(yawR)];
  const sh = (h.shift || 0) * P, fo = (h.forward || 0) * P;
  st.root.x = sh * left[0] + fo * fwd[0]; st.root.z = sh * left[2] + fo * fwd[2];
  st.root.y = (h.down || 0) * P - (h.up || 0) * P; st.root.roll = h.tilt || 0; st.root.pitch = h.pitch || 0;
  if (k.bones) for (const b in k.bones) st.angles[b] = Object.assign({}, k.bones[b]);
  for (const hk in HAND_KEYS) if (k[hk] !== undefined) { const S = HAND_KEYS[hk]; st.hands[S] = k[hk] === "rest" || k[hk] === null ? null : parsePlace(k[hk], S === "R" ? -1 : 1); }
  for (const fk_ in FOOT_KEYS) if (k[fk_] !== undefined) st.feet[FOOT_KEYS[fk_]] = k[fk_];
  return st;
}

// feet: a timeline per foot of plants (world ankle position + facing yaw) and steps (swing arcs)
function planFeet(move, keys, ctx) {
  const P = PX_PER_IN, plan = { R: [], L: [] }, start = move.start || "stand";
  const home = (s, root, extra) => {      // where a foot stands for a given root (x, z, yaw)
    const yaw = (root.yaw || 0) * D2R, ax = s * 4.4 + (extra ? extra[0] : 0), az = extra ? extra[2] : 0;
    return { p: [CX + (root.x || 0) + ax * Math.cos(yaw) + az * Math.sin(yaw), BONE.footR.pivot[1], (root.z || 0) - ax * Math.sin(yaw) + az * Math.cos(yaw)], yaw: root.yaw || 0 };
  };
  ctx.home = home;
  for (const S of ["R", "L"]) {
    const s = S === "R" ? -1 : 1;
    const r0 = keyState(keys[0], ctx).root, f0 = (move.feet0 || {})[S];
    let cur = home(s, { x: 0, z: 0, yaw: r0.yaw }, f0 ? [f0[0] * P, 0, f0[1] * P] : null), tl = plan[S];
    tl.push({ t0: -1e9, t1: keys[0].t, from: cur, to: cur, plant: true });
    for (let i = 1; i < keys.length; i++) {
      const k = keys[i], kp = keys[i - 1], spec = k[S === "R" ? "right_foot" : "left_foot"];
      const ks = keyState(k, ctx), root = ks.root;
      let next = null, lift = (k.step_lift !== undefined ? k.step_lift : 1.1) * P;
      if (k._wrap) next = ctx.travel ? null : tl[0].to;
      else if (typeof spec === "string") {
        const m = spec.match(/^step\s+(forward|back|left|right|out|in)\s+(-?[\d.]+)\s*in(?:\s*,\s*(forward|back)\s+(-?[\d.]+)\s*in)?$/i);
        if (m) {
          const v = +m[2] * P, dir = m[1].toLowerCase(), yaw = cur.yaw * D2R, f = [Math.sin(yaw), 0, Math.cos(yaw)], l = [Math.cos(yaw), 0, -Math.sin(yaw)];
          let d = dir === "forward" ? vmul(f, v) : dir === "back" ? vmul(f, -v) : dir === "left" ? vmul(l, v) : dir === "right" ? vmul(l, -v) : dir === "out" ? vmul(l, s * v) : vmul(l, -s * v);
          if (m[3]) d = vadd(d, vmul(f, (m[3] === "forward" ? 1 : -1) * +m[4] * P));
          next = { p: vadd(cur.p, d), yaw: cur.yaw };
        } else if (/^home/.test(spec)) next = home(s, root);
        else if (/^behind/.test(spec)) {        // "behind left heel": a curtsy foot, crossed behind
          const other = /left/.test(spec) ? 1 : -1, yaw = cur.yaw * D2R;
          next = { p: [CX + other * 3.5 + root.x, cur.p[1], root.z - 11 * Math.cos(yaw)], yaw: cur.yaw, toe: true };
        } else if (/^(lift|point|tiptoe|planted|flat)/.test(spec)) next = null;
        else {                                  // a place: the foot leaves the floor and goes there (crossing her legs, on his lap...)
          const g = parsePlace(spec, s); if (!g) throw new Error("can't read foot goal '" + spec + "'");
          const t0 = k.step_time ? k.step_time[0] : kp.t, t1 = k.step_time ? k.step_time[1] : k.t;
          tl[tl.length - 1].t1 = t0;
          tl.push({ t0, t1, from: cur.goalFrom ? { goal: cur.goalFrom, yaw: cur.yaw } : cur, goal: g, plant: false, lift });
          tl.push({ t0: t1, t1: 1e9, goal: g, hold: true, plant: false });
          cur = { goalFrom: g, p: cur.p, yaw: cur.yaw };
          continue;
        }
      } else if (spec && typeof spec === "object" && spec.at) next = { p: [CX + (spec.at[0] || 0) * P + s * 4.4, BONE.footR.pivot[1], (spec.at[2] || 0) * P], yaw: spec.yaw || 0 };
      if (next && (cur.goalFrom || vlen(vsub(next.p, cur.p)) > 0.4 || Math.abs(next.yaw - cur.yaw) > 1)) {
        const span = k.step_span || [0, 1];
        const t0 = k.step_time ? k.step_time[0] : lerp(kp.t, k.t, span[0]), t1 = k.step_time ? k.step_time[1] : lerp(kp.t, k.t, span[1]);
        const last = tl[tl.length - 1]; last.t1 = t0;
        tl.push({ t0, t1, from: cur.goalFrom ? { goal: cur.goalFrom } : cur, to: next, plant: false, lift, toe: !!next.toe });
        tl.push({ t0: t1, t1: 1e9, from: next, to: next, plant: true, toe: !!next.toe });
        cur = next;
      } else tl[tl.length - 1].t1 = 1e9;
    }
  }
  return plan;
}
function footAt(plan, S, t, gp) {
  const tl = plan[S];
  for (const seg of tl) if (t >= seg.t0 - 1e-9 && t < seg.t1) {
    if (seg.plant) return { p: seg.to.p, yaw: seg.to.yaw, plant: true, toe: seg.toe };
    if (seg.hold) return { p: gp(seg.goal), yaw: 0, plant: false, free: true };
    const u = clip((t - seg.t0) / (seg.t1 - seg.t0), 0, 1), e = u * u * (3 - 2 * u);
    const a = seg.from.goal ? gp(seg.from.goal) : seg.from.p, b = seg.goal ? gp(seg.goal) : seg.to.p;
    const p = vlerp(a, b, e); p[1] -= seg.lift * Math.sin(Math.PI * u);
    return { p, yaw: seg.goal ? (seg.from.yaw || 0) : seg.from.goal ? seg.to.yaw : lerp(seg.from.yaw, seg.to.yaw, e), plant: false, u, toe: seg.toe && u > 0.5, free: !!seg.goal || !!seg.from.goal };
  }
  const last = tl[tl.length - 1]; return { p: last.to.p, yaw: last.to.yaw, plant: true };
}

function segmentAt(ctx, t) {
  const K = ctx.keys; let i = 0;
  while (i < K.length - 2 && t >= K[i + 1].t) i++;
  const a = K[i], b = K[i + 1], u = b.t > a.t ? clip((t - a.t) / (b.t - a.t), 0, 1) : 1;
  return { a, b, u, i };
}
function bigChange(sa, sb) {
  if (Math.abs(sa.root.y - sb.root.y) > 6 || Math.abs((sa.knees || 0) - (sb.knees || 0)) > 30) return true;
  if (!!sa.sit !== !!sb.sit || sa.kneel !== sb.kneel || !!sa.lie !== !!sb.lie) return true;
  for (const S of ["R", "L"]) { const ga = sa.hands[S], gb = sb.hands[S]; if ((ga && !gb) || (!ga && gb)) return true; if (ga && gb && ga.raw && gb.raw && ga.raw.at !== gb.raw.at) return true; }
  return false;
}

// ------------------------------------------------------------------ phase 6: gesture layers
// A composed move is an approved base move plus "layers": short upper-body gestures (a wave, a hand on her
// hip, a head tilt) that fade in over the base and fade back out. A layer only touches her hands, elbows,
// head, face and a little sway of her spine/hips; her legs, feet, sitting and balance stay the base move's.
// layer: { t0, dur, fin, fout, keys: [{ t (from t0), right_hand?, left_hand?, elbows?, look?, head_tilt?, nod?,
//          shake?, face?, side_lean?, twist?, shift? }] }  (keys are sticky inside the layer, like a move's)
const LAYER_FIELDS = ["right_hand", "left_hand", "elbows", "look", "head_tilt", "nod", "shake", "face", "side_lean", "twist", "shift", "ease"];
function prepLayers(layers) {
  if (!layers || !layers.length) return null;
  return layers.map(L0 => {
    const keys = []; let prev = {};
    for (const k0 of L0.keys) { const k = {}; for (const f in prev) if (f !== "ease") k[f] = prev[f]; for (const f of LAYER_FIELDS) if (k0[f] !== undefined) k[f] = k0[f]; k.t = k0.t; keys.push(k); prev = k; }
    if (!keys.length || keys[0].t > 0) keys.unshift(Object.assign({}, keys[0] || {}, { t: 0 }));
    if (keys[keys.length - 1].t < L0.dur) keys.push(Object.assign({}, keys[keys.length - 1], { t: L0.dur }));
    const st = keys.map(k => ({ t: k.t, ease: k.ease, hands: { R: k.right_hand === undefined ? undefined : (k.right_hand === "rest" || k.right_hand === null ? null : parsePlace(k.right_hand, -1)),
      L: k.left_hand === undefined ? undefined : (k.left_hand === "rest" || k.left_hand === null ? null : parsePlace(k.left_hand, 1)) }, elbows: k.elbows, look: k.look,
      tilt: k.head_tilt || 0, nod: k.nod || 0, shake: k.shake || 0, face: k.face, side: k.side_lean || 0, twist: k.twist || 0, shift: k.shift || 0 }));
    return { t0: L0.t0, dur: L0.dur, fin: Math.max(0.05, L0.fin || 0.3), fout: Math.max(0.05, L0.fout || 0.3), st, name: L0.name || "" };
  });
}
// what the gesture layers add at time tt: per hand {ga, gb, w, bl, elbows}, head adds, look, face, spine/hip sway
function layerAt(ctx, tt) {
  const out = { hand: {}, tilt: 0, nod: 0, shake: 0, side: 0, twist: 0, shift: 0, look: null, face: null };
  if (!ctx.layers) return out;
  const sm = x => { x = clip(x, 0, 1); return x * x * (3 - 2 * x); };
  for (const L of ctx.layers) {
    const r = tt - L.t0; if (r < 0 || r > L.dur) continue;
    const bl = sm(Math.min(r / L.fin, (L.dur - r) / L.fout, 1));
    if (bl <= 0) continue;
    const K = L.st; let i = 0; while (i < K.length - 2 && r >= K[i + 1].t) i++;
    const a = K[i], b = K[i + 1], u = b.t > a.t ? clip((r - a.t) / (b.t - a.t), 0, 1) : 1, w = easeFn(b.ease, false)(u);
    for (const S of ["R", "L"]) {
      const ga = a.hands[S], gb = b.hands[S];
      if (ga === undefined && gb === undefined) continue;
      out.hand[S] = { ga: ga === undefined ? gb : ga, gb: gb === undefined ? ga : gb, w, bl, elbows: (w >= 0.5 ? b : a).elbows };
    }
    out.tilt += lerp(a.tilt, b.tilt, w) * bl; out.nod += lerp(a.nod, b.nod, w) * bl; out.shake += lerp(a.shake, b.shake, w) * bl;
    out.side += lerp(a.side, b.side, w) * bl; out.twist += lerp(a.twist, b.twist, w) * bl; out.shift += lerp(a.shift, b.shift, w) * bl;
    if (a.look !== undefined || b.look !== undefined) out.look = { la: a.look, lb: b.look, w, bl };
    const fc = (w >= 0.5 ? b : a).face; if (fc && bl > 0.5) out.face = fc;
  }
  return out;
}

// the pose for time t
function solveFrame(ctx, plan, t, fix) {
  const { keys } = ctx, len = ctx.move.seconds;
  const tt = ctx.move.loop ? ((t % len) + len) % len : Math.min(t, len);
  const { a, b, u } = segmentAt(ctx, tt);
  const sa = a._st || (a._st = keyState(a, ctx)), sb = b._st || (b._st = keyState(b, ctx));
  const w = easeFn(b.ease, b.ease === undefined && bigChange(sa, sb))(u);
  const pose = clonePose({});
  // root and plain angles
  for (const k of ["x", "y", "z", "yaw", "pitch", "roll"]) pose.root[k] = lerp(sa.root[k], sb.root[k], w);
  const names = new Set([...Object.keys(sa.angles), ...Object.keys(sb.angles)]);
  for (const n of names) for (const k of ["flex", "abd", "twist"]) {
    const va = (sa.angles[n] || {})[k] || 0, vb = (sb.angles[n] || {})[k] || 0; if (va || vb) bset(pose, n, k, lerp(va, vb, w));
  }
  // travel (walk cycles): the root moves forward, feet stay planted in the world; shown in place
  const trav = ctx.travel ? vmul(ctx.travel, tt / len) : null;
  if (trav) { pose.root.x += trav[0]; pose.root.z += trav[2]; }
  // spine: lean (forward), side lean, twist; split between spine and chest
  const LY = layerAt(ctx, tt);
  if (LY.shift) { const yr = pose.root.yaw * D2R; pose.root.x += LY.shift * PX_PER_IN * Math.cos(yr); pose.root.z += -LY.shift * PX_PER_IN * Math.sin(yr); }
  const lean = lerp(sa.lean, sb.lean, w), side = lerp(sa.side, sb.side, w) + LY.side, twist = lerp(sa.twist, sb.twist, w) + LY.twist;
  // a lean bends her at the hips first (the pelvis tips, the legs stay planted), then the waist and upper back
  if (lean) { const hp = lean > 0 ? Math.min(lean * 0.4, 24) : 0, rest = lean - hp;
    bset(pose, "pelvis", "flex", bget(pose, "pelvis", "flex") + hp);
    bset(pose, "spine", "flex", bget(pose, "spine", "flex") + rest * 0.55); bset(pose, "chest", "flex", bget(pose, "chest", "flex") + rest * 0.45); }
  if (side) { bset(pose, "spine", "abd", bget(pose, "spine", "abd") + CAL.spineAbd * side * 0.5); bset(pose, "chest", "abd", bget(pose, "chest", "abd") + CAL.spineAbd * side * 0.5); }
  if (twist) { bset(pose, "spine", "twist", bget(pose, "spine", "twist") + CAL.spineTwist * twist * 0.45); bset(pose, "chest", "twist", bget(pose, "chest", "twist") + CAL.spineTwist * twist * 0.55); }
  // postures: sitting, kneeling, lying set the hips; their blend weight follows the key ease
  const wc = clip(w, 0, 1), wSit = lerp(sa.sit ? 1 : 0, sb.sit ? 1 : 0, wc), wKneel = lerp(sa.kneel ? 1 : 0, sb.kneel ? 1 : 0, wc), wLie = lerp(sa.lie ? 1 : 0, sb.lie ? 1 : 0, wc);
  const report = { miss: 0, support: "feet" };
  const contacts = [];
  if (wSit > 0) postureSit(pose, wSit, contacts, report, sb.sit || sa.sit);
  if (wKneel > 0) postureKneel(pose, wKneel, report);
  if (wLie > 0) postureLie(pose, wLie, contacts, report);
  if (fix) { pose.root.x += fix[0]; pose.root.z += fix[2]; }
  report.posture = Math.max(wLie, wKneel);
  // feet: planted in the world, or swinging; legs solved to them (unless sitting/lying decide the legs)
  const Mf0 = fk(pose), gp = g => goalPoint(g, Mf0, ctx.start);
  const feet = { R: footAt(plan, "R", tt, gp), L: footAt(plan, "L", tt, gp) };
  // airborne (a jump): the feet leave the floor with her hips, toes pointed
  const air = lerp(sa.air ? 1 : 0, sb.air ? 1 : 0, w) > 0.5;
  if (air) for (const S of ["R", "L"]) { const f = feet[S]; feet[S] = Object.assign({}, f, { p: [f.p[0], f.p[1] + Math.min(0, pose.root.y), f.p[2]], plant: false, toe: true }); }
  if (trav) for (const S of ["R", "L"]) { feet[S] = Object.assign({}, feet[S]); }
  const tip = lerp(sa.tiptoe || 0, sb.tiptoe || 0, w);
  // phase 7: kneeling, heels: 0-1 = she sits back toward her heels. Her knees stay where they are on the floor and her
  // hips swing back and down round them (thigh length), up to the knee's natural bend; the legs then solve as usual
  const heels = wKneel > 0.3 ? lerp(sa.heels || 0, sb.heels || 0, w) * clip((wKneel - 0.3) / 0.7, 0, 1) : 0;
  if (heels > 0.001) sitBack(pose, feet, heels);
  const legsFree = wLie > 0.5, wPost = wLie;
  let knees = sa.knees !== undefined || sb.knees !== undefined ? lerp(sa.knees || 0, sb.knees || 0, w) : null;
  if (wPost < 1) {
    if (tip > 0) pose.root.y -= 2.6 * tip;                // up on her toes: the heels lift about an inch
    // a knee bend only counts while standing (sitting, kneeling and lying set her hips themselves)
    if (knees !== null && knees > 0.5) pose.root.y += kneeDrop(knees) * clip(1 - wSit - wKneel - wLie, 0, 1);
    if (wLie <= 0) reachFloor(pose, feet, wSit);
    const legT = {};
    // planted legs first: a free foot's goal may sit on the other leg ("other_knee")
    for (const S of ["R", "L"].sort((a, b) => (feet[a].free ? 1 : 0) - (feet[b].free ? 1 : 0))) {
      if (feet[S].free) { const Mx = fk(pose), gq = g => goalPoint(g, Mx, ctx.start); feet[S] = footAt(plan, S, tt, gq); }
      const L = LIMBS["leg" + S], f = feet[S];
      const target = f.p.slice(); legT[S] = target; if (tip > 0 || f.toe) target[1] -= 2.6 * Math.max(tip, f.toe ? 1 : 0);
      if (wKneel > 0) target[1] += 1.5 * wKneel;
      const m = plantLeg(pose, S, f, target, tip, wSit, wKneel, heels);
      if (m > report.miss && wLie <= 0) { report.miss = m; report.missBy = L.end; }
    }
  }
  if (wPost < 1) { pushLegs(pose, feet, legT0(pose, feet)); floorGuard(pose, feet); }
  if (wPost > 0) {                                   // kneeling / lying legs blend in over the IK legs
    const b = clip(wPost * 1.6, 0, 1), bb = b * b * (3 - 2 * b), LEGS = LIE_LEGS;
    for (const n in LEGS) for (const k in LEGS[n]) {
      const own = (sb.angles[n] && sb.angles[n][k] !== undefined) ? lerp((sa.angles[n] || {})[k] || 0, sb.angles[n][k], w) : LEGS[n][k];
      bset(pose, n, k, lerp(wPost < 1 ? bget(pose, n, k) : 0, own, wPost < 1 ? bb : 1));
    }
  }
  // look and head
  const M0 = fk(pose);
  ctx._handGoal = {};
  let spineMoved = false, firstArm = null, firstInfo = null;
  // hands: goals (arcs between keys, in her shoulder's frame) or plain angles
  for (const S of ["R", "L"]) {
    const L = LIMBS["arm" + S], ga = sa.hands[S], gb = sb.hands[S], LH = LY.hand[S];
    if (!ga && !gb && !LH) continue;
    const pa = ga ? goalPoint(ga, M0, ctx.start) : fkHand(pose, sa, S), pb = gb ? goalPoint(gb, M0, ctx.start) : fkHand(pose, sb, S);
    const sh = mapp(M0[L.upper], L.a[0], L.a[1], L.a[2]);
    let target;
    if (vlen(vsub(pa, pb)) < 0.05) target = pa;
    else { const ra = vsub(pa, sh), rb = vsub(pb, sh); target = vadd(sh, slerpVec(ra, rb, clip(w, -0.2, 1.2))); }
    // a gesture layer: its own hand path, faded in over the base's (both arcs in her shoulder's frame)
    if (LH) {
      const qa = LH.ga ? goalPoint(LH.ga, M0, ctx.start) : target, qb = LH.gb ? goalPoint(LH.gb, M0, ctx.start) : target;
      const lt = vlen(vsub(qa, qb)) < 0.05 ? qa : vadd(sh, slerpVec(vsub(qa, sh), vsub(qb, sh), clip(LH.w, 0, 1)));
      target = vadd(sh, slerpVec(vsub(target, sh), vsub(lt, sh), LH.bl));
    }
    // a hand that must reach further than the arm: the spine bends toward it (FABRIK), then the arm
    const armLen = vlen(vadd(L.u0, L.v0)), need = vlen(vsub(target, sh));
    if (need > armLen + 1.0 && !legsFree) { spineMoved = true; const pf = bget(pose, "pelvis", "flex"); spineReach(pose, L, target, armLen, report, !!((sb.hands.R && sb.hands.L) || (sa.hands.R && sa.hands.L)), S === "L" ? firstInfo : null); if (Math.abs(bget(pose, "pelvis", "flex") - pf) > 0.2) replantLegs(pose, feet, wKneel, wSit, tip, heels); }
    // between keys a hand leads toward its goal but never past what her arm can reach right now
    // (on the key itself an unreachable goal is left as it is, so the check reports it)
    // (an unreachable goal is still clamped on the key itself, or the arm flips to a wrong solution for
    // that one frame; on a key the shortfall is reported so the check still sees it)
    const rawT = target, onKey = u >= 0.999;
    const clampT = () => { const sh2 = mapp(fk(pose)[L.upper], L.a[0], L.a[1], L.a[2]), v = vsub(rawT, sh2), lv = vlen(v), mx = vlen(vadd(L.u0, L.v0)) * 0.995;
      return lv > mx ? vadd(sh2, vmul(v, mx / lv)) : rawT; };
    target = clampT();
    // a hand on her own body is fine where it touches; elbows point back/out unless raised
    // elbow: out to the side for hands above her head, down and out for hands at her face (so the
    // forearm never crosses her eyes), back and a little out otherwise
    const rel = sh[1] - target[1], up = rel > 26, face = !up && rel > 4;
    //   "out": elbows down and out at her sides instead of back (arms crossed, cradling a bowl, holding flowers)
    //   "front": elbows forward in front of her bust (hands up to her mouth)
    const FP = [0.3, -0.1, 1];
    const poleOf = elb => { const across = elb === "out" && !up, front = elb === "front" && !up;
      return [up ? [L.s, -0.1, -0.35] : front ? [L.s * FP[0], FP[1], FP[2]] : across ? [L.s * 0.5, 1, -0.4] : face ? [L.s * 0.45, 1, 0.15] : [L.s * 0.08, 0.1, -1],
        up ? null : front ? [L.s * FP[0], FP[1], FP[2]] : across ? [L.s * 0.5, 1, -0.4] : face ? null : [L.s * 0.6, 0.3, -1]]; };
    const baseElb = (wb(w) ? sb : sa).elbows;
    let [pole, poleBent] = poleOf(baseElb);
    // a gesture layer's elbow direction fades in with the gesture (switching it at half way flipped the arm round)
    if (LH && LH.elbows !== undefined && LH.elbows !== baseElb) {
      const [p2, b2] = poleOf(LH.elbows), mix = (a, b) => vnorm(vlerp(vnorm(a), vnorm(b), LH.bl));
      pole = mix(pole, p2); poleBent = (poleBent || b2) ? mix(poleBent || pole, b2 || p2) : null;
    }
    // the poles are in her own frame (her front, her side): turn them with her (her facing only; lying keeps them as they are)
    const poleW_ = yawVec(pose, pole), poleBentW = poleBent ? yawVec(pose, poleBent) : null;
    // continuity: prefer the arm's own pose from the frame before (an overhead reach has many near-equal
    // solutions, and without this the solver can flip between them from one frame to the next)
    const pv = ctx._prevPose && ctx._prevPose.bones[L.upper];
    const solveArm = () => {
      target = clampT();
      const m = solveLimb(pose, L, target, { pole: poleW_, poleBent: poleBentW, prev: pv || pose.bones[L.upper], prevW: pv ? (LH ? LAYER_PREV_W : PREV_W) : 0.0004, prevMid: pv ? bget(ctx._prevPose, L.mid, "flex") : undefined });
      if (m > report.miss) { report.miss = m; report.missBy = L.end; }
      // shoulder shrug for raised arms (the arm grows out of the shoulder)
      const ua = pose.bones[L.upper], elev = Math.max(ua.abd || 0, ua.flex || 0);
      if (elev > 70) { bset(pose, L.parent, "abd", clip((elev - 70) * 0.12, 0, 12)); solveLimb(pose, L, target, { pole: poleW_, poleBent: poleBentW, prev: ua, prevMid: bget(pose, L.mid, "flex") }); }
    };
    const keyMiss = () => { if (onKey && rawT !== target) { const mg = endMiss(pose, L, rawT); if (mg > report.miss) { report.miss = mg; report.missBy = L.end; } } };
    solveArm(); keyMiss();
    // the other hand's reach moved her spine after this arm was placed: place this one again after the loop
    if (S === "R") { firstArm = () => { solveArm(); keyMiss(); }; firstInfo = { L, target: rawT, armLen, clampT, again: () => solveArm() }; spineMoved = false; } else if (spineMoved && firstArm) {
      // the bend for this hand can leave the first hand short: one shared bend for both, then both arms again
      const F = firstInfo, short = () => endMiss(pose, F.L, F.clampT());
      F.again();
      if (short() > 1.5 && !legsFree) {
        const pf = bget(pose, "pelvis", "flex");
        spineReach(pose, F.L, F.target, F.armLen, report, true, { L, target: rawT, armLen });
        if (Math.abs(bget(pose, "pelvis", "flex") - pf) > 0.2) replantLegs(pose, feet, wKneel, wSit, tip, heels);
        solveArm();
      }
      firstArm();
    }
    ctx._handGoal = ctx._handGoal || {}; ctx._handGoal[S] = { target, place: LH && LH.bl > 0.5 ? (LH.w >= 0.5 ? LH.gb : LH.ga) : (wb(w) ? gb : ga) };
  }
  // look at something, with the head tilt and nods
  let lookT = lookTarget(sa.look, sb.look, w, pose, ctx);
  if (LY.look) { const lt = lookTarget(LY.look.la, LY.look.lb, LY.look.w, pose, ctx);
    if (lt) { const hd = mapp(fk(pose).neck, CX, 31, 0), base = lookT || lookPoint("ahead", pose, ctx); lookT = vadd(hd, slerpVec(vsub(base, hd), vsub(lt, hd), LY.look.bl)); } }
  if (lookT) headLook(pose, lookT);
  const tilt = lerp(sa.tilt, sb.tilt, w) + LY.tilt, nod = lerp(sa.nod, sb.nod, w) + LY.nod;
  if (tilt) bset(pose, "head", "abd", bget(pose, "head", "abd") + tilt);
  if (nod) bset(pose, "head", "flex", bget(pose, "head", "flex") + nod);
  const shake = lerp(sa.shake, sb.shake, w) + LY.shake;
  if (shake) { bset(pose, "head", "twist", bget(pose, "head", "twist") + shake * 0.6); bset(pose, "neck", "twist", bget(pose, "neck", "twist") + shake * 0.4); }
  // pressing against him (a hug): his chest is a soft plane for her bust
  const press = w < 0.5 ? sa.press : sb.press;
  // (gentle: her bust only flattens a little against him, it must not spread out to the sides)
  if (press === "player") contacts.push({ n: [0, 0, -1], d: -(WORLD.player.z - 7), only: ["bust-1", "bust1"], soft: 0.35 });
  // self-collision: push limbs out of her body and re-solve
  report.pushed = pushApart(pose, ctx, sa, sb, w);
  if (wPost < 1) floorGuard(pose, feet);
  report.clamped = clampBones(pose, Object.keys(pose.bones), "hard");
  // balance (measured here; the fix is smoothed over time by compile)
  let bal = air ? { out: 0, support: "air", fix: [0, 0, 0] } : balance(pose, feet, wSit, wKneel, wLie);
  if (ctx.travel && bal.com) {          // walking is a controlled fall forward: only side-to-side balance counts
    const d = vnorm(ctx.travel), side = [d[2], 0, -d[0]], q = vadd(bal.com, bal.fix ? vmul(bal.fix, 1 / 1.15) : [0, 0, 0]);
    const lat = vdot(vsub(q, bal.com), side); bal = Object.assign({}, bal, { out: Math.abs(lat), fix: vmul(side, lat * 1.15) });
  }
  report.com = bal.out; report.support = bal.support;
  ctx._prevPose = clonePose(pose);
  const fr = { _redo: { sa, sb, w, wSit, wKneel, wPost, tip, heels }, touch: ctx._handGoal, t: tt, pose, face: LY.face || ((w >= 0.5 && sb.face) ? sb.face : (sa.face || sb.face || prevFace(ctx, a))), contacts, report, feet, _fix: bal.fix };
  if (trav) { fr.shown = vmul(trav, -1); }
  return fr;
}
const wb = w => w >= 0.5;
function prevFace(ctx, a) { const K = ctx.keys; for (let i = K.indexOf(a); i >= 0; i--) if (K[i].face) return K[i].face; return ctx.move.face || "neutral"; }
function fkHand(pose, st, S) {           // where the hand would be with this key's plain arm angles on the current body
  const p = clonePose(pose), L = LIMBS["arm" + S];
  for (const b of [L.upper, L.mid, L.end, L.parent]) { if (st.angles[b]) p.bones[b] = Object.assign({}, st.angles[b]); else delete p.bones[b]; }
  return endPoint(p, L);
}
function slerpVec(a, b, t) {
  const la = vlen(a), lb = vlen(b), na = vmul(a, 1 / (la || 1)), nb = vmul(b, 1 / (lb || 1));
  const c = clip(vdot(na, nb), -1, 1), ang = Math.acos(c), L = lerp(la, lb, t);
  if (ang < 1e-4) return vmul(vlerp(na, nb, t), L);
  const s = Math.sin(ang), k0 = Math.sin((1 - t) * ang) / s, k1 = Math.sin(t * ang) / s;
  return vmul(vadd(vmul(na, k0), vmul(nb, k1)), L);
}

// knees N degrees -> how far the hips drop (both legs, feet flat)
function kneeDrop(knees) {
  const L = LIMBS.legR, th = vlen(L.u0), sh = vlen(L.v0), k = knees * D2R;
  // thigh and shin form a triangle; hip-ankle distance shrinks with the knee bend
  const full = th + sh, d = Math.sqrt(th * th + sh * sh + 2 * th * sh * Math.cos(k));
  return full - d;
}
// planted feet must be reachable: if the hips are too high the body drops (never floats)
function reachFloor(pose, feet, wSit) {
  const M = fk(pose);
  for (const S of ["R", "L"]) {
    const f = feet[S]; if (!f.plant) continue;
    const L = LIMBS["leg" + S], hip = mapp(M.pelvis, L.a[0], L.a[1], L.a[2]), maxR = vlen(vadd(L.u0, L.v0));
    const d = vsub(f.p, hip), dxz = Math.hypot(d[0], d[2]);
    if (dxz >= maxR) continue;
    const need = Math.sqrt(maxR * maxR - dxz * dxz);
    if (d[1] > need) pose.root.y += d[1] - need;
  }
  void wSit;
}
function footLevel(pose, S, f, tip) {
  // the sole stays flat on the floor (or pitched onto the ball for tiptoes), facing the planted way
  const want = -tip * 26;                          // degrees of point
  const foot = "foot" + S;
  polish(pose, [[foot, "flex"], [foot, "abd"]], p => {
    const M = fk(p), fw = mdir(M[foot], 0, 0, 1), rt = mdir(M[foot], 1, 0, 0);
    const pitch = Math.atan2(-fw[1], Math.hypot(fw[0], fw[2])) / D2R;     // + = toes up
    return Math.pow(pitch - want, 2) + Math.pow(rt[1] * 40, 2);
  }, 16);
  void f;
}

// sit: hips onto the seat, thighs forward, feet flat on the floor in front
const SIT_SINK = 1.4;
const SEATS = { seat: "seat", chair: "seat", couch: "seat", bed: "bed", counter: "counter" };      // (round 2: perched on the kitchen counter, feet off the floor)
function postureSit(pose, w, contacts, report, kind) {
  const seatY = WORLD[SEATS[kind] || "seat"];
  // the cheeks' underside (rest 93.6) rests on the seat top, sunk a little so the squish shows
  pose.root.y += w * (seatY - 93.6 + SIT_SINK) + (1 - w) * 0;
  pose.root.z += w * -12;            // back onto the seat: her knees end over her feet
  if (w > 0.6) { contacts.push({ n: [0, -1, 0], d: -(seatY + SIT_SINK * 0.6), soft: 0.6 }); report.support = "seat"; }
}
function postureKneel(pose, w, report) {
  // knees on the floor in front of her planted feet, shins flat behind, thighs upright under her hips
  const yaw = (pose.root.yaw || 0) * D2R, fwd = 31 * w;
  pose.root.y += w * 35.5; pose.root.x += Math.sin(yaw) * fwd; pose.root.z += Math.cos(yaw) * fwd;
  if (w > 0.3) report.support = "knees";
}
function sitBack(pose, feet, h) {
  const yaw = (pose.root.yaw || 0) * D2R, fw = [Math.sin(yaw), 0, Math.cos(yaw)], M = fk(pose);
  let dz = 0, dy = 0;
  for (const S of ["R", "L"]) {
    const L = LIMBS["leg" + S], th = vlen(L.u0), sh = vlen(L.v0), hip = mapp(M.pelvis, L.a[0], L.a[1], L.a[2]);
    const A = [feet[S].p[0], feet[S].p[1] + 1.5, feet[S].p[2]];
    // her knee rests just in front of the ankle by the shin's length (shin flat on the floor)
    const K = vadd(A, vadd(vmul(fw, sh * 0.995), [0, 0.5, 0]));
    // upright: the hip straight above the knee; sat back: the thigh at (180 - knee bend) above the shin, toward her heels
    const a0 = Math.atan2(vdot(vsub(hip, K), fw) * -1, K[1] - hip[1]);      // current lean of the thigh back from upright
    const aMax = Math.PI / 2 - (180 - 124) * D2R;                            // a knee bend of about 124 degrees
    const a = lerp(Math.max(0, a0), aMax, h), want = vadd(K, vadd(vmul(fw, -th * Math.sin(a)), [0, -th * Math.cos(a), 0]));
    dz += vdot(vsub(want, hip), fw) / 2; dy += (want[1] - hip[1]) / 2;
  }
  pose.root.x += fw[0] * dz; pose.root.z += fw[2] * dz; pose.root.y += dy;
}
function postureLie(pose, w, contacts, report) {
  // lying on her right side on the bed, head to your left, facing you (like the locked bed sprite).
  // Rolled about the root pivot (42, 80): the lowest point is her right hip, 18 px out and 4 down.
  const bedY = WORLD.bed;
  pose.root.roll = lerp(pose.root.roll, -90, w);
  pose.root.y = lerp(pose.root.y, bedY + 1.0 - 98.1, w);
  if (w > 0.6) { contacts.push({ n: [0, -1, 0], d: -(bedY + 1.0), soft: 0.5 }); report.support = "bed"; }
}
const LIE_LEGS = { thighR: { flex: 18, abd: 2 }, shinR: { flex: 28 }, thighL: { flex: 26, abd: -4 }, shinL: { flex: 36 }, footR: { flex: -12 }, footL: { flex: -14 } };

// FABRIK over spine -> chest -> shoulder: bring the shoulder within reach of the target.
// FABRIK gives the chain's shape; the spine and chest angles are then fitted to it inside their
// ranges, with a direct numeric pass on the shoulder distance (FABRIK alone can fold the chain the
// wrong way when the target is below her waist).
function spineReach(pose, L, target, armLen, report, noSide, other) {
  const M = fk(pose), p0 = mapp(M.spine, CX, 72, -2), p1 = mapp(M.chest, CX, 58, -2), p2 = mapp(M[L.upper], L.a[0], L.a[1], L.a[2]);
  const dir = vnorm(vsub(target, p2)), want = vsub(target, vmul(dir, armLen * 0.96));
  const P = fabrik([p0, p1, p2], want, [lim("spine", "flex", "natural")[1], lim("chest", "flex", "natural")[1]], 14);
  const shoulderAt = p => { const MM = fk(p); return mapp(MM[L.upper], L.a[0], L.a[1], L.a[2]); };
  // reaching with both hands (a hug up round his neck) bends her forward or back only: no lean to one side
  const params = [["pelvis", "flex"], ["spine", "flex"], ["spine", "abd"], ["chest", "flex"], ["chest", "abd"]].filter(([, k]) => !(noSide && k === "abd"));
  const reg = p => 0.004 * (Math.pow(bget(p, "spine", "abd"), 2) + Math.pow(bget(p, "chest", "abd"), 2)) + 0.0006 * (Math.pow(bget(p, "spine", "flex"), 2) + Math.pow(bget(p, "chest", "flex"), 2) + Math.pow(bget(p, "pelvis", "flex"), 2));
  // the other hand (already placed) must still reach its own goal: the bend serves both
  const reachErr = p => { const q = shoulderAt(p), d = vlen(vsub(target, q)); let e = Math.pow(Math.max(0, d - armLen * 0.97), 2);
    if (other) { const MM = fk(p), q2 = mapp(MM[other.L.upper], other.L.a[0], other.L.a[1], other.L.a[2]), d2 = vlen(vsub(other.target, q2)); e += Math.pow(Math.max(0, d2 - other.armLen * 0.97), 2); }
    return e; };
  const base = params.map(([b, k]) => bget(pose, b, k));
  // start 1: fitted to the FABRIK chain
  const A = clonePose(pose);
  polish(A, params, p => { const MM = fk(p), q1 = mapp(MM.chest, CX, 58, -2), q2 = shoulderAt(p); return vdot(vsub(q1, P[1]), vsub(q1, P[1])) * 0.3 + vdot(vsub(q2, P[2]), vsub(q2, P[2])); }, 30);
  polish(A, params, p => reachErr(p) + reg(p), 30);
  // start 2: from where she is
  const Bp = clonePose(pose);
  polish(Bp, params, p => reachErr(p) + reg(p), 40);
  const best = reachErr(A) + reg(A) <= reachErr(Bp) + reg(Bp) ? A : Bp;
  for (const [b, k] of params) bset(pose, b, k, bget(best, b, k));
  // a two-handed reach up (round his neck) stays fairly upright: no big back arch pushing her bust out
  if (noSide) for (const b of ["spine", "chest"]) bset(pose, b, "flex", Math.max(bget(pose, b, "flex"), -3));
  clampBones(pose, ["pelvis", "spine", "chest"], "natural");
  report.fabrik = true;
  void base;
}

function lookTarget(la, lb, w, pose, ctx) {
  const pick = w < 0.5 ? (la !== undefined ? la : lb) : (lb !== undefined ? lb : la);
  const A = la !== undefined ? la : lb, B = lb !== undefined ? lb : la;
  if (A === undefined) return null;
  const pa = lookPoint(A, pose, ctx), pb = lookPoint(B, pose, ctx);
  if (!pa || !pb) return pa || pb || null;
  void pick;
  const M = fk(pose), hd = mapp(M.neck, CX, 31, 0);
  return vadd(hd, slerpVec(vsub(pa, hd), vsub(pb, hd), w));
}
function lookPoint(spec, pose, ctx) {
  if (spec == null) return null;
  const M = fk(pose), head = mapp(M.head, CX, 20 + HY, 0), Rr = R3(M.root), far = 400;
  const own = d => vadd(head, m3v(Rr, vmul(vnorm(d), far)));
  switch (spec) {
    case "player": case "you": case "him": return [head[0] * 0.4 + CX * 0.6, -14, far];
    case "player_eyes": return [CX, -10, WORLD.player.z];
    case "floor": case "down": return own([0, 0.9, 0.45]);
    case "feet": return own([0, 1, 0.15]);
    case "up": return own([0, -0.7, 0.7]);
    case "left": return own([0.8, 0.05, 0.6]);
    case "right": return own([-0.8, 0.05, 0.6]);
    case "ahead": case "front": return own([0, 0.05, 1]);
    case "away": return own([0, 0, 1]);
  }
  if (typeof spec === "string" && /^(right|left)_hand$/.test(spec)) { const L = LIMBS["arm" + (spec[0] === "r" ? "R" : "L")]; return endPoint(pose, L, M); }
  try { const g = parsePlace(spec, 1); return g ? goalPoint(g, M, ctx.start) : null; } catch (e) { return null; }
}
function headLook(pose, target) {
  const M = fk(pose), Rc = R3(M.chest), head = mapp(M.neck, CX, 31, 0);
  const d = m3v(transpose3(Rc), vnorm(vsub(target, head)));
  const yaw = Math.atan2(d[0], d[2]) / D2R, pitch = Math.atan2(d[1], Math.hypot(d[0], d[2])) / D2R;
  const ny = clip(yaw, -78, 78), np = clip(pitch, -55, 50);
  bset(pose, "neck", "twist", CAL.neckTwist * ny * 0.55); bset(pose, "head", "twist", CAL.neckTwist * ny * 0.45);
  bset(pose, "neck", "flex", CAL.neckFlex * np * 0.5); bset(pose, "head", "flex", CAL.neckFlex * np * 0.5);
  clampBones(pose, ["neck", "head"], "natural");
}
const transpose3 = R => [R[0], R[3], R[6], R[1], R[4], R[7], R[2], R[5], R[8]];

// ------------------------------------------------------------------ self-collision
function capsules(M) {
  // (her bust is checked against its real shape below, not as a capsule)
  return COLLIDERS.filter(c => !c[4]).map(([b, a, c, r, id]) => ({ b: id || b, p: mapp(M[b], a[0], a[1], a[2]), q: mapp(M[b], c[0], c[1], c[2]), r }));
}
// her arms against her bust, using the drawn shapes: each breast is the ellipsoid body.js draws, each arm
// part a tapered tube the size of the drawn arm. Any arm point inside a breast by more than BUST_TOL px
// would show as the arm glitching through her chest.
const AXX = Math.abs(BONE.forearmR.pivot[0] - CX) - 1.6, BU = 1.2;
const ARM_TUBES = s => [
  ["upperarm", [CX + s * 13.4, 45, 0], [CX + s * (AXX + 1.6), 64, 0], 4.0, 3.3],
  ["forearm", [CX + s * (AXX + 1.6), 64, 0], [CX + s * (AXX + 3.2), 82, 0], 3.3, 2.3],
  ["hand", [CX + s * (AXX + 3.4), 83, 1], [CX + s * (AXX + 3.5), 89, 1], 2.5, 2.3]];
const BREAST = s => ({ c: [CX + s * 6.0 * Math.sqrt(BU), 51.5, 7.2], r: [6.3 * BU, 5.9 * BU, 5.4] });
const BUST_TOL = 0.8, BUST_SIDE = 3.0;
function bustHits(M) {
  const out = [], Mi = minv(M.chest);
  for (const S of ["R", "L"]) {
    const s = S === "R" ? -1 : 1;
    for (const [part, a, b, ra, rb] of ARM_TUBES(s)) {
      const bone = part + S, Mb = M[bone];
      for (const bs of [-1, 1]) {
        const E = BREAST(bs); let worst = null;
        for (let k = 0; k <= 10; k++) {
          const t = k / 10, pl = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], r = ra + (rb - ra) * t;
          const pw = mapp(Mb, pl[0], pl[1], pl[2]), q = mapp(Mi, pw[0], pw[1], pw[2]);
          const u = [(q[0] - E.c[0]) / E.r[0], (q[1] - E.c[1]) / E.r[1], (q[2] - E.c[2]) / E.r[2]], rho = Math.hypot(u[0], u[1], u[2]) || 1e-6;
          // the front and the inner (cleavage) side must stay clear; at the outer side and underneath an arm
          // resting against her is soft flesh pressing (hands in her lap), allowed a little more
          const front = q[2] > E.c[2] + 0.25 * E.r[2] || (q[0] - E.c[0]) * bs < -0.3 * E.r[0];
          const dc = Math.hypot(q[0] - E.c[0], q[1] - E.c[1], q[2] - E.c[2]), sd = dc * (1 - 1 / rho), pen = r - sd - (front ? 0 : BUST_SIDE);
          if (!worst || pen > worst.depth) {
            const surfL = [E.c[0] + (q[0] - E.c[0]) / rho, E.c[1] + (q[1] - E.c[1]) / rho, E.c[2] + (q[2] - E.c[2]) / rho];
            worst = { a: bone, b: "bust" + (bs < 0 ? "R" : "L"), depth: pen - BUST_TOL, ca: pw, cb: mapp(M.chest, surfL[0], surfL[1], surfL[2]), s: t };
          }
        }
        if (worst && worst.depth > 0) out.push(worst);
      }
    }
  }
  return out;
}
// debug: raw penetration of each arm part into each breast, with where it hits (front / inner / under / outer)
function bustProbe(M) {
  const out = [], Mi = minv(M.chest);
  for (const S of ["R", "L"]) { const s = S === "R" ? -1 : 1;
    for (const [part, a, b, ra, rb] of ARM_TUBES(s)) for (const bs of [-1, 1]) { const E = BREAST(bs); let w = null;
      for (let k = 0; k <= 10; k++) { const t = k / 10, pl = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], r = ra + (rb - ra) * t;
        const pw = mapp(M[part + S], pl[0], pl[1], pl[2]), q = mapp(Mi, pw[0], pw[1], pw[2]);
        const u = [(q[0] - E.c[0]) / E.r[0], (q[1] - E.c[1]) / E.r[1], (q[2] - E.c[2]) / E.r[2]], rho = Math.hypot(u[0], u[1], u[2]) || 1e-6;
        const dc = Math.hypot(q[0] - E.c[0], q[1] - E.c[1], q[2] - E.c[2]), pen = r - dc * (1 - 1 / rho);
        const where = q[2] > E.c[2] + 0.25 * E.r[2] ? "front" : (q[0] - E.c[0]) * bs < -0.3 * E.r[0] ? "inner" : u[1] > 0.5 ? "under" : "outer";
        if (!w || pen > w.pen) w = { part: part + S, bust: bs < 0 ? "R" : "L", pen: +pen.toFixed(1), where, t, q: q.map(v => +v.toFixed(1)) }; }
      if (w.pen > 0) out.push(w); } }
  return out;
}
// pairs that may touch on purpose: a hand on her own hip/cheek/knee etc.
function allowedTouch(ctx, A, B) {
  const hg = ctx._handGoal || {};
  for (const S of ["R", "L"]) {
    const g = hg[S] && hg[S].place; if (!g || g.kind !== "body") continue;
    const mine = ["hand" + S, "forearm" + S];
    const bonePart = { head: "head", neck: "head", chest: "chest", spine: "chest", pelvis: "pelvis", thighR: "thighR", thighL: "thighL", shinR: "shinR", shinL: "shinL" }[g.bone];
    if ((mine.indexOf(A) >= 0 && B === bonePart) || (mine.indexOf(B) >= 0 && A === bonePart)) return true;
    if (g.bone === "spine" && ((mine.indexOf(A) >= 0 && B === "pelvis") || (mine.indexOf(B) >= 0 && A === "pelvis"))) return true;
  }
  return false;
}
function closestPts(p1, q1, p2, q2) {
  const d1 = vsub(q1, p1), d2 = vsub(q2, p2), r = vsub(p1, p2), a = vdot(d1, d1), e = vdot(d2, d2), f = vdot(d2, r), c = vdot(d1, r), b = vdot(d1, d2), den = a * e - b * b;
  let s = den > 1e-9 ? clip((b * f - c * e) / den, 0, 1) : 0, t = (b * s + f) / e;
  if (t < 0) { t = 0; s = clip(-c / a, 0, 1); } else if (t > 1) { t = 1; s = clip((b - c) / a, 0, 1); }
  return [vadd(p1, vmul(d1, s)), vadd(p2, vmul(d2, t)), s];
}
function overlaps(pose, ctx) {
  const caps = capsules(fk(pose)), out = [];
  for (let i = 0; i < caps.length; i++) for (let j = i + 1; j < caps.length; j++) {
    const A = caps[i], B = caps[j];
    if (ADJ.has(A.b + "|" + B.b) || ADJ.has(B.b + "|" + A.b)) continue;
    if (ctx && allowedTouch(ctx, A.b, B.b)) continue;
    // an upper arm resting against the side of her bust on its own side is soft flesh touching (hands to
    // her mouth, holding flowers); an upper arm reaching across her front must pass in front of it
    const [ca, cb, s] = closestPts(A.p, A.q, B.p, B.q), d = vlen(vsub(ca, cb)), pen = A.r + B.r - d;
    if (pen > 0.5) out.push({ a: A.b, b: B.b, depth: pen, ca, cb, s });
  }
  const Mf = fk(pose);
  // seen from behind her bust is hidden by her own back: an arm there can't show through it
  const fwd = mdir(Mf.chest, 0, 0, 1);
  if (fwd[2] > -0.5) for (const h of bustHits(Mf)) out.push(h);
  if (!(ctx && ctx._noWaist)) for (const h of waistHits(Mf)) out.push(h);
  return out;
}
// her waist between the chest and hip capsules: an elbow or upper arm must stay outside it (an elbow
// tucked into her middle shows as an arm with no elbow). Ellipse half-width 10, front 7.5, back 7. Only the
// arm's centre line counts, so an arm resting against her side (lying, holding something) is fine.
function waistHits(M) {
  const out = [], Mi = minv(M.spine);
  for (const S of ["R", "L"]) {
    const s = S === "R" ? -1 : 1;
    for (const [bone, a, b, r] of [["upperarm" + S, [CX + s * 14.4, 56, 0], [CX + s * (AXX + 1.6), 64, 0], 3.2], ["forearm" + S, [CX + s * (AXX + 1.6), 64, 0], [CX + s * (AXX + 2.2), 70, 0], 3.0]]) {
      let worst = null;
      for (let k = 0; k <= 6; k++) {
        const t = k / 6, pw = mapp(M[bone], a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t), q = mapp(Mi, pw[0], pw[1], pw[2]);
        if (q[1] < 57 || q[1] > 76) continue;
        const hz = q[2] > 0 ? 7.5 : 7, u = (q[0] - CX) / 10, v = q[2] / hz, rho = Math.hypot(u, v) || 1e-6;
        const sd = Math.hypot(q[0] - CX, q[2]) * (1 - 1 / rho), pen = -sd - 2.0;   // the arm's own middle inside her (resting against her side is fine)
        if (pen > 0 && (!worst || pen > worst.depth)) worst = { a: bone, b: "waist", depth: pen, ca: pw, cb: mapp(M.spine, CX + (q[0] - CX) / rho, q[1], q[2] / rho), s: t };
      }
      if (worst) out.push(worst);
    }
  }
  return out;
}
const ARM_OF = b => { const m = b.match(/^(upperarm|forearm|hand)([RL])$/); return m ? m[2] : null; };
const LEG_OF = b => { const m = b.match(/^(thigh|shin|foot)([RL])$/); return m ? m[2] : null; };
// one leg onto its foot goal: planted soles rest exactly on the floor, the touching point (heel, ball
// or middle) pinned where it was planted; a free foot points its toes; a kneeling foot lies pointed
const SIT_SPREAD = 0.15;
function plantLeg(pose, S, f, target, tip, wSit, wKneel, heels) {
  const L = LIMBS["leg" + S], yaw = f.yaw * D2R, tp = Math.max(tip, f.toe ? 1 : 0);
  // sitting: knees point a little outward, more on a high seat (the bed), so her thighs don't pinch in to the knee
  const high = clip((18 - (pose.root.y || 0)) / 7, 0, 1);
  // (blended in as she sits, so the knees turn smoothly instead of snapping at the halfway point)
  const ws = clip(wSit, 0, 1), wsE = ws * ws * (3 - 2 * ws);
  const pole = f.free ? [0, -0.6, 1] : wsE > 0 ? vnorm(vlerp([Math.sin(yaw), 0, Math.cos(yaw)], [L.s * (0.15 + SIT_SPREAD * high), -0.3, 1], wsE)) : [Math.sin(yaw), 0, Math.cos(yaw)];
  // sat back on her heels: the kneecap points from the hip-ankle line to where the knee rests on the floor, in front of
  // the ankle (with the level pole the solver turned her knees out)
  let kp = pole;
  if (heels > 0 && !f.free) { const fw = [Math.sin(yaw), 0, Math.cos(yaw)], hip = mapp(fk(pose).pelvis, L.a[0], L.a[1], L.a[2]);
    const K = vadd(target, vadd(vmul(fw, vlen(L.v0) * 0.995), [0, 0.5, 0])), d = vsub(K, vlerp(hip, target, 0.5)); kp = vnorm(vlerp(pole, vnorm(d), clip(heels * 4, 0, 1))); }
  let m = solveLimb(pose, L, target, { pole: kp, poleW: heels > 0 ? 30 : 10 });
  if (f.free) {
    const h = FLOOR - f.p[1] - 7; if (h >= 3) { bset(pose, "foot" + S, "flex", -14 * clip(h / 6, 0, 1)); return m; }
    footLevel(pose, S, f, 0);
    const so = SOLE(L.s), Mf = fk(pose)["foot" + S];          // a free foot near the floor never dips below it
    const low = Math.max(...["mid", "heel", "ball"].map(k => mapp(Mf, so[k][0], so[k][1], so[k][2])[1]));
    if (low > FLOOR + 0.05) { target[1] -= low - FLOOR; m = solveLimb(pose, L, target, { pole, poleW: 10 }); footLevel(pose, S, f, 0); }
    return m;
  }
  if (wKneel > 0.3) { bset(pose, "foot" + S, "flex", -20); return m; }
  footLevel(pose, S, f, tp);
  for (let pass = 0; pass < 2 && f.plant; pass++) {
    const so = SOLE(L.s), Mf = fk(pose)["foot" + S], names = ["mid", "heel", "ball"];
    const pts = names.map(k => mapp(Mf, so[k][0], so[k][1], so[k][2])), low = Math.max(...pts.map(p => p[1])), ci = pts.findIndex(p => p[1] === low);
    const ar = BONE["foot" + S].pivot, o = vsub(so[names[ci]], ar), c = Math.cos(yaw), sn = Math.sin(yaw);
    const want = [f.p[0] + o[0] * c + o[2] * sn, FLOOR, f.p[2] - o[0] * sn + o[2] * c];
    const d = [want[0] - pts[ci][0], FLOOR - low, want[2] - pts[ci][2]];
    if (vlen(d) < 0.15 || vlen(d) > 5) break;
    for (let a = 0; a < 3; a++) target[a] += d[a];
    m = solveLimb(pose, L, target, { pole, poleW: 10 }); footLevel(pose, S, f, tp);
  }
  return m;
}
// a free foot near the floor (crossing her legs, a step) never dips below it, whatever moved it last
function floorGuard(pose, feet) {
  for (const S of ["R", "L"]) {
    const f = feet[S]; if (!f.free) continue;
    const L = LIMBS["leg" + S], so = SOLE(L.s), M = fk(pose), Mf = M["foot" + S];
    const low = Math.max(...["mid", "heel", "ball"].map(k => mapp(Mf, so[k][0], so[k][1], so[k][2])[1]));
    if (low <= FLOOR + 0.05) continue;
    const t = endPoint(pose, L, M); t[1] -= low - FLOOR + 0.05;
    solveLimb(pose, L, t, { pole: [0, -0.6, 1], poleW: 10 });
  }
}
function replantLegs(pose, feet, wKneel, wSit, tip, heels) {   // after the hips tip: planted feet stay where they were
  for (const S of ["R", "L"]) {
    const f = feet[S]; if (!f.plant) continue;
    const target = f.p.slice(); if (tip > 0 || f.toe) target[1] -= 2.6 * Math.max(tip, f.toe ? 1 : 0); if (wKneel > 0) target[1] += 1.5 * wKneel;
    plantLeg(pose, S, f, target, tip, wSit, wKneel, heels || 0);
  }
}
function legT0(pose, feet) { const M = fk(pose), t = {}; for (const S of ["R", "L"]) t[S] = endPoint(pose, LIMBS["leg" + S], M); return t; }
function pushLegs(pose, feet, targets) {
  for (let it = 0; it < 5; it++) {
    const ov = overlaps(pose, null).filter(o => LEG_OF(o.a) && LEG_OF(o.b) && LEG_OF(o.a) !== LEG_OF(o.b));
    if (!ov.length) return;
    for (const o of ov) {
      // move the foot that is in the air; if both are planted there is nothing to move
      const S = !feet[LEG_OF(o.a)].plant ? LEG_OF(o.a) : !feet[LEG_OF(o.b)].plant ? LEG_OF(o.b) : null;
      if (!S || !targets[S]) continue;
      const mine = LEG_OF(o.a) === S, pm = mine ? o.ca : o.cb, po = mine ? o.cb : o.ca;
      let n = vsub(pm, po); n[1] = 0; if (vlen(n) < 1e-3) n = [S === "R" ? -1 : 1, 0, 0]; n = vnorm(n);
      targets[S] = vadd(targets[S], vmul(n, o.depth + 1.0));
      solveLimb(pose, LIMBS["leg" + S], targets[S], { pole: [0, -0.3, 1], poleW: 10 });
    }
  }
}
// a direction in her own facing (x her left, z her front) to the world, or back (inverse)
function yawVec(pose, v, inverse) {
  const y = ((pose.root && pose.root.yaw) || 0) * D2R * (inverse ? -1 : 1), c = Math.cos(y), s = Math.sin(y);
  return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c];
}
function pushApart(pose, ctx, sa, sb, w) {
  // the whole pass is kept only if it leaves her arms less tangled with her body than before
  const bad = () => overlaps(pose, ctx).filter(q => ARM_OF(q.a) || ARM_OF(q.b)).reduce((a, q) => a + Math.max(q.depth, 0), 0);
  const bad0 = bad(), snap = {}; for (const b in pose.bones) snap[b] = Object.assign({}, pose.bones[b]);
  const n = pushPass(pose, ctx);
  if (n && bad() > bad0) { for (const b in snap) pose.bones[b] = snap[b]; return 0; }
  void sa; void sb; void w;
  return n;
}
function pushPass(pose, ctx) {
  let pushed = 0;
  for (let it = 0; it < 4; it++) {
    const ov = overlaps(pose, ctx).filter(o => ARM_OF(o.a) || ARM_OF(o.b));
    if (!ov.length) break;
    for (const o of ov) {
      const S = ARM_OF(o.a) || ARM_OF(o.b), mine = ARM_OF(o.a) ? o.a : o.b, pm = mine === o.a ? o.ca : o.cb, po = mine === o.a ? o.cb : o.ca;
      let nrm = vsub(pm, po); if (vlen(nrm) < 1e-3) nrm = [0, 0, 1]; nrm = vnorm(nrm);
      // prefer pushing toward you (in front of her body) for arms crossing her front
      const herFront = yawVec(pose, [0, 0, 1]);
      if (vdot(nrm, herFront) < 0.2 && /chest|pelvis|bust/.test(mine === o.a ? o.b : o.a)) nrm = vnorm(vadd(nrm, vmul(herFront, 0.8)));
      const L = LIMBS["arm" + S], cur = endPoint(pose, L);
      // an upper arm into her bust (or an elbow into her waist): keep the hand where it is and swing the elbow out, away from her
      if (/upperarm|forearm/.test(mine) && /bust|waist/.test(mine === o.a ? o.b : o.a) && (/upperarm/.test(mine) || /waist/.test(mine === o.a ? o.b : o.a))) {
        const nl = yawVec(pose, nrm, true);
        const out = /waist/.test(mine === o.a ? o.b : o.a) ? vnorm(yawVec(pose, [L.s, 0.25, -0.35])) : vnorm(yawVec(pose, [nl[0] + L.s * 0.6, nl[1] * 0.3, nl[2]]));
        solveLimb(pose, L, cur, { pole: out, poleW: 40, prev: pose.bones[L.upper] });
        if (!overlaps(pose, ctx).some(q => q.a === o.a && q.b === o.b)) { pushed++; continue; }
      }
      const k = /hand/.test(mine) ? 1 : /forearm/.test(mine) ? 1.6 : 2.2;
      const target = vadd(cur, vmul(nrm, (o.depth + 0.6) * k));
      solveLimb(pose, L, target, { prev: pose.bones[L.upper] });
      pushed++;
    }
  }
  return pushed;
}

// ------------------------------------------------------------------ balance
const MASS = { head: [0.069, [CX, 18, 0]], neck: [0.012, [CX, 35, 0]], chest: [0.216, [CX, 48, 0]], spine: [0.139, [CX, 65, 0]], pelvis: [0.142, [CX, 84, -2]] };
for (const [S, s] of [["R", -1], ["L", 1]]) Object.assign(MASS, {
  ["upperarm" + S]: [0.028, [CX + s * 14.5, 54, 0]], ["forearm" + S]: [0.016, [CX + s * (AX + 2.4), 73, 0]], ["hand" + S]: [0.006, [CX + s * (AX + 3.5), 86, 0]],
  ["thigh" + S]: [0.1, [CX + s * 7, 99, 0]], ["shin" + S]: [0.0465, [CX + s * 5, 128, 0]], ["foot" + S]: [0.0145, [CX + s * 4.9, 150.5, 2.5]] });
function com(M) { let c = [0, 0, 0], m = 0; for (const b in MASS) { const [k, p] = MASS[b]; c = vadd(c, vmul(mapp(M[b], p[0], p[1], p[2]), k)); m += k; } return vmul(c, 1 / m); }
function hull(pts) {
  const P = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (P.length < 3) return P;
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
function nearestInPoly(poly, p) {     // [distance outside (0 inside), nearest point]
  if (poly.length < 3) return [0, p];
  let inside = true;
  for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) < 0) { inside = false; break; } }
  if (inside) return [0, p];
  let best = [1e9, p];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], ab = [b[0] - a[0], b[1] - a[1]], t = clip(((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1]) / (ab[0] * ab[0] + ab[1] * ab[1] || 1), 0, 1);
    const q = [a[0] + ab[0] * t, a[1] + ab[1] * t], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < best[0]) best = [d, q];
  }
  return best;
}
function supportPoly(pose, feet) {
  const M = fk(pose), pts = [];
  for (const S of ["R", "L"]) {
    if (!feet[S].plant) continue;
    const s = S === "R" ? -1 : 1, so = SOLE(s), Mf = M["foot" + S];
    for (const k of ["heel", "ball"]) for (const dx of [-2.6, 2.6]) { const q = mapp(Mf, so[k][0] + dx, so[k][1], so[k][2]); pts.push([q[0], q[2]]); }
  }
  return hull(pts);
}
function balance(pose, feet, wSit, wKneel, wLie) {
  if (wSit > 0.45) return { out: 0, support: "seat", fix: [0, 0, 0] };
  if (wLie > 0.5) return { out: 0, support: "bed", fix: [0, 0, 0] };
  const M = fk(pose), c = com(M);
  if (wKneel > 0.35) return { out: 0, support: "knees", fix: [0, 0, 0], com: c };
  const poly = supportPoly(pose, feet);
  // a margin: the centre of mass should sit a little inside the edge, not on it
  const shrink = poly.length >= 3 ? shrinkPoly(poly, 0.8) : poly;
  const [d, q] = nearestInPoly(shrink, [c[0], c[2]]);
  return { out: d, support: feet.R.plant && feet.L.plant ? "both feet" : feet.R.plant ? "right foot" : feet.L.plant ? "left foot" : "none", fix: d > 0 ? [(q[0] - c[0]) * 1.15, 0, (q[1] - c[2]) * 1.15] : [0, 0, 0], com: c };
}
function shrinkPoly(poly, m) {
  const cx = poly.reduce((a, p) => a + p[0], 0) / poly.length, cz = poly.reduce((a, p) => a + p[1], 0) / poly.length;
  return poly.map(p => { const dx = p[0] - cx, dz = p[1] - cz, l = Math.hypot(dx, dz) || 1, k = Math.max(0, l - m) / l; return [cx + dx * k, cz + dz * k]; });
}
function smoothFix(raw, fps, loop) {
  // hips shift a little ahead of time: a Gaussian blur (0.12 s) of the needed correction, led by 0.06 s,
  // never smaller than what the frame itself needs on the axis that matters
  const n = raw.length, sig = 0.1 * fps, lead = Math.round(0.08 * fps), R = Math.ceil(sig * 3), out = [];
  for (let i = 0; i < n; i++) {
    let acc = [0, 0, 0], ws = 0;
    for (let k = -R; k <= R; k++) {
      let j = i + k + lead; if (loop) j = ((j % n) + n) % n; else j = clip(j, 0, n - 1);
      const g = Math.exp(-k * k / (2 * sig * sig)); acc = vadd(acc, vmul(raw[j], g)); ws += g;
    }
    const s = vmul(acc, 1 / ws);
    for (const a of [0, 2]) if (Math.abs(raw[i][a]) > Math.abs(s[a]) && Math.sign(raw[i][a]) === Math.sign(s[a] || raw[i][a])) s[a] = raw[i][a];
    out.push(s);
  }
  return out;
}

// ------------------------------------------------------------------ checks per frame, and the plain-words report
// R-FACEVIS: how much of her face shows (1 when turned away; arm capsules in front of it count as cover)
function faceVisible(M) {
  const fw = mdir(M.head, 0, 0, 1); if (fw[2] < 0.5) return 1;
  const caps = capsules(M).filter(c => /^(upperarm|forearm|hand)/.test(c.b));
  let n = 0, seen = 0;
  for (let gy = -1; gy <= 1; gy += 0.25) for (let gx = -1; gx <= 1; gx += 0.25) {
    if (gx * gx + gy * gy > 1) continue;
    const p = mapp(M.head, CX + gx * 8.5, 21 + HY + gy * 8.5, 9); n++;
    let hid = false;
    for (const c of caps) {
      const d = vsub(c.q, c.p), L2 = d[0] * d[0] + d[1] * d[1] || 1, t = clip(((p[0] - c.p[0]) * d[0] + (p[1] - c.p[1]) * d[1]) / L2, 0, 1);
      const q = vadd(c.p, vmul(d, t)), dist = Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (dist < c.r && q[2] + c.r > p[2]) { hid = true; break; }
    }
    if (!hid) seen++;
  }
  return seen / n;
}
function checkFrame(frames, i, ctx, plan) {
  const f = frames[i], r = f.report, M = fk(f.pose);
  ctx._handGoal = f.touch || {};
  r.collide = overlaps(f.pose, ctx).map(o => ({ a: o.a, b: o.b, depth: +o.depth.toFixed(1) })).filter(o => o.depth > 1.0);
  // feet: planted soles on the floor (not sunk, not floating) and not sliding
  r.sink = 0; r.float = 0; r.slide = 0;
  const legsFree = r.support === "knees" || r.support === "bed" || r.support === "air" || (r.posture || 0) > 0.02;
  for (const S of ["R", "L"]) {
    const s = S === "R" ? -1 : 1, so = SOLE(s), Mf = M["foot" + S], ft = f.feet[S];
    const names = ["mid", "heel", "ball"], ys = names.map(k => mapp(Mf, so[k][0], so[k][1], so[k][2]));
    const low = Math.max(...ys.map(p => p[1])), ci = ys.findIndex(p => p[1] === low);       // the point touching the floor
    if (!legsFree) {
      r.sink = Math.max(r.sink, low - FLOOR);
      if (ft.plant) r.float = Math.max(r.float, FLOOR - low);
      if (ft.plant && i > 0 && frames[i - 1].feet[S].plant && frames[i - 1]._sole) {
        const prev = frames[i - 1]._sole[S]; if (prev) { const q = prev[ci]; r.slide = Math.max(r.slide, Math.hypot(ys[ci][0] - q[0], ys[ci][2] - q[2])); }
      }
    }
    (f._sole = f._sole || {})[S] = ys;
  }
  r.faceVis = faceVisible(M);
  // travelling cycles: the ground itself moves by the travel per frame
  if (ctx.travel && i > 0) r.slide = Math.max(0, r.slide - 0);
  void plan;
}
const PART = { head: "head", chest: "chest", waist: "her waist", pelvis: "hips", bustR: "her bust", bustL: "her bust", upperarmR: "right upper arm", upperarmL: "left upper arm", forearmR: "right forearm", forearmL: "left forearm",
  handR: "right hand", handL: "left hand", thighR: "right thigh", thighL: "left thigh", shinR: "right shin", shinL: "left shin", footR: "right foot", footL: "left foot" };
const JOINT = { upperarm: "shoulder", forearm: "elbow", hand: "wrist", thigh: "hip", shin: "knee", foot: "ankle", spine: "waist", chest: "upper back", neck: "neck", head: "head", clav: "collarbone", pelvis: "pelvis" };
function summarize(frames, move, fps) {
  const issues = [], at = i => (i / fps).toFixed(1) + " s";
  const first = (pred) => { for (let i = 0; i < frames.length; i++) if (pred(frames[i])) return i; return -1; };
  let i = first(f => f.report.collide.length);
  if (i >= 0) { const o = frames[i].report.collide[0]; issues.push({ kind: "collide", text: `${PART[o.a] || o.a} passes into ${PART[o.b] || o.b} at ${at(i)} (${o.depth} px)` }); }
  i = first(f => f.report.com > 1.0);
  if (i >= 0) issues.push({ kind: "balance", text: `off balance at ${at(i)}: her weight is ${frames[i].report.com.toFixed(1)} px outside ${frames[i].report.support === "none" ? "her feet (both feet are off the floor)" : "her " + frames[i].report.support}` });
  i = first(f => f.report.faceVis < 0.8); if (i >= 0) issues.push({ kind: "face", text: `her arm covers her face at ${at(i)} (${Math.round(frames[i].report.faceVis * 100)}% visible)` });
  i = first(f => f.report.sink > 0.6); if (i >= 0) issues.push({ kind: "floor", text: `a foot sinks into the floor at ${at(i)} (${frames[i].report.sink.toFixed(1)} px)` });
  i = first(f => f.report.float > 0.6); if (i >= 0) issues.push({ kind: "floor", text: `a planted foot floats off the floor at ${at(i)} (${frames[i].report.float.toFixed(1)} px)` });
  i = first(f => f.report.slide > 0.6); if (i >= 0) issues.push({ kind: "slide", text: `a planted foot slides at ${at(i)} (${frames[i].report.slide.toFixed(1)} px)` });
  // a hand lagging its goal for a moment during a quick change is fine; a goal it can't reach for
  // 0.15 s or more (or misses by over 6 px) is reported
  i = first(f => f.report.miss > 6.0);
  if (i < 0) for (let k = 0; k + 2 < frames.length; k++) if (frames[k].report.miss > 3 && frames[k + 1].report.miss > 3 && frames[k + 2].report.miss > 3) { i = k; break; }
  if (i >= 0) issues.push({ kind: "reach", text: `can't quite reach at ${at(i)} (${frames[i].report.miss.toFixed(1)} px short)` });
  const clampedSet = new Set(); frames.forEach(f => f.report.clamped.forEach(c => clampedSet.add(JOINT[baseName(c.split(".")[0])] || c)));
  const stats = {
    frames: frames.length, collide: frames.filter(f => f.report.collide.length).length, balance: frames.filter(f => f.report.com > 1.0).length,
    floor: frames.filter(f => f.report.sink > 0.6 || f.report.float > 0.6).length, slide: frames.filter(f => f.report.slide > 0.6).length,
    reach: frames.filter(f => f.report.miss > 3.0).length, face: frames.filter(f => f.report.faceVis < 0.8).length, maxCom: Math.max(...frames.map(f => f.report.com)), maxSlide: Math.max(...frames.map(f => f.report.slide)),
    maxMiss: Math.max(...frames.map(f => f.report.miss)), maxSink: Math.max(...frames.map(f => f.report.sink)), maxFloat: Math.max(...frames.map(f => f.report.float)),
  };
  return { ok: issues.length === 0, issues, limited: [...clampedSet], stats, text: issues.length ? issues.map(x => x.text).join("; ") : "all checks passed" };
}

// ------------------------------------------------------------------ baking: rendered frames with the body springs, cached per move
// (a move's frames are drawn once, in small slices so the page stays smooth, then replayed for free)
const CANVAS = { tall: { w: 120, h: 200, ox: 18, oy: 32 }, wide: { w: 214, h: 200, ox: 80, oy: 32 } };
function Baker(comp, opts) {
  this.comp = comp; this.opts = opts || {}; this.frames = []; this.phys = new JB.Physics(); this.i = 0; this.done = false;
  this.size = CANVAS[comp.canvas] || CANVAS.tall; this.strength = this.opts.strength !== undefined ? this.opts.strength : 1;
  this.yaw = this.opts.yaw || 0; this.face = this.opts.face || null; this.checks = { underwear: 0, nipple: 0 };
  // springs start settled; a loop warms up for one cycle first so the replay joins up
  const p0 = this.pose(0); this.phys.reset(p0);
  // phase 5: what she's wearing (a skirt starts hanging still, or warms up with the loop)
  const JC = root.JuneClothes, JL = root.JuneLingerie;
  // round 2: her underwear layer (opts.lingerie = { set, hose }); the chemise takes the colour of her set
  this.lingerie = JL && this.opts.lingerie && (this.opts.lingerie.set || this.opts.lingerie.hose || this.opts.lingerie.bra === false || this.opts.lingerie.push || (comp.move && (comp.move.keys || []).some(k => k.push || k.bra))) ? new JL.Layer(this.opts.lingerie) : null;      // (round 3: bra off / briefs pushed down)
  const oid = JL ? JL.resolveOutfit(this.opts.outfit, this.opts.lingerie) : this.opts.outfit;
  this.clothes = oid && JC && JC.OUTFITS[oid] ? new JC.Outfit(oid) : null;
  if (this.clothes) { if (this.opts.clothesState) Object.assign(this.clothes.state, this.opts.clothesState); this.clothes.reset(this.bones(0)); }
  // phase 7: the props she holds or sets down in this move (move.props; opts.item fills "$item"), posed from her hands
  const JP = root.JuneProps;
  this.propPlan = JP && comp.move && (comp.move.props || (this.opts.wear && this.opts.wear.length)) && !this.opts.noProps ? JP.plan(comp.move, comp.frames, comp.frames.map((f, k) => this.bones(k)), { item: this.opts.item, fps: comp.fps, yaw: this.yaw, wear: this.opts.wear }) : null;     // phase 8: worn things (bracelet) too
  if (comp.loop) for (let pass = 0; pass < (this.clothes ? 2 : 1); pass++) for (let k = 0; k < comp.frames.length; k++) {
    const f = comp.frames[k];
    if (!pass) this.phys.step(1 / comp.fps, this.pose(k), this.strength, f.contacts);
    if (this.clothes) this.clothes.step(1 / comp.fps, this.bones(k), this.clothOpts(k));
  }
}
Baker.prototype.bones = function (i) { return JB.fk(JB.clampPose(this.pose(i), "hard").pose); };
Baker.prototype.clothOpts = function (i) {
  const f = this.comp.frames[i], boxes = [];
  for (const nm of this.comp.room || []) for (const b of (WORLD.boxes[nm] || [])) boxes.push(b);
  // her hands holding her clothes: key field grab: { right: true/false, left: true/false } (sticky)
  const grab = { R: false, L: false };
  for (const k of (this.comp.move && this.comp.move.keys) || []) if (k.t <= f.t + 1e-6 && k.grab) {
    if (k.grab.right !== undefined) grab.R = !!k.grab.right; if (k.grab.left !== undefined) grab.L = !!k.grab.left;
  }
  // move field hike: "waist" = she lifts her skirt right up, if the cloth allows it and she's close enough to him (opts.tier)
  const mv = this.comp.move || {}, JCl = root.JuneClothes;
  // at Head over heels (JuneClothes.LIFT_TIER) everyday moves drop the modesty limits too: her skirt falls and
  // lifts as it naturally would (a full skirt can go up to her waist; nothing is hidden by the shadowed fold)
  const close = JCl && (this.opts.tier || 0) >= JCl.LIFT_TIER && !(JCl.OUTFITS[this.opts.outfit] || {}).holiday;          // (never in her holiday outfits)
  const hike = (mv.hike === "waist" || close) && JCl && this.opts.outfit && JCl.liftLimit(this.opts.outfit, this.opts.tier || 0) === "waist" ? "waist" : "thigh";
  // phase 8 round 2: key field flip (0..1, eased between keys) = the back of her skirt flipped up over her hips (scenes only)
  // and roll (0..1) = a skirt rolled up to her waist (sitting on the counter, knees parted)
  const ease = name => { let fa = null, fb = null;
    for (const k of (mv.keys || [])) if (k[name] !== undefined) { if (k.t <= f.t + 1e-6) fa = k; else if (!fb) fb = k; }
    if (!fa) return (this.opts.clothesHold || {})[name] || 0;
    if (!fb) return fa[name];
    const u = clip((f.t - fa.t) / Math.max(1e-6, fb.t - fa.t), 0, 1); return lerp(fa[name], fb[name], u * u * (3 - 2 * u)); };
  return { boxes, left: this.comp.loop ? undefined : this.comp.frames.length - 1 - i, floor: FLOOR, grab, hike, natural: !!close, allowHike: !!this.opts.allowHike || !!mv.scene, flip: ease("flip"), roll: ease("roll") };
};
Baker.prototype.pose = function (i) {
  const f = this.comp.frames[i], p = clonePose(f.pose);
  if (f.shown) { p.root.x += f.shown[0]; p.root.z += f.shown[2]; }
  if (this.yaw) p.root.yaw += this.yaw;
  return p;
};
Baker.prototype.step = function (budgetMs) {
  const t0 = (typeof performance !== "undefined" ? performance : Date).now();
  while (!this.done && ((typeof performance !== "undefined" ? performance : Date).now() - t0 < budgetMs || this.i === 0)) {
    const f = this.comp.frames[this.i], p = this.pose(this.i);
    this.phys.step(1 / this.comp.fps, p, this.strength, f.contacts);
    let garb = null;
    // phase 8 round 2: sticky key fields hair ("up") and shoulders ("R" / "both") change her look mid-move
    const sticky = (name, dflt) => { let v = dflt; for (const k of (this.comp.move && this.comp.move.keys) || []) if (k.t <= f.t + 1e-6 && k[name] !== undefined) v = k[name]; return v; };
    const hairNow = sticky("hair", this.opts.hair || (this.comp.move && this.comp.move.hair) || null);
    if (this.clothes) { const st = this.clothes.state, s0 = (this.opts.clothesState && this.opts.clothesState.shoulders) || null;
      st.shoulders = sticky("shoulders", s0);
      // round 2 review fix: the sleeve slides down between the key before the one that sets shoulders and that key (her hand easing it)
      st.shouldersT = 1;
      if (!st.shoulders) { const ks = (this.comp.move && this.comp.move.keys) || []; let kN = -1;
        for (let j = 0; j < ks.length; j++) if (ks[j].shoulders && ks[j].t > f.t + 1e-6) { kN = j; break; }
        if (kN > 0 && f.t > ks[kN - 1].t) { const ta = ks[kN - 1].t, tb = ks[kN].t, u = clip((f.t - ta) / Math.max(0.05, tb - ta), 0, 1); st.shoulders = ks[kN].shoulders; st.shouldersT = u * u * (3 - 2 * u); } } }
    if (this.clothes) { this.clothes.step(1 / this.comp.fps, this.bones(this.i), this.clothOpts(this.i)); garb = this.clothes.garb(); }
    if (this.lingerie) { this.lingerie.push = !!sticky("push", !!(this.opts.lingerie && this.opts.lingerie.push)); this.lingerie.bra = sticky("bra", this.opts.lingerie && this.opts.lingerie.bra === false ? "off" : "on") !== "off"; garb = root.JuneLingerie.merge(this.lingerie.garb(), garb); }      // round 3: sticky key field push (briefs eased down)
    const hide = this.opts.hideProps, props = this.propPlan ? root.JuneProps.frameProps(hide ? this.propPlan[this.i].filter(p => !hide.includes(p.id)) : this.propPlan[this.i]) : null;
    if (this.opts.part && this.i % this.opts.part[1] !== this.opts.part[0]) { this.frames.push(null); this.i++; if (this.i >= this.comp.frames.length) this.done = true; continue; }      // (another worker draws this one)
    const r = JB.render(p, Object.assign({ phys: this.phys, face: this.face || f.face, garb, props, faceKit: !!this.opts.faceKit, hair: hairNow, armSep: +sticky("armSep", 0) || 0 }, this.size));
    this.checks.underwear += r.checks.underwear; this.checks.nipple += r.checks.nipple;
    const fr = { rgba: r.rgba, ms: r.info.ms, chk: r.checks.nipple };
    if (this.opts.faceKit) { fr.kit = r.info.faceKit || null; fr.face = this.face || f.face || "neutral"; }
    // phase 6: the looks checks read the pixel owners (which body part drew each pixel) as the frame is drawn
    if (this.opts.looks && root.JuneLooks) fr.px = root.JuneLooks.pixels(r.rgba, this.size.w, this.size.h, r.owner);
    this.frames.push(fr);
    this.i++; if (this.i >= this.comp.frames.length) this.done = true;
  }
  return this.done;
};

// ------------------------------------------------------------------ public
root.JuneMotion = {
  PX_PER_IN, FLOOR, WORLD, PRESETS, BODY, LEVELS, ROOM, PLAYER, CANVAS, LIMBS, CAL,
  compile, bustProbe, solveLimb, fabrik, spineReach, polish, parsePlace, overlaps, com, Baker, clonePose, kneeDrop,
  LIBRARY: [], byName: {}, setSmooth: v => { SMOOTH = v; }, setPrevW: v => { PREV_W = v; }, setLayerPrevW: v => { LAYER_PREV_W = v; },
  add(moves) { for (const m of moves) { this.LIBRARY.push(m); this.byName[m.name] = m; } },
};
})(typeof window !== "undefined" ? window : globalThis);
