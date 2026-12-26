// Phase 3 checks for June (Enhanced)'s new body. Run: node tools/p3_test.js [path/to/body.js]
// 1. LOCK: the body at rest equals her locked standing sprite pixel for pixel (june-art/locked/june_front_base_v2.png)
// 2. CONTENT: underwear + no-nipple checks pass on every test motion with physics at every strength,
//    and they FIRE (repaint) when the underwear painter is sabotaged
// 3. LIMITS: out-of-range joints are clamped; natural mode is 85% of the hard range
// 4. COLLIDE: crossing arms through the body is reported; rest has no overlaps
// 5. PHYSICS: springs move (natural) and stay still (off), and settle back to rest
const fs = require("fs"), zlib = require("zlib"), path = require("path");
const bodyPath = path.resolve(process.argv[2] || path.join(__dirname, "../game/body.js"));
require(bodyPath); const B = globalThis.JuneBody;
const LOCKED = "/mnt/project-files/june-art/locked/june_front_base_v2.png";
function readPNG(file) {                       // 8-bit RGBA, non-interlaced
  const b = fs.readFileSync(file); let p = 8, w, h, idat = [];
  while (p < b.length) { const len = b.readUInt32BE(p), type = b.toString("ascii", p + 4, p + 8), d = b.slice(p + 8, p + 8 + len);
    if (type === "IHDR") { w = d.readUInt32BE(0); h = d.readUInt32BE(4); if (d[8] !== 8 || d[9] !== 6) throw new Error("need RGBA8"); }
    if (type === "IDAT") idat.push(d); p += 12 + len; }
  const raw = zlib.inflateSync(Buffer.concat(idat)), out = Buffer.alloc(w * h * 4), bpp = 4, stride = w * 4;
  for (let y = 0; y < h; y++) { const f = raw[y * (stride + 1)], line = raw.slice(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) { const a = x >= bpp ? out[y * stride + x - bpp] : 0, up = y ? out[(y - 1) * stride + x] : 0, c = x >= bpp && y ? out[(y - 1) * stride + x - bpp] : 0;
      let v = line[x]; if (f === 1) v += a; else if (f === 2) v += up; else if (f === 3) v += (a + up) >> 1; else if (f === 4) { const pp = a + up - c, pa = Math.abs(pp - a), pb = Math.abs(pp - up), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
      out[y * stride + x] = v & 255; } }
  return { w, h, data: out };
}
let fails = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fails++; };
// 1. LOCK
const L = readPNG(LOCKED), r0 = B.render({}, {});
let diff = 0; for (let i = 0; i < L.w * L.h; i++) { const a = L.data[i * 4 + 3] ? [L.data[i * 4], L.data[i * 4 + 1], L.data[i * 4 + 2]].join() : "-", b = r0.rgba[i * 4 + 3] ? [r0.rgba[i * 4], r0.rgba[i * 4 + 1], r0.rgba[i * 4 + 2]].join() : "-"; if (a !== b) diff++; }
ok(diff === 0, `LOCK rest pose == locked sprite (${diff} of ${L.w * L.h} pixels differ)`);
// 2. CONTENT
let bad = 0, frames = 0;
for (const name of Object.keys(B.DEMOS)) for (const st of [0, 1, 2]) {
  const D = B.DEMOS[name], P = new B.Physics(); P.reset(D.fn(0));
  for (let k = 0; k < 24; k++) { const t = (k / 24) * D.len, tt = t; P.step(D.len / 24, D.fn(tt), st, D.contacts ? D.contacts(tt) : []);
    const r = B.render(D.fn(tt), { w: 110, h: 180, ox: 13, oy: 12, phys: P }); frames++; if (!r.checks.ok) { bad++; if (bad < 5) console.log("  ", name, st, k, JSON.stringify(r.checks)); } }
}
for (const yaw of [0, 30, 60, 90, 120, 150, 180, 210, 270, 330]) { const r = B.render({ root: { yaw } }, { w: 110, h: 180, ox: 13, oy: 12 }); frames++; if (!r.checks.ok) bad++; }
ok(bad === 0, `CONTENT underwear + no-nipple checks clean on ${frames} frames (every test motion x 3 strengths, 10 turn angles)`);
B._test.sabotage(true);
const rs = B.render({}, {}), rb = B.render({ root: { yaw: 180 } }, {});
B._test.sabotage(false);
ok(rs.checks.underwear > 200, `CONTENT failsafe fires with the painter switched off (front: repainted ${rs.checks.underwear} underwear px)`);
B._test.sabotage(2); const rn = B.render({}, {}); B._test.sabotage(false);
ok(rn.checks.nipple > 20, `CONTENT no-nipple check fires on its own when both the painter and the underwear check are off (repainted ${rn.checks.nipple} apex px)`);
ok(rb.checks.underwear > 200, `CONTENT failsafe fires from behind too (${rb.checks.underwear} px)`);
const sk = new Set(B.RAMPS.skin);
let skinAtApex = 0; for (const s of [rs, rn]) for (let i = 0; i < s.w * s.h; i++) if (/^breast/.test(s.owner[i]) && sk.has(s.img[i]) && Math.hypot(s.cv.lx[i] - B.NIP[s.owner[i] === "breast-1" ? 0 : 1].x, s.cv.ly[i] - B.NIP[s.owner[i] === "breast-1" ? 0 : 1].y) < 3.5) skinAtApex++;
ok(skinAtApex === 0, "CONTENT after the failsafe no bare skin is left at either bust apex");
// 3. LIMITS
const c = B.clampPose({ bones: { forearmR: { flex: 170 }, shinL: { flex: -20 }, neck: { twist: 120 }, thighR: { flex: 115 } } });
ok(c.pose.bones.forearmR.flex === 140 && c.pose.bones.shinL.flex === 0 && c.pose.bones.neck.twist === 40 && c.pose.bones.thighR.flex === 100, "LIMITS elbow 140, knee never past straight, neck turn, hip 100 (straight knee): " + c.hits.join(", "));
const c2 = B.clampPose({ bones: { thighR: { flex: 115 }, shinR: { flex: 90 } } });
ok(c2.pose.bones.thighR.flex === 115, "LIMITS hip bends further with the knee bent (115 allowed)");
const c3 = B.clampPose({ bones: { forearmR: { flex: 140 } } }, "natural");
ok(Math.abs(c3.pose.bones.forearmR.flex - 119) < 1e-9, "LIMITS natural range = 85% (elbow 119)");
ok(B.BONES.length === 22, `BONES ${B.BONES.length} bones`);
// 4. COLLIDE
ok(B.collisions({}).length === 0, "COLLIDE rest pose has no overlaps");
const through = B.collisions({ bones: { upperarmR: { abd: -50, flex: 10 }, forearmR: { flex: 20 } } });
ok(through.length > 0, "COLLIDE an arm pushed into her body is reported: " + JSON.stringify(through));
// 5. PHYSICS
const hop = B.DEMOS.hop, P1 = new B.Physics(), P0 = new B.Physics(); P1.reset(hop.fn(0)); P0.reset(hop.fn(0));
let m1 = 0, m0 = 0; for (let k = 0; k < 120; k++) { const t = k / 120 * hop.len; P1.step(1 / 120 * hop.len, hop.fn(t), 1); P0.step(1 / 120 * hop.len, hop.fn(t), 0);
  m1 = Math.max(m1, Math.hypot(...P1.pts.bust1.off)); m0 = Math.max(m0, Math.hypot(...P0.pts.bust1.off)); }
ok(m1 > 0.8 && m1 <= 2.5 && m0 === 0, `PHYSICS hop: bust moves ${m1.toFixed(2)} px at natural (1-3 px), 0 when off`);
for (let k = 0; k < 240; k++) P1.step(1 / 60, {}, 1);
ok(Math.hypot(...P1.pts.bust1.off) < 0.05 && Math.hypot(...P1.hairOff[1]) < 0.05, "PHYSICS everything settles back to rest after 4 s still");
const r1 = B.render({}, { phys: P1 }); let d1 = 0; for (let i = 0; i < r1.rgba.length; i++) if (r1.rgba[i] !== r0.rgba[i]) d1++;
ok(d1 === 0, "PHYSICS settled body draws exactly the locked sprite again");
// 6. FACES: every expression facing you equals the approved front face (june_face recipes, dumped by
//    phase3/faceref.py into phase3/ref/faces_ref.json); turned faces stay on her face and pass content checks
{
  const ref = JSON.parse(fs.readFileSync("/mnt/project-files/june-enhanced/phase3/ref/faces_ref.json"));
  let diff = 0, names = Object.keys(ref);
  for (const n of names) { const r = B.render({}, { face: n }); for (const k in ref[n]) { const [x, y] = k.split(",").map(Number); if ((ref[n][k] || null) !== (r.img[y * 84 + x] || null)) diff++; } }
  ok(diff === 0, `FACES all ${names.length} faces facing you == the approved front faces (${diff} px differ)`);
  let bad = 0, frames = 0, offFace = 0;
  for (const n of names) for (const yaw of [-60, -45, -30, 30, 45, 60]) {
    const bare = B.render({ root: { yaw } }, { w: 110, h: 180, ox: 13, oy: 12, face: n, faceMode: "none" });
    const r = B.render({ root: { yaw } }, { w: 110, h: 180, ox: 13, oy: 12, face: n }); frames++;
    if (!r.checks.ok) bad++;
    for (let i = 0; i < r.img.length; i++) if (r.img[i] !== bare.img[i] && r.owner[i] !== "face") offFace++;
  }
  ok(bad === 0 && offFace === 0, `FACES turned faces: ${frames} frames, content checks clean, ${offFace} feature px off her face`);
}
console.log(fails ? `${fails} FAILED` : "ALL PASS");
process.exit(fails ? 1 : 0);
