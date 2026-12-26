// June (Enhanced) phase 6: "looks" checks. The phase 4 checks prove a move is SAFE (joint limits, no limb
// through her body, balance, feet on the floor, the underwear/no-nipple failsafe). They never proved a move
// LOOKS right: the crossed-legs arm flail, jagged leg holes and hip ticks all passed them. These checks catch
// the kinds of ugly-but-safe motion found in the phase 4-5 reviews:
//   - arm jumps: a hand or elbow that suddenly speeds up, snaps or reverses (the flail, the twirl arm jump)
//   - elbow flips: the elbow swinging round to the other side of the arm in a frame or two
//   - cross-body hands: a hand reaching over to her far side, past her bust (lesson: hands reach their own side)
//   - outline bumps: 1-pixel spikes and notches on her outline
//   - stray pixels: lone pixels that match none of their neighbours
// The limits were measured on the 52 approved base moves (tools/p6_calibrate.js), so anything those moves do
// counts as fine. A composed move is also compared with its own base move, so it may never look worse than it.
"use strict";
(function (root) {
const JB = root.JuneBody, JM = root.JuneMotion;
if (!JB || !JM) return;
const { mapp, minv } = JB._m, { BONE, CX } = JB;

// limits (px at her 120x200 size, per frame at 20 fps). See tools/p6_calibrate.js for the measurements.
const LIMIT = {
  jerk: 10.0,       // change of a hand's or elbow's speed from one frame to the next (a snap or a jump)
  reverse: 2.6,     // a hand that goes back the way it came at speed (a twitch): speed before + after, px
  elbowFlip: 55,    // degrees an elbow swings round the shoulder-hand line in one frame
  cross: 5.0,       // how far past her middle a hand may reach (px), when it isn't the base move doing it
  bumps: 2,         // outline spikes/notches allowed above the base move's own count in any frame
  strays: 2,        // lone pixels allowed above the base move's own count in any frame
};

function v3(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function len(a) { return Math.hypot(a[0], a[1], a[2]); }
function len2(a) { return Math.hypot(a[0], a[1]); }

// per frame: hands, elbows, shoulders (screen x/y, depth z), and hands in her own body frame
function points(comp) {
  return comp.frames.map(f => {
    // shown in place (a walk's travel taken back out), like the baker draws her
    const pose = f.shown ? Object.assign({}, f.pose, { root: Object.assign({}, f.pose.root, { x: f.pose.root.x + f.shown[0], z: f.pose.root.z + f.shown[2] }) }) : f.pose;
    const M = JB.fk(pose), R = minv(M.root), out = {};
    for (const S of ["R", "L"]) {
      const L = JM.LIMBS["arm" + S];
      const hand = mapp(M[L.end], L.eff[0], L.eff[1], L.eff[2]);
      const elbow = mapp(M[L.mid], BONE[L.mid].pivot[0], BONE[L.mid].pivot[1], BONE[L.mid].pivot[2]);
      const shoulder = mapp(M[L.upper], L.a[0], L.a[1], L.a[2]);
      const own = mapp(R, hand[0], hand[1], hand[2]);
      out[S] = { hand, elbow, shoulder, own, s: L.s };
    }
    return out;
  });
}

// motion checks on a compiled move. mask(i) -> true for the frames that count (a composed move's gesture frames)
function motion(comp, mask) {
  const P = points(comp), n = P.length, loop = comp.loop, fps = comp.fps;
  const res = { jerk: 0, jerkAt: -1, jerkPart: "", reverse: 0, reverseAt: -1, flip: 0, flipAt: -1, cross: 0, crossAt: -1, crossSide: "" };
  const idx = i => loop ? ((i % n) + n) % n : i;
  const ok = i => !mask || mask(idx(i));
  for (const S of ["R", "L"]) for (const part of ["hand", "elbow"]) {
    for (let i = 1; i < n - 1 || (loop && i < n + 1); i++) {
      if (!loop && (i < 1 || i > n - 2)) continue;
      const rel = k => v3(P[idx(k)][S][part], P[idx(k)][S].shoulder);
      const a = rel(i - 1), b = rel(i), c = rel(i + 1);
      if (!ok(i)) continue;
      const va = v3(b, a), vb = v3(c, b), j = len2(v3(vb, va));
      if (j > res.jerk) { res.jerk = j; res.jerkAt = idx(i); res.jerkPart = (S === "R" ? "right " : "left ") + part; }
      if (part === "hand") {
        const sa = len2(va), sb = len2(vb), dot = va[0] * vb[0] + va[1] * vb[1];
        if (sa > 0.3 && sb > 0.3 && dot < -0.5 * sa * sb) { const r = Math.min(sa, sb); if (r > res.reverse) { res.reverse = r; res.reverseAt = idx(i); } }
      }
    }
    if (part !== "elbow") continue;
    // elbow swing round the shoulder->hand line
    let prev = null;
    for (let i = 0; i < n; i++) {
      const p = P[i][S], ax = v3(p.hand, p.shoulder), la = len(ax); if (la < 1) { prev = null; continue; }
      const u = ax.map(x => x / la), e = v3(p.elbow, p.shoulder), d = e[0] * u[0] + e[1] * u[1] + e[2] * u[2];
      const perp = [e[0] - u[0] * d, e[1] - u[1] * d, e[2] - u[2] * d], lp = len(perp);
      if (lp < 1.5) { prev = null; continue; }                 // arm nearly straight: the elbow direction means nothing
      const dir = perp.map(x => x / lp);
      if (prev && ok(i)) { const ang = Math.acos(Math.max(-1, Math.min(1, dir[0] * prev[0] + dir[1] * prev[1] + dir[2] * prev[2]))) * 180 / Math.PI;
        if (ang > res.flip) { res.flip = ang; res.flipAt = i; } }
      prev = dir;
    }
  }
  // a hand on her far side (her own frame: x from her middle, positive = the hand's own side)
  for (let i = 0; i < n; i++) { if (!ok(i)) continue;
    for (const S of ["R", "L"]) { const p = P[i][S], past = -(p.own[0] - CX) * p.s;
      if (past > res.cross) { res.cross = past; res.crossAt = i; res.crossSide = S; } } }
  res.at = i => (i / fps).toFixed(1) + " s";
  return res;
}

// pixel checks on one baked frame (rgba, w, h, owner = the body part that drew each pixel):
//   bumps: 1-pixel spikes and notches on her outline
//   strays: a lone pixel from a different body part than all 8 pixels round it, which all come from one part
//   (a sliver of thigh poking through her hip, an arm pixel left inside her chest). Prints and shading on
//   her clothes belong to the part they're drawn on, so they don't count.
function pixels(rgba, w, h, owner) {
  // anything drawn counts as her (a see-through robe or chemise is drawn at partial opacity, and is still her outline)
  const A = (x, y) => x >= 0 && y >= 0 && x < w && y < h && rgba[(y * w + x) * 4 + 3] > 0;
  let bumps = 0, strays = 0;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const a = A(x, y), n4 = A(x - 1, y) + A(x + 1, y) + A(x, y - 1) + A(x, y + 1);
    if (a && n4 === 1 && (A(x - 1, y - 1) + A(x + 1, y - 1) + A(x - 1, y + 1) + A(x + 1, y + 1)) === 0) bumps++;
    else if (!a && n4 >= 3) bumps++;
    if (!a || !owner) continue;
    const i = y * w + x, me = owner[i]; let other = null, lone = true;
    for (let dy = -1; dy <= 1 && lone; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue; const k = i + dy * w + dx, o = owner[k];
      if (!A(x + dx, y + dy) || !o || o === me || (other !== null && o !== other)) { lone = false; break; }
      other = o;
    }
    if (!lone) continue;
    const j = i * 4, k = (i + 1) * 4;          // and it shows (its colour is unlike its neighbour's)
    if (Math.abs(rgba[j] - rgba[k]) + Math.abs(rgba[j + 1] - rgba[k + 1]) + Math.abs(rgba[j + 2] - rgba[k + 2]) > 30) strays++;
  }
  return { bumps, strays };
}
function pixelSeries(baked) { return baked.frames.map(f => f.px || pixels(f.rgba, baked.size.w, baked.size.h)); }

// judge a composed move against its base. comp/baked = the new move; base = { comp, px } of its base move.
// Returns { ok, issues: [{kind, text}] } in plain words (the brain reads these).
function judge(comp, px, base, mask) {
  const issues = [], m = motion(comp, mask), b = base ? (base.stats || (base.comp ? motion(base.comp) : null)) : null;
  const at = i => (i / comp.fps).toFixed(1) + " s";
  // the base move's own worst is always allowed (it was approved as it is)
  const lim = k => Math.max(LIMIT[k], b ? b[k] * 1.05 : 0);
  if (m.jerk > lim("jerk")) issues.push({ kind: "jump", text: `her ${m.jerkPart} jumps at ${at(m.jerkAt)} (${m.jerk.toFixed(1)} px snap)` });
  if (m.reverse > lim("reverse")) issues.push({ kind: "twitch", text: `a hand twitches back and forth at ${at(m.reverseAt)}` });
  if (m.flip > Math.max(LIMIT.elbowFlip, b ? b.flip * 1.05 : 0)) issues.push({ kind: "elbow", text: `an elbow flips round at ${at(m.flipAt)} (${Math.round(m.flip)} degrees in one frame)` });
  if (m.cross > Math.max(LIMIT.cross, b ? b.cross + 0.5 : 0)) issues.push({ kind: "cross", text: `her ${m.crossSide === "R" ? "right" : "left"} hand reaches across her body at ${at(m.crossAt)}` });
  if (px && base && base.px && base.px.length) {
    const bm = { bumps: Math.max(...base.px.map(p => p.bumps)), strays: Math.max(...base.px.map(p => p.strays)) };
    let wb = -1, ws = -1;
    px.forEach((p, i) => { if (mask && !mask(i)) return; if (p.bumps > bm.bumps + LIMIT.bumps && (wb < 0 || p.bumps > px[wb].bumps)) wb = i; if (p.strays > bm.strays + LIMIT.strays && (ws < 0 || p.strays > px[ws].strays)) ws = i; });
    if (wb >= 0) issues.push({ kind: "outline", text: `bumps on her outline at ${at(wb)} (${px[wb].bumps} vs ${bm.bumps} in the base move)` });
    if (ws >= 0) issues.push({ kind: "stray", text: `stray pixels at ${at(ws)} (${px[ws].strays} vs ${bm.strays} in the base move)` });
  }
  return { ok: issues.length === 0, issues, motion: m };
}

root.JuneLooks = { LIMIT, points, motion, pixels, pixelSeries, judge };
})(typeof window !== "undefined" ? window : globalThis);
