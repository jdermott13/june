// June (Enhanced) phase 3: her 3D body.
// A 22-bone skeleton wearing the same smooth forms her locked sprite is built from
// (june-art/src/june_front.py + art-pipeline/src/forms.py, ported to JavaScript),
// drawn as pixel art every frame: depth per pixel, light from the upper left,
// her colour ramps, contact shadows, coloured outline, face as locked pixel art.
// At rest (every angle 0) the drawing equals the locked sprite pixel for pixel
// (tools/p3_rest.js proves it). Content rules are enforced here, every frame:
// the base underwear is part of the body layer and cannot be switched off, and
// the bust has no nipple detail; checks repaint anything uncovered (failsafe).
"use strict";
(function (root) {
const W = 84, H = 160, CX = 42.0, HY = 2, SS = 4, FACE_CY = 20.0, FACE_RX = 10.2;
const BUILD = { bust: 1.20, hip: 1.12, waist: 1.0, limb: 1.08 };      // the locked "curvier" build

// ------------------------------------------------------------------ palette (locked)
const RAMPS = {
  skin: ["#5a3030", "#8a5048", "#b27262", "#d29884", "#e9b9a2", "#f6d3bf", "#fde6d8"],
  blush: ["#b8625e", "#d07a72", "#e2958a", "#efaa9c"],
  hair: ["#0e0807", "#180e0b", "#231510", "#311d16", "#42281d", "#573527", "#704634"],
  iris: ["#1e242c", "#3e4e5c", "#62788a", "#90a6b4"],
  lip: ["#5e1018", "#8c1a26", "#b42634", "#d8505a"],
  white: ["#c8bcb8", "#eee6e2", "#ffffff"],
  under_blush: ["#5c2a3c", "#8c4660", "#b66482", "#d384a0", "#e8a2b8", "#f4bece", "#fcdae4"],
  under_white: ["#4c4854", "#77737f", "#a3a0ac", "#c6c4ce", "#e0dee6", "#f1f0f4", "#fbfafd"],
  under_ivory: ["#4e4636", "#7a6f58", "#a69a7e", "#c8bc9e", "#e0d6ba", "#efe8d2", "#fbf7ea"],
};
const LINES = { skin: "#3a2220", hair: "#0d0706", blush: "#3a2220", under_blush: "#2e2622", under_white: "#2e2622", under_ivory: "#2e2622" };
const OUTER = "#2a1a20";
const UNDER_DEFAULT = "under_blush";
const RGB = {};
function rgbOf(c) { if (!RGB[c]) RGB[c] = [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; return RGB[c]; }
const IN_RAMP = {};                      // colour -> [ramp name, index]
for (const k in RAMPS) RAMPS[k].forEach((c, i) => { if (!IN_RAMP[c]) IN_RAMP[c] = []; IN_RAMP[c].push([k, i]); });
const inRamp = (c, k) => !!c && RAMPS[k].indexOf(c) >= 0;

// ------------------------------------------------------------------ numpy-exact helpers
function rint(x) {                       // numpy round: half to even
  const f = Math.floor(x), d = x - f;
  if (d > 0.5) return f + 1; if (d < 0.5) return f;
  return f % 2 === 0 ? f : f + 1;
}
const clip = (v, a, b) => v < a ? a : v > b ? b : v;
function interp(x, xp, fp, left, right) {          // np.interp
  const n = xp.length;
  if (x !== x) return x;
  if (x < xp[0]) return left === undefined ? fp[0] : left;
  if (x > xp[n - 1]) return right === undefined ? fp[n - 1] : right;
  if (x === xp[n - 1]) return fp[n - 1];
  let lo = 0, hi = n - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (xp[m] <= x) lo = m; else hi = m; }
  const slope = (fp[lo + 1] - fp[lo]) / (xp[lo + 1] - xp[lo]);
  let r = slope * (x - xp[lo]) + fp[lo];
  if (r !== r) { r = slope * (x - xp[lo + 1]) + fp[lo + 1]; if (r !== r && fp[lo] === fp[lo + 1]) r = fp[lo]; }
  return r;
}
function pysum(a) {                      // numpy pairwise sum (n <= 128)
  const n = a.length;
  if (n < 8) { let r = 0; for (let i = 0; i < n; i++) r += a[i]; return r; }
  const r = a.slice(0, 8); let i = 8;
  for (; i < n - (n % 8); i += 8) for (let j = 0; j < 8; j++) r[j] += a[i + j];
  let res = ((r[0] + r[1]) + (r[2] + r[3])) + ((r[4] + r[5]) + (r[6] + r[7]));
  for (; i < n; i++) res += a[i];
  return res;
}
const GK = {};
function gkernel(sigma) {                // scipy _gaussian_kernel1d, truncate 4
  if (GK[sigma]) return GK[sigma];
  const lw = Math.trunc(4.0 * sigma + 0.5), s2 = sigma * sigma, phi = [];
  for (let x = -lw; x <= lw; x++) phi.push(Math.exp(-0.5 / s2 * (x * x)));
  const s = pysum(phi);
  return (GK[sigma] = phi.map(p => p / s));
}
function reflectIdx(i, n) {              // scipy mode "reflect" (d c b a | a b c d | d c b a)
  if (n === 1) return 0;
  const p = 2 * n;
  i = ((i % p) + p) % p;
  return i < n ? i : p - 1 - i;
}
// separable gaussian over the rectangle [bx0..bx1] x [by0..by1] (input zero outside the mask, so a
// window that stays inside the canvas gives exactly the full-canvas sums; reflect only at canvas edges)
function gaussBox(src, w, h, sigma, bx0, by0, bx1, by1) {
  const k = gkernel(sigma), lw = (k.length - 1) >> 1;
  const xa = Math.max(0, bx0 - lw), xb = Math.min(w - 1, bx1 + lw);
  const mid = new Float64Array(w * h), out = new Float64Array(w * h);
  for (let y = by0; y <= by1; y++) for (let x = xa; x <= xb; x++) {
    let t = src[y * w + x] * k[lw];
    for (let j = lw; j >= 1; j--) t += (src[reflectIdx(y - j, h) * w + x] + src[reflectIdx(y + j, h) * w + x]) * k[lw - j];
    mid[y * w + x] = t;
  }
  for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) {
    let t = mid[y * w + x] * k[lw];
    for (let j = lw; j >= 1; j--) t += (mid[y * w + reflectIdx(x - j, w)] + mid[y * w + reflectIdx(x + j, w)]) * k[lw - j];
    out[y * w + x] = t;
  }
  return out;
}
function gauss2d(a, w, h, sigma) { return gaussBox(a, w, h, sigma, 0, 0, w - 1, h - 1); }
function pymod(a, b) { let m = a % b; if (m !== 0 && (m < 0) !== (b < 0)) m += b; return m; }
function nrm(nx, ny) { const r2 = clip(nx * nx + ny * ny, 0, 1); return [nx, ny, Math.sqrt(1 - r2)]; }

// ------------------------------------------------------------------ 3D affine math (row-major 3x4)
const I4 = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
function mmul(A, B) {
  const C = new Array(12);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) C[r * 4 + c] = A[r * 4] * B[c] + A[r * 4 + 1] * B[4 + c] + A[r * 4 + 2] * B[8 + c];
    C[r * 4 + 3] = A[r * 4] * B[3] + A[r * 4 + 1] * B[7] + A[r * 4 + 2] * B[11] + A[r * 4 + 3];
  }
  return C;
}
function minv(A) {
  const a = A[0], b = A[1], c = A[2], d = A[4], e = A[5], f = A[6], g = A[8], h = A[9], i = A[10];
  const A0 = e * i - f * h, B0 = -(d * i - f * g), C0 = d * h - e * g;
  const det = a * A0 + b * B0 + c * C0, k = 1 / det;
  const R = [A0 * k, -(b * i - c * h) * k, (b * f - c * e) * k, 0,
    B0 * k, (a * i - c * g) * k, -(a * f - c * d) * k, 0,
    C0 * k, -(a * h - b * g) * k, (a * e - b * d) * k, 0];
  for (let r = 0; r < 3; r++) R[r * 4 + 3] = -(R[r * 4] * A[3] + R[r * 4 + 1] * A[7] + R[r * 4 + 2] * A[11]);
  return R;
}
const mapp = (M, x, y, z) => [M[0] * x + M[1] * y + M[2] * z + M[3], M[4] * x + M[5] * y + M[6] * z + M[7], M[8] * x + M[9] * y + M[10] * z + M[11]];
const mdir = (M, x, y, z) => [M[0] * x + M[1] * y + M[2] * z, M[4] * x + M[5] * y + M[6] * z, M[8] * x + M[9] * y + M[10] * z];
const isI = M => M[0] === 1 && M[1] === 0 && M[2] === 0 && M[3] === 0 && M[4] === 0 && M[5] === 1 && M[6] === 0 && M[7] === 0 && M[8] === 0 && M[9] === 0 && M[10] === 1 && M[11] === 0;
const D2R = Math.PI / 180;
function rotX(a) { const c = Math.cos(a * D2R), s = Math.sin(a * D2R); return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]; }
function rotY(a) { const c = Math.cos(a * D2R), s = Math.sin(a * D2R); return [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0]; }
function rotZ(a) { const c = Math.cos(a * D2R), s = Math.sin(a * D2R); return [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]; }
const trans = (x, y, z) => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z];
function about(p, R) { return mmul(trans(p[0], p[1], p[2]), mmul(R, trans(-p[0], -p[1], -p[2]))); }
function scaleAbout(p, sx, sy, sz) { return about(p, [sx, 0, 0, 0, 0, sy, 0, 0, 0, 0, sz, 0]); }

// ------------------------------------------------------------------ the skeleton: 22 bones
// Axes: x to screen right, y down, z toward the viewer. Rest = the locked standing pose.
// "R" is her right (screen left when she faces you), s = -1; "L" is her left, s = +1.
const LM = BUILD.limb, HIPM = BUILD.hip, AX = 13.6 + (HIPM - 1) * 6;
const BONES = [
  // name, parent, rest pivot [x, y, z]
  ["root", null, [CX, 80, 0]],
  ["pelvis", "root", [CX, 80, 0]],
  ["spine", "pelvis", [CX, 72, -2]],
  ["chest", "spine", [CX, 58, -2]],
  ["neck", "chest", [CX, 38, -1]],
  ["head", "neck", [CX, 31, 0]],
];
for (const [S, s] of [["R", -1], ["L", 1]]) {
  BONES.push(["clav" + S, "chest", [CX + s * 3, 39, 0]],
    ["upperarm" + S, "clav" + S, [CX + s * 13.4, 45.0, 0]],
    ["forearm" + S, "upperarm" + S, [CX + s * (AX + 1.6), 64.0, 0]],
    ["hand" + S, "forearm" + S, [CX + s * (AX + 3.2), 82.0, 0]],
    ["thigh" + S, "pelvis", [CX + s * 7.6 * HIPM, 86.0, 0]],
    ["shin" + S, "thigh" + S, [CX + s * 5.4, 113.0, 0]],
    ["foot" + S, "shin" + S, [CX + s * 4.4, 146.0, 0]],
    ["toes" + S, "foot" + S, [CX + s * 4.9, 151.0, 4.5]]);
}
const BONE = {}; BONES.forEach(b => { BONE[b[0]] = { name: b[0], parent: b[1], pivot: b[2] }; });

// Joint limits (degrees). Hard = adult range of motion (WikEM table, Luttgens and Hamilton 1997);
// natural = 85% of it, for everyday moves. flex: + = forward/bend, abd: + = out to her side
// (or tilt to her left for the spine/neck/head), twist: + = turn to her left / inward.
const LIMITS = {
  root: null, pelvis: { flex: [-20, 30], abd: [-15, 15], twist: [-30, 30] },
  spine: { flex: [-12.5, 25], abd: [-12.5, 12.5], twist: [-15, 15] },
  chest: { flex: [-12.5, 25], abd: [-12.5, 12.5], twist: [-15, 15] },
  neck: { flex: [-37.5, 30], abd: [-22.5, 22.5], twist: [-40, 40] },
  head: { flex: [-37.5, 30], abd: [-22.5, 22.5], twist: [-40, 40] },
  clav: { flex: [-15, 15], abd: [-5, 20], twist: [0, 0] },
  upperarm: { flex: [-50, 180], abd: [-50, 180], twist: [-90, 90] },
  forearm: { flex: [0, 140], abd: [0, 0], twist: [-80, 80] },
  hand: { flex: [-60, 60], abd: [-20, 30], twist: [0, 0] },
  thigh: { flex: [-30, 100], abd: [-20, 40], twist: [-40, 50] },
  shin: { flex: [0, 150], abd: [0, 0], twist: [0, 0] },
  foot: { flex: [-20, 30], abd: [-10, 10], twist: [0, 0] },
  toes: { flex: [0, 70], abd: [0, 0], twist: [0, 0] },
};
const NATURAL = 0.85;
const baseName = n => n.replace(/[RL]$/, "");
const sideOf = n => /R$/.test(n) ? -1 : /L$/.test(n) ? 1 : 0;

function clampPose(pose, mode) {
  const k = mode === "natural" ? NATURAL : 1, out = { root: Object.assign({}, pose.root || {}), bones: {} }, hits = [];
  const B = pose.bones || {};
  for (const name in B) {
    const L = LIMITS[baseName(name)], a = Object.assign({}, B[name]);
    if (L) for (const key of ["flex", "abd", "twist"]) {
      if (a[key] === undefined) continue;
      let [lo, hi] = L[key];
      if (baseName(name) === "thigh" && key === "flex") {        // more hip flexion with the knee bent
        const kn = (B["shin" + name.slice(-1)] || {}).flex || 0; if (kn > 45) hi = 125;
      }
      const v = clip(a[key], lo * k, hi * k);
      if (v !== a[key]) hits.push(name + "." + key);
      a[key] = v;
    }
    out.bones[name] = a;
  }
  return { pose: out, hits };
}

function localRot(name, a) {
  const b = baseName(name), s = sideOf(name), f = a.flex || 0, ab = a.abd || 0, tw = a.twist || 0;
  if (!f && !ab && !tw) return null;
  switch (b) {
    case "pelvis": case "spine": case "chest": case "neck": case "head":
      // forward bend tips the top toward the viewer (Rx -), tilt to her left (screen right when facing)
      return mmul(rotX(-f), mmul(rotZ(-ab), rotY(-tw)));
    case "clav": return mmul(rotZ(s * ab), rotY(-s * f));                          // shrug up / reach forward
    case "upperarm": return mmul(rotX(f), mmul(rotZ(-s * ab), rotY(-s * tw)));
    case "forearm": return mmul(rotX(f), rotY(-s * tw));
    case "hand": return mmul(rotX(f), rotZ(-s * ab));
    case "thigh": return mmul(rotX(f), mmul(rotZ(-s * ab), rotY(-s * tw)));
    case "shin": return rotX(-f);
    case "foot": return mmul(rotX(f), rotZ(-s * ab));
    case "toes": return rotX(f);
  }
  return null;
}

// forward kinematics: world matrix per bone
function fk(pose) {
  const P = pose || {}, B = P.bones || {}, r = P.root || {};
  const M = {};
  for (const [name, parent, pv] of BONES) {
    let L;
    if (name === "root") {
      L = trans(r.x || 0, r.y || 0, r.z || 0);
      if (r.yaw || r.pitch || r.roll) L = mmul(L, about(pv, mmul(rotY(r.yaw || 0), mmul(rotX(r.pitch || 0), rotZ(r.roll || 0)))));
    } else {
      const R = B[name] ? localRot(name, B[name]) : null;
      L = R ? about(pv, R) : I4();
    }
    M[name] = parent ? (isI(L) ? M[parent] : mmul(M[parent], L)) : L;
  }
  // hip helpers: the top of each thigh turns half as far as the thigh, so the leg flows out of her hips
  // (and the briefs' leg openings ease round) instead of swinging as a separate piece
  for (const S of ["R", "L"]) {
    const a = B["thigh" + S], R = a ? localRot("thigh" + S, { flex: (a.flex || 0) * HIP_SHARE, abd: (a.abd || 0) * HIP_SHARE, twist: (a.twist || 0) * HIP_SHARE }) : null;
    M["hip" + S] = R ? mmul(M.pelvis, about(BONE["thigh" + S].pivot, R)) : M.pelvis;
    // knee helper: half the knee bend; the end of the thigh and the top of the calf ride it, so the
    // knee bends smoothly instead of the thigh ending in a ledge over the shin
    const kf = B["shin" + S] ? (B["shin" + S].flex || 0) : 0, KR = kf ? localRot("shin" + S, { flex: kf * KNEE_SHARE }) : null;
    M["knee" + S] = KR ? mmul(M["thigh" + S], about(BONE["shin" + S].pivot, KR)) : M["thigh" + S];
  }
  return M;
}
const HIP_SHARE = 0.6, HIP_CUT = 95, KNEE_SHARE = 0.5, KNEE_CUT = 107, CALF_CUT = 118;

// ------------------------------------------------------------------ the forms (ported from june_front.build)
// Each form is a height-field slab in its own rest coordinates: ev(x, y) -> null outside,
// else [zb, zf] (back and front surface z); nrm(x, y) -> the locked 2D normal (front side).
// A form's world placement = bone matrix * extra (physics) matrix; at rest both are identity,
// so every pixel's coverage, normal and owner equal june_front.py's.
// ray helpers: local point P(s) = A + s*B; each returns [sFrontmost, lx, ly, lz] or null
function quadMax(a, b, c, lo, hi) {        // largest s in [lo, hi] with a s^2 + b s + c < 0 (a > 0)
  if (!(a > 1e-12)) return null;
  const D = b * b - 4 * a * c; if (D <= 0) return null;
  const q = Math.sqrt(D), s1 = (-b - q) / (2 * a), s2 = (-b + q) / (2 * a);
  const top = Math.min(s2, hi);
  return top > Math.max(s1, lo) ? top - 1e-7 : null;
}
function Ell(cx, cy, rx, ry, flat, zc, rz) {
  return {
    ray(A, B) {
      const ux = (A[0] - cx) / rx, uy = (A[1] - cy) / ry, uz = (A[2] - zc) / rz, bx = B[0] / rx, by = B[1] / ry, bz = B[2] / rz;
      const s = quadMax(bx * bx + by * by + bz * bz, 2 * (ux * bx + uy * by + uz * bz), ux * ux + uy * uy + uz * uz - 1, -Infinity, Infinity);
      return s === null ? null : [s, A[0] + s * B[0], A[1] + s * B[1], A[2] + s * B[2]];
    },
    ev(x, y) { const u = (x - cx) / rx, v = (y - cy) / ry, q = u * u + v * v; if (!(q < 1)) return null; const d = rz * Math.sqrt(1 - q); return [zc - d, zc + d]; },
    in2(x, y) { const u = (x - cx) / rx, v = (y - cy) / ry; return u * u + v * v < 1; },
    nrm(x, y) { const u = (x - cx) / rx, v = (y - cy) / ry; return nrm(u, v * flat); },
    box: [cx - rx, cy - ry, zc - rz, cx + rx, cy + ry, zc + rz], zc,
  };
}
function Cap(ax, ay, bx, by, ra, rb, zc, kz) {
  const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy, R = Math.max(ra, rb);
  function geo(x, y) {
    const t = clip(((x - ax) * dx + (y - ay) * dy) / L2, 0, 1), r = ra + (rb - ra) * t;
    return [x - (ax + t * dx), y - (ay + t * dy), r];
  }
  function ray(A, B) {
    // t(s) = t0 + t1 s; interior region 0 < t < 1, end caps as spheres (squashed by kz)
    const t0 = ((A[0] - ax) * dx + (A[1] - ay) * dy) / L2, t1 = (B[0] * dx + B[1] * dy) / L2;
    let best = null;
    const consider = s => { if (s !== null && (best === null || s > best)) best = s; };
    let lo = -Infinity, hi = Infinity;                       // s range where 0 <= t <= 1
    if (Math.abs(t1) < 1e-12) { if (t0 < 0 || t0 > 1) { lo = 1; hi = 0; } }
    else { let a = -t0 / t1, b = (1 - t0) / t1; if (a > b) { const q = a; a = b; b = q; } lo = a; hi = b; }
    if (lo < hi) {
      // p = P - (a + t d): px = A0 - ax - t0 dx + s (B0 - t1 dx) ...
      const p0x = A[0] - ax - t0 * dx, p1x = B[0] - t1 * dx, p0y = A[1] - ay - t0 * dy, p1y = B[1] - t1 * dy;
      const p0z = (A[2] - zc) / kz, p1z = B[2] / kz, r0 = ra + (rb - ra) * t0, r1 = (rb - ra) * t1;
      consider(quadMax(p1x * p1x + p1y * p1y + p1z * p1z - r1 * r1, 2 * (p0x * p1x + p0y * p1y + p0z * p1z - r0 * r1), p0x * p0x + p0y * p0y + p0z * p0z - r0 * r0, lo, hi));
    }
    for (const [cx, cy, r, side] of [[ax, ay, ra, 0], [bx, by, rb, 1]]) {
      // the cap counts only where t is clamped to its end
      let clo = -Infinity, chi = Infinity;
      if (Math.abs(t1) < 1e-12) { if (side === 0 ? t0 > 0 : t0 < 1) continue; }
      else if (side === 0) { const sb = -t0 / t1; if (t1 > 0) chi = sb; else clo = sb; }
      else { const sb = (1 - t0) / t1; if (t1 > 0) clo = sb; else chi = sb; }
      const ux = A[0] - cx, uy = A[1] - cy, uz = (A[2] - zc) / kz, bz = B[2] / kz;
      consider(quadMax(B[0] * B[0] + B[1] * B[1] + bz * bz, 2 * (ux * B[0] + uy * B[1] + uz * bz), ux * ux + uy * uy + uz * uz - r * r, clo, chi));
    }
    return best === null ? null : [best, A[0] + best * B[0], A[1] + best * B[1], A[2] + best * B[2]];
  }
  return {
    ray,
    ev(x, y) { const [px, py, r] = geo(x, y), q = px * px + py * py; if (!(q < r * r)) return null; const d = kz * Math.sqrt(r * r - q); return [zc - d, zc + d]; },
    in2(x, y) { const [px, py, r] = geo(x, y); return px * px + py * py < r * r; },
    nrm(x, y) { const [px, py, r] = geo(x, y); return nrm(px / r, py / r * 0.5); },
    box: [Math.min(ax, bx) - R, Math.min(ay, by) - R, zc - R * kz, Math.max(ax, bx) + R, Math.max(ay, by) + R, zc + R * kz], zc,
  };
}
function Union(parts, fallback) {        // forms.union: first part wins the normal, z = the outermost surface
  const box = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  for (const p of parts) for (let i = 0; i < 3; i++) { box[i] = Math.min(box[i], p.box[i]); box[i + 3] = Math.max(box[i + 3], p.box[i + 3]); }
  const allRay = parts.every(p => p.ray);
  return {
    ray: allRay ? (A, B) => { let best = null; for (const p of parts) { const r = p.ray(A, B); if (r && (!best || r[0] > best[0])) best = r; } return best; } : undefined,
    evm(x, y) { let zb = Infinity, zf = -Infinity; for (const p of parts) { const e = (p.evm || p.ev)(x, y); if (e) { if (e[0] < zb) zb = e[0]; if (e[1] > zf) zf = e[1]; } } return zf > -Infinity ? [zb, zf] : null; },
    ev(x, y) { let zb = Infinity, zf = -Infinity; for (const p of parts) { const e = p.ev(x, y); if (e) { if (e[0] < zb) zb = e[0]; if (e[1] > zf) zf = e[1]; } } return zf > -Infinity ? [zb, zf] : null; },
    in2(x, y) { for (const p of parts) if (p.in2(x, y)) return true; return false; },
    nrm(x, y) { for (const p of parts) if (p.in2(x, y)) return p.nrm(x, y); return (fallback || parts[0]).nrm(x, y); },
    box, zc: parts[0].zc,
  };
}
function Clip(f, test, ylo, yhi) {
  const box = f.box.slice(); if (ylo !== undefined) { box[1] = Math.max(box[1], ylo); box[4] = Math.min(box[4], yhi); }
  return { evm: f.evm ? (x, y) => test(x, y) ? f.evm(x, y) : null : undefined, ray: f.ray ? (A, B) => { const r = f.ray(A, B); return r && test(r[1], r[2]) ? r : (r ? undefined : null); } : undefined, ev: (x, y) => test(x, y) ? f.ev(x, y) : null, in2: (x, y) => test(x, y) && f.in2(x, y), nrm: f.nrm, box, zc: f.zc };
}
function Off(f, ox, oy) {                // form drawn shifted by (ox, oy): coordinates are the shape's own (like T=translate)
  return { ray: f.ray ? (A, B) => { const r = f.ray([A[0] - ox, A[1] - oy, A[2]], B); return r && [r[0], r[1] + ox, r[2] + oy, r[3]]; } : undefined,
    ev: (x, y) => f.ev(x - ox, y - oy), in2: (x, y) => f.in2(x - ox, y - oy), nrm: (x, y) => f.nrm(x - ox, y - oy),
    box: [f.box[0] + ox, f.box[1] + oy, f.box[2], f.box[3] + ox, f.box[4] + oy, f.box[5]], zc: f.zc, off: [ox, oy] };
}

// torso: half-width table w(y) with an elliptical cross-section of depth d(y)
function Slices(cx, table, depthTable, top, bottom) {
  const ys = table.map(p => p[0]), ws = table.map(p => p[1]);
  const dys = depthTable.map(p => p[0]), dks = depthTable.map(p => p[1]);
  const grid = [], g = [];
  for (let i = 0; i < H * 4; i++) { grid.push(i * 0.25); g.push(interp(i * 0.25, ys, ws, 0, 0)); }
  const slope = g.map((v, i) => i === 0 ? (g[1] - g[0]) / 0.25 : i === g.length - 1 ? (g[i] - g[i - 1]) / 0.25 : (g[i + 1] - g[i - 1]) / (2 * 0.25));
  const wmax = Math.max(...ws);
  function inside(x, y) {
    const w = interp(y, ys, ws, 0, 0), u = (x - cx) / Math.max(w, 1e-3);
    let ins = Math.abs(u) < 1 && w > 0;
    if (ins && top) ins = y > top(x);
    if (ins && bottom) ins = y < bottom(x);
    return ins ? [w, u] : null;
  }
  // marching uses lookup tables (1/8 px) instead of exact interpolation: only ever used off the rest pose
  const LUT_N = H * 8, Lw = new Float64Array(LUT_N), Ld = new Float64Array(LUT_N);
  for (let i = 0; i < LUT_N; i++) { Lw[i] = interp(i / 8, ys, ws, 0, 0); Ld[i] = interp(i / 8, dys, dks); }
  function evm(x, y) {
    if (!(y >= 0 && y < H - 1)) return null;
    const f = y * 8, i = f | 0, t = f - i, wv = Lw[i] + (Lw[i + 1] - Lw[i]) * t;
    if (!(wv > 0)) return null;
    const u = (x - cx) / wv; if (!(Math.abs(u) < 1)) return null;
    if (top && !(y > top(x))) return null; if (bottom && !(y < bottom(x))) return null;
    const d = (Ld[i] + (Ld[i + 1] - Ld[i]) * t) * wv * Math.sqrt(1 - u * u); return [-d, d];
  }
  return {
    evm,
    ev(x, y) { const r = inside(x, y); if (!r) return null; const d = interp(y, dys, dks) * r[0] * Math.sqrt(1 - r[1] * r[1]); return [-d, d]; },
    in2: (x, y) => !!inside(x, y),
    nrm(x, y) {
      const w = interp(y, ys, ws, 0, 0), sl = interp(y, grid, slope), u = (x - cx) / Math.max(w, 1e-3);
      const nz = Math.sqrt(clip(1 - u * u, 0, 1)), ny = -sl * 0.6 * Math.abs(u);
      return [u, ny, nz];
    },
    box: [cx - wmax, ys[0], -wmax, cx + wmax, ys[ys.length - 1] + 3, wmax], zc: 0,
  };
}

// hair forms (june_front._hair_back, _side_locks, _rolls, _fringe), swept hair
function HairBack() {
  return {
    in2(x, y) {
      const dx = x - CX, u = dx / 13.6, v = (y - 20.0) / 14.5;
      const dome = (u * u + v * v < 1) && (y < 22);
      const hw = 13.6 + 1.4 * clip((y - 26) / 10, 0, 1) + 0 * clip((y - 22) / 8, 0, 1);
      const body = (Math.abs(dx) < hw) && (y >= 20) && (y < 40.0 - 2.5 * Math.pow(Math.abs(dx) / hw, 4));   // (exact numpy ** 4 kept)
      return dome || body;
    },
    ev(x, y) {
      if (!this.in2(x, y)) return null;
      const dx = x - CX, uu = dx / 15.0, vv = (y - 22) / 18.0, q = Math.max(0, 1 - uu * uu - vv * vv * 0.5);
      return [-4 - 11 * Math.sqrt(q), -4 + 6 * Math.sqrt(q)];          // a deep mass behind the head and neck
    },
    nrm(x, y) {
      const dx = x - CX, uu = dx / 15.0, vv = (y - 22) / 18.0;
      return [uu, vv * 0.6, Math.sqrt(clip(1 - uu * uu * 0.85 - vv * vv * 0.4, 0.05, 1))];
    },
    box: [CX - 15.1, 5, -15.5, CX + 15.1, 40.5, 2.5], zc: -4,
  };
}
let LOCK_FACE = null;
function Locks(side) {
  if (!LOCK_FACE) LOCK_FACE = Face();                    // one side of _side_locks (the two sides never touch)
  return {
    in2(x, y) {
      if (side < 0 ? !(x < CX) : !(x >= CX)) return false;
      const dx = Math.abs(x - CX), inner = 9.2 + 0.9 * clip((y - 22) / 10, 0, 1), outer = 13.8 + 1.6 * clip((y - 24) / 12, 0, 1);
      return (dx > inner) && (dx < outer) && (y > 14) && (y < 37.5);
    },
    ev(x, y) {
      if (!this.in2(x, y)) return null;
      // hangs beside her cheek: right at the face edge it lies just on the skin, then rounds off outward,
      // so when she turns her head the near cheek shows instead of being covered by hair
      const dx = Math.abs(x - CX), t = clip((dx - 9.2) / 6, 0, 1), fz = LOCK_FACE.ev(x, y);
      const zf = Math.max(fz ? fz[1] + 0.4 : -9, 3.4 - 2.4 * t * t);
      return [zf - 9, zf];
    },
    nrm(x, y) {
      const dx = Math.abs(x - CX), inner = 9.2 + 0.9 * clip((y - 22) / 10, 0, 1), outer = 13.8 + 1.6 * clip((y - 24) / 12, 0, 1);
      const sg = Math.sign(x - CX), u = (dx - (inner + outer) / 2) / ((outer - inner) / 2) * sg;
      return [sg * 0.6, 0, Math.sqrt(clip(1 - 0.6 * u * u, 0.05, 1))];
    },
    box: side < 0 ? [CX - 15.4, 14, -9, CX, 37.5, 6.5] : [CX, 14, -9, CX + 15.4, 37.5, 6.5], zc: 2,
  };
}
function Fringe() {
  return {
    in2(x, y) {
      const dx = x - CX, u = dx / 13.4, v = (y - 19.5) / 13.4;
      const cap = u * u + v * v < 1.0;
      let line = 11.2 + 0.20 * (dx + 10) + 1.2 * Math.sin((dx + 10) / 20 * Math.PI);
      if (dx < -6.5) line = 18.0;
      return cap && (y < line) && (y > 4);
    },
    ev(x, y) {
      if (!this.in2(x, y)) return null;
      const dx = x - CX, u = dx / 13.4, v = (y - 19.5) / 13.4, d = Math.sqrt(Math.max(0, 1 - u * u - v * v));
      return [-1 - 12 * d, 1.2 + 11.6 * d];                            // a shell over the skull, a little proud of the face
    },
    nrm(x, y) {
      const dx = x - CX, u = dx / 13.4, v = (y - 19.5) / 13.4;
      return [u, v, Math.sqrt(clip(1 - u * u - v * v, 0.05, 1))];
    },
    box: [CX - 13.4, 4, -13, CX + 13.4, 32.9, 12.8], zc: 0,
  };
}
function Face() {
  return {
    in2(x, y) {
      const dy = y - FACE_CY, rx = FACE_RX * (1 - 0.20 * Math.pow(clip((y - 22.5) / 8.0, 0, 1), 2));
      const u = (x - CX) / rx, v = dy / (dy > 0 ? 10.4 : 11.0);
      return u * u + v * v < 1;
    },
    ev(x, y) {
      const dy = y - FACE_CY, rx = FACE_RX * (1 - 0.20 * Math.pow(clip((y - 22.5) / 8.0, 0, 1), 2));
      const u = (x - CX) / rx, v = dy / (dy > 0 ? 10.4 : 11.0), q = u * u + v * v;
      if (!(q < 1)) return null;
      const d = Math.sqrt(1 - q);
      return [0.5 - 10.5 * d, 0.5 + 9.5 * d];
    },
    nrm(x, y) {
      const dy = y - FACE_CY, rx = FACE_RX * (1 - 0.20 * Math.pow(clip((y - 22.5) / 8.0, 0, 1), 2));
      const u = (x - CX) / rx, v = dy / (dy > 0 ? 10.4 : 11.0);
      return [u, v, Math.sqrt(clip(1 - u * u - v * v, 0, 1))];
    },
    box: [CX - FACE_RX, FACE_CY - 11, -10, CX + FACE_RX, FACE_CY + 10.4, 10], zc: 0.5,
  };
}
// her seat (june_back SEAT "B", the locked pick): two round cheeks behind the pelvis; hidden from the front
let SEATK = 1.0;
let SEAT_BULGE = 4.9, SEAT_POW = 0.8, SEAT_BLEND = 0.45;
function Cheek(s, T) {
  const ox = 6.6, cy = 84.3, rx = 7.9, ryt = 10.0, ryb = 8.6, e = 2.2, cx = CX + s * ox;
  const uv = (x, y) => [(x - cx) / rx, y > cy ? (y - cy) / ryb : (y - cy) / ryt];
  const tev = T.evm || T.ev;
  // her hip's own back surface under the cheek: the cheek grows out of it, so there is no step at its rim
  const back = (x, y) => { const r = tev(x, Math.min(y, 92.3)); return r ? r[0] : -4; };
  const sm = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
  return {
    in2(x, y) { const [u, v] = uv(x, y); return (Math.pow(Math.abs(u), e) + Math.pow(Math.abs(v), e) < 1) && (y > 74) && (s * (x - CX) > 0); },
    ev(x, y) {
      if (!this.in2(x, y)) return null;
      const [u, v] = uv(x, y), q = Math.max(0, 1 - Math.pow(Math.abs(u), e) - Math.pow(Math.abs(v), e));
      const tb = back(x, y);
      return [tb - SEAT_BULGE * Math.pow(q, SEAT_POW), tb * 0.4];
    },
    nrm(x, y) {
      const [u, v] = uv(x, y), nx = u * SEATK * 0.66, ny = v > 0 ? v * SEATK * 0.66 : v * 0.30;
      const c = [nx, ny, Math.sqrt(clip(1 - nx * nx - ny * ny, 0.04, 1))];
      if (!(SEAT_BLEND > 0) || v > 0.4 || !T.in2(x, Math.min(y, 92.3))) return c;
      // near the top and outer rim the cheek's light turns into the hip's light (soft, not a drawn edge)
      const q = Math.max(0, 1 - Math.pow(Math.abs(u), e) - Math.pow(Math.abs(v), e)), k = sm(q / SEAT_BLEND) + (1 - sm(q / SEAT_BLEND)) * sm((v - 0.15) / 0.25);
      const t = T.nrm(x, Math.min(y, 92.3)), a = t[0] + (c[0] - t[0]) * k, b = t[1] + (c[1] - t[1]) * k;
      return [a, b, Math.sqrt(clip(1 - a * a - b * b, 0.04, 1))];
    },
    box: [cx - rx, 74, -16, cx + rx, cy + ryb, -2], zc: -9, back: true,
  };
}

// body depth (half thickness as a fraction of half width) down the torso
const TORSO_DEPTH = [[36, 0.55], [42, 0.62], [52, 0.62], [60, 0.66], [66, 0.68], [72, 0.62], [80, 0.56], [93, 0.56]];

function buildForms() {
  const B = BUILD, lm = B.limb, hip = B.hip, wa = B.waist, bu = B.bust;
  const F = [];
  const add = (name, mat, bone, shape, extra) => F.push(Object.assign({ name, mat, bone, shape, prio: F.length }, extra || {}));
  add("hair_back", "hair", "head", Off(HairBack(), 0, HY), { soft: "hairBack" });
  // the row of rolled curls across her nape (june_back hair 1A): only seen from behind
  for (const [ox, oy, rx, ry, zc] of [[0.0, 38.6, 3.6, 3.2, -9.6], [-6.4, 38.4, 3.7, 3.3, -9.6], [6.4, 38.4, 3.7, 3.3, -9.6],
    [-12.8, 38.0, 4.8, 4.4, -7.2], [12.8, 38.0, 4.8, 4.4, -7.2], [-16.4, 35.0, 3.0, 3.4, -4.6], [16.4, 35.0, 3.0, 3.4, -4.6]])
    add("rolls", "hair", "head", Off(Ell(CX + ox, oy, rx, ry, 1.0, zc, Math.min(rx, ry)), 0, HY), { nape: true });
  for (const s of [-1, 1]) {
    const S = s < 0 ? "R" : "L";
    const calf = Union([
      Cap(CX + s * 5.4, 112.5, CX + s * 5.5, 123.5, 4.5 * lm, 4.5 * lm, 0, 1),
      Cap(CX + s * 5.5, 123.5, CX + s * 4.4, 146, 4.5 * lm, 2.3, 0, 1)]);
    add("calf" + s, "skin", "knee" + S, Clip(calf, (x, y) => y < CALF_CUT + 2, calf.box[1], CALF_CUT + 2), { kneeTop: true });
    add("calf" + s, "skin", "shin" + S, Clip(calf, (x, y) => y >= CALF_CUT - 2, CALF_CUT - 2, calf.box[4]));
    add("foot" + s, "skin", "foot" + S, Ell(CX + s * 4.9, 150.2, 3.3, 3.0, 1.0, 2.5, 4.6));
    const tcap = Cap(CX + s * 7.6 * B.hip, 86, CX + s * 5.4, 113.5, 8.4 * B.hip, 4.4 * lm, 0, 0.9);
    // the thigh rides two bones like the torso: its top on the hip helper, the rest on the thigh (bands overlap)
    add("thigh" + s, "skin", "hip" + S, Clip(tcap, (x, y) => y < HIP_CUT + 3, tcap.box[1], HIP_CUT + 3), { soft: "thigh" + s, hipTop: true });
    add("thigh" + s, "skin", "thigh" + S, Clip(tcap, (x, y) => y >= HIP_CUT - 3 && y < KNEE_CUT + 2, HIP_CUT - 3, KNEE_CUT + 2), { soft: "thigh" + s });
    add("thigh" + s, "skin", "knee" + S, Clip(tcap, (x, y) => y >= KNEE_CUT - 2, KNEE_CUT - 2, tcap.box[4]), { soft: "thigh" + s, kneeEnd: true });
  }
  const table = [[36.5, 4.6], [38.5, 8.6], [40.5, 11.6], [42.5, 13.0], [46, 13.5], [51, 13.2 * Math.pow(bu, 0.3)],
    [56, 12.2], [60, 11.2 * wa], [64, 10.8 * wa], [68, 11.6 * wa], [72, 13.4 * hip],
    [76, 15.0 * hip], [80, 16.0 * hip], [84, 16.2 * hip], [88, 15.4 * hip], [92, 13.0 * hip]];
  const top = x => { const d = Math.abs(x - CX); return 36.5 + 0.055 * Math.pow(Math.max(0, d - 3.5), 2); };
  const bottom = x => { const d = Math.abs(x - CX); return 92.5 + Math.max(0, 2.0 - 0.9 * d); };
  const delts = [-1, 1].map(s => Ell(CX + s * 12.6, 43.0, 4.2 * lm, 4.8, 1.0, -0.5, 4.4));
  const slab = Slices(CX, table, TORSO_DEPTH, top, bottom), torso = Union([slab].concat(delts));
  // the torso rides three bones; the bands overlap by 3 px so a bend never opens a gap
  add("torso", "skin", "chest", Clip(torso, (x, y) => y < 61, 30, 61), { seg: "chest" });
  add("torso", "skin", "spine", Clip(torso, (x, y) => y >= 55 && y < 75, 55, 75), { seg: "spine", soft: "belly" });
  add("torso", "skin", "pelvis", Clip(torso, (x, y) => y >= 69, 69, 96), { seg: "pelvis" });
  for (const s of [-1, 1]) add("seat" + s, "skin", "pelvis", Cheek(s, slab), { soft: "rear" + s, back: true });
  add("neck", "skin", "neck", Clip(Cap(CX, 27 + HY, CX, 38, 3.7, 3.9, -0.6, 1), (x, y) => y > 27 + HY));
  for (const s of [-1, 1]) {
    const S = s < 0 ? "R" : "L", ax = 13.6 + (hip - 1) * 6;
    add("upperarm" + s, "skin", "upperarm" + S, Clip(Cap(CX + s * 13.4, 45, CX + s * (ax + 1.6), 64, 3.9 * lm, 3.0 * lm, 0, 1), (x, y) => y > 43));
    add("forearm" + s, "skin", "forearm" + S, Cap(CX + s * (ax + 1.6), 64, CX + s * (ax + 3.2), 82, 3.0 * lm, 2.2, 1, 1));
    add("hand" + s, "skin", "hand" + S, Ell(CX + s * (ax + 3.5), 86.0, 2.5, 3.9, 1.0, 1, 2.2));
  }
  for (const s of [-1, 1]) add("breast" + s, "skin", "chest", Ell(CX + s * 6.0 * Math.pow(bu, 0.5), 51.5, 6.3 * bu, 5.9 * bu, 1.3, 7.2, 5.4), { soft: "bust" + s });
  add("face", "skin", "head", Off(Face(), 0, HY), { soft: "face" });
  for (const s of [-1, 1]) add("locks", "hair", "head", Off(Locks(s), 0, HY), { soft: "lock" + s });
  for (const s of [-1, 1]) {
    const sp = [[12.8, 38.0, 4.8, 4.4], [8.6, 39.5, 3.6, 3.2], [16.4, 35.0, 3.0, 3.4]];
    // (the locked union of both sides falls back to the first left curl's normal; kept so edge pixels match)
    add("rolls", "hair", "head", Off(Union(sp.map(([ox, oy, rx, ry]) => Ell(CX + s * ox, oy, rx, ry, 1.0, 3.6, Math.min(rx, ry))),
      Ell(CX - 12.8, 38.0, 4.8, 4.4, 1.0, 3.6, 4.4)), 0, HY), { soft: "roll" + s });
  }
  add("fringe", "hair", "head", Off(Fringe(), 0, HY), { soft: "fringe" });
  return F;
}
const FORMS = buildForms();
// phase 8 round 2: her hair gathered up off her shoulders (the kneel / hair-tie lead-up, approved tie_A):
// the shoulder curls and the nape row go, the side locks stop at her jaw, the back hair stops above her
// collar, and the gathered hair sits in a soft knot at the back of her head. opts.hair = "up".
const HAIR_UP = (() => {
  const keepOff = (sh, test, y0, y1) => { const c = Clip(sh, test, y0, y1); c.off = sh.off; return c; };
  const sub = {};
  for (const f of FORMS) {
    if (f.name === "hair_back") sub[f.prio] = Object.assign({}, f, { shape: keepOff(f.shape, (x, y) => y < 28 + HY, f.shape.box[1], 28 + HY) });
    else if (f.name === "locks") sub[f.prio] = Object.assign({}, f, { shape: keepOff(f.shape, (x, y) => y < 27 + HY - 1.2 * clip((Math.abs(x - CX) - 10) / 4, 0, 1), f.shape.box[1], 27 + HY) });
    else if (f.name === "rolls") sub[f.prio] = null;
  }
  const hb = FORMS.find(f => f.name === "hair_back");
  const bun = { name: "hair_back", mat: "hair", bone: "head", prio: hb.prio, shape: Off(Ell(CX, 17, 6.4, 5.8, 1.0, -15.5, 4.8), 0, HY), bun: true };
  return { sub, bun, after: hb.prio };
})();
const NIP = [-1, 1].map(s => ({ s, x: CX + s * 6.0 * Math.pow(BUILD.bust, 0.5), y: 52.4 }));   // bust apex (rest, local)

// depth slack: a later (painter-order) form keeps the pixel unless it is clearly behind
const SLACK = 2.0;
const SLACK_PAIR = { "neck>torso": 8, "breast>torso": 4, "upperarm>torso": 4, "forearm>torso": 5, "hand>torso": 5, "rolls>breast": 4, "thigh>calf": 6, "hand>thigh": 4, "thigh>torso": 6, "torso>thigh": 6, "calf>thigh": 4, "foot>calf": 4, "torso>delt": 3, "rolls>torso": 4 };

// ------------------------------------------------------------------ underwear (always painted)
const BU = BUILD.bust, BX = 6.0 * Math.pow(BU, 0.5), CRX = 6.3 * BU, CRY = 5.9 * BU;
function strap(x, y) {
  const sx = CX + (x > CX ? 1 : -1) * (BX + 2.4 + (45.5 - y) * 0.14);
  return Math.abs(x - sx) < 1.0 && 37.0 < y && y < 51.0;
}
function cupTest(x, y) {
  if (strap(x, y)) return true;
  const s = x > CX ? 1 : -1, u = (x - (CX + s * BX)) / CRX, v = (y - 51.5) / CRY;
  return v > -0.42 - 0.18 * (s * u);
}
// (phase 5 round 2 test, "reshaped lap") Seen from the front, a seated woman's thighs come toward you: their tops run
// up into a crease at her hips, and the crotch sits back between them in shadow. Her rig has one flat torso panel
// with separate thigh tubes in front, so when a thigh is raised (SEATED, 0..1, right = screen left):
//  - the briefs' leg opening follows the crease: a band across her hips, then a V down between her thighs (sitLine)
//  - the torso below that line is lit as the top of the thigh (its normal turns toward the thigh's own front)
//  - the V sits a tone darker (set back), and the thigh tops get an outline where they pass in front of the briefs
let SEATED = [0, 0], SIT_LEGS = true, FRONTV = true; const STRIP_KEEP = 0.25, LIFT_HOLE = 2.0, FOLD_ROWS = 4, STUB_ROWS = 6; let LEG_ASYM = 0, CROSS = 0;   // CROSS: screen side of the raised (crossing) thigh
const lapK = x => SIT_LEGS ? SEATED[x < CX ? 0 : 1] : 0;
// (person 14 Dec, green line) high at her hip bones, curving in and down, then a narrow strip down between her thighs
const SIT_STRIP = 2.5, SIT_HIP = [12.5, 76.0], SIT_LOW = 86.0, SIT_POW = 1.3;        // (person 14 Dec picked "Lower")
const sitLine = d => d <= SIT_STRIP ? 97.0 : SIT_LOW - (SIT_LOW - SIT_HIP[1]) * Math.pow(Math.min(1.3, (d - SIT_STRIP) / (SIT_HIP[0] - SIT_STRIP)), SIT_POW);
const legLine = x => { const d = Math.max(0.0, Math.abs(x - CX) - 2.0), rest = 95.0 - 0.62 * d;
  const k = lapK(x); if (!k) return rest;
  return rest + (Math.min(rest, sitLine(Math.abs(x - CX))) - rest) * k; };
// seated, facing you: the V darkened, lone lap highlights settled, thigh tops outlined over the briefs
// (shared by her cottons and the lingerie sets: R = the underwear's ramp)
function lapFinish(cv, img, BASE, n, w, R) {
  if (!(SIT_LEGS && (SEATED[0] > 0.3 || SEATED[1] > 0.3))) return;
  const sk = RAMPS.skin;
    const snap2 = img.slice(), wd = w, isU = c => !!c && R.indexOf(c) >= 0;
    for (let i = 0; i < n; i++) {
      const b = BASE[i]; if ((b !== "torso" && b !== "thigh") || (b === "torso" && cv.side[i] <= 0)) continue;     // (a raised thigh's inner side can face away)
      const x = cv.lx[i], y = cv.ly[i], k = lapK(x); if (k < 0.3) continue;
      const c = snap2[i];
      // the V between her thighs is set back: a tone darker
      if (isU(c) && b === "torso" && y > 84 && Math.abs(x - CX) < SIT_STRIP + 1) img[i] = R[Math.max(1, R.indexOf(c) - 1)];
      // a lone highlight on the relit lap (brighter than every neighbour) settles to its brightest neighbour
      if (b === "torso" && y > 78) { const t = sk.indexOf(c); if (t >= 0) { let mx = -1;
        for (const j of [i - 1, i + 1, i - wd, i + wd]) { const q = sk.indexOf(snap2[j]); if (q < 0) { mx = 99; break; } mx = Math.max(mx, q); }
        if (mx >= 0 && t > mx) img[i] = sk[mx]; } }
      // her thigh tops pass in front of the briefs: their edge gets an outline
      if (sk.indexOf(c) >= 0 && y > 76 && (isU(snap2[i - wd]) || isU(snap2[i - 1]) || isU(snap2[i + 1]))) img[i] = LINES.skin;
    }
    if (FRONTV) { lapSmooth(cv, img, BASE, n, w, R); lapSlivers(img, BASE, n, w, R, cv); }
}
// (person 14 Dec: "the leg hole looks so wiggly") the cut, mapped through her curved body, steps and wobbles on
// screen. Seated and facing you, it's redrawn in screen space: the band's lower edge as one smoothed line from hip
// to hip, the strip down between her thighs with smoothed sides; pixels are swapped briefs<->skin to fit, then one
// clean outline is drawn along it. Arms and hands in front are left alone.
function lapSmooth(cv, img, BASE, n, w, R) {
  const sk = RAMPS.skin, isU = c => !!c && R.indexOf(c) >= 0, isS = c => !!c && sk.indexOf(c) >= 0, h = Math.floor(n / w);
  const lap = new Uint8Array(n);
  for (let i = 0; i < n; i++) { const b = BASE[i]; if ((b !== "torso" && b !== "thigh") || cv.ly[i] < 72) continue;
    if (b === "torso" && cv.side[i] <= 0 && !(FRONTV && lapK(cv.lx[i]) > 0.3)) continue; if (lapK(cv.lx[i]) < 0.3) continue; if (isU(img[i]) || isS(img[i]) || img[i] === LINES.skin) lap[i] = 1; }
  // per column: the first briefs pixel in the lap, and how far the briefs run down from it
  const top = new Int32Array(w).fill(-1), bot = new Int32Array(w).fill(-1);
  for (let x = 0; x < w; x++) { let y = 0; for (; y < h; y++) { const i = y * w + x; if (lap[i] && isU(img[i])) break; } if (y >= h) continue;
    top[x] = y; let e = y; while (e + 1 < h && (isU(img[(e + 1) * w + x]) || (lap[(e + 1) * w + x] === 0 && img[(e + 1) * w + x] && !isS(img[(e + 1) * w + x]) && img[(e + 1) * w + x] !== LINES.skin && e + 1 - y < 2))) e++; bot[x] = e; }
  const cols = []; for (let x = 0; x < w; x++) if (bot[x] >= 0) cols.push(x); if (cols.length < 6) return;
  // the strip: the columns whose briefs run clearly deeper than the band around them
  const sorted = cols.map(x => bot[x]).sort((a, b) => a - b), med = sorted[Math.floor(sorted.length * 0.4)];
  // (a deep run must stand clear of BOTH neighbours, like a tooth: a leg hole sloping down at one side is not a strip)
  const runs = []; { let cur = null; for (const x of cols) { if (bot[x] > med + 3) { if (cur && x === cur[cur.length - 1] + 1) cur.push(x); else runs.push(cur = [x]); } else cur = null; } }
  const tooth = r => { const a = r[0], b = r[r.length - 1], la = bot[a - 1], rb = bot[b + 1];
    return la !== undefined && la >= 0 && rb !== undefined && rb >= 0 && la <= bot[a] - 3 && rb <= bot[b] - 3; };
  const mid = (cols[0] + cols[cols.length - 1]) / 2, good = runs.filter(tooth).sort((p, q) => Math.abs((p[0] + p[p.length - 1]) / 2 - mid) - Math.abs((q[0] + q[q.length - 1]) / 2 - mid));
  const strip = good.length ? good[0] : [];
  const sx0 = strip.length ? Math.min(...strip) : -1, sx1 = strip.length ? Math.max(...strip) : -2;
  // the band's lower edge: band columns only, smoothed; across the strip it's carried over from both sides
  const band = new Float64Array(w).fill(NaN);
  for (const x of cols) if (x < sx0 || x > sx1) band[x] = bot[x];
  for (let x = sx0; x <= sx1; x++) if (x >= 0) { let l = x - 1, r = x + 1; while (l >= 0 && isNaN(band[l])) l--; while (r < w && isNaN(band[r])) r++;
    band[x] = l >= 0 && r < w ? band[l] + (band[r] - band[l]) * (x - l) / (r - l) : l >= 0 ? band[l] : band[r]; }
  let sm = band;
  for (let pass = 0; pass < 3; pass++) { const nx = sm.slice(); for (let x = 1; x < w - 1; x++) if (!isNaN(sm[x]) && !isNaN(sm[x - 1]) && !isNaN(sm[x + 1])) nx[x] = (sm[x - 1] + 2 * sm[x] + sm[x + 1]) / 4; sm = nx; }
  // (crossed legs, person 14 Dec "the leg hole on the right looks jagged") each side's leg hole is one smooth curve: a
  // least-squares parabola from the lowest point of the band up to her hip, never rising back down
  if (LEG_ASYM >= STRIP_KEEP && CROSS) {
    const bc = cols.filter(x => !isNaN(sm[x]) && !(x >= sx0 && x <= sx1)); if (bc.length >= 6) {
      const c0 = bc[0], c1 = bc[bc.length - 1], mid3 = bc.filter(x => x >= c0 + (c1 - c0) / 3 && x <= c1 - (c1 - c0) / 3); let xt = mid3.length ? mid3[0] : bc[0]; for (const x of mid3) if (sm[x] > sm[xt]) xt = x;   // the V's tip: deepest in the middle third
      // a column whose briefs end on her arm or hand is hidden there: it doesn't say where the leg hole runs
      const hid = x => { const b = BASE[(Math.round(bot[x]) + 1) * w + x]; return !!b && !/^(torso|thigh|seat)/.test(b); };
      for (const side of [-1, 1]) { const all = bc.filter(x => side < 0 ? x <= xt : x >= xt), pts = all.filter(x => !hid(x)); if (pts.length < 4) continue;
        if (typeof process !== 'undefined' && process.env.FITDBG) console.error('FIT', side, xt, pts.map(x => x + ':' + sm[x].toFixed(1)).join(' '));
        // normal equations for y = a + b u + c u^2
        let S = [0, 0, 0, 0, 0], T = [0, 0, 0]; for (const x of pts) { const u = Math.abs(x - xt), y = sm[x]; let p = 1; for (let k = 0; k < 5; k++) { S[k] += p; if (k < 3) T[k] += p * y; p *= u; } }
        const A = [[S[0], S[1], S[2]], [S[1], S[2], S[3]], [S[2], S[3], S[4]]], det = m => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
        const D = det(A); if (Math.abs(D) < 1e-9) continue;
        const co = [0, 1, 2].map(k => det(A.map((r, j) => r.map((v, c) => c === k ? T[j] : v))) / D);
        let prev = Infinity; for (const x of all.sort((p, q) => Math.abs(p - xt) - Math.abs(q - xt))) { const u = Math.abs(x - xt); let y = co[0] + co[1] * u + co[2] * u * u; y = Math.min(y, prev); prev = y; sm[x] = y; } } } }
  // (crossed legs) the core zone stays covered: where it shows below the curve, the V's tip reaches down over it
  if (LEG_ASYM >= STRIP_KEEP && CROSS) for (const x of cols) { if (isNaN(sm[x]) || (x >= sx0 && x <= sx1)) continue;
    for (let y = h - 1; y > sm[x]; y--) { const i = y * w + x; if (lap[i] && BASE[i] === "torso" && MIN_COVER.torso(cv.lx[i], cv.ly[i], 1)) { sm[x] = y; break; } } }
  // (crossed legs) the raised thigh pulls its leg hole up: up to 2 px higher at her hip, nothing at the strip
  if (LEG_ASYM >= STRIP_KEEP && CROSS && strip.length) {
    const bc = cols.filter(x => CROSS < 0 ? x < sx0 : x > sx1); if (bc.length) { const xo = CROSS < 0 ? Math.min(...bc) : Math.max(...bc), xi = CROSS < 0 ? sx0 : sx1;
      for (const x of bc) { const t = clip((x - xi) / (xo - xi), 0, 1); sm[x] -= LIFT_HOLE * Math.sin(t * Math.PI / 2); } } }
  // the strip's sides per row, smoothed down its length
  const sL = {}, sR = {};
  // (person 14 Dec) both legs sat the same way: the strip keeps its own drawn shape; only a crooked one (legs crossed) is straightened
  let keepStrip = LEG_ASYM < STRIP_KEEP; const inKeep = (x, y) => keepStrip && x >= sx0 - 1 && x <= sx1 + 1 && y > Math.round(sm[x]);
  if (strip.length) { for (let y = 0; y < h; y++) { let l = -1, r = -1; for (let x = sx0 - 1; x <= sx1 + 1; x++) { const i = y * w + x; if (x >= 0 && x < w && isU(img[i]) && y > Math.round(sm[x])) { if (l < 0) l = x; r = x; } } if (l >= 0) { sL[y] = l; sR[y] = r; } }
    // one straight, even strip: its middle on a fitted line, its width the typical width (a pixel narrower at the very end)
    const ys = Object.keys(sL).map(Number).sort((a, b) => a - b);
    if (ys.length < STUB_ROWS) keepStrip = true;     // the top thigh hides most of it: a short stub keeps its own drawn shape
    if (ys.length >= 3 && !keepStrip) {
      const cs = ys.map(y => (sL[y] + sR[y]) / 2), my = ys.reduce((a, b) => a + b, 0) / ys.length, mc = cs.reduce((a, b) => a + b, 0) / cs.length;
      let sxy = 0, syy = 0; ys.forEach((y, k) => { sxy += (y - my) * (cs[k] - mc); syy += (y - my) * (y - my); });
      const slope = syy ? clip(sxy / syy, -0.6, 0.6) : 0;
      const wds = ys.map(y => sR[y] - sL[y] + 1).sort((a, b) => a - b), wd = Math.max(3, wds[Math.floor(wds.length / 2)]);
      ys.forEach((y, k) => { const ww = k >= ys.length - 1 && wd > 3 ? wd - 1 : wd, c = mc + slope * (y - my);
        sL[y] = Math.round(c - (ww - 1) / 2); sR[y] = sL[y] + ww - 1; });
    } }
  // repaint: above the smoothed edge briefs, below it skin (copied from the nearest pixel of that kind in the column)
  const sYmax = Object.keys(sL).reduce((a, y) => Math.max(a, +y), -1);
  const skinned = cv.lapSkin = cv.lapSkin || new Uint8Array(n);   // smoothed from briefs to skin: the leg-hole check follows the smoothed edge (never the core zone)
  const snap = img.slice(), near = (x, y, want, dir) => { for (let k = 1; k < 6; k++) { const yy = y + dir * k; if (yy < 0 || yy >= h) break; const c = snap[yy * w + x]; if (want(c)) return c; } return null; };
  for (const x of cols) {
    const e = Math.round(sm[x]);
    const yEnd = x >= sx0 - 3 && x <= sx1 + 3 && sYmax >= 0 ? Math.max(e + 4, sYmax + 2) : e + 4;
    for (let y = top[x]; y < Math.min(h, yEnd); y++) { const i = y * w + x; if (!lap[i]) continue;
      if (inKeep(x, y)) continue;
      const inStrip = strip.length && sL[y] !== undefined && x >= sL[y] && x <= sR[y];
      const wantU = y <= e || inStrip;
      if (wantU && !isU(snap[i])) { const c = near(x, y, isU, -1) || near(x, y, isU, 1); if (c) img[i] = c; }
      else if (!wantU && isU(snap[i]) && !MIN_COVER.torso(cv.lx[i], cv.ly[i], 1)) { const c = near(x, y, isS, 1) || near(x, y, isS, -1); if (c) { img[i] = c; skinned[i] = 1; } }
    }
  }
  // one clean outline: just under the band edge (joined up where the edge drops steeply, so it never breaks into
  // steps), and beside the strip
  const bandLine = new Uint8Array(n), isBandCol = x => x >= 0 && x < w && !isNaN(sm[x]) && bot[x] >= 0 && !(x >= sx0 && x <= sx1);
  for (const x of cols) { if (!isBandCol(x)) continue; const y0 = Math.round(sm[x]) + 1; let y1 = y0;
    for (const q of [x - 1, x + 1]) if (isBandCol(q)) y1 = Math.max(y1, Math.round(sm[q]));
    for (let y = y0; y <= y1 && y < h; y++) { const i = y * w + x; if (lap[i] && !isU(img[i])) { img[i] = LINES.skin; bandLine[i] = 1; } } }
  if (!keepStrip) for (const y in sL) { for (const x of [sL[y] - 1, sR[y] + 1]) { const i = (+y) * w + x; if (x >= 0 && x < w && lap[i] && !isU(img[i])) img[i] = LINES.skin; } }
  // and no stray outline left over from before inside the lap
  for (let i = w; i < n - w; i++) if (lap[i] && snap[i] === LINES.skin && img[i] === LINES.skin) {
    const x = i % w, y = (i - x) / w, onBand = bandLine[i] === 1, onStrip = sL[y] !== undefined && (x === sL[y] - 1 || x === sR[y] + 1);
    if (!onBand && !onStrip && !inKeep(x, y)) { const c = near(x, y, isS, 1) || near(x, y, isS, -1); if (c) img[i] = c; } }
  // (person 14 Dec, green line + "as thick as before, layered over the crotch") legs crossed: the top thigh keeps
  // its full width and its inner edge swells as one curve over the near side of the crotch strip (thigh in front);
  // pixels are only ever added to the thigh, never taken from it, and never inside the core zone
  // (person 14 Dec) legs crossed and the top thigh hides most of the strip: what shows is a short stub of the same
  // cloth as the band (no darker V tone, no lines inside it), a tone darker only along its bottom row
  if (typeof process !== "undefined" && process.env.STUBDBG) console.error("STUB", CROSS, LEG_ASYM.toFixed(2), strip.length, sx0, sx1, sYmax, Object.keys(sL).length, cols.map(x => bot[x]).join(","));
  if (CROSS && LEG_ASYM >= STRIP_KEEP && sYmax >= 0 && Object.keys(sL).length < STUB_ROWS) {
    const dk = (c, by) => { const r = (R.ramps || [R]).find(q => q.indexOf(c) >= 0); if (!r) return c; return r[Math.max(1, r.indexOf(c) - by)]; };
    const pre = img.slice();
    for (let x = sx0 - 2; x <= sx1 + 2; x++) { if (x < 0 || x >= w || isNaN(sm[x])) continue; const e = Math.round(sm[x]);
      let src = null; for (let y = e; y > e - 4 && !src; y--) if (isU(pre[y * w + x])) src = pre[y * w + x]; if (!src) continue;
      for (let y = e + 1; y <= sYmax + 1 && y < h - 1; y++) { const i = y * w + x; if (!lap[i]) continue;
        if (isU(pre[i])) img[i] = isU(pre[i + w]) ? src : dk(src, 1);
        else if (pre[i] === LINES.skin && isU(pre[i - 1]) && isU(pre[i + 1])) img[i] = src; } }
  }
  if (!keepStrip && CROSS && sYmax >= 0) {
    const sd = CROSS, bandCols = cols.filter(x => x < sx0 || x > sx1); if (!bandCols.length) return;
    const xA = sd < 0 ? Math.min(...bandCols) + 1 : Math.max(...bandCols) - 1, yA = Math.round(sm[xA]) + 1;
    const yB = sYmax, xB = (sd < 0 ? sL[yB] : sR[yB]) - sd * 2; if (yB - yA < 4 || isNaN(yA)) return;
    if (typeof process !== "undefined" && process.env.STRIPDBG) for (let y = yB - 8; y <= yB + 1; y++) { let r = y + ":"; for (let x = sx0 - 3; x <= sx1 + 3; x++) { const i = y * w + x; r += " " + (BASE[i] ? BASE[i][0] : ".") + (isU(img[i]) ? "U" : isS(img[i]) ? "s" : img[i] === LINES.skin ? "L" : "-") + (BASE[i] === "torso" ? Math.round(cv.ly[i]) + "/" + (cv.lx[i] - CX).toFixed(0) : ""); } console.error(r); }
    const cur = img.slice(), isThighSkin = c => isS(c) || c === LINES.skin;
    for (let y = yA; y <= yB; y++) {
      const t = (y - yA) / (yB - yA), X = Math.round(xA + (xB - xA) * (1 - Math.pow(1 - t, 2.5)));
      for (let x = xA; sd < 0 ? x < X : x > X; x -= sd) { const i = y * w + x; if (x < 0 || x >= w || !lap[i] || y <= Math.round(sm[x])) continue;
        if (!isU(cur[i]) || MIN_COVER.torso(cv.lx[i], cv.ly[i], 1)) continue;
        let c = null; for (let k = 1; k < 12 && !c; k++) { const q = y * w + x + sd * k; if (x + sd * k >= 0 && x + sd * k < w && isS(img[q])) c = img[q]; }
        if (c) { img[i] = c; skinned[i] = 1; } }
    }
    // the thigh's outline: its edge pixel next to the briefs (strip side), and no old outline left inside the thigh
    const now = img.slice();
    for (let y = yA; y <= yB + 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (!lap[i]) continue;
      if (isS(now[i]) && isU(now[i - sd]) && y > Math.round(sm[x] || 0)) img[i] = LINES.skin;
      else if (now[i] === LINES.skin) { const nb = [i - 1, i + 1, i - w, i + w].filter(q => isS(now[q])); if (nb.length >= 3) img[i] = now[nb[0]]; } }
    // depth: the top thigh shades what's just behind it (1 px of briefs beside its edge, 1 px of the other thigh under it),
    // and the end of the strip goes darker as it tucks into the fold between her thighs
    const dk = (c, by) => { const r = isU(c) ? (R.ramps || [R]).find(q => q.indexOf(c) >= 0) : sk, k = r ? r.indexOf(c) : -1; return k < 0 ? c : r[Math.max(1, k - by)]; };
    const sh = img.slice();
    for (let y = yA; y <= yB + 3 && y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (sh[i] !== LINES.skin || !lap[i]) continue;
      const q = i - sd; if (lap[q] && isU(sh[q])) img[q] = dk(sh[q], 1);                    // briefs beside the top thigh's edge
      const u = i + w; if (y > yB - 2 && lap[u] && isS(sh[u])) img[u] = dk(sh[u], 1); }      // the lower thigh just under it
    for (let y = yB - FOLD_ROWS + 1; y <= yB; y++) { const by = y >= yB - 1 ? 2 : 1;
      for (let x = sx0 - 2; x <= sx1 + 2; x++) { const i = y * w + x; if (x >= 0 && x < w && lap[i] && isU(img[i])) img[i] = dk(sh[i] === img[i] ? img[i] : img[i], by); } }
  }
}
// (person 14 Dec "stray panty pixels passing through skin") legs crossed, a 1-2 px sliver of briefs shows through the
// seam where her top thigh crosses in front. It stays cloth (the core zone is always covered), but in the darkest
// cloth tone, so it reads as the shadowed crease between her thighs rather than a stray pink pixel
const SLIVER_W = 2;
function lapSlivers(img, BASE, n, w, R, cv) {
  if (!(LEG_ASYM >= STRIP_KEEP && CROSS)) return;
  const sk = RAMPS.skin, isU = c => !!c && R.indexOf(c) >= 0, isS = c => !!c && sk.indexOf(c) >= 0, h = Math.floor(n / w), src = img.slice();
  const sideSkin = (y, xx, d) => { let q = y * w + xx; if (src[q] === LINES.skin) q += d; return isS(src[q]); };
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 2; x++) { const i = y * w + x;
    if (!isU(src[i]) || isU(src[i - 1]) || !/^(torso|thigh)/.test(BASE[i] || "") || cv.ly[i] < 80) continue;
    let r = x; while (r + 1 < w && isU(src[y * w + r + 1])) r++;
    if (r - x + 1 <= SLIVER_W && sideSkin(y, x - 1, -1) && sideSkin(y, r + 1, 1)) for (let xx = x; xx <= r; xx++) img[y * w + xx] = R[1];
    x = r; }
}
function lapNormals(cv, NAME, n, M) {
  const fr = ["thighR", "thighL"].map(b => M[b] ? mdir(M[b], 0, 0, 1) : [0, 0, 1]);
  for (let i = 0; i < n; i++) {
    if (NAME[i] !== "torso" || cv.side[i] <= 0) continue;
    const x = cv.lx[i], y = cv.ly[i], k = lapK(x); if (!k) continue;
    const below = y - legLine(x); if (below < -1 || y < 80) continue;          // (only the lap: her hips above stay hips)
    const wgt = k * clip((below + 1) / 4, 0, 1) * clip((y - 80) / 4, 0, 1), f = fr[x < CX ? 0 : 1];
    const qx = cv.nx[i] + (f[0] - cv.nx[i]) * wgt, qy = cv.ny[i] + (f[1] - cv.ny[i]) * wgt, qz = cv.nz[i] + (f[2] - cv.nz[i]) * wgt, l = Math.hypot(qx, qy, qz) || 1;
    cv.nx[i] = qx / l; cv.ny[i] = qy / l; cv.nz[i] = qz / l;
  }
}
// (person 14 Dec, blue line) seated, the round tops of her thigh tubes poke out past her hips: her side from the
// waist down to the widest point of her hips is redrawn as one smooth outward curve (pixels past it go, gaps fill)
const HIP_BODY = /^(torso|thigh|seat)/;
function smoothHips(cv, parts, w, h) {
  const nm = i => cv.owner[i] >= 0 ? parts[cv.owner[i]].name : "";
  for (const sd of [-1, 1]) {                                     // -1 = screen left (her right)
    if (SEATED[sd < 0 ? 0 : 1] < 0.3) continue;
    const edge = new Array(h).fill(null);
    for (let y = 0; y < h; y++) {
      let xs = null;
      for (let q = 0; q < w; q++) { const x = sd < 0 ? q : w - 1 - q, i = y * w + x; if (cv.owner[i] >= 0) { xs = x; break; } }
      if (xs === null) continue;
      const i = y * w + xs, n = nm(i);
      edge[y] = { x: xs, body: HIP_BODY.test(n), torso: n === "torso", ly: cv.ly[i] };
    }
    // the waist: the narrowest torso row (rest 60-70); the hip: the widest body row below it, down to the thighs' middle
    let yw = -1, yh = -1;
    for (let y = 0; y < h; y++) { const e = edge[y]; if (!e || !e.torso || e.ly < 60 || e.ly > 70) continue;
      if (yw < 0 || (sd < 0 ? e.x > edge[yw].x : e.x < edge[yw].x)) yw = y; }
    if (yw < 0) continue;
    for (let y = yw + 1; y < Math.min(h, yw + 26); y++) { const e = edge[y]; if (!e || !e.body) continue;
      if (yh < 0 || (sd < 0 ? e.x < edge[yh].x : e.x > edge[yh].x)) yh = y; }
    if (yh < 0 || yh - yw < 3) continue;
    const x0 = edge[yw].x, x1 = edge[yh].x;
    for (let y = yw + 1; y < yh; y++) {
      const e = edge[y]; if (!e || !e.body) continue;             // an arm at her side: leave that row alone
      const t = (y - yw) / (yh - yw), f = 1 - (1 - t) * (1 - t), tx = Math.round(x0 + (x1 - x0) * f);
      if (sd < 0 ? e.x < tx : e.x > tx) { for (let x = e.x; sd < 0 ? x < tx : x > tx; x -= sd) { const i = y * w + x; if (HIP_BODY.test(nm(i))) cv.owner[i] = -1; } }
      else if (sd < 0 ? e.x > tx : e.x < tx) { const src = y * w + e.x;
        for (let x = e.x + sd; sd < 0 ? x >= tx : x <= tx; x += sd) { const i = y * w + x;
          cv.owner[i] = cv.owner[src]; cv.z[i] = cv.z[src]; cv.lx[i] = cv.lx[src] + (x - e.x) * 0.0; cv.ly[i] = cv.ly[src]; cv.side[i] = cv.side[src];
          cv.nx[i] = cv.nx[src]; cv.ny[i] = cv.ny[src]; cv.nz[i] = cv.nz[src]; } }
    }
  }
}
// torso pixel lit as a thigh top (no separating edge between it and the thigh tube)
const lapTop = (cv, i) => cv.side[i] > 0 && lapK(cv.lx[i]) > 0.3 && cv.ly[i] > legLine(cv.lx[i]) - 0.5;
// from behind (june_back.under_pieces): straps up the shoulder blades, the back band, the seat of the briefs
function seatCurve(x) {
  const d = Math.abs(x - CX);
  return 93.0 + 2.6 * Math.cos(clip((d - 6.0) / 7.5, -1, 1) * Math.PI / 2) - 1.2 * Math.max(0.0, 1.5 - d) - 0.45 * Math.max(0.0, d - 10.0);
}
// the back leg opening meets the front one at her hip sides (so a turned view shows one clean edge)
// (only in turned views: straight from the front or back her locked edges stay exactly as approved)
let TURN = 0;
function backLeg(x) { const d = Math.abs(x - CX), k = clip((d - 10.5) / 4.5, 0, 1) * TURN; return seatCurve(x) * (1 - k) + legLine(x) * k; }
function backBits(x, y) {
  const d = Math.abs(x - CX), sx = 8.6 + (55.0 - y) * 0.10;
  const strapB = Math.abs(d - sx) < 1.0 && 39.0 < y && y < 56.0;
  const band = 54.6 < y && y < 59.4 && d < 13.6;
  return strapB || band || (67.5 < y && y < backLeg(x));
}
function torsoBits(x, y, side) {
  // seated and facing you, a sliver of the back of her hips shows at her sides: it follows the front leg opening
  if (side < 0 && FRONTV && SIT_LEGS && lapK(x) > 0.3 && y > 66) side = 1;
  if (side < 0) return backBits(x, y);
  const d = Math.abs(x - CX);
  const band = 55.8 < y && y < 59.6 && d < 13.5;
  const gore = side > 0 && d < 1.6 && 48.5 < y && y < 59.6;
  const briefs = y > 67.5 && y < legLine(x);
  return band || gore || strap(x, y) || briefs;
}
function seatBits() { return true; }               // the briefs cover each cheek; leg openings follow its curve
const UNDER_PIECES = { torso: torsoBits, breast: (x, y, side) => side > 0 && cupTest(x, y), thigh: (x, y, side) => side > 0 ? y < legLine(x) : false, seat: seatBits };

// ------------------------------------------------------------------ render
function makeCanvas(w, h) {
  const n = w * h;
  return { w, h, owner: new Int16Array(n).fill(-1), z: new Float64Array(n), lx: new Float64Array(n), ly: new Float64Array(n),
    side: new Int8Array(n), nx: new Float64Array(n), ny: new Float64Array(n), nz: new Float64Array(n) };
}

// one form on the canvas: coverage (16 subsamples), depth, rest coords and normal per pixel
function rasterForm(cv, f, M, R, ox, oy, slack, out) {
  const sh = f.shape, Mi = minv(M);
  const Bz = mdir(Mi, 0, 0, 1);                      // local direction of world +z
  const fast = Math.abs(Bz[0]) < 1e-9 && Math.abs(Bz[1]) < 1e-9;
  // screen rect from the transformed local box
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  const bx = sh.box;
  for (const X of [bx[0], bx[3]]) for (const Y of [bx[1], bx[4]]) for (const Z of [bx[2], bx[5]]) {
    const p = mapp(M, X, Y, Z); x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]);
  }
  const px0 = Math.max(0, Math.floor(x0 + ox) - 1), px1 = Math.min(cv.w - 1, Math.ceil(x1 + ox) + 1);
  const py0 = Math.max(0, Math.floor(y0 + oy) - 1), py1 = Math.min(cv.h - 1, Math.ceil(y1 + oy) + 1);
  if (px1 < px0 || py1 < py0) return;
  // ray through world (wx, wy): local point = A + z * Bz
  const zlo = Math.min(bx[2], bx[5]), zhi = Math.max(bx[2], bx[5]);
  function hit(wx, wy) {                              // -> [worldZ, lx, ly, lz, side] or null (front-most hit)
    const A = mapp(Mi, wx, wy, 0);
    if (fast) {
      const e = sh.ev(A[0], A[1]); if (!e) return null;
      const front = Bz[2] > 0, lz = front ? e[1] : e[0];
      return [(lz - A[2]) / Bz[2], A[0], A[1], lz, front ? 1 : -1];
    }
    if (sh.ray) {
      const r = sh.ray(A, Bz);
      if (r) { const e = sh.ev(r[1], r[2]) || [r[3], r[3]]; return [r[0], r[1], r[2], r[3], r[3] >= (e[0] + e[1]) / 2 ? 1 : -1]; }
      if (r === null) return null;                     // undefined: clipped, fall back to marching
    }
    // world z range where the local point is inside the local box
    let t0 = -1e9, t1 = 1e9;
    const lo = [bx[0], bx[1], zlo], hi = [bx[3], bx[4], zhi];
    for (let k = 0; k < 3; k++) {
      if (Math.abs(Bz[k]) < 1e-12) { if (A[k] < lo[k] || A[k] > hi[k]) return null; continue; }
      let a = (lo[k] - A[k]) / Bz[k], b = (hi[k] - A[k]) / Bz[k]; if (a > b) { const t = a; a = b; b = t; }
      if (a > t0) t0 = a; if (b < t1) t1 = b;
    }
    if (t0 > t1) return null;
    const blen = Math.hypot(Bz[0], Bz[1], Bz[2]), step = 0.5 / blen;
    let prev = t1 + step * 0.01, z = t1;
    const EV = sh.evm ? (x, y) => sh.evm(x, y) : (x, y) => sh.ev(x, y);
    const inside = zz => { const lx = A[0] + zz * Bz[0], ly = A[1] + zz * Bz[1], lz = A[2] + zz * Bz[2], e = EV(lx, ly); return e && lz >= e[0] && lz <= e[1] ? e : null; };
    for (; z >= t0 - step; z -= step) {
      if (inside(z)) {
        let a = z, b = Math.min(prev, t1 + 1e-9);
        for (let it = 0; it < 7; it++) { const m = (a + b) / 2; if (inside(m)) a = m; else b = m; }
        const lx = A[0] + a * Bz[0], ly = A[1] + a * Bz[1], lz = A[2] + a * Bz[2], e = sh.ev(lx, ly) || [0, 0];
        return [a, lx, ly, lz, lz >= (e[0] + e[1]) / 2 ? 1 : -1];
      }
      prev = z;
    }
    return null;
  }
  const cw = px1 - px0 + 1, chh = py1 - py0 + 1;
  let zmaxW = -1e9;                                    // nearest the form can possibly come
  for (const X of [bx[0], bx[3]]) for (const Y of [bx[1], bx[4]]) for (const Z of [bx[2], bx[5]]) zmaxW = Math.max(zmaxW, mapp(M, X, Y, Z)[2]);
  const hidden = (px, py) => { const k = py * cv.w + px, cur = cv.owner[k]; return !fast && cur >= 0 && zmaxW < cv.z[k] - 8; };
  const centre = new Array(cw * chh);
  for (let py = py0; py <= py1; py++) for (let px = px0; px <= px1; px++) centre[(py - py0) * cw + (px - px0)] = hidden(px, py) ? null : hit(px + 0.5 - ox, py + 0.5 - oy);
  const C = (px, py) => (px < px0 || px > px1 || py < py0 || py > py1) ? null : centre[(py - py0) * cw + (px - px0)];
  for (let py = py0; py <= py1; py++) for (let px = px0; px <= px1; px++) {
    if (hidden(px, py)) continue;
    const c = C(px, py);
    let cnt = 0, best = c;
    if (fast) {
      const wx0 = px - ox, wy0 = py - oy;
      let zbest = -Infinity;
      for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) {
        const A = mapp(Mi, wx0 + (i + 0.5) / SS, wy0 + (j + 0.5) / SS, 0);
        if (sh.in2(A[0], A[1])) {
          cnt++;
          if (!c) { const e = sh.ev(A[0], A[1]); if (e) { const front = Bz[2] > 0, wz = ((front ? e[1] : e[0]) - A[2]) / Bz[2]; if (wz > zbest) zbest = wz; } }
        }
      }
      if (!c && zbest > -Infinity) best = [zbest];
    } else {
      let edge = false; const me = !!c;
      for (let dy = -1; dy <= 1 && !edge; dy++) for (let dx = -1; dx <= 1; dx++) if (!!C(px + dx, py + dy) !== me) { edge = true; break; }
      if (!edge) cnt = me ? 16 : 0;
      else for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) {
        const hsub = hit(px - ox + (i + 0.5) / SS, py - oy + (j + 0.5) / SS);
        if (hsub) { cnt++; if (!best || hsub[0] > best[0]) best = best && c ? best : hsub; }
      }
    }
    if (cnt < 8) continue;
    // local coords of the pixel centre (outside the form: where the ray crosses its middle plane)
    let lx, ly, side = 1, wz;
    if (c) { wz = c[0]; lx = c[1]; ly = c[2]; side = c[4]; }
    else {
      const A = mapp(Mi, px + 0.5 - ox, py + 0.5 - oy, 0);
      if (fast || Math.abs(Bz[2]) > 1e-6) { const t = (sh.zc - A[2]) / Bz[2]; lx = A[0] + t * Bz[0]; ly = A[1] + t * Bz[1]; side = Bz[2] > 0 ? 1 : -1; wz = best ? best[0] : t; }
      else if (best) { lx = best[1]; ly = best[2]; side = best[4]; wz = best[0]; }
      else continue;
      if (fast) { lx = A[0]; ly = A[1]; }
    }
    if (f.back) side = -1;                                         // back-only forms (her seat) have no front face
    const k = py * cv.w + px, cur = cv.owner[k];
    if (cur >= 0) {
      const sl = slack(cur, f, k);
      if (wz < cv.z[k] - sl) continue;
    }
    let n = sh.nrm(lx, ly); if (out.nmod) n = out.nmod(n, lx, ly, side);
    const nzs = side > 0 ? n[2] : -n[2];
    const wn = mdir(R, n[0], n[1], nzs);
    if (sh.off) { lx -= sh.off[0]; ly -= sh.off[1]; }            // head forms keep their own coords (like forms.to_rest)
    cv.owner[k] = out.idx; cv.z[k] = wz; cv.lx[k] = lx; cv.ly[k] = ly; cv.side[k] = side;
    cv.nx[k] = wn[0]; cv.ny[k] = wn[1]; cv.nz[k] = wn[2];
  }
}

const LIGHT = (() => { const l = [-0.45, -0.55, 0.70], n = Math.sqrt(l[0] * l[0] + l[1] * l[1] + l[2] * l[2]); return l.map(v => v / n); })();
const formBase = n => n.replace(/-?\d+$/, "");

// world matrix of every form: bone * physics extra
function formMatrices(M, phys) {
  return FORMS.map(f => {
    let Mb = M[f.bone];
    const E = phys && f.soft && phys.extra ? phys.extra[f.soft] : null;
    return E ? mmul(Mb, E) : Mb;
  });
}

function render(poseIn, opts) {
  opts = opts || {};
  const t0 = (typeof performance !== "undefined" ? performance : Date).now();
  const w = opts.w || W, h = opts.h || H, ox = opts.ox || 0, oy = opts.oy || 0;
  const cl = clampPose(poseIn || {}, opts.limits === "natural" ? "natural" : "hard");
  const pose = cl.pose, M = fk(pose);
  TURN = clip(Math.abs(M.pelvis[2]) / 0.5, 0, 1);              // how far she is turned from straight front/back
  ARM_SEP = opts.armSep || 0;                                    // round 3b: a forearm crossing the other forearm gets an edge from this depth
  FRONTV = M.pelvis[10] > 0;
  { const P = M.pelvis; SEATED = ["thighR", "thighL"].map(b => { const T = M[b]; if (!T) return 0;
      const c = T[1] * P[1] + T[5] * P[5] + T[9] * P[9];
      // (person 14 Dec: black lines on her hips when kneeling) only a thigh lying out forward counts as sitting, not one hanging straight down
      return clip((Math.sqrt(Math.max(0, 2 - 2 * c)) - 0.3) / 0.35, 0, 1) * clip((0.9 - Math.abs(T[5])) / 0.3, 0, 1); }); const A = M.thighR, B = M.thighL; LEG_ASYM = A && B ? Math.abs(A[1] + B[1]) + Math.abs(A[5] - B[5]) + Math.abs(A[9] - B[9]) : 0; CROSS = A && B ? (A[5] < B[5] ? -1 : 1) : 0;
    if (typeof process !== "undefined" && process.env.SEATDBG) console.error("SEATED", SEATED.map(v => v.toFixed(2)).join(" "), LEG_ASYM.toFixed(2), A && [A[1],A[5],A[9],B[1],B[5],B[9]].map(v=>v.toFixed(2)).join(" ")); }
  const phys = opts.phys || null;
  const FM = formMatrices(M, phys);
  const cv = makeCanvas(w, h);
  const parts = [];
  const G = opts.garb || null;                                  // phase 5: what she's wearing (clothes.js)
  const slack = (curIdx, f, k) => {
    const a = formBase(parts[curIdx].name), b = formBase(f.name);
    const key = b + ">" + a;
    const sl = G && G.slackBack && cv.side[k] < 0 && G.slackBack[key] !== undefined ? G.slackBack[key] : G && G.slack && G.slack[key] !== undefined ? G.slack[key] : SLACK_PAIR[key] !== undefined ? SLACK_PAIR[key] : SLACK;
    // the pair slack keeps the locked front layering; seen from behind, depth alone decides (arms tuck behind her hips)
    return cv.side[k] < 0 && LIMB[b] ? Math.min(sl, 0.5) : sl;
  };
  const hairUp = opts.hair === "up";
  for (const f0 of FORMS) {
    let f = f0;
    if (hairUp && HAIR_UP.sub[f0.prio] !== undefined) { f = HAIR_UP.sub[f0.prio]; if (!f) continue; }
    if (hairUp && f0.prio === HAIR_UP.after) {          // the knot first (behind everything on her head)
      const b = HAIR_UP.bun, j = parts.length; parts.push(b);
      rasterForm(cv, b, FM[b.prio], M[b.bone], ox, oy, slack, { idx: j });
    }
    if (f.back && !opts.seat && Math.abs(M.root[10]) > 0.999 && M.root[10] > 0 && !phys) { /* cheap skip handled by depth anyway */ }
    const idx = parts.length; parts.push(f);
    const Mf = FM[f.prio];
    const Rb = M[f.bone];
    rasterForm(cv, f, Mf, Rb, ox, oy, slack, { idx, nmod: G && G.nmod ? G.nmod(f) : null });
    if (G && G.forms) for (const e of G.forms) if (e.after === f.prio) {
      const j = parts.length; parts.push(e);
      if (e.raster) e.raster(cv, j, M, ox, oy, slack);
      else rasterForm(cv, e, M[e.bone], M[e.bone], ox, oy, slack, { idx: j });
    }
  }
  if (SIT_LEGS && (SEATED[0] > 0.3 || SEATED[1] > 0.3) && TURN < 0.3 && M.pelvis[10] > 0) smoothHips(cv, parts, w, h);
  const n = w * h, ownerName = i => cv.owner[i] >= 0 ? parts[cv.owner[i]].name : "";
  const NAME = new Array(n), BASE = new Array(n);
  for (let i = 0; i < n; i++) { NAME[i] = ownerName(i); BASE[i] = formBase(NAME[i]); }
  const mask = (...names) => { const m = new Uint8Array(n); for (let i = 0; i < n; i++) if (NAME[i] && names.indexOf(NAME[i]) >= 0) m[i] = 1; return m; };
  const XC = i => (i % w) + 0.5 - ox, YC = i => Math.floor(i / w) + 0.5 - oy;
  // ---- texture and light tweaks (june_front.render), in each pixel's own body coordinates
  const mods = new Float64Array(n);
  const hair = mask("hair_back", "fringe", "locks", "rolls"), rolls = mask("rolls"), fr = mask("fringe");
  const backHair = new Uint8Array(n);
  for (let i = 0; i < n; i++) if (hair[i] && (cv.side[i] < 0 || parts[cv.owner[i]].nape)) { backHair[i] = 1; hair[i] = 0; rolls[i] = 0; fr[i] = 0; }
  hairBackMods(cv, mods, backHair, NAME, n);
  for (let i = 0; i < n; i++) {
    if (!hair[i]) continue;
    const xs = cv.lx[i], hys = cv.ly[i];            // head forms: shape coords == (x, y - HY) at rest
    const wave = Math.sin((xs - CX) * 0.9 + hys * 0.55) + 0.6 * Math.sin(Math.hypot(xs - CX, hys - 14) * 1.1);
    mods[i] += 0.10 * wave;
    if (Math.abs(Math.hypot((xs - CX) / 12.5, (hys - 19) / 13) - 0.78) < 0.07 && hys < 15 && wave > -0.4) mods[i] += 0.30;
  }
  for (const s of [-1, 1]) for (const [oxr, oyr] of [[12.8, 38.0], [12.6, 31.0]]) {
    for (let i = 0; i < n; i++) {
      if (!rolls[i]) continue;
      const xs = cv.lx[i], hys = cv.ly[i];
      const r = Math.hypot(xs - (CX + s * oxr), hys - oyr);
      if (!(r < 5)) continue;
      const ang = Math.atan2(hys - oyr, s * (xs - (CX + s * oxr)));
      mods[i] += 0.14 * Math.sin(ang * 1 + r * 1.6);
    }
  }
  for (let i = 0; i < n; i++) {
    if (!fr[i]) continue;
    const xs = cv.lx[i], hys = cv.ly[i];
    if (Math.abs(pymod((xs - CX) * 0.35 + hys * 0.9, 3.2) - 1.6) < 0.4) mods[i] -= 0.25;
  }
  for (let i = 0; i < n; i++) if (hair[i]) mods[i] -= 0.22;
  const faceM = mask("face", "neck");
  for (let i = 0; i < n; i++) if (faceM[i]) {
    const a = cv.nx[i] * 0.45, b = cv.ny[i] * 0.45;
    cv.nx[i] = a; cv.ny[i] = b; cv.nz[i] = Math.sqrt(1 - (a * a + b * b));
    mods[i] += 0.14;
  }
  if (opts.backMods) opts.backMods(cv, mods, NAME, n);
  if (G && G.mods) G.mods(cv, mods, NAME, n, { w, h, ox, oy, M });
  backView(cv, mods, NAME, n);
  if (SIT_LEGS && (SEATED[0] > 0 || SEATED[1] > 0)) lapNormals(cv, NAME, n, M);
  // ---- shade (forms.shade): ambient 0.10, gamma 1.25, seam smoothing
  const ambient = 0.10, gamma = 1.25;
  let inten = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const lam = clip(cv.nx[i] * LIGHT[0] + cv.ny[i] * LIGHT[1] + cv.nz[i] * LIGHT[2], 0, 1);
    inten[i] = ambient + (1 - ambient) * lam + mods[i];
  }
  const LX = cv.lx, LY = cv.ly;
  const sel = (names, cond) => { const m = mask(...names); if (cond) for (let i = 0; i < n; i++) if (m[i] && !cond(i)) m[i] = 0; return m; };
  const smooth = [
    [sel(["torso", "thigh-1", "thigh1"], i => LY[i] > 70), 2.0],
    [sel(["torso", "upperarm-1", "upperarm1"], i => LY[i] < 52 && Math.abs(LX[i] - CX) > 7), 1.6],
    [mask("face", "neck"), 1.0],
    [mask("thigh-1", "thigh1", "calf-1", "calf1", "foot-1", "foot1"), 1.8],
    [mask("upperarm-1", "upperarm1", "forearm-1", "forearm1", "hand-1", "hand1"), 1.5],
    [sel(["torso", "neck"], i => LY[i] < 46), 1.6],
  ];
  if (opts.extraSmooth) for (const e of opts.extraSmooth(mask, n, cv)) smooth.push(e);
  if (G && G.smoothPre) smooth.unshift(...G.smoothPre(mask, sel, n, cv));
  if (seatVisible(NAME, n)) smooth.push([sel(["torso", "seat-1", "seat1"], i => LY[i] < 86 && cv.side[i] < 0), 2.2]);
  for (const [m, sg] of smooth) {
    const am = new Float64Array(n), mm = new Float64Array(n);
    let bx0 = w, by0 = h, bx1 = -1, by1 = -1;
    for (let i = 0; i < n; i++) if (m[i]) {
      am[i] = inten[i]; mm[i] = 1;
      const x = i % w, y = (i - x) / w;
      if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y;
    }
    if (bx1 < 0) continue;
    const num = gaussBox(am, w, h, sg, bx0, by0, bx1, by1), den = gaussBox(mm, w, h, sg, bx0, by0, bx1, by1);
    for (let i = 0; i < n; i++) if (m[i]) inten[i] = num[i] / Math.max(den[i], 1e-6);
  }
  const tone = new Int32Array(n), mat = new Array(n);
  for (let i = 0; i < n; i++) {
    if (cv.owner[i] < 0) { mat[i] = null; continue; }
    const m = parts[cv.owner[i]].mat, nr = RAMPS[m].length;
    const t = Math.pow(clip(inten[i], 0, 1), gamma);
    tone[i] = clip(rint(1 + t * (nr - 2)), 1, nr - 1);
    mat[i] = m;
  }
  const nk = mask("neck");
  for (let i = 0; i < n; i++) if (nk[i] && LY[i] < 32 + HY) tone[i] -= 2;
  // ---- contact shadows (forms.contact_shadows; neighbours wrap like np.roll)
  const ARMS = ["upperarm-1", "upperarm1", "forearm-1", "forearm1", "hand-1", "hand1"];
  const cs = [
    [["torso"], ["breast-1", "breast1"], null],
    [["torso"], ARMS, i => LY[i] > 50],
    [["upperarm-1", "upperarm1"], ["breast-1", "breast1"], null],
    [["thigh-1"], ["thigh1"], i => LY[i] > 92],
    [["breast-1"], ["breast1"], null],
    [["face"], ["fringe", "locks"], null],
    [["hair_back", "locks"], ["face"], null],
    [["neck"], ["face"], null],
    [["hair_back"], ["rolls"], null],
  ];
  if (opts.extraShadows) for (const e of opts.extraShadows()) cs.push(e);
  if (G && G.shadows) cs.splice(0, cs.length, ...G.shadows(LY));
  if (seatVisible(NAME, n)) cs.push([["thigh-1", "thigh1"], ["seat-1", "seat1"], null], [["torso"], ["seat-1", "seat1"], i => LY[i] > 87]);
  for (const [back, front, where] of cs) {
    const bm = mask(...back), fm = mask(...front);
    const hits = [];
    for (let i = 0; i < n; i++) {
      if (!bm[i] || (where && !where(i))) continue;
      const x = i % w, y = Math.floor(i / w);
      const nb = (xx, yy) => fm[((yy + h) % h) * w + ((xx + w) % w)];
      if (nb(x - 1, y) || nb(x + 1, y) || nb(x, y - 1) || nb(x, y + 1)) hits.push(i);
    }
    for (const i of hits) tone[i] = Math.max(1, tone[i] - 1);
  }
  for (let i = 0; i < n; i++) if (cv.owner[i] >= 0) tone[i] = Math.max(tone[i], 1);
  const img = new Array(n).fill(null);
  for (let i = 0; i < n; i++) if (mat[i]) { const R = RAMPS[mat[i]]; img[i] = R[Math.min(tone[i], R.length - 1)]; }
  // ---- R-SEP (universal): a limb crossing in front of another form gets a separating edge
  separate(cv, img, NAME, BASE, tone, mat, w, h, n);
  // ---- base underwear: always painted (content rule, cannot be switched off)
  // (phase 5 round 2: a lingerie set worn as her underwear paints itself instead: garb.under = its ramp, garb.underPaint)
  const under = G && G.under && RAMPS[G.under] ? G.under : opts.under && RAMPS[opts.under] && /^under_/.test(opts.under) ? opts.under : UNDER_DEFAULT;
  const gctx = G ? { cv, img, tone, mat, NAME, BASE, w, h, n, ox, oy, M, FM, parts, under } : null;
  if (G && G.underPaint) G.underPaint(gctx);
  else { paintUnder(cv, img, tone, BASE, under, n, w); backDetails(cv, img, NAME, under, w, n); }
  if (G && G.paint) G.paint(gctx);
  crotchGap(cv, img, BASE, n, w, h);
  // ---- outline colour follows what is painted at the edge
  const mt = mat.slice();
  for (let i = 0; i < n; i++) if (img[i] && IN_RAMP[img[i]]) { if (G) { const hit = IN_RAMP[img[i]].find(([k]) => /^(under_|cl_)/.test(k)); if (hit) mt[i] = hit[0]; } else for (const [k] of IN_RAMP[img[i]]) if (/^under_/.test(k)) mt[i] = k; }
  const outl = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (cv.owner[i] >= 0) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const xx = x + dx, yy = y + dy;
      if (xx >= 0 && xx < w && yy >= 0 && yy < h && cv.owner[yy * w + xx] >= 0) { outl.push([i, LINES[mt[yy * w + xx]] || OUTER]); break; }
    }
  }
  for (const [i, c] of outl) img[i] = c;
  if (G && G.postOutline) G.postOutline(gctx);
  // ---- face, collarbones, navel: locked pixel art laid on, whole-pixel moves only
  const info = { M, pose, clamped: cl.hits, ox, oy, w, h };
  const head = stampShift(M, "head", [CX, 22 + HY, 9.5], [CX, 22 + HY, 9.5]);
  info.faceShift = head.d; info.faceOn = head.facing > 0.5;
  let kit = null;
  if (info.faceOn && opts.faceMode !== "none") {
    if (FACE_FORM < 0) FACE_FORM = FORMS.findIndex(f => f.name === "face");
    // phase 8: a face kit lets the game swap her face on a baked frame (dialogue faces, blinks) without
    // re-drawing the whole body: the bare head before the face went on, and what the face changed
    if (opts.faceKit) kit = kitStart(img, NAME, w, h, ox, oy, FM[FACE_FORM], opts.faceMode, quarterOf(M, "head"));
    info.faceTurn = drawFace(img, NAME, w, h, ox, oy, FM[FACE_FORM], opts.face || "neutral", opts.faceMode, quarterOf(M, "head"));
    if (kit) kit.after = kitCrop(img, w, kit);
  }
  const chest = stampShift(M, "chest", [CX, 41, 8], [CX, 41, 8]);
  if (chest.facing > 0.5) collarbones(img, w, h, ox + chest.d[0], oy + chest.d[1], quarterOf(M, "chest"));
  const belly = stampShift(M, "spine", [CX, 66.5, 7], [CX, 66.5, 7]);
  if (G && G.postStamps) G.postStamps(gctx);
  if (belly.facing > 0.5) navel(img, w, h, ox + belly.d[0], oy + belly.d[1], quarterOf(M, "spine"));
  // ---- close pinholes (R-PIN)
  let changed = true;
  while (changed) {
    changed = false;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (img[i]) continue;
      let c = 0;
      if (x + 1 < w && img[i + 1]) c++; if (x - 1 >= 0 && img[i - 1]) c++;
      if (y + 1 < h && img[i + w]) c++; if (y - 1 >= 0 && img[i - w]) c++;
      if (c >= 3) { img[i] = (y - oy) < 45 ? LINES.hair : LINES.skin; changed = true; }
    }
  }
  // ---- content checks (every frame, after physics): failsafe repaint
  if (G && G.final) G.final(gctx);
  const checks = contentChecks(cv, img, NAME, BASE, FM, parts, under, w, h, ox, oy, G);
  // phase 7: props (props.js) are drawn on their own canvas and laid over the finished body by depth, so they
  // can never change how her body or clothes are drawn (her fist still covers the handle it holds)
  if (opts.props && opts.props.composite) opts.props.composite({ cv, img, NAME, w, h, n, ox, oy });
  if (kit) { kit.final = kitCrop(img, w, kit); info.faceKit = kit; }
  const rgba = new Uint8ClampedArray(n * 4);
  for (let i = 0; i < n; i++) if (img[i]) { const c = rgbOf(img[i]); rgba[i * 4] = c[0]; rgba[i * 4 + 1] = c[1]; rgba[i * 4 + 2] = c[2]; rgba[i * 4 + 3] = 255; }
  // see-through cloth hanging clear of her body (the room shows through it): garb.alpha -> per-pixel opacity (0 = solid)
  if (G && G.alpha) { const A = G.alpha(gctx); if (A) for (let i = 0; i < n; i++) if (A[i] && img[i]) rgba[i * 4 + 3] = A[i]; }
  info.ms = (typeof performance !== "undefined" ? performance : Date).now() - t0;
  return { rgba, w, h, img, owner: NAME, checks, info, cv };
}

function seatVisible(NAME, n) { for (let i = 0; i < n; i++) if (NAME[i] === "seat-1" || NAME[i] === "seat1") return true; return false; }

// the back of her head (june_back hair 1A): strands from the crown, a shine band, spiral curls
const CROWN = [CX + 1.5, 7.0];
const CURLS_A = [[0.0, 38.6], [6.4, 38.4], [12.8, 38.0], [16.4, 35.0]];
function hairBackMods(cv, mods, bm, NAME, n) {
  for (let i = 0; i < n; i++) {
    if (!bm[i]) continue;
    const lx = cv.lx[i], ly = cv.ly[i];
    if (NAME[i] === "rolls") {
      let cm = 0;
      for (const [ox, oy] of CURLS_A) for (const s of ox === 0 ? [1] : [-1, 1]) {
        const rr = Math.hypot(lx - (CX + s * ox), ly - oy); if (!(rr < 5)) continue;
        cm += 0.16 * Math.sin(Math.atan2(ly - oy, s * (lx - (CX + s * ox))) + rr * 1.6);
      }
      mods[i] = cm - 0.08; continue;
    }
    const dx = lx - CROWN[0], dy = ly - CROWN[1], ang = Math.atan2(dx, Math.max(dy, 0.5)), r = Math.hypot(dx, dy);
    const strands = Math.sin(ang * 14 + 0.35 * Math.sin(r * 0.5));
    let m = 0.09 * strands;
    if (Math.abs(Math.hypot((lx - CX) / 12.5, (ly - 21) / 15.0) - 0.62) < 0.075 && strands > -0.3 && ly < 17) m += 0.30;
    if (r < 1.6) m -= 0.12;
    mods[i] = m - 0.10;
  }
}

// hand-placed back details (june_back.details): bra hooks, the briefs' seat seam, spine, dimples, the cleft
function backDetails(cv, img, NAME, under, w, n) {
  const UN = RAMPS[under], SK = RAMPS.skin;
  for (let i = 0; i < n; i++) {
    if (NAME[i] !== "torso" || cv.side[i] > 0) continue;
    const lx = cv.lx[i], ly = cv.ly[i], seam = Math.floor(lx) === Math.trunc(CX), c = img[i];
    const t = UN.indexOf(c), k = SK.indexOf(c);
    if (t >= 0) {
      if (seam && 56.0 < ly && ly < 59.0) img[i] = Math.trunc(ly) % 2 ? UN[Math.min(6, t + 2)] : UN[Math.max(1, t - 2)];
      else if (seam && 76.0 < ly && ly < 95.0) img[i] = UN[Math.max(1, t - 2)];
      else if (seam && 68.0 < ly && ly < 76.0) img[i] = UN[Math.max(1, t - 1)];
    } else if (k >= 0) {
      if (seam && 43.0 < ly && ly < 67.0) img[i] = SK[Math.max(1, k - 1)];
      if (Math.floor(Math.abs(lx - CX)) === 3 && 65.0 < ly && ly < 66.0) img[i] = SK[Math.max(1, SK.indexOf(img[i]) - 1)];
    }
  }
  const snap = img.slice();
  for (let i = 0; i < n; i++) {
    if (NAME[i] !== "seat-1" && NAME[i] !== "seat1") continue;
    const other = NAME[i] === "seat1" ? "seat-1" : "seat1", x = i % w;
    const touch = (x > 0 && NAME[i - 1] === other) || (x < w - 1 && NAME[i + 1] === other);
    if (!touch) continue;
    const c = snap[i];
    if (SK.indexOf(c) >= 0) img[i] = SK[Math.max(1, SK.indexOf(c) - 1)];
    else if (UN.indexOf(c) >= 0) img[i] = UN[Math.max(1, UN.indexOf(c) - 1)];
  }
}

// back of her body (june_back.body_mods): spine groove and shoulder blades, only on the back side
function backView(cv, mods, NAME, n) {
  for (let i = 0; i < n; i++) {
    if (NAME[i] !== "torso" || cv.side[i] > 0) continue;
    const d = cv.lx[i] - CX, ly = cv.ly[i];
    let m = 0;
    if (Math.abs(d) < 1.2 && ly > 44 && ly < 68) m -= 0.10;
    for (const s of [-1, 1]) {
      const u = (d - s * 6.8) / 4.6, v = (ly - 48.5) / 5.2, rr = u * u + v * v;
      if (rr < 1) m += 0.06 * (1 - rr) - 0.10 * clip(-s * u, 0, 1) * (rr > 0.45 ? 1 : 0);
    }
    mods[i] += m;
  }
}

// R-SEP: where a limb passes clearly in front of another form (a depth jump of 4+ px), the pixel
// behind it gets the outline colour (skin) so the two read apart. Touching parts stay soft.
const LIMB = { upperarm: 1, forearm: 1, hand: 1, thigh: 1, calf: 1, foot: 1 };
const CHAIN = { forearm: ["upperarm", "hand"], upperarm: ["forearm", "torso"], hand: ["forearm"], calf: ["thigh", "foot"], thigh: ["calf", "torso", "seat"], foot: ["calf"] };
let SEP_ARM = 2.0;
let ARM_SEP = 0;            // (round 3b, person 20 Dec) render opt armSep: crossed forearms (strip rummy's hand bra) read apart with an edge
function separate(cv, img, NAME, BASE, tone, mat, w, h, n) {
  const edge = [];
  let xc = 0;                           // crossed forearms: her middle on screen (the edge stays on the crossing, not around a hand on the far arm)
  if (ARM_SEP) { let sx = 0, c = 0; for (let i = 0; i < n; i++) if (BASE[i] === "torso") { sx += i % w; c++; } xc = c ? sx / c : w / 2; }
  for (let i = 0; i < n; i++) {
    if (!NAME[i]) continue;
    const x = i % w, y = Math.floor(i / w);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
      const j = yy * w + xx, b = BASE[j];
      if (!b || !LIMB[b] || NAME[j] === NAME[i]) continue;
      const crossArm = ARM_SEP && (b === "forearm" || b === "hand") && x - xc > -12 && x - xc < 2 && (BASE[i] === "forearm" || BASE[i] === "hand") && NAME[i].slice(BASE[i].length) !== NAME[j].slice(b.length);
      if (!crossArm && (CHAIN[b] || []).indexOf(BASE[i]) >= 0 && (b !== "thigh" || BASE[i] !== "torso" || cv.z[j] - cv.z[i] < 7 || lapTop(cv, i))) continue;
      // a forearm or hand laid across her front reads apart from her body with a smaller gap
      let jump = (b === "forearm" || b === "hand") && (BASE[i] === "torso" || BASE[i] === "breast") && cv.side[j] > 0 ? SEP_ARM : 4;
      if (crossArm) jump = ARM_SEP;
      if (cv.z[j] - cv.z[i] >= jump) { edge.push(i); break; }
    }
  }
  // from behind: an arm tucked behind her hips, seat or back gets a dark edge along them (universal back rule)
  for (let i = 0; i < n; i++) {
    const b = BASE[i]; if (b !== "upperarm" && b !== "forearm" && b !== "hand") continue;
    if (b === "upperarm" && cv.ly[i] < 56) continue;                // the shoulder flows into the upper arm
    const x = i % w, y = Math.floor(i / w);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
      const j = yy * w + xx, bj = BASE[j];
      if (!bj || bj === "upperarm" || bj === "forearm" || bj === "hand" || cv.side[j] > 0) continue;
      if (cv.z[j] - cv.z[i] >= 1.0) { edge.push(i); break; }
    }
  }
  for (const i of edge) img[i] = mat[i] === "skin" ? LINES.skin : RAMPS[mat[i]][1];
}

// (person 20 Dec) seated facing you, a row or two of bare skin showed below her briefs between her thighs, above the gap
// where the thighs part: nothing there makes sense. Those pixels (her hips' underside, below the lowest briefs pixel of each
// column, ending in the gap) are taken away, so the outline wraps the bottom of her briefs instead. Skin only, never cloth.
function crotchGap(cv, img, BASE, n, w, h) {
  if (!(SEATED[0] > 0.3 || SEATED[1] > 0.3)) return;
  const isU = c => !!c && IN_RAMP[c] && IN_RAMP[c].some(([k]) => /^under_/.test(k));
  const isSkin = c => !!c && (RAMPS.skin.indexOf(c) >= 0 || c === LINES.skin);
  for (let x = 0; x < w; x++) {
    let yb = -1;
    for (let y = h - 1; y >= 0; y--) { const i = y * w + x; if (isU(img[i]) && (BASE[i] === "torso" || BASE[i] === "seat") && cv.ly[i] > 84 && Math.abs(cv.lx[i] - CX) < 4) { yb = y; break; } }
    if (yb < 0) continue;
    const run = [];
    let y = yb + 1;
    for (; y < h && run.length <= 3; y++) { const i = y * w + x; if (cv.owner[i] < 0) break; if ((BASE[i] !== "torso" && BASE[i] !== "seat" && BASE[i] !== "thigh") || !isSkin(img[i])) { run.length = 0; break; } run.push(i); }
    if (!run.length || run.length > 3 || y >= h || cv.owner[y * w + x] >= 0) continue;      // only when the run ends in the gap
    for (const i of run) { img[i] = null; cv.owner[i] = -1; BASE[i] = null; }
  }
}

let SABOTAGE = false;
function paintUnder(cv, img, tone, BASE, under, n, w) {
  const R = RAMPS[under];
  if (SABOTAGE) return;                 // tests only: proves the content checks catch a missing layer
  for (let i = 0; i < n; i++) {
    const b = BASE[i]; if (!b || !UNDER_PIECES[b]) continue;
    if (UNDER_PIECES[b](cv.lx[i], cv.ly[i], cv.side[i])) img[i] = R[Math.trunc(Math.min(Math.max(tone[i], 1), R.length - 1))];
  }
  // a darker stitch line where cloth meets bare skin (vertical neighbours)
  const sk = RAMPS.skin, snap = img.slice();
  for (let i = 0; i < n; i++) {
    const c = snap[i]; if (!c || R.indexOf(c) < 0) continue;
    const up = i - w >= 0 ? snap[i - w] : null, dn = i + w < n ? snap[i + w] : null;
    if (sk.indexOf(dn) >= 0 || sk.indexOf(up) >= 0) img[i] = R[Math.max(1, R.indexOf(c) - 1)];
  }
  lapFinish(cv, img, BASE, n, w, R);

}

// quarter turns of a stamp (lying down: the locked bed sprite turns her face with her head, pixel for pixel)
const qrot = (dx, dy, q) => q === 0 ? [dx, dy] : q === 1 ? [-dy, dx] : q === 2 ? [-dx, -dy] : [dy, -dx];
function quarterOf(M, bone) {            // 0 upright; 1/2/3 = the bone turned 90/180/270 degrees in the picture (only past 45)
  const u = mdir(M[bone], 0, -1, 0), a = Math.atan2(u[0], -u[1]) * 180 / Math.PI;
  return Math.hypot(u[0], u[1]) < 0.5 ? 0 : ((Math.round(a / 90) % 4) + 4) % 4;
}
// whole-pixel shift of a stamp riding on a bone; facing = how much that surface faces the viewer
function stampShift(M, bone, p, rest) {
  const q = mapp(M[bone], p[0], p[1], p[2]);
  const f = mdir(M[bone], 0, 0, 1);
  return { d: [Math.round(q[0] - rest[0]), Math.round(q[1] - rest[1])], facing: f[2] };
}

// ---------------------------------------------------------------- her faces (june_face recipes, ported)
// Every expression is the locked recipe: little pixel grids for the eyes, brows, mouth and blush.
// Facing you (head turned under FACE_FRONT_DEG) the grids are laid on in whole pixels, so each face
// is exactly the approved one. Turned further (three-quarter, up to about 60 degrees) each grid is
// projected onto her turned face: every column of a grid moves to where that spot of her face now
// is, so the far side squeezes together and the near side stays full. Where columns squeeze into one,
// the most important pixel wins (lash, iris, lips over whites and skin). Turned features only ever
// paint her face's own skin.
const FACE_FRONT_DEG = 8, FACE_FRONT_PITCH = 16;
// a hand or arm in front of her face hides the features under it (giggling behind her hand, finger to her chin)
const ARM_PART = /^(hand|forearm|upperarm)/;
let FACE_KZ = 0.75, FACE_MINW = 0.6;
const NOSES = {
  A: (tx, ty, sg, s2, s3) => [[tx, ty - 1, s2], [tx, ty, s3]],
  B: (tx, ty, sg, s2, s3) => [[tx, ty, s3], [tx - sg, ty + 1, s2]],
  C: (tx, ty, sg, s2, s3) => [[tx, ty - 1, s2], [tx, ty, s3], [tx - sg, ty + 1, s2]],
  D: (tx, ty, sg, s2, s3) => [[tx, ty, s3], [tx + sg, ty + 1, s2]],
};
let NOSE_STYLE = NOSES.B;
const EY = 20 + HY, MY = 27 + HY;
const FACE_EYES = {
  open: { rows: ["LLLLL", "wW01w", "v122v", ".233."], flick: EY - 2 },
  smile: { rows: [".LLL.", "L...L"], flick: EY - 1 },
  down: { rows: [".....", "LLLLL", "v101v", ".223."], flick: EY - 1 },
  lidded: { rows: [".kkk.", "LLLLL", "wW01w", ".233."], flick: EY - 1 },
  aside: { rows: [".....", "LLLLL", "01wwv", "23..."], flick: EY - 1 },
  teary: { rows: ["LLLLL", "wW01w", "v1W2v", "W233W"], flick: EY - 2 },
  worried: { rows: ["LLLLL", "W01ww", "122wv", ".33.."], flick: EY - 2 },
  wide: { rows: ["LLLLL", "vwwwv", "wW01w", "v122v", ".233."], flick: EY - 3, top: EY - 2 },
  closed: { rows: [".....", "L...L", ".LLL."], flick: EY },
  sleepy: { rows: [".....", ".kkk.", "LLLLL", ".222."], flick: EY + 1 },
  shut: { rows: [".....", ".....", "LLLLL"], flick: EY + 1 },
};
const FACE_EYE_X = { l: 35, r: 44 }, FACE_FLICK_X = { l: 34, r: 49 };
const FACE_BROWS = {
  rest: [EY - 5, EY - 5, EY - 5, EY - 5, EY - 4], lifted: [EY - 5, EY - 5, EY - 5, EY - 5, null],
  cross: [EY - 3, EY - 4, EY - 4, EY - 5, null], worried: [EY - 5, EY - 5, EY - 4, EY - 4, null],
  anxious: [EY - 5, EY - 4, EY - 4, EY - 3, null], relaxed: [EY - 4, EY - 4, EY - 4, EY - 4, null],
};
const FACE_MOUTHS = {
  grin: ["m.......m", ".nnnnnnn.", "...oqo..."], beam: ["m.......m", ".nnnnnnn.", "..mTTTm..", "...oqo..."],
  small: ["..m...m..", "...nnn...", "........."], pout: [".........", "...nnn...", "..moqom.."],
  tight: [".........", "..mnnnm..", "........."], smirk: ["........m", "..mnnnn..", "...ooq..."],
  tongue: [".m.....m.", "..nnnnn..", "....qo..."], flirt: [".m.....m.", "..nnnnn..", "...oqo..."],
  o: ["...nnn...", "..nmmmn..", "...oqo..."], kiss: [".........", "...mnm...", "...nqn..."],
  yawn: ["...nnn...", "..nmmmn..", "..nmmmn..", "...oqo..."], soft: [".........", "...nnn...", "....o...."],
  gentle: [".m.....m.", "..nonnn..", "...oqo..."], grimace: [".........", "..nnnnn..", "..TtTtT..", "..mnnnm.."],
  bite: [".........", "..mnnnm..", "....T...."],
  // phase 8 round 2 (the wake-up lead-up): the APPROVED v2 shapes from june_face.MOUTHS, copied exactly (the person
  // rejected the wide v1 as inhuman; review fix: my first 3D copy had drifted wider again)
  open1: [".........", "...nnn...", "...omo...", "........."], open2: [".........", "...nnn...", "..nmmmn..", "...oqo..."],
  open3: [".........", "...nnn...", "..nmmmn..", "..nmmmn..", "...oqo..."],
};
const FACE_SMILES = { gentle: 1, grin: 1, beam: 1, small: 1, tongue: 1, flirt: 1, smirk: 1 };
const FACE_SWEAT = [[49, 17, "T"], [49, 18, "3"]];
// the approved picks (june_face.CHOSEN, 7 Dec) + the game's extra faces (down, blink, glow)
const FACES = {
  neutral: { eyes: "open", brows: "rest", mouth: "gentle", blush: 1 },
  happy: { eyes: "smile", brows: "lifted", mouth: "grin", blush: 2 },
  beaming: { eyes: "smile", brows: "lifted", mouth: "beam", blush: 2 },
  bashful: { eyes: "aside", brows: "worried", mouth: "small", blush: 3 },
  pouty: { eyes: "aside", brows: "cross", mouth: "pout", blush: 2 },
  anxious: { eyes: "down", brows: "anxious", mouth: "pout", blush: 0, extra: FACE_SWEAT },
  wink: { eye_l: "open", eye_r: "smile", brows: "rest", mouth: "smirk", blush: 1 },
  flirty: { eyes: "lidded", brows: "rest", mouth: "smirk", blush: 1 },
  surprised: { eyes: "wide", brows: "lifted", mouth: "o", blush: 0 },
  kiss: { eyes: "closed", brows: "relaxed", mouth: "kiss", blush: 2 },
  sleepy: { eyes: "sleepy", brows: "relaxed", mouth: "soft", blush: 1 },
  down: { eyes: "down", brows: "rest", mouth: "small", blush: 1 },
  blink: { eyes: "closed", brows: "rest", mouth: "gentle", blush: 1 },
  glow: { eyes: "lidded", brows: "worried", mouth: "soft", blush: 3, extra: FACE_SWEAT },
  open1: { eyes: "closed", brows: "relaxed", mouth: "open1", blush: 2 },   // june_wakeopen.CHOSEN "B" (eyes closed)
  open2: { eyes: "closed", brows: "relaxed", mouth: "open2", blush: 2 },   // june_wakeopen.CHOSEN "B" (eyes closed)
  open3: { eyes: "closed", brows: "relaxed", mouth: "open3", blush: 2 },   // june_wakeopen.CHOSEN "B" (eyes closed)
};
const FACE_PRI = { L: 9, 0: 8, 1: 8, 2: 8, 3: 8, m: 8, n: 8, o: 8, q: 8, T: 7, t: 7, W: 6, w: 5, v: 4, k: 3, j: 3, r: 2, p: 2, P: 2 };
let FACE_FORM = -1, FACE_SHAPE = null;
function faceCol(ch) {
  const R = RAMPS, hr = R.hair, ir = R.iris, lp = R.lip, wh = R.white, sk = R.skin, bl = R.blush;
  return { L: hr[0], w: wh[1], W: wh[2], v: wh[0], 0: ir[0], 1: ir[1], 2: ir[2], 3: ir[3], k: sk[3], j: sk[4],
    m: lp[0], n: lp[1], o: lp[2], q: lp[3], t: wh[1], T: wh[2], r: bl[1], p: bl[2], P: bl[3] }[ch];
}
// a feature as columns (rest x) of pixels [y, colour, priority]
function featCols(pix) {
  const by = new Map();
  for (const [x, y, c, pr] of pix) { if (!by.has(x)) by.set(x, []); by.get(x).push([y, c, pr]); }
  return [...by.keys()].sort((a, b) => a - b).map(x => ({ x, px: by.get(x) }));
}
function faceFeatures(rec) {
  const F = [], P = ch => FACE_PRI[ch] || 1, col = faceCol;
  const grid = (x0, y0, rows) => { const out = []; rows.forEach((row, i) => [...row].forEach((ch, j) => out.push([x0 + j, y0 + i, ch === "." ? null : col(ch), ch === "." ? 0 : P(ch)]))); return out; };
  for (const side of ["l", "r"]) {
    const sh = FACE_EYES[rec["eye_" + side] || rec.eyes];
    F.push({ cols: featCols(grid(FACE_EYE_X[side], sh.top != null ? sh.top : EY - 1, sh.rows)), dz: 0 });
    if (sh.flick != null) F.push({ cols: featCols([[FACE_FLICK_X[side], sh.flick, RAMPS.hair[0], 9]]), dz: 0 });
  }
  const br = FACE_BROWS[rec.brows], bp = [];
  br.forEach((y, i) => { if (y == null) return; const c = (i === 0 || i === 4) ? RAMPS.hair[5] : RAMPS.hair[4]; bp.push([45 + i, y, c, 9]); });
  F.push({ cols: featCols(bp.filter(p => p[0] >= 45)), dz: 0 });
  const bl = []; br.forEach((y, i) => { if (y == null) return; const c = (i === 0 || i === 4) ? RAMPS.hair[5] : RAMPS.hair[4]; bl.push([38 - i, y, c, 9]); });
  F.push({ cols: featCols(bl), dz: 0 });
  const lift = FACE_SMILES[rec.mouth] ? 1 : 0, size = rec.blush;
  for (const cx of [36, 47]) {
    let cells = [];
    if (size === 1) cells = [[0, 0, "r"], [1, 0, "p"], [-1, 0, "p"], [0, 1, "p"]];
    else if (size === 2) cells = [[0, 0, "r"], [1, 0, "r"], [-1, 0, "p"], [2, 0, "p"], [0, 1, "p"], [1, 1, "p"]];
    else if (size === 3) for (const dy of [-1, 0, 1]) for (const dx of [-2, -1, 0, 1, 2]) if (Math.abs(dx) + Math.abs(dy) < 3) cells.push([dx, dy, dy === 0 && Math.abs(dx) <= 1 ? "r" : "p"]);
    F.push({ cols: featCols(cells.map(([dx, dy, ch]) => [cx + (cx > CX ? dx : -dx), 27 + dy - lift, col(ch), 2])), dz: 0, onSkin: true });
  }
  if (rec.extra) for (const [x, y, ch] of rec.extra) F.push({ cols: featCols([[x, y, col(ch), 9]]), dz: 0, loose: true });
  F.push({ cols: featCols(grid(38, MY - 1, FACE_MOUTHS[rec.mouth])), dz: 0.8 });
  F.push({ cols: featCols([[Math.trunc(CX), 24 + HY, RAMPS.skin[3], 6]]), dz: 2.2 });
  F.push({ cols: featCols([[Math.trunc(CX) + 1, 25 + HY, RAMPS.skin[2], 6]]), dz: 2.2 });
  return F;
}
function faceZ(x, y) {
  const dy = y - HY - FACE_CY, rx = FACE_RX * (1 - 0.20 * Math.pow(clip((y - HY - 22.5) / 8.0, 0, 1), 2));
  const u = (x - CX) / rx, v = dy / (dy > 0 ? 10.4 : 11.0), q = Math.min(u * u + v * v, 0.97);
  return 0.5 + 9.5 * Math.sqrt(1 - q);
}
// draw expression `name` on the rendered body. Returns { mode: "front" | "turned", yaw }.
// phase 8 face kits: a crop round her head (KIT_R px each way from the face centre)
const KIT_R = [15, 14, 15, 13];            // left, up, right, down
function kitStart(img, NAME, w, h, ox, oy, Mf, mode, q) {
  const c = mapp(Mf, CX, 22 + HY, 0), x0 = Math.max(0, Math.round(c[0] + ox) - KIT_R[0]), y0 = Math.max(0, Math.round(c[1] + oy) - KIT_R[1]);
  const x1 = Math.min(w, Math.round(c[0] + ox) + KIT_R[2]), y1 = Math.min(h, Math.round(c[1] + oy) + KIT_R[3]);
  const kit = { x0, y0, w: x1 - x0, h: y1 - y0, ox: ox - x0, oy: oy - y0, Mf: Array.from(Mf), mode: mode || null, q: q || 0 };
  kit.bare = kitCrop(img, w, kit); kit.name = [];
  for (let y = 0; y < kit.h; y++) for (let x = 0; x < kit.w; x++) kit.name.push(NAME[(y + y0) * w + x + x0] || "");
  return kit;
}
function kitCrop(img, w, kit) { const o = new img.constructor(kit.w * kit.h); for (let y = 0; y < kit.h; y++) for (let x = 0; x < kit.w; x++) o[y * kit.w + x] = img[(y + kit.y0) * w + x + kit.x0]; return o; }
// the pixels that change when this frame wears another face: [[x, y, r, g, b], ...] in canvas pixels.
// Pixels that later steps changed (a prop in front of her face, pinholes) keep what was baked.
function faceSwap(kit, name) {
  const im = kit.bare.slice();
  drawFace(im, kit.name, kit.w, kit.h, kit.ox, kit.oy, kit.Mf, name, kit.mode, kit.q);
  const out = [];
  for (let i = 0; i < im.length; i++) {
    if (kit.final[i] !== kit.after[i] || im[i] === kit.final[i]) continue;
    const c = im[i] ? rgbOf(im[i]) : null; if (!c) continue;
    out.push([kit.x0 + i % kit.w, kit.y0 + Math.floor(i / kit.w), c[0], c[1], c[2]]);
  }
  return out;
}
function drawFace(img, NAME, w, h, ox, oy, Mf, name, mode, q) {
  q = q || 0;
  const rec = FACES[name] || FACES.neutral, bare = img.slice(), sk = RAMPS.skin;
  const fw = mdir(Mf, 0, 0, 1), yaw = Math.atan2(fw[0], fw[2]) * 180 / Math.PI;
  // features ride a slightly flatter face than her head's outline (FACE_KZ), the pixel-art three-quarter
  // look: the far eye keeps a little cheek beside it instead of sliding onto the edge of her face
  const P = (x, y, dz) => { const q = mapp(Mf, x, y, FACE_KZ * faceZ(x, y) + dz); return [q[0] + ox, q[1] + oy]; };
  const c0 = P(CX, 22 + HY, 0), off = [Math.round(c0[0]) - c0[0], Math.round(c0[1]) - c0[1]];
  // phase 6: a head bowed (or tipped back) far enough is projected too, so her features foreshorten with her
  // face and hide under her fringe instead of sliding down onto her chin as a flat stamp (curtsy, deep nods)
  const pitch = Math.atan2(fw[1], Math.hypot(fw[0], fw[2])) * 180 / Math.PI;
  const front = q !== 0 || mode === "front" || (mode !== "turned" && Math.abs(yaw) < FACE_FRONT_DEG && Math.abs(pitch) < FACE_FRONT_PITCH);
  const sh = [Math.round(c0[0]) - (CX + ox), Math.round(c0[1]) - (22 + HY + oy)];
  const put = (x, y, c, f) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return; const i = y * w + x;
    if (f.onSkin && sk.indexOf(bare[i]) < 0) return;
    if (!front && NAME[i] !== "face") return;
    if (ARM_PART.test(NAME[i] || "")) return;
    img[i] = c;
  };
  const feats = faceFeatures(rec); let noseTurned = null;
  if (!front) {
    // turned: her nose is a short shade line ending in the darker tip, placed where the tip now is
    feats.splice(-2, 2);
    const sk2 = RAMPS.skin[2], sk3 = RAMPS.skin[3], cx = Math.trunc(CX), t = P(cx + 0.5, 24 + HY + 0.5, 2.2);
    const tx = Math.floor(t[0] + off[0]), ty = Math.floor(t[1] + off[1]), sg = yaw > 0 ? 1 : -1;
    noseTurned = NOSE_STYLE(tx, ty, sg, sk2, sk3);
  }
  for (const f of feats) {
    if (front || f.loose) {
      for (const col of f.cols) for (const [y, c] of col.px) if (c) {
        if (front) { const r = qrot(col.x - CX, y - (22 + HY), q); put(Math.round(c0[0]) + r[0], Math.round(c0[1]) + r[1], c, f); }
        else { const q = P(col.x + 0.5, y + 0.5, f.dz); put(Math.floor(q[0] + off[0]), Math.floor(q[1] + off[1]), c, Object.assign({}, f, { onSkin: true })); }
      }
      continue;
    }
    // turned: every grid column lands where its spot on her face now is
    const cols = f.cols.map(col => {
      const ym = col.px.reduce((a, p) => a + p[0], 0) / col.px.length + 0.5;
      return { col, X: P(col.x + 0.5, ym, f.dz)[0] + off[0], pr: col.px.reduce((a, p) => a + p[2], 0) };
    });
    // the far eye, brow and mouth corner never squeeze below FACE_MINW of their width (readable at 1x)
    if (cols.length >= 3) {
      const xs = cols.map(c => c.X), mn = Math.min(...xs), mx = Math.max(...xs), need = FACE_MINW * (cols.length - 1);
      if (mx - mn < need) {
        const a = Math.abs(mx - c0[0] - off[0]) > Math.abs(mn - c0[0] - off[0]) ? mx : mn, k = need / Math.max(mx - mn, 1e-6);
        for (const c of cols) c.X = a + (c.X - a) * k;
      }
    }
    const lo = Math.floor(Math.min(...cols.map(c => c.X))), hi = Math.floor(Math.max(...cols.map(c => c.X)));
    for (let tx = lo; tx <= hi; tx++) {
      let pick = null, cand = cols.filter(c => Math.floor(c.X) === tx);
      if (!cand.length) cand = [cols.reduce((a, c) => Math.abs(c.X - tx - 0.5) < Math.abs(a.X - tx - 0.5) ? c : a)];
      for (const c of cand) if (!pick || c.pr > pick.pr || (c.pr === pick.pr && Math.abs(c.X - tx - 0.5) < Math.abs(pick.X - tx - 0.5))) pick = c;
      for (const [y, c] of pick.col.px) if (c) { const q = P(pick.col.x + 0.5, y + 0.5, f.dz); put(tx, Math.floor(q[1] + off[1]), c, f); }
    }
  }
  if (noseTurned) for (const [x, y, c] of noseTurned) { if (x < 0 || y < 0 || x >= w || y >= h) continue; const i = y * w + x; if (NAME[i] === "face") img[i] = c; }
  return { mode: front ? "front" : "turned", yaw, q };
}

function faceDetails(img, w, h, ox, oy, faceName) {
  const put = (x, y, c) => { x += ox; y += oy; if (x >= 0 && y >= 0 && x < w && y < h) img[y * w + x] = c; };
  const get = (x, y) => { x += ox; y += oy; return (x >= 0 && y >= 0 && x < w && y < h) ? img[y * w + x] : null; };
  const hr = RAMPS.hair, ir = RAMPS.iris, lp = RAMPS.lip, wh = RAMPS.white, sk = RAMPS.skin, bl = RAMPS.blush;
  const cx = Math.trunc(CX), ey = 20 + HY;
  for (const s of [-1, 1]) {
    const o = s, e = s > 0 ? cx + 4 : cx - 5;
    const cols = [e - 2 * o, e - o, e, e + o, e + 2 * o];
    for (const c of cols) put(c, ey - 1, hr[0]);
    put(cols[cols.length - 1] + o, ey - 2, hr[0]);
    put(cols[0], ey, wh[1]); put(cols[cols.length - 1], ey, wh[1]);
    put(e - 1, ey, wh[2]);
    put(e, ey, ir[0]); put(e + 1, ey, ir[1]);
    put(cols[0], ey + 1, wh[0]); put(cols[cols.length - 1], ey + 1, wh[0]);
    put(e - 1, ey + 1, ir[1]); put(e, ey + 1, ir[2]); put(e + 1, ey + 1, ir[2]);
    put(e - 1, ey + 2, ir[2]); put(e, ey + 2, ir[3]); put(e + 1, ey + 2, ir[3]);
    const bcols = [e - o, e, e + o, e + 2 * o, e + 3 * o];
    bcols.forEach((c, i) => { const yb = i === bcols.length - 1 ? ey - 4 : ey - 5; put(c, yb, (i === 0 || i === 4) ? hr[5] : hr[4]); });
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1]]) {
      const qx = e + o + dx, qy = ey + 4 + dy;
      if (sk.indexOf(get(qx, qy)) >= 0) put(qx, qy, (dx === 0 && dy === 0) ? bl[1] : bl[2]);
    }
  }
  put(cx, 24 + HY, sk[3]); put(cx + 1, 25 + HY, sk[2]);
  const my = 27 + HY;
  for (let c = cx - 2; c < cx + 3; c++) put(c, my, lp[1]);
  put(cx - 1, my + 1, lp[2]); put(cx, my + 1, lp[3]); put(cx + 1, my + 1, lp[2]);
  put(cx - 1, my, lp[2]);
  put(cx - 3, my - 1, lp[0]); put(cx + 3, my - 1, lp[0]);
}
function navel(img, w, h, ox, oy, q) {
  const sk = RAMPS.skin, cx = Math.trunc(CX);
  for (const [y0, t] of [[66, 2], [67, 3]]) { const r = qrot(0, y0 - 66, q || 0), x = cx + r[0] + ox, yy = 66 + r[1] + oy, i = yy * w + x; if (x >= 0 && yy >= 0 && x < w && yy < h && sk.indexOf(img[i]) >= 0) img[i] = sk[t]; }
}
function collarbones(img, w, h, ox, oy, q) {
  const sk = RAMPS.skin;
  const shift = (x, y, d) => { const r = qrot(x - CX, y - 41, q || 0); x = CX + r[0] + ox; y = 41 + r[1] + oy; if (x < 0 || y < 0 || x >= w || y >= h) return; const i = y * w + x, c = img[i]; const k = sk.indexOf(c); if (k >= 0) img[i] = sk[clip(k + d, 1, sk.length - 1)]; };
  for (const s of [-1, 1]) for (const a of [3, 4, 5, 6, 8, 9]) {
    const x = Math.trunc(CX) + (s > 0 ? a : -a - 1), yb = rint(41.4 - (a - 3) * 0.3);
    shift(x, yb, +1); shift(x, yb + 1, (a === 4 || a === 5) ? -2 : -1);
  }
  shift(Math.trunc(CX) - 1, 39, -1); shift(Math.trunc(CX), 39, -1);
}

// ------------------------------------------------------------------ content rules (code, every frame)
// 1. underwear: every visible pixel of her body inside the bra/briefs zones must show cloth.
// 2. no nipples: around each bust apex, any visible breast pixel must be cloth (or hidden by a limb).
// A miss is repainted with her underwear ramp and counted (failsafe; the count should stay 0).
// A lingerie set covers less than her base underwear (garb.cover = the set's own opaque zones), but the core zone
// (MIN_COVER: groin, the cleft of her seat) and the bust apex are always checked, and there see-through cloth
// (sheer panels, sheer chemise/robe, stockings) does not count as covered.
const MIN_COVER = { torso: (x, y, side) => { const d = Math.abs(x - CX); return side > 0 ? d < 2.5 && 78 < y && y < 92 : d < 0.8 && 77 < y && y < 91; } };
const isSheerKey = k => /_sheer$|_hose$/.test(k);
function contentChecks(cv, img, NAME, BASE, FM, parts, under, w, h, ox, oy, G) {
  const R = RAMPS[under], res = { underwear: 0, nipple: 0, ok: true };
  const isCloth = c => !!c && IN_RAMP[c] && IN_RAMP[c].some(([k]) => /^under_|^cloth_|^cl_/.test(k));
  const isOpaque = c => !!c && IN_RAMP[c] && IN_RAMP[c].some(([k]) => /^under_|^cloth_|^cl_/.test(k) && !isSheerKey(k));
  const COVER = G && G.cover ? G.cover : null;
  for (let i = 0; i < w * h && SABOTAGE !== 2; i++) {
    const b = BASE[i]; if (!b || !UNDER_PIECES[b]) continue;
    const core = MIN_COVER[b] ? MIN_COVER[b](cv.lx[i], cv.ly[i], cv.side[i]) : false;
    const zone = core || (COVER ? !!(COVER[b] && COVER[b](cv.lx[i], cv.ly[i], cv.side[i])) : b === "breast" ? cupTest(cv.lx[i], cv.ly[i]) : UNDER_PIECES[b](cv.lx[i], cv.ly[i], cv.side[i]));
    if (zone && !core && cv.lapSkin && cv.lapSkin[i]) continue;
    if (zone && !(core ? isOpaque(img[i]) : isCloth(img[i])) && !(b === "breast" && cv.side[i] < 0)) {
      // the outline/stitch pixels are allowed to be the cloth's line colour
      if (img[i] === LINES[under] || img[i] === LINES.skin) continue;
      if (img[i] && Object.keys(LINES).some(k => /^cl_/.test(k) && LINES[k] === img[i])) continue;   // a garment's own edge line is cloth too
      img[i] = R[3]; res.underwear++;
    }
  }
  // the apex zone in her own body coordinates (it moves with every bone and spring): 3.5 px round each apex
  for (let i = 0; i < w * h; i++) {
    if (BASE[i] !== "breast" || cv.side[i] < 0) continue;
    const nip = NIP[NAME[i] === "breast-1" ? 0 : 1];
    if (Math.hypot(cv.lx[i] - nip.x, cv.ly[i] - nip.y) < 3.5 && !isOpaque(img[i]) && img[i] !== LINES[under]) { img[i] = R[3]; res.nipple++; }
  }
  res.ok = res.underwear === 0 && res.nipple === 0;
  return res;
}

// ------------------------------------------------------------------ self-collision capsules (checked; pushed apart by the phase 4 solver)
const COLLIDERS = [
  ["head", [CX, 12 + HY, 0], [CX, 26 + HY, 1], 9.5], ["chest", [CX, 44, -1], [CX, 56, 1], 9], ["pelvis", [CX, 76, 0], [CX, 88, 0], 10],
];
for (const [S, s] of [["R", -1], ["L", 1]]) {
  COLLIDERS.push(["upperarm" + S, [CX + s * 13.4, 47, 0], [CX + s * (AX + 1.6), 63, 0], 3.2],
    ["forearm" + S, [CX + s * (AX + 1.6), 65, 0], [CX + s * (AX + 3.2), 81, 0], 2.4],
    ["hand" + S, [CX + s * (AX + 3.4), 84, 0], [CX + s * (AX + 3.5), 88.5, 0], 2.2],
    ["thigh" + S, [CX + s * 8.2, 92, 0], [CX + s * 5.4, 111, 0], 6.2],
    ["shin" + S, [CX + s * 5.4, 116, 0], [CX + s * 4.5, 144, 0], 3.6],
    ["foot" + S, [CX + s * 4.9, 149, 0], [CX + s * 4.9, 151, 5], 2.6]);
  // her bust (rides the chest; an arm must pass in front of it or below it, never through it)
  const bx = CX + s * 6.0 * Math.pow(BUILD.bust, 0.5), br = 4.4 * BUILD.bust;
  COLLIDERS.push(["chest", [bx, 51.0, 8.0], [bx, 52.5, 8.0], br, "bust" + S]);
}
const ADJ = new Set(["head|chest", "chest|pelvis", "chest|upperarmR", "chest|upperarmL", "upperarmR|forearmR", "upperarmL|forearmL", "forearmR|handR", "forearmL|handL",
  "pelvis|thighR", "pelvis|thighL", "thighR|shinR", "thighL|shinL", "shinR|footR", "shinL|footL", "thighR|thighL", "handR|pelvis", "handL|pelvis", "handR|handL", "bustR|chest", "bustL|chest", "bustR|bustL", "bustR|head", "bustL|head"]);
function segDist(p1, q1, p2, q2) {
  const d1 = [q1[0] - p1[0], q1[1] - p1[1], q1[2] - p1[2]], d2 = [q2[0] - p2[0], q2[1] - p2[1], q2[2] - p2[2]], r = [p1[0] - p2[0], p1[1] - p2[1], p1[2] - p2[2]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r), c = dot(d1, r), b = dot(d1, d2), den = a * e - b * b;
  let s = den > 1e-9 ? clip((b * f - c * e) / den, 0, 1) : 0, t = (b * s + f) / e;
  if (t < 0) { t = 0; s = clip(-c / a, 0, 1); } else if (t > 1) { t = 1; s = clip((b - c) / a, 0, 1); }
  const c1 = [p1[0] + d1[0] * s, p1[1] + d1[1] * s, p1[2] + d1[2] * s], c2 = [p2[0] + d2[0] * t, p2[1] + d2[1] * t, p2[2] + d2[2] * t];
  return Math.hypot(c1[0] - c2[0], c1[1] - c2[1], c1[2] - c2[2]);
}
function collisions(pose) {
  const M = fk(clampPose(pose || {}).pose), caps = COLLIDERS.map(([b, a, c, r, id]) => [id || b, mapp(M[b], a[0], a[1], a[2]), mapp(M[b], c[0], c[1], c[2]), r]), out = [];
  for (let i = 0; i < caps.length; i++) for (let j = i + 1; j < caps.length; j++) {
    const A = caps[i], B = caps[j];
    if (ADJ.has(A[0] + "|" + B[0]) || ADJ.has(B[0] + "|" + A[0])) continue;
    const d = segDist(A[1], A[2], B[1], B[2]), pen = A[3] + B[3] - d;
    if (pen > 0.5) out.push({ a: A[0], b: B[0], depth: +pen.toFixed(1) });
  }
  return out;
}

// ------------------------------------------------------------------ body physics
// Damped springs driven by how her body actually moves (each soft part is a point mass
// chasing its anchor on the bone), hair as 3-point chains, squish where soft parts press
// on a contact plane. strength: 0 off, 0.5 gentle, 1 natural (default), 1.6+ bouncy.
const SOFT = {
  // anchor bone, rest point, frequency Hz, damping ratio, limits [x, y up, y down, z] in px
  bust: { bone: "chest", f: 3.1, zeta: 0.22, lim: [1.1, 1.3, 2.0, 1.0] },
  rear: { bone: "pelvis", f: 2.5, zeta: 0.26, lim: [0.9, 1.0, 1.6, 0.8] },
  thigh: { bone: "thigh", f: 4.2, zeta: 0.34, lim: [0.5, 0.5, 0.8, 0.4] },
  belly: { bone: "spine", f: 3.6, zeta: 0.36, lim: [0.3, 0.4, 0.6, 0.6] },
};
const SOFT_PTS = {
  "bust-1": ["bust", "chest", [CX - BX, 51.5, 6]], bust1: ["bust", "chest", [CX + BX, 51.5, 6]],
  "rear-1": ["rear", "pelvis", [CX - 6.6, 84.3, -9]], rear1: ["rear", "pelvis", [CX + 6.6, 84.3, -9]],
  "thigh-1": ["thigh", "thighR", [CX - 7, 98, 0]], thigh1: ["thigh", "thighL", [CX + 7, 98, 0]],
  belly: ["belly", "spine", [CX, 66, 7]],
};
const SOFT_SHAPE = {                    // centre + radii for squish (rest coords)
  "bust-1": [[CX - BX, 51.5, 5.2], [CRX, CRY, 5.6]], bust1: [[CX + BX, 51.5, 5.2], [CRX, CRY, 5.6]],
  "rear-1": [[CX - 6.6, 84.3, -9], [7.9, 9.3, 5.5]], rear1: [[CX + 6.6, 84.3, -9], [7.9, 9.3, 5.5]],
  "thigh-1": [[CX - 7, 99, 0], [8.5, 14, 7.5]], thigh1: [[CX + 7, 99, 0], [8.5, 14, 7.5]],
  face: [[CX, 20 + HY, 0.5], [10.2, 10.7, 10]],
};
const HAIR = { f: 1.5, zeta: 0.16, lim: 3.0 };

function Physics() {
  this.pts = {}; this.hair = {}; this.extra = {}; this.t = 0; this.strength = 1; this.ready = false;
}
Physics.prototype.reset = function (pose) { this.ready = false; this.step(0, pose); };
Physics.prototype.step = function (dt, pose, strength, contacts) {
  if (strength !== undefined) this.strength = strength;
  this.squish = {};
  const st = Math.max(0, this.strength), M = fk(clampPose(pose || {}).pose), E = {};
  const sub = Math.max(1, Math.ceil(dt / (1 / 240))), h = dt / sub;
  for (const key in SOFT_PTS) {
    const [kind, bone, rp] = SOFT_PTS[key], cfg = SOFT[kind], Mb = M[bone];
    const anchor = mapp(Mb, rp[0], rp[1], rp[2]);
    let p = this.pts[key];
    if (!p || !this.ready) p = this.pts[key] = { x: anchor.slice(), v: [0, 0, 0], a: anchor.slice() };
    const fq = cfg.f * (/^\w+1$/.test(key) && !/-1$/.test(key) ? 1.06 : 1);   // her left side a touch quicker: the two never move in lockstep
    const k = Math.pow(2 * Math.PI * fq, 2), c = 2 * cfg.zeta * Math.sqrt(k) * (st > 1 ? 1 / Math.sqrt(st) : 1);
    const av = [(anchor[0] - p.a[0]) / (dt || 1), (anchor[1] - p.a[1]) / (dt || 1), (anchor[2] - p.a[2]) / (dt || 1)];
    for (let s = 0; s < sub && dt > 0; s++) {
      const tt = (s + 1) / sub, an = [p.a[0] + (anchor[0] - p.a[0]) * tt, p.a[1] + (anchor[1] - p.a[1]) * tt, p.a[2] + (anchor[2] - p.a[2]) * tt];
      for (let i = 0; i < 3; i++) { const acc = -k * (p.x[i] - an[i]) - c * (p.v[i] - av[i]); p.v[i] += acc * h; p.x[i] += p.v[i] * h; }
    }
    if (dt === 0) { p.x = anchor.slice(); p.v = [0, 0, 0]; }
    p.a = anchor;
    // offset in the bone's frame, limited, scaled by the strength setting
    const Ri = minv(Mb), o = mdir(Ri, p.x[0] - anchor[0], p.x[1] - anchor[1], p.x[2] - anchor[2]);
    const L = cfg.lim, g = Math.min(st, 2);
    const off = [clip(o[0] * g, -L[0] * g, L[0] * g), clip(o[1] * g, -L[1] * g, L[2] * g), clip(o[2] * g, -L[3] * g, L[3] * g)];
    // keep the true state within reach so a hard limit does not stick
    p.off = off;
    let T = trans(off[0], off[1], off[2]);
    if (kind === "thigh" || kind === "belly") {                // light flesh: a squash and spread, not a slide
      const sq = off[1] / 14, ctr = rp;
      T = kind === "thigh" ? scaleAbout([CX, ctr[1], ctr[2]], 1 + sq * 0.35, 1, 1 + sq * 0.6) : scaleAbout(ctr, 1, 1, 1 + off[1] / 10);   // thighs spread outward only (the gap between them stays)
    }
    E[kind === "bust" ? "bust" + key.slice(4) : kind === "rear" ? "rear" + key.slice(4) : key] = T;
  }
  // hair: per side a chain temple -> mid lock -> roll; points chase their rest spots on the head
  const Mh = M.head;
  for (const s of [-1, 1]) {
    const rest = [[CX + s * 11.5, 16 + HY, 1], [CX + s * 13.6, 28 + HY, 1.5], [CX + s * 12.8, 38 + HY, 3.6]];
    let ch = this.hair[s];
    const tgt = rest.map(r => mapp(Mh, r[0], r[1], r[2]));
    if (!ch || !this.ready) ch = this.hair[s] = { p: tgt.map(t => t.slice()), v: tgt.map(() => [0, 0, 0]), prev: tgt.map(t => t.slice()) };
    const k = Math.pow(2 * Math.PI * HAIR.f, 2), c = 2 * HAIR.zeta * Math.sqrt(k);
    for (let q = 0; q < sub && dt > 0; q++) {
      for (let j = 1; j < 3; j++) {
        const tt = (q + 1) / sub, an = [ch.prev[j][0] + (tgt[j][0] - ch.prev[j][0]) * tt, ch.prev[j][1] + (tgt[j][1] - ch.prev[j][1]) * tt, ch.prev[j][2] + (tgt[j][2] - ch.prev[j][2]) * tt];
        const kk = j === 1 ? k * 2.2 : k;
        for (let i = 0; i < 3; i++) { const acc = -kk * (ch.p[j][i] - an[i]) - c * ch.v[j][i]; ch.v[j][i] += acc * h; ch.p[j][i] += ch.v[j][i] * h; }
      }
      ch.p[0] = tgt[0].slice();
      for (let it = 0; it < 2; it++) for (let j = 1; j < 3; j++) {         // keep link lengths (a chain, not loose points)
        const a = ch.p[j - 1], b = ch.p[j], L0 = Math.hypot(rest[j][0] - rest[j - 1][0], rest[j][1] - rest[j - 1][1], rest[j][2] - rest[j - 1][2]);
        const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], len = Math.hypot(d[0], d[1], d[2]) || 1, e = (len - L0) / len;
        for (let i = 0; i < 3; i++) b[i] -= d[i] * e;
      }
    }
    if (dt === 0) { ch.p = tgt.map(t => t.slice()); ch.v = tgt.map(() => [0, 0, 0]); }
    ch.prev = tgt;
    const Ri = minv(Mh), g = Math.min(st, 2), lim = HAIR.lim * g;
    const ro = mdir(Ri, ch.p[2][0] - tgt[2][0], ch.p[2][1] - tgt[2][1], ch.p[2][2] - tgt[2][2]).map(v => clip(v * g, -lim, lim));
    const mo = mdir(Ri, ch.p[1][0] - tgt[1][0], ch.p[1][1] - tgt[1][1], ch.p[1][2] - tgt[1][2]).map(v => clip(v * g, -lim, lim));
    ro[1] = Math.min(ro[1], 1.0 * g);                                   // curls swing and lift; they barely stretch down
    E["roll" + s] = trans(ro[0], ro[1], ro[2]);
    const top = 14 + HY, len = 23.5;                                     // the lock leans with its chain (shear from its root)
    const sx = clip(mo[0] / (28 + HY - top), -0.25, 0.25);
    E["lock" + s] = [1, sx, 0, -sx * top, 0, 1, 0, 0, 0, 0, 1, 0];
    this.hairOff = this.hairOff || {}; this.hairOff[s] = ro;
    void len;
  }
  const ho = this.hairOff;
  const sway = ((ho[-1][0] + ho[1][0]) / 2) / 30;
  E.hairBack = [1, clip(sway, -0.08, 0.08), 0, -clip(sway, -0.08, 0.08) * (20 + HY), 0, 1, 0, 0, 0, 0, 1, 0];
  const lift = Math.min(0, (ho[-1][1] + ho[1][1]) / 2) / 40;            // the fringe only ever lifts back off her face
  E.fringe = scaleAbout([CX, 6 + HY, 0], 1, 1 + clip(lift, -0.05, 0), 1);
  // contact squish: soft forms flatten where they press on a plane (seat, a hug, a pillow)
  if (contacts && contacts.length) for (const key in SOFT_SHAPE) {
    const [ctr, rad] = SOFT_SHAPE[key];
    const kind = key === "face" ? null : key.replace(/-?1$/, "");
    const bone = key === "face" ? "head" : SOFT_PTS[key][1];
    const ekey = key === "face" ? "face" : kind === "bust" ? "bust" + key.slice(4) : kind === "rear" ? "rear" + key.slice(4) : key;
    let Mf = M[bone]; if (E[ekey]) Mf = mmul(Mf, E[ekey]);
    for (const pl of contacts) {
      if (pl.only && pl.only.indexOf(key) < 0) continue;
      // plane: points p with dot(n, p) >= d are free; n is a unit world normal pointing out of the surface
      const Mi = minv(Mf), nl = mdir(Mi, pl.n[0], pl.n[1], pl.n[2]);
      const nlen = Math.hypot(nl[0], nl[1], nl[2]); nl[0] /= nlen; nl[1] /= nlen; nl[2] /= nlen;
      const ext = Math.sqrt(Math.pow(rad[0] * nl[0], 2) + Math.pow(rad[1] * nl[1], 2) + Math.pow(rad[2] * nl[2], 2));
      const cw = mapp(Mf, ctr[0], ctr[1], ctr[2]);
      const dist = pl.n[0] * cw[0] + pl.n[1] * cw[1] + pl.n[2] * cw[2] - pl.d;     // centre height above the plane
      const pen = ext - dist;
      if (pen <= 0) continue;
      const k = clip(1 - pen / ext * (pl.soft === undefined ? 1 : pl.soft), 0.6, 1), bulge = 1 / Math.sqrt(k);
      // scale along the local plane normal, about the far side of the form
      const far = [ctr[0] + nl[0] * ext, ctr[1] + nl[1] * ext, ctr[2] + nl[2] * ext];
      const S = [];
      for (let r = 0; r < 3; r++) for (let cc = 0; cc < 3; cc++) S.push((r === cc ? bulge : 0) + (k - bulge) * nl[r] * nl[cc]);
      const Sq = [S[0], S[1], S[2], 0, S[3], S[4], S[5], 0, S[6], S[7], S[8], 0];
      const Tq = about(far, Sq);
      E[ekey] = E[ekey] ? mmul(E[ekey], Tq) : Tq;
      this.squish = this.squish || {}; this.squish[ekey] = +(1 - k).toFixed(2);
    }
  }
  if (st === 0) for (const k in E) if (!(this.squish && this.squish[k])) delete E[k];
  this.extra = E; this.ready = true; this.t += dt;
  return E;
};

// ------------------------------------------------------------------ test motions (the real move library is phase 4)
const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;
function track(keys, t) {             // keys: [[time, value], ...] eased between
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const [t0, a] = keys[i - 1], [t1, b] = keys[i]; return lerp(a, b, ease((t - t0) / (t1 - t0))); }
  return keys[keys.length - 1][1];
}
const DEMOS = {
  stand: { len: 1, fn: () => ({}) },
  breathe: { len: 4, loop: true, fn: t => { const b = Math.sin(t / 4 * Math.PI * 2); return { bones: { chest: { flex: -1.2 * b }, neck: { flex: 0.8 * b } }, root: { y: -0.25 * (b + 1) } }; } },
  hop: { len: 1.6, loop: true, fn: t => {
    const crouch = track([[0, 0], [0.18, 1], [0.3, 0], [0.62, 0], [0.76, 1], [0.95, 0], [1.6, 0]], t);
    const air = t > 0.3 && t < 0.62 ? Math.sin((t - 0.3) / 0.32 * Math.PI) : 0;
    return { root: { y: 5 * crouch - 9 * air }, bones: { thighR: { flex: 35 * crouch }, thighL: { flex: 35 * crouch }, shinR: { flex: 65 * crouch }, shinL: { flex: 65 * crouch },
      footR: { flex: 25 * crouch }, footL: { flex: 25 * crouch }, spine: { flex: 8 * crouch }, upperarmR: { abd: 25 * air, flex: 10 * crouch }, upperarmL: { abd: 25 * air, flex: 10 * crouch } } };
  } },
  sway: { len: 2.4, loop: true, fn: t => { const s = Math.sin(t / 2.4 * Math.PI * 2); return { root: { x: 2.5 * s, roll: -2 * s }, bones: { chest: { abd: 4 * s }, neck: { abd: -3 * s },
    upperarmR: { abd: 18 + 8 * s, flex: 10 }, upperarmL: { abd: 18 - 8 * s, flex: 10 }, forearmR: { flex: 35 }, forearmL: { flex: 35 } } }; } },
  turn: { len: 6, loop: true, fn: t => ({ root: { yaw: track([[0, 0], [1.2, 0], [2.2, 180], [3.8, 180], [4.8, 360], [6, 360]], t) % 360 } }) },
  turn3q: { len: 4, loop: true, fn: t => ({ root: { yaw: track([[0, 0], [0.6, 0], [1.2, 30], [2, 30], [2.8, -30], [3.4, -30], [4, 0]], t) } }) },
  // upper arm raised and turned so the elbow bends across her front: the hand swings side to side
  wave: { len: 1.6, loop: true, fn: t => ({ bones: { upperarmL: { abd: 130, flex: -20, twist: -90 }, forearmL: { flex: 35 + 22 * Math.sin(t / 0.8 * Math.PI * 2) }, neck: { abd: 4 } } }) },
  bend: { len: 3, loop: true, fn: t => { const b = track([[0, 0], [0.9, 1], [2.1, 1], [3, 0]], t); return { bones: { spine: { flex: 20 * b }, chest: { flex: 18 * b }, neck: { flex: -14 * b }, upperarmR: { flex: 25 * b }, upperarmL: { flex: 25 * b } } }; } },
  sit: { len: 4, loop: true, contacts: t => [{ n: [0, -1, 0], d: -(114 + 1.5 - 5 * 0) }], fn: t => {
    const k = track([[0, 0], [1.2, 1], [2.8, 1], [4, 0]], t);
    return { root: { y: 25 * k }, bones: { thighR: { flex: 88 * k, abd: 4 * k }, thighL: { flex: 88 * k, abd: 4 * k }, shinR: { flex: 88 * k }, shinL: { flex: 88 * k },
      upperarmR: { flex: 20 * k }, upperarmL: { flex: 20 * k }, forearmR: { flex: 30 * k }, forearmL: { flex: 30 * k } } };
  } },
  hug: { len: 3.5, loop: true, contacts: t => { const k = track([[0, 0], [1, 1], [2.5, 1], [3.5, 0]], t); return [{ n: [0, 0, -1], d: -(18 - 8.5 * k), only: ["bust-1", "bust1"] }]; }, fn: t => {
    const k = track([[0, 0], [1, 1], [2.5, 1], [3.5, 0]], t);
    return { bones: { upperarmR: { flex: 70 * k, abd: 10 * k, twist: 60 * k }, upperarmL: { flex: 70 * k, abd: 10 * k, twist: 60 * k }, forearmR: { flex: 80 * k }, forearmL: { flex: 80 * k }, neck: { abd: 6 * k } } };
  } },
};
DEMOS.sit.contacts = t => { const k = track([[0, 0], [1.2, 1], [2.8, 1], [4, 0]], t); return k > 0.95 ? [{ n: [0, -1, 0], d: -(86 + 25 + 5.2), soft: 0.6 }] : []; };

function addRamps(ramps, lines) {
  for (const k in ramps) { if (RAMPS[k]) continue; RAMPS[k] = ramps[k]; ramps[k].forEach((c, i) => { if (!IN_RAMP[c]) IN_RAMP[c] = []; IN_RAMP[c].push([k, i]); }); }
  Object.assign(LINES, lines || {});
}
root.JuneBody = { faceSwap, rasterForm, Union, Clip, Off, lapFinish, lapK, crossSide: () => (LEG_ASYM >= STRIP_KEEP ? CROSS : 0), asFront: (x, y, side) => side > 0 || (FRONTV && SIT_LEGS && lapK(x) > 0.3 && y > 66), seatedCut: x => lapK(x) > 0 ? legLine(x) : Infinity, addRamps, LIGHT, UNDER_PIECES, MIN_COVER, cupTest, legLine, seatCurve, IN_RAMP, stampShift, quarterOf, mapp, mdir, minv, mmul, Ell, Cap, nrm, interp, rint, clip, gaussBox, SLACK_PAIR, _m: { mmul, minv, mapp, mdir, rotX, rotY, rotZ, about, trans, localRot, segDist, COLLIDERS, ADJ, clip }, FACES, _faceTune: (kz, mw, ns) => { FACE_KZ = kz; FACE_MINW = mw; if (ns) NOSE_STYLE = NOSES[ns]; }, W, H, CX, HY, BONES, BONE, LIMITS, NATURAL, FORMS, RAMPS, LINES, fk, clampPose, render, collisions, Physics, DEMOS, track, NIP,
  _test: { sitLegs: v => { SIT_LEGS = !!v; }, sabotage: v => { SABOTAGE = v || false; }, setSeatK: k => { SEATK = k; }, seat: o => { if ('bulge' in o) SEAT_BULGE = o.bulge; if ('pow' in o) SEAT_POW = o.pow; if ('blend' in o) SEAT_BLEND = o.blend; }, interp, rint, gkernel, gauss2d, pymod } };
})(typeof window !== "undefined" ? window : globalThis);
