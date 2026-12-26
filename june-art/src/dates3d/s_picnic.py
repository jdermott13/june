from props import *
reset(5); camera(116, 212, 4.6); world((104, 164, 226), (226, 236, 238), (110, 130, 80), 1.05); sun((.62, .62, -.95), 3.5, (255, 242, 214), 1.5)
def zf(x, y): return .03 * fbm(x * .7, y * .7) + .012 * fbm(x * 3, y * 3) - .55 * max(0, min(1, (y - 3.4 - .5 * math.sin(x * .7)) / 2.2)) ** 1.5
G = mat("meadow", (110, 150, 62), .95, var=(.9, .3), c2=(150, 178, 82), bump=(12, .5, .03)); ground("bank", -9, 9, -3, 7, zf, G, 140, 140, pw=1.); gm = [mat("g%d" % i, c, .8) for i, c in enumerate([(98, 148, 52), (124, 168, 66), (80, 128, 48), (158, 184, 88)])]
inb = lambda x, y: abs((x - .02) * math.cos(.10) + (y + .12) * math.sin(.10)) < .99 and abs(-(x - .02) * math.sin(.10) + (y + .12) * math.cos(.10)) < .70
grass("gr", (-2.6, 2.6, -1.7, 4.6), gm, 26000, .085, .010, zf, lambda x, y: not inb(x, y)); reed = [mat("rd", (122, 150, 74), .8), mat("rd2", (96, 128, 62), .8)]; grass("reeds", (-4, 4, 4.3, 5.3), reed, 900, .45, .016, zf, lambda x, y: NZ.noise(Vector((x * 1.1, 3, 0))) > .05, .06)
# lake, hills, pines
wt = mat("water", (74, 136, 184), .07, spec=1.); N = wt.node_tree; tc = N.nodes.new("ShaderNodeTexCoord"); mp = N.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (.45, 1.7, 1); nz = N.nodes.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 1.5; nz.inputs["Detail"].default_value = 3; b = N.nodes.new("ShaderNodeBump"); b.inputs["Strength"].default_value = .22; b.inputs["Distance"].default_value = .12
N.links.new(tc.outputs["Object"], mp.inputs[0]); N.links.new(mp.outputs[0], nz.inputs[0]); N.links.new(nz.outputs[0], b.inputs["Height"]); N.links.new(b.outputs[0], N.nodes["Principled BSDF"].inputs["Normal"]); mesh("lake", [(-80, 3, -.32), (80, 3, -.32), (80, 66, -.32), (-80, 66, -.32)], [(0, 1, 2, 3)], wt, False, 0.)
for i, (y, c, hh) in enumerate(((68, (112, 146, 92), 2.2), (100, (112, 146, 142), 13), (170, (146, 172, 188), 27))): surf("hill%d" % i, lambda u, v: ((u - .5) * 260, y + v * 40, -.6 + v * hh * (.75 + .6 * NZ.noise(Vector((u * 5 + i * 5, i * 3.7, 0)))) + v * .8 * NZ.noise(Vector((u * 70, i, 0)))), 260, 8, mat("h%d" % i, c, 1., var=(.08, .15)), ol=0.)
pn = [mat("p%d" % i, c, .85) for i, c in enumerate([(84, 134, 82), (104, 154, 92), (70, 116, 78)])]; bark = mat("bark", (112, 84, 62), .95, bump=(16, 1., .03), var=(9, .3))
def pine(x, y, h, z=0.):
    R = np.random; V = []; n = 420; t = R.uniform(.12, 1, n); a = R.uniform(0, 6.283, n); tier = (t * 7) % 1; r = h * .20 * (1 - t) ** .85 * (1.15 - .55 * tier) + .02 * h; s = h * .045 * R.uniform(.6, 1.2, n)
    for i in range(n): c = np.array([x + r[i] * math.cos(a[i]), y + r[i] * math.sin(a[i]), z + h * t[i]]); d = np.array([math.cos(a[i]), math.sin(a[i]), -.55]) * s[i] * 1.5; e = np.array([-math.sin(a[i]), math.cos(a[i]), 0]) * s[i]; V.append([c - d * 1.4, c - e * .8, c + d, c + e * .8])
    return np.array(V)
R = random.Random(3); V = [pine(x + R.uniform(-.8, .8), R.uniform(66, 82), R.uniform(3.6, 7.4), .3) for x in np.arange(-42, 42, 1.25)]; quads("pines", np.concatenate(V), pn, .0, True); surf("shore", lambda u, v: ((u - .5) * 160, 63 + v * 6, -.4 + 1.1 * v ** .5 + .2 * NZ.noise(Vector((u * 90, 0, 0)))), 200, 5, mat("sh", (150, 150, 98), 1., var=(1, .3)), ol=0.)
# willow
tr = lambda u, v: None; X0, Y0 = -1.38, 1.35
def trunk(u, v):
    a = u * 6.283; z = v * 3.6; r = (.17 + .16 * math.exp(-z * 4.2) * (1 + .5 * math.sin(a * 5)) - .02 * z) * (1 + .10 * math.sin(a * 9 + z * 1.4) + .06 * NZ.noise(Vector((math.cos(a) * 2, math.sin(a) * 2, z * 2.5)))); return X0 + .10 * math.sin(z * 1.1) + .05 * z + r * math.cos(a), Y0 + r * math.sin(a), zf(X0, Y0) - .06 + z
surf("trunk", trunk, 72, 60, bark, True, ol=.8); 
for a, b, c in ((-.9, .3, .05), (.95, .5, -.2), (1.9, .9, .35), (.4, .7, -.8), (-1.6, .5, .5)): tube("limb", [(X0 + .14, Y0, 1.9), (X0 + .2 + a * .4, Y0 + c * .4, 2.35), (X0 + .2 + a, Y0 + c, 2.45 + b * .2)], [.10, .06, .025], bark, group="trunk", ol=.8)
wl = [mat("w%d" % i, c, .6) for i, c in enumerate([(134, 172, 70), (158, 192, 86), (112, 152, 62), (180, 206, 104)])]; V = []; rr = np.random.RandomState(8)
for i in range(330):
    x = rr.uniform(-2.5, .95); y = rr.uniform(-.1, 2.9); ln = rr.uniform(.5, 1.05) * np.interp(x, [-2.5, -1.4, -.5, .3, .95], [1.6, 1.25, 1.02, .85, .45]) * (1.25 if y > 1.6 and x < -.6 else 1.); 
    if y < .5 and x > -1.0: ln *= .72
    z1 = 2.62 + .1 * math.sin(x * 2); sw = rr.uniform(-.06, .10); n = int(ln / .026); ph = rr.uniform(0, 6)
    for k in range(n):
        t = k / n; c = np.array([x + sw * t * t + .012 * math.sin(k * .35 + ph), y, z1 - ln * t]); s = 1 if k % 2 else -1; d = np.array([s * .018 + rr.normal(0, .006), rr.normal(0, .02), -.046]) * rr.uniform(.7, 1.2); e = np.array([.0095, rr.normal(0, .008), .003]); V.append([c, c + d * .5 - e, c + d, c + d * .5 + e])
quads("willow", np.array(V), wl, .0, True); leaves("crown", [((x, y, 2.85), .5) for x in (-2.2, -1.5, -.8, -.1) for y in (.6, 1.8)], wl, 3000, .06)
# dock and red rowboat
wd = [mat("wd%d" % i, c, .85, var=(7, .22), bump=(24, .5, .01)) for i, c in enumerate([(168, 134, 98), (150, 118, 86), (184, 150, 112)])]; DY = 14.5
for i in range(26): box("plank", (1.95 + i * .21, DY + .0, .16), (.195, 1.15, .05), wd[i % 3], .01, 2, (0, random.uniform(-.01, .01), random.uniform(-.015, .015)), group="dock", ol=.7)
box("beam", (4.6, DY - .52, .09), (5.4, .08, .13), wd[1], .01, group="dock", ol=.7)
for x in (2.0, 3.4, 4.8):
    for y in (-.56, .56): tube("pile", [(x, DY + y, -.9), (x, DY + y, .42)], .075, wd[1], group="pile", ol=.7)
def boat(L=2.5, Wd=.98):
    red = mat("red", (202, 48, 46), .3, coat=.5); ins = mat("ins", (236, 218, 184), .6, var=(6, .12)); st = mat("strip", (250, 244, 232), .4); hw = lambda t: Wd / 2 * (1 - abs(2 * t - 1) ** 2.6) ** .75 * (1 if t > .5 else 1) + (.13 if t < .02 else 0); sheer = lambda t: .40 + .16 * abs(2 * t - 1) ** 2.2
    with Track() as T:
        for k, (m, g, o_) in enumerate(((red, "hull", 0), (ins, "hin", .03))): surf(g, lambda u, v: ((u - .5) * (L - o_ * 2), (lambda q: (hw(u) - o_ * .9) * math.copysign(abs(math.sin(q)) ** .62, math.sin(q)))((v - .5) * math.pi), sheer(u) - (sheer(u) - o_) * max(0, math.cos((v - .5) * math.pi)) ** .55 + .0), 60, 40, m, group="boat", ol=.8)
        for s in (-1, 1): tube("gun", [((t - .5) * L, s * hw(t), sheer(t) + .005) for t in np.linspace(.01, .99, 24)], .026, st, group="boat", ol=.8)
        for x in (-.62, .05, .7): box("thw", (x, 0, .30), (.24, Wd * .84, .035), wd[2], .01, group="boat", ol=.6)
        for s in (-1, 1): tube("oar", [(-.75, s * .1, .47), (.35, s * .60, .50), (.95, s * .86, .42)], .018, wd[2], group="oar", ol=.5); box("bl", (1.15, s * .93, .39), (.42, .13, .02), wd[2], .01, 3, (0, .2, s * .38), group="oar", ol=.5)
    return T.objs
parent(boat(), (2.15, 10.6, -.44), .22); tube("rope", [(3.3, 11, .05), (3.2, 12.4, -.14), (2.8, DY - .5, .3)], .012, mat("rope", (220, 200, 160), .9), group="rope", ol=0.)
# blanket
bl = tex_plaid((246, 244, 238), [(.0, .30, (92, 140, 202)), (.13, .035, (250, 248, 242)), (.5, .06, (150, 184, 224)), (.72, .04, (214, 90, 86))], 256); bm = mat("blk", (90, 130, 200), .95, sheen=.3, img=bl, coords="UV", imscale=(6.4, 4.6, 1)); 
def bz(x, y): e = max(abs(x) / .98, abs(y) / .69); return .035 + zf(x, y) * .5 + .012 * fbm(x * 3.1, y * 3.1) + .016 * math.exp(-((x * .6 + y - .32) / .05) ** 2) + .014 * math.exp(-((x - y * 1.3 - .62) / .045) ** 2) + .016 * math.exp(-((x + y * .8 + .74) / .05) ** 2) - .03 * max(0, e - .93) / .07 * (1 + .6 * math.sin(x * 21) * math.sin(y * 17))
cloth("blanket", (.02, -.12, 0), (1.96, 1.38), .10, bz, bm, 130, ol=0.); V = []; 
for i in range(150):
    for sd in (-1, 1): x = (i / 149 - .5) * 1.96; y = sd * .69; a = .10; f = lambda x, y, z: (.02 + x * math.cos(a) - y * math.sin(a), -.12 + x * math.sin(a) + y * math.cos(a), z); V.append([f(x, y, .02), f(x + .007, y, .02), f(x + .007, y + sd * .045, .006), f(x, y + sd * .045, .006)])
quads("fringe", np.array(V), mat("fr", (250, 246, 236), .9), 0.); bh = .045
# wicker basket with real weaving
wk = [mat("wk%d" % i, c, .6, var=(20, .2)) for i, c in enumerate([(190, 138, 78), (208, 158, 96), (170, 118, 64)])]
def basket(w=.46, d=.30, h=.24):
    with Track() as T:
        per = lambda t, k: (math.copysign(abs(math.cos(t)) ** .45, math.cos(t)) * w / 2 * k, math.copysign(abs(math.sin(t)) ** .45, math.sin(t)) * d / 2 * k); ns = 34; box("in", (0, 0, h / 2), (w * .86, d * .82, h * .94), mat("inn", (96, 62, 38), .9), .03, group="basket")
        for r in range(11):
            z = .012 + r * h / 11; k = .90 + .12 * z / h; pts = []
            for i in range(ns * 2): t = math.pi * i / ns + .01; x, y = per(t, k + (.022 if (i // 2 + r) % 2 else -.012)); pts.append((x, y, z))
            tube("bk", pts, .0125, wk[r % 3], True, res=3, group="basket", ol=.7)
        for z, k, rr_ in ((h + .008, 1.04, .019), (.006, .93, .016)): tube("rim", [(*per(math.pi * i / 24 + .01, k), z) for i in range(48)], rr_, wk[2], True, res=3, group="basket", ol=.7)
        for o_ in (-.012, .012): tube("han", [(-w * .52, o_, h * .6), (-w * .54, o_, h + .12), (-w * .3, o_, h + .235), (0, o_, h + .27), (w * .3, o_, h + .235), (w * .54, o_, h + .12), (w * .52, o_, h * .6)], .012, wk[1], group="handle", ol=.8)
        nk = mat("nap", (250, 240, 236), .9, img=np.where((np.arange(64)[:, None, None] % 64 > 6) & (np.arange(64)[:, None, None] % 64 < 16), np.array([[[214, 62, 62]]]), np.array([[[252, 246, 240]]])).repeat(8, 1).astype(float), coords="UV"); surf("nap", lambda u, v: ((u - .5) * .40 - .02, -d * .10 - v * .22, h + .03 + .035 * math.sin(u * 7) * (1 - v) - max(0, v - .42) * .26 + .012 * math.sin(u * 24 + 3 * v)), 40, 30, nk, group="nap", ol=.7); lathe("jar", smoothprof([(0, 0), (.042, .002), (.042, .16), (.030, .19), (.030, .21), (0, .21)], 4), mat("pick", (120, 150, 70), .1, coat=1.), (.12, .03, h - .03), 28, group="jar", ol=.6); tube("bread", [(-.14, .06, h - .02), (-.10, .05, h + .12), (-.05, .04, h + .20)], [.030, .032, .018], mat("brd", (206, 144, 78), .6, var=(16, .25)), group="bread", ol=.6)
    return T.objs
bx, bz_ = at(152, 212, -.22); parent(basket(), (.60, -.18, bh), -.16, 1.12)
# deviled eggs, lemonade
px, py = -.50, -.60; plate(px, py, bh, .20, rim=mat("rim", (110, 150, 206), .2)); wte = mat("egg", (255, 252, 246), .3, sub=.2, coat=.3); yk = mat("yolk", (250, 200, 66), .55, bump=(60, .6, .004)); pap = mat("pap", (206, 74, 36), .8); prs = mat("prs", (70, 130, 50), .7)
for i in range(7):
    a = i * 6.283 / 6 + .2; q = .125 if i < 6 else 0; x, y = px + q * math.cos(a), py + q * math.sin(a); t = a; z = bh + .022
    e = ball("egg%d" % i, (0, 0, 0), (.054, .040, .026), wte, 16, group="egg%d" % i, ol=.55); yy = ball("yk", (0, 0, .018), (.029, .025, .018), yk, 12, .35, 9, i, group="yk%d" % i, ol=.3); 
    for o in (e, yy): o.location = (x, y, z); o.rotation_euler = (0, 0, t)
    for _ in range(4): ball("pp", (x + random.uniform(-.010, .010), y + random.uniform(-.008, .008), z + .035), .004, pap, 4, group="yk%d" % i, ol=0.)
leaves("prsl", [((px, py + .035, bh + .035), .016), ((px + .09, py - .06, bh + .03), .013)], [prs], 90, .008)
jx, jy = -.68, -.10; lathe("lem", smoothprof([(0, .008), (.068, .01), (.080, .05), (.082, .15), (.070, .20), (0, .20)], 5), mat("lem", (250, 222, 104), .15, coat=.8, emit=.12), (jx, jy, bh), 36, group="jug"); lathe("jug", smoothprof([(0, 0), (.072, .001), (.088, .03), (.090, .15), (.070, .23), (.066, .27), (.080, .30), (.076, .30)], 5), glass((240, 250, 252), .24, .02), (jx, jy, bh), 40, group="jug"); tube("jh", [(jx + .085, jy, bh + .20), (jx + .145, jy, bh + .21), (jx + .145, jy, bh + .10), (jx + .088, jy, bh + .07)], .010, glass((236, 248, 252), .5), group="jug")
sl = mat("slice", (255, 236, 130), .4); rd = mat("rind", (250, 204, 40), .5)
for x, y, z, a in ((jx - .03, jy - .055, bh + .10, .3), (jx + .035, jy - .05, bh + .16, -.4)):
    for r_, m_, o_ in ((.027, rd, 0), (.022, sl, -.004)): q = lathe("sl", [(0, -.004), (r_, -.004), (r_, .004), (0, .004)], m_, n=20, group="jug", ol=0.); q.matrix_world = Matrix.Translation((x, y - .022 + o_, z)) @ Matrix.Rotation(math.pi / 2 + a * .3, 4, "X")
for x, y in ((-.47, -.33), (-.88, -.36)): lathe("lm", smoothprof([(0, .008), (.026, .008), (.030, .075), (0, .075)], 4), mat("lem2", (250, 226, 120), .15, coat=.6, emit=.1), (x, y, bh), 24, group="gl%.1f" % x, ol=.6); lathe("gl", smoothprof([(0, 0), (.028, .001), (.036, .105), (.034, .105)], 4), glass((240, 250, 252), .28, .02), (x, y, bh), 28, group="gl%.1f" % x, ol=.6)
fl = [mat("daisy", (252, 250, 240), .7), mat("butter", (250, 206, 62), .6), mat("pk", (240, 140, 170), .6)]; r = random.Random(2); k = 0
while k < 44:
    x, y = r.uniform(-1.7, 1.8), r.uniform(-1.1, 3.0)
    if inb(x, y): continue
    k += 1; h = r.uniform(.05, .11); ball("fl", (x, y, zf(x, y) + h), r.uniform(.014, .022), r.choice(fl), 5, group="flower", ol=0.)
june("picnic", 28, 24); render("picnic")
