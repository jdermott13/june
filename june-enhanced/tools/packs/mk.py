# makes a build-only copy of body.js whose render() can finish the same drawn body several ways (stockings, sets, bracelet)
s=open('/tmp/w/orig/body.js').read()
# same answer, looked up once per colour instead of once per pixel
old="const hit = IN_RAMP[img[i]].find(([k]) => /^(under_|cl_)/.test(k)); if (hit) mt[i] = hit[0];"
assert old in s
s=s.replace(old,"let hit = HIT.get(img[i]); if (hit === undefined) { const q = IN_RAMP[img[i]].find(([k]) => /^(under_|cl_)/.test(k)); hit = q ? q[0] : null; HIT.set(img[i], hit); } if (hit) mt[i] = hit;")
s=s.replace("function render(poseIn, opts) {","const HIT = new Map();\nfunction render(poseIn, opts) {",1)
i=s.index("    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {\n      const xx = x + dx, yy = y + dy;\n      if (xx >= 0 && xx < w && yy >= 0 && yy < h && cv.owner[yy * w + xx] >= 0) { outl.push"); j=s.index("\n    }\n",i)+7
s=s[:i]+'''    const O = cv.owner, q = x + 1 < w && O[i + 1] >= 0 ? i + 1 : x > 0 && O[i - 1] >= 0 ? i - 1 : y + 1 < h && O[i + w] >= 0 ? i + w : y > 0 && O[i - w] >= 0 ? i - w : -1;
    if (q >= 0) outl.push([i, LINES[mt[q]] || OUTER]);
'''+s[j:]
a=s.index('  const under = G && G.under && RAMPS[G.under]'); b=s.index('// ',s.index('  return { rgba, w, h, img, owner: NAME, checks, info, cv };'))
seg=s[a:b]; end=seg.rindex('}'); body=seg[:end]
K='  if (opts.props && opts.props.composite)'
body=body.replace(K,'''  if (wearProps) { const im0 = img.slice(); wearProps.composite({ cv, img: im0, NAME, w, h, n, ox, oy }); info.wearImg = im0; }
'''+K)
new='''  const alts = globalThis.__ALTS ? globalThis.__ALTS(opts) : null;
  const G0 = G, cv0 = cv;
  const tail = (G, img, tone, mat, cv, wearProps) => {
'''+body+'''  };
  const snapCv = () => { const c = Object.assign({}, cv0); for (const k in c) if (c[k] && (ArrayBuffer.isView(c[k]) || Array.isArray(c[k]))) c[k] = c[k].slice(); return c; };
  if (!alts) return tail(G0, img, tone, mat, cv, null);
  const base = [img.slice(), tone.slice(), mat.slice(), snapCv(), NAME.slice(), BASE.slice()];
  const res = tail(G0, img, tone, mat, cv, alts.wear);
  alts.out(res, g => { for (let i = 0; i < n; i++) { NAME[i] = base[4][i]; BASE[i] = base[5][i]; } const c = Object.assign({}, base[3]); for (const k in c) if (c[k] && (ArrayBuffer.isView(c[k]) || Array.isArray(c[k]))) c[k] = c[k].slice();
    return tail(g, base[0].slice(), base[1].slice(), base[2].slice(), c, alts.wear); }, NAME);
  return res;
}
'''
open('/tmp/w/build/body.js','w').write(s[:a]+new+s[b:])
