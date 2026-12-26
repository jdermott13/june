// Smoothness check: node tools/p5_smooth.js [outfit] [moves]
// For each move, tracks her joints (and skirt points if an outfit is given) frame to frame and flags "pops":
// a frame-to-frame move much bigger than the moves just before and after it (a jump instead of a glide).
const G = __dirname + "/../game/"; require(G + "body.js"); require(G + "clothes.js"); require(G + "motion.js"); require(G + "moves.js");
const M = globalThis.JuneMotion, JB = globalThis.JuneBody;
const outfit = process.argv[2] && process.argv[2] !== "-" ? process.argv[2] : null;
const list = process.argv[3] ? process.argv[3].split(",") : M.LIBRARY.map(m => m.name);
const JOINTS = { pelvis: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], handR: [0, 0, 0], handL: [0, 0, 0], forearmR: [0, 0, 0], forearmL: [0, 0, 0], shinR: [0, 0, 0], shinL: [0, 0, 0], footR: [0, 0, 0], footL: [0, 0, 0] };
const out = [];
for (const name of list) {
  const c = M.compile(M.byName[name]); const bk = new M.Baker(c, { outfit, tier: 0 });
  const P = [], S = [];
  if (bk.clothes) { const st = bk.clothes.step.bind(bk.clothes); bk.clothes.step = (dt, Mb, o) => { st(dt, Mb, o); S.push(Float64Array.from(bk.clothes.skirt.xs)); }; }
  const n = c.frames.length;
  for (let i = 0; i < n; i++) { const Mb = bk.bones(i); const p = {}; for (const j in JOINTS) { const pv = JB.BONE[j].pivot; p[j] = JB._m.mapp(Mb[j], pv[0], pv[1] + (j.startsWith("hand") ? 4 : 0), pv[2]); } P.push(p); }
  function CXo() { return 0; }
  if (bk.clothes) { S.length = 0; bk.clothes.reset(bk.bones(0)); for (let i = 0; i < n; i++) bk.clothes.step(1 / c.fps, bk.bones(i), bk.clothOpts(i)); }
  const pops = [];
  const sp = (a, b, j) => Math.hypot(a[j][0] - b[j][0], a[j][1] - b[j][1], a[j][2] - b[j][2]);
  for (const j in JOINTS) {
    const v = []; for (let i = 1; i < n; i++) v.push(sp(P[i], P[i - 1], j));
    for (let i = 1; i < v.length - 1; i++) {
      const nb = Math.max(v[i - 1], v[i + 1], 0.25), jump = v[i];
      if (jump > 2 && jump > 2.2 * nb) pops.push(`${j}@${i + 1}:${jump.toFixed(1)}px(vs ${nb.toFixed(1)})`);
    }
  }
  let cl = "";
  if (S.length) {
    let worst = 0, at = -1;
    for (let i = 2; i < S.length; i++) { const a = S[i - 2], b = S[i - 1], d = S[i]; let m = 0;
      for (let k = 0; k < a.length; k += 3) { const v1 = Math.hypot(b[k] - a[k], b[k + 1] - a[k + 1], b[k + 2] - a[k + 2]), v2 = Math.hypot(d[k] - b[k], d[k + 1] - b[k + 1], d[k + 2] - b[k + 2]);
        // a cloth point that jerks: speed changes direction hard (acceleration) beyond what motion explains
        const ax = d[k] - 2 * b[k] + a[k], ay = d[k + 1] - 2 * b[k + 1] + a[k + 1], az = d[k + 2] - 2 * b[k + 2] + a[k + 2]; m = Math.max(m, Math.hypot(ax, ay, az)); }
      if (m > worst) { worst = m; at = i; } }
    cl = ` cloth-jerk ${worst.toFixed(1)}px@${at}`;
  }
  const line = `${(pops.length ? "POP " : "ok  ")}${name.padEnd(14)} ${n}fr${cl} ${pops.slice(0, 8).join(" ")}${pops.length > 8 ? " +" + (pops.length - 8) : ""}`;
  console.log(line);
}
